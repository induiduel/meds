"""Klinik işçi için yerel dizinler. Hiçbiri karar veya onay üretmez."""
from collections import defaultdict
from hashlib import sha256
import json
import re

RISK = re.compile(r"gebelik|gebe\b|gebelerde|trimester|kontrendik|kullanılma|verilme|kaçınıl|önerilme|emzir|izlem", re.I)
VURGU = re.compile(r"\b(?:en (?:çok|verimli|sık|etkili|önemli)|ilk tercih|hoca\w* (?:vurgula|özellikle)|mutlaka)\w*", re.I)


def yaz(f, veri):
    tmp = f.with_suffix(f.suffix + ".tmp")
    tmp.write_text(json.dumps(veri, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(f)


def oku(f):
    if not f.is_file():
        return {}
    veri = json.loads(f.read_text(encoding="utf-8"))
    return veri if isinstance(veri, dict) else {}


def damga(metin):
    return sha256(metin.encode()).hexdigest()


def medya(K, ss, gorsel, notlar):
    """Yalnız aynı parçadaki birebir aynı görüntülerin yollarını birleştir."""
    gorulen, sonuc = {}, defaultdict(list)
    for s in ss:
        for tur, sayfalar, dosya in [
            ("GÖRSEL VAR", gorsel, K / "gorsel" / f"s{s:02d}.png"),
            ("ÖĞRENCİ NOTU", notlar, K / "ogrenci_not" / f"not_s{s:02d}.png"),
        ]:
            if s not in sayfalar:
                continue
            oz = sha256(dosya.read_bytes()).hexdigest()
            ilk = gorulen.setdefault((tur, oz), s)
            sonuc[s].append(dict(tur=tur, yol=str(dosya), sha=oz, ilk=ilk))
    return sonuc


def kaynak_parca(K, ss, sik, atom, gor, notlar, hoca, sorular):
    resim = medya(K, ss, gor, notlar)
    return dict(sayfalar=[dict(s=s, metin=sik[s], atom=atom.get(s, []), medya=resim[s]) for s in ss],
                dokum=hoca, cikmis=[q["id"] for q in sorular])


def kisa_kaynak(metin):
    """Sadece birebir aynı uzun sayfa gövdelerini işaretle. A adayları yerinde kalır."""
    parcalar = re.split(r"(?m)^=== SAYFA (\d+) ===\n", metin)
    sonuc, once = [parcalar[0]], {}
    for s, govde in zip(parcalar[1::2], parcalar[2::2]):
        govde = govde.removeprefix(f"## Sayfa {s}\n")
        if len(govde) > 180 and not re.search(r"\[A\d+\]|\.png|^## ", govde, re.M):
            ilk = once.setdefault(govde, s)
            if ilk != s:
                govde = f"Tam içerik s{ilk} ile aynı. Bu sayfayı ayrıca değerlendir.\n"
        sonuc.extend([f"=== SAYFA {s} ===\n", govde])
    return "".join(sonuc)


def paragraflar(d):
    return [dict(bolum=b["baslik"], sayfa=p.get("sayfa"), tur=p.get("tur", ""),
                 cumleler=[c.get("ekran") or c["ses"] for c in p["cumleler"]],
                 cikmis=[bool(c.get("cikmis")) for c in p["cumleler"]])
            for b in d["bolumler"] for p in b["paragraflar"]]


def ipuclari(P):
    return [[i, j, "güvenlik" if RISK.search(c) else "spot"]
            for i,p in enumerate(P,1) for j,c in enumerate(p["cumleler"],1)
            if RISK.search(c) or VURGU.search(c)]


def adaylar(P):
    """Mekanik karşılaştırma yalnız bir inceleme işaretidir."""
    degerler = defaultdict(lambda: defaultdict(list))
    for i, p in enumerate(P, 1):
        for j, c in enumerate(p["cumleler"], 1):
            for m in re.finditer(r"(?<!\w)\d+(?:[.,]\d+)?(?:\s*(?:mg|g|mcg|kg|ml|saat|gün|hafta|ay|yıl)\b)?", c, re.I):
                kalip = c[:m.start()] + "#" + c[m.end():]
                degerler[kalip][m[0]].append(f"{i}.{j}")
    return [",".join(v for grup in t.values() for v in grup) for t in degerler.values() if len(t)>1]


def odak(dosya, karar, alan, surum, anahtar, bloklar, konular):
    """Önceki inceleme ile aynı kaynak ve yapıda kalan yerel onarımları bul."""
    eski = oku(dosya)
    once = eski.get("bloklar", [])
    yeni = [damga(x) for x in bloklar]
    if eski.get("surum") != surum or eski.get("anahtar") != anahtar or once != yeni:
        yaz(dosya, dict(surum=surum, anahtar=anahtar, bloklar=yeni))
    else:
        return None
    if (not once or eski.get("anahtar") != anahtar or len(once) != len(yeni)
            or karar.get(alan) != eski.get("surum") or karar.get("karar") != "KALIR"
            or not karar.get("bulgular")):
        return None
    fark = {i for i, (a,b) in enumerate(zip(once,yeni)) if a != b}
    if not fark or len(fark)*4 > len(yeni):
        return None
    yakin = {j for i in fark for j in (i-1,i,i+1) if 0 <= j < len(yeni)}
    ilgili = {j for j,t in enumerate(konular) if any(t & konular[i] for i in fark)}
    def liste(ids):
        return ", ".join(str(i+1) for i in sorted(ids))
    bilgi = (f"Değişen {liste(fark)}. Komşu ve ilişkili {liste((yakin|ilgili)-fark) or 'yok'}. "
            "Önce bunları ve önceki bulguları incele. Yalnız önceki tam inceleme bağlamın varsa "
            "değişmeyen ayrıntıları tekrar okuma. Tüm kapsamı, geçişleri ve son sürümü bağımsız doğrula. "
            "Bağlam eksikse veya değişiklik genelse tam incele.")
    return dict(bilgi=bilgi, secim=sorted(yakin|ilgili), onceki=karar["bulgular"])


def incele(K, d, sha, kaynak, karar, ek):
    P = paragraflar(d)
    kimlik = [[c.get("id") for c in p["cumleler"]] for b in d["bolumler"] for p in b["paragraflar"]]
    bloklar = [json.dumps(p, ensure_ascii=False) for p in P]
    baslik = [(p["bolum"],p["sayfa"],p["tur"]) for p in P]
    havuz = oku(K / "bilgi.json")
    anahtar = damga(kaynak + repr((baslik,kimlik,ek,havuz.get("parcalar"))))
    konular = [{str(p["sayfa"]),p["bolum"]} | set(re.findall(r"\b\w{8,}\b", " ".join(p["cumleler"]).lower())) for p in P]
    hedef = odak(K/"inceleme.json", karar, "metin", sha, anahtar, bloklar, konular)
    havuz.update(ipuclari=ipuclari(P), metin=sha, paragraflar=P, kimlik=kimlik, kaynak=damga(kaynak))
    yaz(K/"bilgi.json",havuz)
    sonuc = ["Paragraf numaraları D sırasındadır. " + (hedef["bilgi"] if hedef else "Tam inceleme yap.")]
    farklar = adaylar(P)
    # Bir harflik olası ad farkını göster. Otomatik düzeltme tıbbi anlamı değiştirebilir.
    terimler = defaultdict(set)
    for i,p in enumerate(P,1):
        for c in p["cumleler"]:
            for ad in re.findall(r"\b[a-zçğıöşü]{7,}(?:sin|lin|zol|min|pril|sartan|statin|pam|mab|nib|fen|vir|mid)\b",c.lower()):
                terimler[ad].add(i)
    for a in sorted(terimler):
        for b in sorted(terimler):
            if a < b and len(a)==len(b) and sum(x!=y for x,y in zip(a,b))==1:
                sonuc.append(f"Adları doğrula (birleştirme): {a} P{min(terimler[a])}, {b} P{min(terimler[b])}.")
    if farklar:
        sonuc.append("Sayı farkı adayları (paragraf.cümle, koşulu doğrula): " + " / ".join(farklar))
    return sonuc, hedef


def pdf_odak(A, doc, satirlar, sha, ses):
    # Görsel değişiklikleri, yazı ve çizimlerle birlikte karşılaştır.
    bloklar = [sha256(pg.get_pixmap().samples).hexdigest() + t for pg,t in zip(doc,satirlar)]
    konular = [set(re.findall(r"· s(\d+)\]", t)) for t in satirlar]
    return odak(A/"inceleme.json", oku(A/"denetim.json"), "pdf", sha, ses, bloklar, konular)


KART = dict(giris="ayrim", mekanizma="mekanizma", karsilastirma="ayrim", spot="bilgi",
            yasak="verilmez", gebelik="dikkat", hoca="bilgi", vaka="olgu", akis="mekanizma")


def brif(f, satirlar, degisim, govde, birim):
    """Tam brifi sakla. Aynı denetçiye yalnız odaklı ikinci okuma aralıkları ver."""
    tam = "\n".join(satirlar)+"\n"
    f.write_text(tam, encoding="utf-8")
    kisa = f.with_name("yeniden_incele.md")
    if not degisim:
        kisa.unlink(missing_ok=True)
        return
    sec = degisim["secim"]
    if len(sec)*2 >= len(govde):
        kisa.unlink(missing_ok=True)
        return
    on = tam.split("## D. Metin",1)[0]
    on += "\nÖnceki bulgular: " + json.dumps(degisim["onceki"],ensure_ascii=False)
    ozet = [f"Yalnız aynı bağımsız denetçinin önceki tam incelemesi bağlamdaysa kullan. Aksi halde {f} ile tam denetim yap.",
            f"Önceki bulguların hepsini kontrol et. Genel etki veya kuşkuda {f} ile tam denetim yap.",
            on, f"## Odaklı ikinci okuma ({birim})"]
    ozet.extend(govde[i] for i in sec)
    kisa.write_text("\n".join(ozet)+"\n",encoding="utf-8")


def kartlar(html):
    """Kısa kart etiketini mevcut takip sözleşmesine aç. İçeriği yazar belirler."""
    def ac(m):
        tur, iz, baslik, icerik = m.groups()
        if tur not in KART:
            raise ValueError(f"Bilinmeyen kart: {tur}")
        bilgi = " data-bilgi" if tur in ("spot","hoca") else ""
        return (f'<aside class="kart {KART[tur]}" data-iz="{iz}"{bilgi}>'
                f'<h2>{baslik}</h2>{icerik}</aside>')
    html = re.sub(r'<k-([a-z]+) iz="(\d+(?:\.\d+(?:-\d+)?)?)" ad="([^"<>]+)">(.*?)</k-\1>', ac, html, flags=re.S)
    if re.search(r'</?k-',html):
        raise ValueError("Kısa kart biçimi geçersiz.")
    return html
