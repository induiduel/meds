#!/usr/bin/env python3
"""KLİNİK MOD (tüm dersler, AGENTS 33; alternatif PDF: alt_pdf.py) sesli ders hattı (kullanıcı kararı 2026-12-09) — tek giriş, LLM çağırmaz.

Kaynak sırasıyla tıp öğrencisine klinik karar ve temel mekanizma öğretilir.
Vaka yalnız doğrulanmış vakalı çıkmışın içinde öğretilir. Çizim/çapa/ara soru/örnek soru dosyası YOK. Kurallar: docs/KLINIK_MOD.md.

  klinik.py hazirla  <k3-05>   → meds_temp/ogrenci_ders/<k>/klinik/: parca_NN.girdi.md (sayfa metni + görsel + çıkmış), plan.json
  klinik.py birlestir <k3-05>  → yazar çıktıları (parca_NN.md) → klinik/konusma_v2.json (okunuş/rakam/çapa/kimlik BETİKLE)
  klinik.py kapi     <k3-05>   → anlatım kapısı (sınırsız kip) + kapsam + çıkmış + vaka + okunabilirlik (Ateşman) — 0 HATA
                                 HATA varsa klinik/onarim.md: her hatalı cümlenin parça dosyası + satırı + yapılacak iş (onarım ajanının tek girdisi)
                                 0 HATA'da klinik/denetim_girdi.md: denetçinin TEK girdisi (kimlikli metin + kapsam adayları + yazar notları)
  klinik.py denetim  <k3-05>   → denetçinin denetim.json'unu doğrular (şema, metin sürümü); KALIR ise bulguları onarim.md'ye döker
  klinik.py yayinla  <k3-05> [--yerel]  → ön koşul: kapı 0 HATA + denetim GEÇER (ikisi de bu metin için); sesli_yayinla.py --key <tam>-klinik (EMA işi kuyruğa girer)
  klinik.py istem    <k3-05> [n]  → parca_NN.istem.md: yazar talimatı + girdi TEK dosyada (ChatGPT'ye yapıştırmak / Codex'e vermek için)

Dış ajan sürümü (AGENTS kural 24, H826/H827): ders yerine `<k3-05>-ag-<etiket>` yazılır (örn. k3-01-ag-luna). Kaynak, çıkmış ve
cümle kimlikleri taban dersten (k3-01) gelir; çıktı ayrı `meds_temp/ogrenci_ders/<k>-ag-<etiket>/klinik/` klasöründe yaşar, yayın
anahtarı `<k>-ag-<etiket>` olur (Claude'un `-klinik` sürümüne yazılmaz, yönetici onayına kadar kapalı). Akış: docs/DIS_AJAN_SESLI_DERS.md.

Yazar biçimi (parca_NN.md) — modele kimlik/çapa/JSON yazdırılmaz (token ve kapı hatası kaynağı, H795):
  # B: <bölüm başlığı>
  ## S: <sayfa no>            (isteğe bağlı ek: "cikmis" = çıkmış soru paragrafı)
  <cümleler; satır başına bir ya da birkaç cümle>  [ç:<çıkmış id>]  (yalnız doğrulanmış çıkmış kimliği, cümle sonuna)
  ## S: 1 atla: <neden>       (içeriksiz veya salt tali ayrıntı sayfası)
"""
from __future__ import annotations
import sys as _sys
from pathlib import Path as _Path
_d = _Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
if str(_d) not in _sys.path:
    _sys.path.append(str(_d))
from hat.klinik_mod import yalin as Y, soru_sayfasi as SS, astra_v2
import kok as _kok  # noqa: E402

import argparse, collections, hashlib, json, os, re, subprocess, sys
from pathlib import Path

MEDS = _kok.MEDS
PROJE = MEDS.parent
OGR = PROJE / "meds_temp" / "ogrenci_ders"
DEPO = PROJE / "meds_database_v2" / "ders_bilgi"
SA = MEDS / "scripts" / "uretim" / "sesli_anlatim"
PARCA_SAYFA, PARCA_KELIME = 8, 1600   # bir yazar ajanın tek seferde eksiksiz yazabileceği girdi (ölçüm: 2026-12-09)
ATESMAN_HEDEF = 70.0                  # dış ajan sürümünde UYARI eşiği ("kolay" bandı); bağlayıcı alt sınır ATESMAN_ALT kalır (H827)
ATESMAN_ALT = 50.0                    # Ateşman okunabilirlik: 50–69 "orta", 70+ "kolay" → hedef kolay–orta (≥50)
CUMLE_UST = 22                        # ses cümlesi en çok 22 kelime (EMA nefesi + kolay okunuş)
PARAGRAF_UST = 150                    # klip = paragraf; 450–560 kelimelik klip GPU belleğini aştı, sürücü çöktü (H796)


AG = re.compile(r"^(k\d-\d{2})-ag-([a-z0-9]{2,12})$")   # dış ajan sürümü: <taban>-ag-<etiket> (sunucu ders-ekle kuralıyla aynı)


def taban(k: str) -> str:
    """Kanonik ders kimliği: `k3-01-ag-luna` → `k3-01`. Cümle kimliği, çıkmış, ders bilgisi hep tabandan (H826)."""
    m = AG.match(k)
    return m.group(1) if m else k


def etiket(k: str) -> str:
    m = AG.match(k)
    return m.group(2) if m else ""


# Deneysel hat (scripts/hat/klinik_deney, 2026-12-14): MEDS_KLINIK_SURUM=deney → çalışma klasörü <k>/deney, yayın anahtarı <tam>-deney.
# Kapı, birleştirme, denetim, yayın, ses ve canlı adımları aynı kalır; yalnız yazım ve denetçi çağrısı değişir.
SURUM = os.environ.get("MEDS_KLINIK_SURUM", "")
if SURUM not in {"", "klinik", "deney", "astra", "astra-v2", "astra-v3"}:
    sys.exit("Bilinmeyen MEDS_KLINIK_SURUM, çalışma ve yayın yapılmadı.")


def kd(k: str) -> Path:
    return OGR / k / (SURUM if SURUM in {"deney", "astra", "astra-v2", "astra-v3"} else "klinik")


def kaynak(k: str) -> Path:
    """Kaynak klasörü (sayfalar.json, orijinal.pdf, V1 anlatımı): ajan sürümünde taban dersinki — kopyalamak gerekmez."""
    return OGR / k if (OGR / k / "sayfalar.json").exists() else OGR / taban(k)


def tam_anahtar(k: str) -> dict:
    for x in json.loads((MEDS / "data/sesli_anlatim/dersler.json").read_text(encoding="utf-8")):
        if x["key"].startswith(taban(k) + "-") and not re.search(r"-(v[23]|oz|klinik|deney|astra(?:-v[23])?)$|-ag-", x["key"]):
            return x
    for m in (kd(k) / "meta.json", kd(taban(k)) / "meta.json"):   # V1'i olmayan ders (yalnız klinik, ör. k3-09): key/no/baslik/deck/pdf elle
        if m.exists():
            return json.loads(m.read_text(encoding="utf-8"))
    sys.exit(f"{k}: dersler.json'da V1 yok, klinik/meta.json da yok")


# ---------------------------------------------------------------- hazirla
def _gorsel_sayfalar(pdf: Path) -> set[int]:
    """Aynı boyuttaki farklı kesitler ayrı içeriktir. Tekrarı medya() baytlarla ayırır."""
    out = subprocess.run(["pdfimages", "-list", str(pdf)], capture_output=True,
                         text=True, timeout=60, check=True).stdout.splitlines()[2:]
    satir = [l.split() for l in out if l.strip()]
    # yazı şeridi (WordArt/metin görüntüsü: en/boy > 4 ya da boy < 130 px) ve smask katmanı içerik görseli değildir;
    # metni pdftotext zaten verir, yazara görsel olarak gitmesi yalnız token harcar
    def icerik(s):
        g, y = int(s[3]), int(s[4])
        return s[2] == "image" and g * y >= 40000 and y >= 130 and g <= 4 * y
    return {int(s[0]) for s in satir if icerik(s)}


def _kokler(t: str) -> set[str]:
    return {w[:5] for w in re.findall(r"[a-zçğıöşü]{5,}", t.lower().replace("İ", "i").replace("I", "ı"))}


def _hoca_dagit(K: Path, sayf: dict, parca: list, ust: int = 1400) -> tuple[dict[int, str], dict]:
    """Hoca dökümü (klinik/hoca.json, faster-whisper segmentleri) ~120 kelimelik pencerelere bölünür; her pencere slayt
    kökleriyle en çok örtüştüğü parçaya gider (≥4 ortak kök). Parça başına en çok `ust` kelime, zaman sırasıyla."""
    f = K / "hoca.json"
    if not f.exists():
        return {}, {}
    seg = [x["metin"].strip() for x in json.loads(f.read_text(encoding="utf-8")).get("segmentler", [])]
    # Kısa olumsuzlukları ve vurgu tekrarlarını koru. Yalnız bağımsız dolgu kayıtlarını ele.
    seg = [x for x in seg if x and not re.fullmatch(
        r"(?:\[?müzik\]?|izlediğiniz için teşekkürler|sesim geliyor mu|mikrofon açık mı)[?.! ]*", x, re.I)]
    pen, cur = [], []
    for x in seg:
        cur.append(x)
        if sum(len(y.split()) for y in cur) >= 120:
            pen.append(" ".join(cur)); cur = []
    if cur:
        pen.append(" ".join(cur))
    pk = [_kokler(" ".join(sayf[s] for s in ss)) for ss in parca]
    out: dict[int, list[str]] = collections.defaultdict(list)
    olcu = {"kelime": sum(len(p.split()) for p in pen), "eslesmeyen": 0, "tavan": 0}   # yazara gitmeyen hoca sözü (kelime)
    kalan = []
    for p in pen:
        kk = _kokler(p)
        sk = [len(kk & x) for x in pk]
        i = max(range(len(pk)), key=lambda j: sk[j])
        if sk[i] < 4:
            kalan.append(("eşleşmedi",p))
            olcu["eslesmeyen"] += len(p.split())
        elif sum(len(y.split()) for y in out[i]) >= ust:
            kalan.append((f"parça {i+1} sınırı",p))
            olcu["tavan"] += len(p.split())
        else:
            out[i].append(p)
    (K / "dokum_kalan.md").write_text("\n".join(f"- {neden}: {p}" for neden,p in kalan), encoding="utf-8")
    return {i: "\n".join(v) for i, v in out.items()}, olcu


# H824: aynı çıkmış bankada farklı kimlik/yıl/biçimde birden çok kez bulunur → tek "küme" sayılır
_NORM = re.compile(r"[^0-9a-zçğıöşü]+")


def _jet(t: str) -> set[str]:
    return {w[:5] for w in _NORM.sub(" ", (t or "").lower()).split() if len(w) >= 3}


def _cikmis_kumele(pq: list[dict]) -> dict[str, str]:
    """Yalnız kayıtlı birleştirme veya aynı kök ve seçenekler. Benzerleri toplu sayfaya sakla."""
    ana = {q["id"]: q["id"] for q in pq}

    def bul(x):
        while ana[x] != x:
            ana[x] = ana[ana[x]]; x = ana[x]
        return x

    def bir(a, b):
        a, b = bul(a), bul(b)
        if a != b:
            ana[max(a, b)] = min(a, b)
    bf = PROJE / "meds_database_v2" / "soru_birlestirme" / "birlestirmeler.json"
    if bf.exists():
        for g in json.loads(bf.read_text(encoding="utf-8")).get("gruplar", []):
            u = [x for x in g.get("uyeler", []) if x in ana]
            if g.get("durum") != "ayrildi":
                for x in u[1:]:
                    bir(u[0], x)
    gorulen = {}
    for q in pq:
        veri = SS.kayit(q)
        if veri["kok"] and veri["harf"] and veri["sec"] and all(veri["sec"]):
            imza, yanit = SS.imza(veri)
            temsil, onceki = gorulen.setdefault(imza, (q["id"], yanit))
            if onceki != yanit:
                raise ValueError(f"Çıkmış {q['id']}: aynı soru için çelişkili anahtar")
            bir(temsil, q["id"])
    return {x: bul(x) for x in ana}


def _ilgili_cikmis(metin: str, dogrulanmis: set[str], n: int = 40) -> list[dict]:
    """Bankadan konuyu ilgilendiren çıkmışlar: dersin özgül terimleri (≥2 kez geçen, bankada seyrek) ile en az 2 terim örtüşen."""
    kel = collections.Counter(w for w in re.findall(r"[a-zçğıöşü]{6,}", metin.lower()))
    pq = json.loads((MEDS / "data/pastQuestions.json").read_text(encoding="utf-8"))
    # H795: doğrulanmış çıkmış statüsünden bağımsız girer (k3-31'de 4 doğrulanmış kimlik "verified" olmadığı için yazara gitmedi)
    pq = [q for q in pq if q["id"] in dogrulanmis or (q.get("status") == "verified" and q.get("isPastExam", True) is not False)]
    df = collections.Counter()
    gov = {}
    for q in pq:
        t = (q.get("stem", "") + " " + " ".join(o.get("text", "") for o in q.get("options", []))).lower()
        g = set(re.findall(r"[a-zçğıöşü]{6,}", t))
        gov[q["id"]] = g
        df.update(g)
    terim = {w for w, c in kel.items() if c >= 2 and 0 < df[w] <= 40}
    puan = []
    for q in pq:
        s = len(gov[q["id"]] & terim)
        if s >= 2 or q["id"] in dogrulanmis:
            puan.append((s + (100 if q["id"] in dogrulanmis else 0), q))
    puan.sort(key=lambda x: -x[0])
    # H824: kopyalar tek soruya iner (temsilci = doğrulanmış olan ya da en yüksek puanlı); yıllar ve kopya kimlikleri taşınır
    adaylar = [q for _, q in puan[: max(n * 3,len(dogrulanmis))]]
    kume = _cikmis_kumele(adaylar)
    grup: dict[str, list] = collections.defaultdict(list)
    for s, q in puan[:len(adaylar)]:
        grup[kume[q["id"]]].append((s, q))
    tekil = [(max(g, key=lambda x: x[0]), g) for g in grup.values()]
    tekil.sort(key=lambda x: -x[0][0])
    out = []
    for (s, q), g in tekil[:max(n,len(dogrulanmis))]:
        kopya = [x["id"] for _, x in g if x["id"] != q["id"]]
        yillar = sorted({str(x.get("examYear")) for _, x in g if x.get("examYear")})
        dogru = next((o["text"] for o in q.get("options", []) if o.get("isCorrect")), q.get("correctAnswer"))
        out.append({"id": q["id"], "yil": q.get("examYear"), "kok": q.get("stem", ""), "cevap": dogru, "pdf": SS.kayit(q),
                    "siklar": [o.get("text", "") for o in q.get("options", [])], "dogrulanmis": q["id"] in dogrulanmis,
                    "kopyalar": kopya, "yillar": yillar, "kopya_dogrulanmis": [x for x in kopya if x in dogrulanmis],
                    "terimler": sorted(gov[q["id"]] & terim)[:8]})
    return out


def _sik(sayf: dict[int, str]) -> dict[int, str]:
    """Yazar girdisi için sayfa metnini sıkıştırır (bilgi kaybı yok, H828): pdftotext -layout çıktısındaki boş satır yığınları
    teke iner, sayfaların yarısından çoğunda yinelenen alt/üst
    bilgi satırı ("DERS ADI / Dr. …   17") atılır. Çapa ve takip `sayfalar.json`'ın özgün satırlarını kullanmayı sürdürür."""
    # Yalnız sayfa numarası değişen gerçek kenar bilgilerini ele. Ortadaki
    # benzer tablo satırları ve farklı sayısal değerler öğretim verisidir.
    def kenar(l, s):
        t = " ".join(l.split())
        m = re.fullmatch(r"(.{8,}?)\s+(?:[sS]\.?\s*)?(\d+)", t)
        if m and int(m[2]) == int(s) and not re.search(r"\d", m[1]):
            return m[1].lower()
    sinir = {}
    for s, t in sayf.items():
        dolu = [i for i,l in enumerate(t.splitlines()) if l.strip()]
        sinir[s] = {dolu[0],dolu[-1]} if len(dolu) >= 3 else set()
    say = collections.Counter(a for s,t in sayf.items() for a in
                              {kenar(l,s) for i,l in enumerate(t.splitlines()) if i in sinir[s]} if a)
    yinelenen = {a for a,n in say.items() if len(sayf)>=6 and n > len(sayf)/2}
    out = {}
    for s, t in sayf.items():
        L = []
        for i,l in enumerate(t.splitlines()):
            l = l.rstrip()   # satır içi boşluk KORUNUR: tablo sütun hizası yazarın hücreyi doğru sütuna bağlamasının tek ipucu
            if not l.strip():
                if L and L[-1]:
                    L.append("")
                continue
            if i in sinir[s] and kenar(l,s) in yinelenen:
                continue
            L.append(l)
        out[s] = "\n".join(L).strip()
    return out


def _komsu(sayf, ss):
    """Yalnız bitişik konular. Dizindeki kesik cümleler tıbbi kanıt olamaz."""
    once = max((s for s in sayf if s < ss[0] and sayf[s].strip()), default=None)
    sonra = min((s for s in sayf if s > ss[-1] and sayf[s].strip()), default=None)
    if once is None and sonra is None:
        return ""
    return "Geçiş bağlamı (yalnız yön, bilgi ekleme): " + " · ".join(
        f"{ad} s{n}: " + (" ".join(sayf[n].split())[-240:] if ad == "önce" else " ".join(sayf[n].split())[:160]) for ad, n in
        (("önce", once), ("sonra", sonra)) if n is not None)


def _ders_baglami(K: Path) -> str:
    f = K / "ders_baglami.md"
    return f.read_text(encoding="utf-8").strip() if f.exists() else ""


def _goruntuleme_sayfalari(baglam, sayfalar):
    """Ana yazarın seçtiği kesitleri küçük görsel süzgecinden bağımsız koru."""
    secim = set()
    for satir in baglam.splitlines():
        if satir.strip().startswith("Görüntüleme:"):
            deger = satir.split(":",1)[1].strip()
            if deger.casefold() == "yok":
                continue
            if not re.fullmatch(r"[0-9]+(?:\s*,\s*[0-9]+)*", deger):
                raise ValueError("Görüntüleme: 4, 7 veya Görüntüleme: yok biçimini kullan")
            secim.update(map(int,deger.split(",")))
    if secim.difference(sayfalar):
        raise ValueError(f"Kaynakta bulunmayan görüntüleme sayfası {sorted(secim.difference(sayfalar))}")
    return secim


def _baglam_hatalari(K, plan, vaka):
    hatalar = []
    if vaka:
        hatalar.append("[vaka] Bağımsız vaka yasak. Yalnız doğrulanmış vakalı sorunun kendi cikmis paragrafında belirleyici bulguyu öğret.")
    if "baglam_damga" in plan:
        notu = _ders_baglami(K)
        if not notu or Y.damga(notu) != plan["baglam_damga"]:
            hatalar.append("[baglam] ders_baglami.md eksik veya değişti. Tüm kaynakları değerlendir, hazirla ile girdileri yenile ve parçaları kontrol et.")
    return hatalar


def _eski_konum(kisa, sayfalar):
    """V1 soru kimliği yoksa eski denetimli soru bağlantılarını ve özgün sayfayı koru."""
    kok = MEDS / "data/sesli_anlatim/cikmis_konum"
    aday = list(kok.glob(f"{kisa}-*.json"))
    if not aday:
        return {}
    if len(aday) != 1:
        raise ValueError(f"{kisa}: birden çok çıkmış konum dosyası, eşlemeyi doğrula")
    veri = json.loads(aday[0].read_text(encoding="utf-8"))
    if not veri.get("dogrulama"):
        return {}
    sonuc = {}
    for q in veri.get("q", []):
        if not q.get("id") or not q.get("kanit") or q.get("s") not in sayfalar:
            raise ValueError(f"{kisa}: eksik çıkmış kanıtı veya sayfası {q.get('id')}")
        sonuc[q["id"]] = q["s"]
    return sonuc


def hazirla(k: str) -> None:
    D = kaynak(k)
    if not (D / "sayfalar.json").exists():
        sys.exit(f"{k}: {D}/sayfalar.json yok — önce taban dersin hazırlığı (hazirlik.py) koşulur")
    K = kd(k); K.mkdir(parents=True, exist_ok=True); (K / "gorsel").mkdir(exist_ok=True)
    sayf = {int(a): b for a, b in json.loads((D / "sayfalar.json").read_text(encoding="utf-8")).items()}
    v1p = D / "anlatim/v2/konusma_v2.json"
    v1 = json.loads(v1p.read_text(encoding="utf-8")) if v1p.exists() else {"bolumler": [], "baslik": tam_anahtar(k)["baslik"]}
    dog = {i for b in v1["bolumler"] for p in b["paragraflar"] for c in p["cumleler"] for i in (c.get("cikmis") or [])}
    konum = _eski_konum(taban(k), sayf) if not dog else {}
    dog.update(konum)
    sys.path.insert(0, str(MEDS / "scripts/hat/tam_hat"))
    gor_atom = collections.defaultdict(list)
    pk = DEPO / taban(k) / "degerlendirme" / "paket.json"
    A = (json.loads(pk.read_text(encoding="utf-8")).get("atomik_bilgi_envanteri") or []) if pk.exists() else []
    A = A.get("atomlar", []) if isinstance(A, dict) else A
    for a in A:
        if a.get("gorsel") and a.get("s"):
            gor_atom[int(a["s"])].append(a.get("ifade", ""))
    analiz = {}
    ca = DEPO / taban(k) / "degerlendirme" / "cikmis_analiz.json"
    if ca.exists():
        analiz = json.loads(ca.read_text(encoding="utf-8")).get("sorular", {})
    pdf = D / "orijinal.pdf"
    baglam = _ders_baglami(K)
    kesitler = _goruntuleme_sayfalari(baglam,sayf)
    gsay = (_gorsel_sayfalar(pdf) | set(gor_atom) | kesitler) & sayf.keys()
    # Kaynak değişirse eski kırpım veya önizleme yeni dersin kanıtı olamaz.
    kaynak_sha = hashlib.sha256(pdf.read_bytes()).hexdigest()
    yenile = Y.oku(K / "plan.json").get("kaynak_sha") != kaynak_sha
    for s in sorted(gsay):
        png = K / "gorsel" / f"s{s:02d}"
        if yenile or not png.with_suffix(".png").exists():
            # metni az sayfada bilgi görselin içindedir (resim tablo/şema): 512 px'te okunmaz → 1024
            subprocess.run(["pdftoppm", "-scale-to", "1024" if len(sayf[s].split()) < 30 else "512", "-png", "-singlefile", "-f", str(s), "-l", str(s), str(D / "orijinal.pdf"), str(png)],
                           capture_output=True, timeout=60, check=True)
    tum = "\n".join(sayf.values())
    cik = _ilgili_cikmis(tum, dog)
    # sayfaları parçalara böl (ardışık, ≤PARCA_SAYFA sayfa ve ≈PARCA_KELIME kelime)
    parca, cur, w = [], [], 0
    for s in sorted(sayf):
        n = len(sayf[s].split()) + 60 * len(gor_atom.get(s, [])) + (150 if s in gsay else 0)
        if cur and (len(cur) >= PARCA_SAYFA or w + n > PARCA_KELIME):
            parca.append(cur); cur, w = [], 0
        cur.append(s); w += n
    if cur:
        parca.append(cur)
    # H798: yalnız kaynakça/kapanış sayfası kalan son parça ayrı yazara gitmez (yazar "atla" der → son tekrar ve vaka yazılmaz)
    if len(parca) > 1 and sum(len(sayf[x].split()) for x in parca[-1]) < 150:
        son = parca.pop()
        parca[-1] = parca[-1] + son
    hoca, hoca_olcu = _hoca_dagit(K, sayf, parca)
    notlar = sorted(int(f.stem[5:]) for f in (K / "ogrenci_not").glob("not_s*.png"))
    # çıkmışı en çok terim örtüşen parçaya ata
    def ort(q, ss):
        t = " ".join(sayf[s].lower() for s in ss)
        return sum(1 for x in q["terimler"] if x in t)
    pc = collections.defaultdict(list)
    for q in cik:
        sayfa = konum.get(q["id"])
        en = (next(i for i, ss in enumerate(parca) if sayfa in ss) if sayfa is not None
              else max(range(len(parca)), key=lambda i: ort(q, parca[i])))
        pc[en].append(q)
    sik = _sik(sayf)
    icindekiler = "\n".join(f"- s{s}: {' '.join(sayf[s].split())[:90]}" for s in sorted(sayf))
    (K / "icindekiler.md").write_text(f"# {v1['baslik']} — sayfa dizini (bağlam; tekrar anlatma)\n{icindekiler}\n", encoding="utf-8")
    havuz = []
    if not baglam:
        print("[baglam] K1 öncesi ders_baglami.md oluştur ve hazirla adımını yinele.")
    for i, ss in enumerate(parca, 1):
        veri = Y.kaynak_parca(K, ss, sik, gor_atom, gsay, notlar, hoca.get(i-1, ""), pc.get(i-1, []))
        havuz.append(veri)
        L = [f"# Parça {i}/{len(parca)} · {v1['baslik']} · sayfa {ss[0]}–{ss[-1]}",
             f"Çıktı: {K}/parca_{i:02d}.md  (talimat + biçim: docs/KLINIK_YAZAR.md; tam KLINIK_MOD.md okunmaz).",
             "Ders genelinde uygula: " + " ".join(baglam.splitlines()),
             _komsu(sayf, ss),
             ("Kapak için ilk cümlede dersin adını söyle. İçindekiler için sonraki cümlelerde sırayı ve kazanımı anlat."
              if i == 1 else "Önceki sonucu yeni odağa bağla. Konu değişiyorsa yeni başlığı sesli duyur."),
             "İlk paragraf yalnız kapak ve İçindekiler. Ana konu değişiminde ## S: N | 20 veya 21 ile başla. "
             "İlk cümleye yeni konunun adını ve köprüyü koy. Ayrıntı sonraki cümlede. Kısa geçiş 13. "
             "Stitch. Konunun amacına uyan sayfa kodunu ## S: N | 03 gibi seç. Radyoloji 18, endoskopi veya cerrahi 19. "
             "Kodu okuma. Diğer görüntülerde goruntuleme kullan. Aynı bilgiyi sorgulayan farklı çıkmışları ardışık çöz.",
             f"Kaynak görüntüsünü ilgili sayfada doğrula ({D}/orijinal.pdf). Klinik görüntüye ayrı ## S: N | goruntuleme ayır.",
             "İlk parça dersin girişini, son parça 'son tekrar' bölümünü de yazar." if len(parca) > 1 else "Tek parça: giriş + son tekrar da senin.",
             ""]
        for sayfa in veri["sayfalar"]:
            s = sayfa["s"]
            L.extend([f"## Sayfa {s}", sayfa["metin"] or "(metin yok)"])
            if sayfa["atom"]:
                L.append("Görsel içerik (değerlendirmede görüntüden okundu):")
                L += [f"  - {x}" for x in sayfa["atom"]]
            for m in sayfa["medya"]:
                hedef = m["yol"] if m["ilk"] == s else f"s{m['ilk']} ile aynı görüntü, burada da değerlendir"
                L.append(f"{m['tur']} → {hedef}")
            L.append("")
        if veri["dokum"]:
            L.append("## Hocanın bu sayfalarda derste söyledikleri (ses dökümü; konuşma dili, yazım hatası olabilir)")
            L.append("Slayttaki bilgiyi açmak, örneklemek, sınav uyarısını almak için kullan. Dökümdeki anlaşılmaz yeri yazma.")
            L.append(veri["dokum"])
            L.append("")
        qs = pc.get(i - 1, [])
        if qs:
            L.append("## Bu parçayı ilgilendiren çıkmış sorular (bankadan; dogrulanmis=evet olanların kimliği [ç:<id>] ile işaretlenir)")
            for q in qs:
                a = analiz.get(q["id"], {})
                ek = ""
                if q["kopyalar"]:   # H824: aynı yılın kopyası "iki kez soruldu" sayılmaz; yalnız farklı yıllar sayılır
                    ek = (f"; AYNI SORU {len(q['yillar'])} farklı yılda soruldu ({', '.join(q['yillar'])}) — TEK KEZ anlat, 'birden çok yıl soruldu' de"
                          if len(q["yillar"]) > 1 else f"; bankada {len(q['kopyalar'])} kopyası var (aynı soru) — TEK KEZ anlat")
                L.append(f"- {q['id']} ({q['yil']}, dogrulanmis={'evet' if q['dogrulanmis'] else 'hayır'}{ek}): {q['kok']}")
                L.append(f"  Şıklar: {' | '.join(q['siklar'])}  → Doğru: {q['cevap']}")
                if a.get("tuzak"):
                    L.append(f"  Tuzak: {a['tuzak']}")
        (K / f"parca_{i:02d}.girdi.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    Y.yaz(K / "bilgi.json", dict(parcalar=havuz,
        temsil={x:q["id"] for q in cik for x in q["kopya_dogrulanmis"]},
        sorular={q["id"]:q["pdf"] for q in cik if q["dogrulanmis"]}))
    # denetçinin tek kaynak dosyası (H831): önceden oturumlar elle derliyordu, hazırlıkta yoksa K5 duruyordu
    # H840: kapı (konusma_v2.kaynak_sayfa/kaynak_metin) sayfayı "=== SAYFA N ===" damgasından okur; damgasız dosyada her paragraf
    # "sayfa N kaynakta yok" HATA'sı alıyordu. "## Sayfa N" başlığı denetçi için kalır, damga hemen önüne eklenir.
    km = "\n".join((K / f"parca_{i:02d}.girdi.md").read_text(encoding="utf-8").split("\n", 3)[3] for i in range(1, len(parca) + 1))
    (K / "kaynak.md").write_text(re.sub(r"^## Sayfa (\d+)\s*$", r"=== SAYFA \1 ===\n## Sayfa \1", km, flags=re.M), encoding="utf-8")
    plan = {"sunum": 2, "sablon": "stitch-1", "kaynak_sha": kaynak_sha, "baglam_damga": Y.damga(baglam), "ders": taban(k), "baslik": v1["baslik"], "parcalar": parca, "dogrulanmis_cikmis": sorted(dog),
            "goruntuleme": sorted(kesitler), "gorsel_sayfa": sorted(gsay), "ilgili_cikmis": len(cik), "hoca": hoca_olcu,
            # H824: doğrulanmış kimlik → küme temsilcisi; kümeden bir kimlik işaretlenmesi yeter, ikinci kez anlatılmaz
            "cikmis_kume": {i: q["id"] for q in cik for i in [q["id"]] + q["kopyalar"] if i in dog},
            # H824: parçaya verilen her tekil çıkmış (temsilci → kopyalar); kapı kapsamı ve tekrarı buradan sayar
            "cikmis_kumeleri": {q["id"]: q["kopyalar"] for q in cik}}
    (K / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{k}: {len(sayf)} sayfa → {len(parca)} parça, görsel sayfa {len(gsay)}, çıkmış {len(cik)} (doğrulanmış {len(dog)})")
    if hoca_olcu.get("eslesmeyen") or hoca_olcu.get("tavan"):   # parça tavanına takılan hoca sözü kaynak kaybıdır: sessiz geçilmez
        print(f"[hoca] UYARI: hoca dökümünün {hoca_olcu['tavan']} kelimesi parça tavanına ({1400}) takıldı, yazara GİTMEDİ "
              f"(toplam {hoca_olcu['kelime']}; slaytla eşleşmeyen {hoca_olcu['eslesmeyen']})")


# ---------------------------------------------------------------- okunuş normalizasyonu (betik; yazara bırakılmaz)
BIR = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"]
ON = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"]


def sayi_yazi(n: int) -> str:
    if n == 0:
        return "sıfır"
    p = []
    for bol, ad in ((10**9, "milyar"), (10**6, "milyon"), (1000, "bin")):
        if n >= bol:
            q, n = divmod(n, bol)
            p.append(ad if (q == 1 and ad == "bin") else f"{sayi_yazi(q)} {ad}")
    if n >= 100:
        q, n = divmod(n, 100)
        p.append("yüz" if q == 1 else f"{BIR[q]} yüz")
    if n >= 10:
        p.append(ON[n // 10]); n %= 10
    if n:
        p.append(BIR[n])
    return " ".join(p)


SERT = {"ç": "c", "t": "d", "p": "b", "k": "ğ"}


def _ek(kok: str, ek: str) -> str:
    if ek and ek[0] in "aeıioöuü" and kok[-1] in SERT and not kok.endswith(("üç", "dokuz")):
        kok = kok[:-1] + SERT[kok[-1]]
    return kok + ek


YUNAN = {"α": "alfa", "β": "beta", "γ": "gama", "δ": "delta", "κ": "kappa", "λ": "lambda", "μ": "mü", "θ": "teta", "π": "pi",
         "σ": "sigma", "Δ": "delta"}
SIMGE = {"%": "yüzde ", "≥": " büyük eşit ", "≤": " küçük eşit ", "→": ", sonra ", "↑": " artışı", "↓": " azalması", "±": " artı eksi ",
         "×": " çarpı ", "≈": " yaklaşık "}


def _fonetik(s: str) -> str:
    """Sayı + birim, tansiyon, kesir, oran, sıra sayısı, iyon okunuşu ortak ses katmanından (ses_ortak/fonetik_on, H818).
    Aşağıdaki yerel kurallar bu bağlamı siliyordu: "12.000/mm³" → "on iki.sıfır mm³", "8. hafta" → "sekiz. hafta" (H828)."""
    try:
        sys.path.insert(0, str(MEDS / "scripts/uretim/ses_ortak"))
        import fonetik_on
        return fonetik_on.uygula(s)
    except Exception as e:   # kütüphane yoksa yerel kurallar yine çalışır; sessiz düşüş yok
        print(f"[uyari] klinik.normalle: fonetik ön katman yüklenemedi ({e})", file=sys.stderr)
        return s


def normalle(s: str) -> str:
    s = re.sub(r"\[ç:[^\]]+\]", "", s)
    s = _fonetik(s)
    s = re.sub(r"(?<=\d)\.(?=\d{3}(?!\d))", "", s)            # kalan binlik nokta: 12.000 → 12000
    s = re.sub(r"(?<=\d)\.(?=\d)", ",", s)                    # kalan ondalık nokta: 1.5 → 1,5 ("bir.beş" olmaz)
    s = re.sub(r"(\d)\s*\^\s*(\d)", r"\1 üzeri \2", s)        # 10^5 → "on üzeri beş"
    s = re.sub(r"(?<=[A-Za-zÇĞİÖŞÜçğıöşü])(?=\d)", " ", s)    # Stx1 → "Stx bir" (bitişik okunuş "Stxbir" olmaz)
    s = re.sub(r"(?<=\d)(?=[A-Za-zÇĞİÖŞÜçğıöşü])", " ", s)    # Ty21a → "Ty yirmi bir a" ("yirmi bira" olmaz, H828)
    s = re.sub(r"(?<=\w)[/:](?=\w)", " ", s)                  # A/E lezyonu, O157:H7 → ayrı sözcük (simge okunmaz)
    s = re.sub(r"\s*\(([^()]{1,80})\)", r", \1,", s)          # parantez okunmaz → virgüllü ara söz
    s = re.sub(r",\s*([.!?,;:])", r"\1", s)
    for a, b in YUNAN.items():
        s = s.replace(a, b)
    s = re.sub(r"%\s*(\d+(?:,\d+)?)", r"yüzde \1", s)
    for a, b in SIMGE.items():
        s = s.replace(a, b)
    # ondalıkta baştaki sıfır okunur: 0,05 → "sıfır virgül sıfır beş" ("sıfır virgül beş" = 0,5 olurdu, H828)
    s = re.sub(r"(\d+),(\d+)", lambda m: f"{sayi_yazi(int(m.group(1)))} virgül "
               + "sıfır " * (len(m.group(2)) - len(m.group(2).lstrip("0")) if int(m.group(2)) else len(m.group(2)) - 1)
               + sayi_yazi(int(m.group(2))), s)
    s = re.sub(r"\s*<\s*(?=\w)", " küçüktür ", s)             # fonetik katmanın bıraktığı (p<0,05) karşılaştırma imi
    s = re.sub(r"\s*>\s*(?=\w)", " büyüktür ", s)
    s = re.sub(r"(\d+)\s*[-–]\s*(\d+)", lambda m: f"{m.group(1)} ile {m.group(2)}", s)
    s = re.sub(r"(\d+)'([a-zçğıöşü]+)", lambda m: _ek(sayi_yazi(int(m.group(1))), m.group(2)), s)
    s = re.sub(r"\d+", lambda m: sayi_yazi(int(m.group(0))), s)
    s = re.sub(r"\s{2,}", " ", s).strip()
    return s


def _katla(t: str) -> str:
    return " ".join(re.sub(r"[^\wçğıöşü]+", " ", t.lower()).split())


def _capa(ses: str, satirlar: list[str]) -> list[str] | None:
    """Cümleye en çok örtüşen slayt satırı (birebir metin, kapı birebir denetler); örtüşme zayıfsa çapasız."""
    w = set(_katla(ses).split())
    en, ep = None, (0.0, 0)
    for st in satirlar:
        sw = set(_katla(st).split())
        if len(sw) < 3:
            continue
        ortak = len(w & sw)
        if ortak < 2 or ortak * 2 < len(sw):
            continue
        # Kısa ortak başlığa öncelik verme. Eşit iki hedefte ilk satırı seçme.
        p = (2 * ortak / (len(w) + len(sw)), ortak)
        if p > ep:
            en, ep = st, p
        elif p == ep:
            en = None
    return [en] if en else None


def _cumleler(t: str) -> list[str]:
    # yazar madde imi / numara / kalın yazı kullanırsa (H798) betik temizler: "- Steroid. - Hiperparatiroidi" → iki cümle
    t = re.sub(r"(^|\s)[-•*]\s+", r"\1", t)
    t = re.sub(r"^\d+[.)]\s+", "", t)
    t = t.replace("**", "")
    sys.path.insert(0, str(MEDS / "scripts"))
    from sik_aciklama import cumleler
    # H840: sıra sayısı noktası ("16. kromozom", "3. kuşak") cümle sonu değildir; küçük harfle süren rakam+nokta korunur
    t = re.sub(r"(\d)\.\s+(?=[a-zçğıöşü])", "\\1\u2063SIRA\u2063 ", t)
    return [c.strip().replace("\u2063SIRA\u2063", ".") for c in cumleler(t) if c.strip()]


YAZAR_NOT = re.compile(r"(NOT|EKSİK GÖRSEL)\s*:", re.I)


def _metin_sha(d: dict) -> str:
    """Konuşma metninin sürümü: kapı raporu ve denetim bu değeri taşır; metin değişince ikisi de kendiliğinden bayatlar."""
    return hashlib.sha1("\n".join(c["ses"] for b in d["bolumler"] for p in b["paragraflar"] for c in p["cumleler"]).encode("utf-8")).hexdigest()[:12]


def yayin_anahtari(k: str, v1: dict) -> str:
    return k if etiket(k) else v1["key"] + ("-" + SURUM if SURUM in {"deney", "astra", "astra-v2", "astra-v3"} else "-klinik")


def birlestir(k: str) -> None:
    K = kd(k)
    plan = json.loads((K / "plan.json").read_text(encoding="utf-8"))
    v1 = tam_anahtar(k)
    sayf = {int(a): b for a, b in json.loads((kaynak(k) / "sayfalar.json").read_text(encoding="utf-8")).items()}
    satir = {s: [l.strip() for l in t.splitlines() if l.strip()] for s, t in sayf.items()}
    # H826: ders_id DAİMA kanonik taban (k3-01); ajan etiketi yalnız `anahtar`da yaşar
    d = {"surum": 2, "ders_id": taban(k), "anahtar": yayin_anahtari(k, v1), "baslik": plan["baslik"] + " · Klinik mod", "bolumler": []}
    atla = {}
    b = p = None
    eksik = [f"parca_{i:02d}.md" for i in range(1, len(plan["parcalar"]) + 1) if not (K / f"parca_{i:02d}.md").exists()]
    if eksik:   # yarım ders birleşip kapıya/denetçiye gitmesin
        sys.exit(f"{k}: yazar çıktısı eksik: {', '.join(eksik)} — birleştirme yapılmadı")
    notlar = []
    for i in range(1, len(plan["parcalar"]) + 1):
        f = K / f"parca_{i:02d}.md"
        for ln, l in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            l = l.strip()
            if not l:
                continue
            if YAZAR_NOT.match(l):   # araçsız modelin metne yazdığı not/eksik görsel bildirimi: öğrenciye okunmaz, denetçiye gider
                notlar.append(f"parça {i} satır {ln}: {l}"); continue
            # Başlık düzeyi tolere edilir (k3-06'da yazar "## B:" yazdı → satır metin sanıldı, H795)
            if re.match(r"#+\s*B:", l):
                b = {"baslik": re.sub(r"^#+\s*B:", "", l).strip(), "paragraflar": []}; d["bolumler"].append(b); p = None
            elif re.match(r"#+\s*S:", l):
                m = re.match(r"#+\s*S:\s*(\d+)\s*(.*)", l)
                if not m:
                    continue
                s, ek = int(m.group(1)), m.group(2).strip()
                if ek.startswith("atla"):
                    atla[s] = ek; p = None; continue
                if b is None:
                    b = {"baslik": plan["baslik"], "paragraflar": []}; d["bolumler"].append(b)
                ek, ipucu = astra_v2.ayir(ek)
                p = {"sayfa": s, "cumleler": [], "_goster": ipucu}
                if ek.startswith(("vaka", "cikmis")):
                    p["tur"] = ek.split()[0]
                    if p["tur"] == "cikmis":   # H824: "## S: 12 cikmis id1,id2" → paragrafın anlattığı banka kimlikleri
                        p["kaynak_cikmis"] = [x for x in re.split(r"[,\s]+", ek[6:]) if x]
                b["paragraflar"].append(p)
            elif p is not None:
                ids = re.findall(r"\[ç:([^\]]+)\]", l)
                # H840: "… resesiftir. [ç:id]" → bölücü işareti ayrı "cümle" yapıyordu; o boş cümle atlanınca kimlik kayboluyor,
                # betik çıkmışı işaretsiz sanıp V1 uyarısını ekliyordu (aynı bilgi üç kez). Kimlik boş olmayan son cümleye gider.
                CL = [c for c in _cumleler(l) if normalle(re.sub(r"\s*\[ç:[^\]]+\]", "", c).strip())]
                for j, c in enumerate(CL):
                    ham = re.sub(r"\s*\[ç:[^\]]+\]", "", c).strip()
                    ses = normalle(ham)
                    ekran = ham  # son koşulu veya olumsuzluğu kesme, uzun cümleyi yazar böler
                    cap = _capa(ham, satir.get(p["sayfa"], []))
                    c2 = {"ses": ses, "ekran": ekran, "duzey": 0, "vurgu": [], "slayt_adim": None,
                          "cikmis": ids if (ids and j == len(CL) - 1) else [], "spot": None, "ogrenci": None, "hoca": None,
                          "slayt": {"sayfa": p["sayfa"], "satir": cap} if cap else None, "_k": [i, ln]}
                    p["cumleler"].append(c2)
    for bb in d["bolumler"]:
        bb["paragraflar"] = [x for x in bb["paragraflar"] if x["cumleler"]]
    d["bolumler"] = [x for x in d["bolumler"] if x["paragraflar"]]
    _cikmis_uyari(k, d, plan, satir)
    _yineleme_coz(d)
    _paragraf_bol(d)
    sys.path.insert(0, str(MEDS / "scripts/hat/tam_hat"))
    import iskelet
    goster = [p.pop("_goster","") for b in d["bolumler"] for p in b["paragraflar"]]
    iskelet.numarala(d, "anlatim", taban(k))
    Y.yaz(K/"gosterim.json",dict(metin=_metin_sha(d), oneriler=goster))
    # H832: cümle kimliği → yazar dosyası/satırı (onarım brifi için); yayın JSON'una girmez
    yer = {c["id"]: c.pop("_k") for b in d["bolumler"] for p in b["paragraflar"] for c in p["cumleler"] if "_k" in c}
    (K / "konusma_kaynak.json").write_text(json.dumps(yer), encoding="utf-8")
    (K / "konusma_v2.json").write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    (K / "atlanan.json").write_text(json.dumps(atla, ensure_ascii=False), encoding="utf-8")
    (K / "yazar_not.json").write_text(json.dumps(notlar, ensure_ascii=False), encoding="utf-8")
    n = sum(len(p["cumleler"]) for b in d["bolumler"] for p in b["paragraflar"])
    w = sum(len(c["ses"].split()) for b in d["bolumler"] for p in b["paragraflar"] for c in p["cumleler"])
    print(f"{k}: {len(d['bolumler'])} bölüm, {n} cümle, {w} kelime ≈ {w / 120:.0f} dk" + (f" · yazar notu {len(notlar)}" if notlar else ""))


GENEL_CIKMIS = re.compile(r"^bu bilgi (çıkmış|geçmiş) sınav(da|larda) (sorulmuştur|soruldu)\.?$", re.I)
GECMIS_GIRIS = re.compile(r"^geçmiş yıllarda bu konudan şöyle bir soru soruldu\.?$", re.I)
GECMIS_CESIT = ["Bu konu sınavda da soruldu.", "Bu bilgi sınavlarda sık yoklanır.", "Sınavda bu noktaya dikkat edildi.",
                "Bu ayrıntı sınavda karşına çıkmıştır.", "Sınavlar bu bilgiyi sever.", "Bu konu sınavda da önüne gelir."]
# H802: çıkmış soru okunmaz, öğretilir — soru kökü/şık/banka dili yasak
CIKMIS_USLUP = re.compile(r"\b[Bb]anka|\b[Şş]ık(?:k|lar|ta|ı)?\b|[Dd]oğru cevap|\b[Ss]oruda\b|[Ss]oru kökü|sorunun kökü|şöyle bir soru|[Yy]anlış seçenek")  # re.I yok: ı/i eşlemesi "şikâyet"e takılıyordu


YANLIS_SIK = re.compile(r"(?:^|(?<=[;:] ))[^;:]*? çıkmış sınavda yanlış şık olarak sorulmuştur")


def _buyuk(t: str) -> str:
    """Türkçe ilk harf büyütme (H840: Python upper() "iki" → "Iki" yapıyordu; EMA "ıkı" okur)."""
    return ({"i": "İ", "ı": "I"}.get(t[:1]) or t[:1].upper()) + t[1:]


def _yanlis_sik(t: str) -> str:
    """H802: V1 uyarısındaki "X ifadesi çıkmış sınavda yanlış şık olarak sorulmuştur" şık okur → "bu ayrım çıkmış sınavda sorulmuştur"."""
    def r(m):
        x = m.group(0)[: -len(" çıkmış sınavda yanlış şık olarak sorulmuştur")]
        if m.start() > 0:   # öncesinde bilgi cümlesi var (";" sonrası)
            return "bu ayrım çıkmış sınavda sorulmuştur"
        x = re.sub(r" (ifadesi|söyleyen ifade)$", "", x)
        return f"{x} doğru değildir; bu tuzak çıkmış sınavda sorulmuştur"
    t = YANLIS_SIK.sub(r, t.strip())
    t = re.sub(r"[;,] (yanıt|cevap) hepsidir\.?$", ".", t, flags=re.I)   # şık okuma artığı
    if len(t.split()) > CUMLE_UST:   # uzun uyarıda genel önek atılır (rozet çıkmışı zaten gösterir)
        t = re.sub(r"^Bu bilgi (çıkmış|geçmiş) sınav\w* sorulmuştur:\s*", "", t)
    return _buyuk(t)


def _v1_uyari(k: str) -> dict[str, list[dict]]:
    """Doğrulanmış çıkmışın V1'deki cümleleri: kimliği taşıyan uyarı cümlesi (H66; denetçiden geçmiş, özgün)."""
    f = kaynak(k) / "anlatim/v2/konusma_v2.json"
    v1 = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {"bolumler": []}
    m: dict[str, list[dict]] = collections.defaultdict(list)
    for b in v1["bolumler"]:
        for p in b["paragraflar"]:
            for c in p["cumleler"]:
                for i in c.get("cikmis") or []:
                    m[i].append({"ses": c["ses"], "ekran": c["ekran"], "sayfa": (c.get("slayt") or {}).get("sayfa") or p["sayfa"]})
    return m


def _cikmis_uyari(k: str, d: dict, plan: dict, satir: dict) -> None:
    """H66 betikle (H795): yazarın genel "Bu bilgi çıkmış sınavda sorulmuştur." cümlesi V1'in özgün uyarısıyla değişir; yazarın
    hiç işaretlemediği doğrulanmış çıkmışın V1 uyarı cümlesi aynı sayfanın paragrafına eklenir. Yazar uyarı uydurmaz."""
    v1 = _v1_uyari(k)
    P = [p for b in d["bolumler"] for p in b["paragraflar"]]
    for p in P:
        cs = p["cumleler"]
        for j, c in enumerate(cs):
            if GENEL_CIKMIS.match(c["ses"]):
                ids = (cs[j - 1].get("cikmis") if j else []) or c.get("cikmis") or []
                u = next((v1[i][0] for i in ids if v1.get(i)), None)
                if u:
                    t = u["ses"]
                    ay = next((x for x in (";", ":") if x in t), None)
                    if len(t.split()) > CUMLE_UST - 6 and ay:   # uzun V1 uyarısı (normalle kelime ekleyebilir) iki cümle (H798)
                        a_, b_ = t.split(ay, 1)
                        t = _buyuk(b_.strip())
                    t = _yanlis_sik(t)
                    c.update(ses=t, ekran=t, cikmis=list(ids))
                    if j:
                        cs[j - 1]["cikmis"] = []
    for p in P:   # H802: hangi yoldan gelirse gelsin şık dili kalmaz
        for c in p["cumleler"]:
            c["ses"] = _yanlis_sik(c["ses"]); c["ekran"] = _yanlis_sik(c["ekran"])
    km = plan.get("cikmis_kume") or {}
    var = {km.get(i, i) for p in P for c in p["cumleler"] for i in c.get("cikmis") or []}
    for i in plan["dogrulanmis_cikmis"]:
        if km.get(i, i) in var or not v1.get(i):
            continue
        u = v1[i][0]
        var.add(km.get(i, i))
        hedef = [p for p in P if p.get("tur") is None and p["sayfa"] == u["sayfa"]] or \
            sorted([p for p in P if p.get("tur") is None], key=lambda p: abs(p["sayfa"] - u["sayfa"]))[:1]
        if hedef:
            # V1 uyarısı 22 kelimeyi aşıyorsa noktalı virgülden iki cümleye bölünür; kimlik son cümlede (H798)
            us = _yanlis_sik(u["ses"])
            ps = [us]
            ay = next((x for x in (";", ":") if x in us), None)
            if len(us.split()) > CUMLE_UST - 6 and ay:
                a_, b_ = us.split(ay, 1)
                bb = _buyuk(b_.strip())
                # ":" öncesi genel önektir, atılır; ";" öncesi bilginin kendisidir, korunur (H802: "bu ayrım…" tek başına kalmaz)
                ps = [bb] if ay == ":" else [a_.strip() + ".", bb]   # genel önek atılır: rozet zaten gösterir, yinelenince birleşip uzuyordu
            for j, t in enumerate(ps):
                hedef[0]["cumleler"].append({"ses": t, "ekran": t, "duzey": 0, "vurgu": [], "slayt_adim": None,
                                             "cikmis": [i] if j == len(ps) - 1 else [], "spot": None, "ogrenci": None,
                                             "hoca": None, "slayt": None})


def _yineleme_coz(d: dict) -> None:
    """Birebir yinelenen cümle (kapı H683, ≥25 harf): tablo satırlarında aynı kısa hüküm farklı satır için doğal olarak
    tekrarlar; bilgi kaybetmemek için önceki cümleyle birleştirilir ("İlk seçenek X'tir, bazen aminoglikozit de eklenir.").
    Aynı paragrafta art arda birebir tekrar düşürülür. Geçmiş soru giriş kalıbı çeşitlenir."""
    gor: set[str] = set()
    n_gecmis = 0
    for b in d["bolumler"]:
        for p in b["paragraflar"]:
            yeni = []
            for c in p["cumleler"]:
                if GECMIS_GIRIS.match(c["ses"]):
                    t = GECMIS_CESIT[n_gecmis % len(GECMIS_CESIT)]; n_gecmis += 1
                    c["ses"] = c["ekran"] = t
                n = " ".join(c["ses"].lower().split())
                if len(n) >= 25 and n in gor:
                    if yeni and " ".join(yeni[-1]["ses"].lower().split()) == n:
                        # aynı uyarı cümlesi iki ayrı çıkmış için gelebilir: düşerken kimlik kaybolmaz (H798)
                        yeni[-1]["cikmis"] = list(dict.fromkeys((yeni[-1].get("cikmis") or []) + (c.get("cikmis") or [])))
                        continue
                    if yeni and len(yeni[-1]["ses"].split()) + len(c["ses"].split()) <= 26:
                        o = yeni[-1]
                        # Türkçe küçük harf; kısaltma (MEFV, CRP, IL-1) olduğu gibi kalır (H840: "mEFV geni" okunuşu bozuyordu)
                        ek = c["ses"] if c["ses"][1:2].isupper() else {"İ": "i", "I": "ı"}.get(c["ses"][0], c["ses"][0].lower()) + c["ses"][1:]
                        o["ses"] = o["ses"].rstrip(".!? ") + ", " + ek
                        o["ekran"] = o["ses"] if len(o["ses"].split()) <= 28 else o["ekran"]
                        o["cikmis"] = (o.get("cikmis") or []) + (c.get("cikmis") or [])
                        gor.add(" ".join(o["ses"].lower().split()))
                        continue
                gor.add(n)
                yeni.append(c)
            p["cumleler"] = yeni


def _paragraf_bol(d: dict) -> None:
    """Klip birimi paragraftır: PARAGRAF_UST kelimeyi aşan paragraf cümle sınırından ardışık parçalara bölünür (aynı sayfa ve tür).
    k3-31 klinikte 562 kelimelik tablo paragrafı tek klipte GPU belleğini aştı (H796); kısa klip metin takibini de kolaylaştırır."""
    for b in d["bolumler"]:
        yeni = []
        for p in b["paragraflar"]:
            parca, w = [], 0
            for c in p["cumleler"]:
                n = len(c["ses"].split())
                if parca and w + n > PARAGRAF_UST:
                    yeni.append({**{k: v for k, v in p.items() if k != "cumleler"}, "cumleler": parca}); parca, w = [], 0
                parca.append(c); w += n
            if parca:
                yeni.append({**{k: v for k, v in p.items() if k != "cumleler"}, "cumleler": parca})
        b["paragraflar"] = yeni


# ---------------------------------------------------------------- kapı
def hece(w: str) -> int:
    return max(1, len(re.findall(r"[aeıioöuüâîû]", w.lower())))


def atesman(cumleler: list[str]) -> float:
    W = [w for c in cumleler for w in re.findall(r"[\wçğıöşüÇĞİÖŞÜ]+", c)]
    if not W:
        return 0.0
    return 198.825 - 40.175 * (sum(hece(w) for w in W) / len(W)) - 2.610 * (len(W) / len(cumleler))


PED = re.compile(r"\s*(Kısacası|Özetle|Toparlarsak|Tuzak|İpucu)\b")
URL = re.compile(r"https?://|www\.", re.I)


def _kok4(t: str) -> set[str]:
    return {w[:5] for w in re.findall(r"[a-zçğıöşü0-9]{4,}", t.lower().replace("İ", "i").replace("I", "ı"))}


def _kapsam_satir(sayf: dict[int, str], d: dict, atla: dict) -> list[dict]:
    """Satır düzeyi kapsam adayı (betik, token yok): kaynak satırının köklerinin yarısından azı ilgili sayfanın anlatımında geçmiyorsa
    o satır büyük olasılıkla anlatılmamıştır. Sayfa düzeyi `[kapsam]` bunu göremez (sayfaya tek cümle yazmak yetiyordu).
    Karar denetçinindir: liste `denetim_girdi.md` A bölümüne gider, her aday için tek harf yazılır."""
    yerel = {}
    for b in d["bolumler"]:
        for p in b["paragraflar"]:
            if p.get("sayfa") is None:
                continue
            sayfa = int(p["sayfa"])
            for c in p["cumleler"]:
                yerel.setdefault(sayfa, set()).update(_kok4(c["ses"] + " " + c.get("ekran", "")))
    out = []
    for s, t in sorted(_sik(sayf).items()):
        if str(s) in atla:
            continue
        for l in t.split("\n"):
            kk = _kok4(l)
            kritik = re.search(r"\b(?:en iyi|en sık|ilk tercih|kontrendik\w*|verilmez|kaçınıl\w*|yasak)\b", l, re.I)
            if kk and (len(kk) >= 3 or kritik) and not URL.search(l) and len(kk & yerel.get(int(s), set())) / len(kk) < (1 if kritik else 0.5):
                out.append({"s": s, "satir": " ".join(l.split())[:160]})
    return out


def _isaretli_kaynak(kaynak, ks):
    """Adayları ayrı bir dökümde tekrarlamadan özgün satıra bağla."""
    bekleyen = collections.defaultdict(collections.deque)
    for i,x in enumerate(ks,1):
        bekleyen[int(x["s"]),x["satir"]].append(i)
    s, metin = 0, []
    for l in kaynak.splitlines():
        m = re.fullmatch(r"=== SAYFA (\d+) ===",l)
        if m:
            s = int(m[1])
        kuyruk = bekleyen.get((s," ".join(l.split())[:160]))
        metin.append((f"[A{int(kuyruk.popleft())}] " if kuyruk else "") + l)
    for q in bekleyen.values():
        for i in q:
            x = ks[i-1]
            metin.append(f"[A{i}] s{x['s']} {x['satir']}")
    return "\n".join(metin) + "\n"


def _denetim_girdi(k: str, d: dict, rapor: dict) -> None:
    """Denetçinin TEK girdisi (0 HATA'da yazılır): görev + çıktı şeması + kapsam adayları + dolu atlanan sayfalar + yazar notları +
    cümle kimlikli metin. Önceden denetçi kimliksiz `konusma_metni.md` okuyordu: bulgu satıra bağlanamıyor, onarım elle kuruluyordu."""
    K, e = kd(k), etiket(k)
    f = K / "denetim_girdi.md"
    if rapor["hata"]:
        (K/"yeniden_incele.md").unlink(missing_ok=True)
        f.unlink(missing_ok=True)
        return
    cikti = K / (f"denetim_{e}.json" if e else "denetim.json")
    sha = rapor["metin"]
    niyet = Y.oku(K/"gosterim.json")
    goruntuler = [i for i,tur in enumerate(niyet.get("oneriler",[]),1) if "goruntuleme" in tur.split("+")]
    L = [f"# Denetim girdisi — {k} · metin {sha}",
         f'Görüntüleme paragrafları {goruntuler}. İlgili kaynak sayfalarını {kaynak(k)}/orijinal.pdf üzerinden doğrula.',
         f"Oku: bu dosya + `{K}/denetim_kaynak.md` (PNG'ler ve yukarıda verilen ilgili kaynak sayfaları dahil). Başka dosya açma. Metni düzeltme; yalnız bulgu yaz.",
         "Ders genelinde denetle: " + _ders_baglami(K),
         f"Çıktı (tek Write): `{cikti}`",
         '`{"karar": "GEÇER|KALIR", "metin": "' + sha + '", "kapsam": "<A sırasıyla birer harf>", '
         '"bulgular": [{"katman": "kapsam|tibbi|kaynak|anlasilirlik|vaka|ogreticilik", "kimlik": "c0123", "sorun": "…", "kaynak": "s<no>: kaynaktaki söz", "oneri": "…"}]}`',
         "KALIR için biri yeter: tıbbi yanlış · kaynakla çelişki · kaynakta olmayan SINANABİLİR bilgi · atlanan temel kazanım, güvenlik bilgisi veya ilgili çıkmış · yanlış/çok cevaplı vaka.",
         "", "## Bak, bu sırayla",
         "1. Kaynağı sayfa sayfa denetle. Temel mekanizma, karar, gerekli doz ve eşik, koşul, güvenlik, hoca vurgusu ve ilgili çıkmış korunmalı. "
         "A sırasıyla kapsam dizgesine her aday için bir harf yaz. V=var, B=bilgi değil, K=tali kimya, İ=tali istatistik, T=ders bağlamında gerekçeli tali ayrıntı, E=eksik. A boşsa boş dize. "
         "T yalnız bağlamda kanıtlı elemede kullanılır. K, İ, T temel kazanım, güvenlik veya ilgili çıkmış için kullanılamaz. Her E için kapsam bulgusu yaz. B bölümündeki atlama gerekçelerini de doğrula.",
         "2. **Tıbbi doğruluk ve kaynak sadakati.** Sınanabilir bilgi (sayı, doz, ilaç, endikasyon, kontrendikasyon, yan etki, sınıflama, mekanizma, "
         "tanı/tedavi adımı) yalnız kaynaktan gelir. Açıklama malzemesi (terimin gündelik anlamı, bir-iki cümlelik temel ön bilgi, benzetme, "
         "mantık bağı) SERBESTTİR; onu yalnız yanlışsa, kaynakla çelişiyorsa ya da sınanabilir yeni iddia taşıyorsa yaz. Birleşik tablo başlığı yanlış satıra yüklenmiş mi?",
         "Her sayfada alt konuları ayrı izle. Başka sayfada geçen bir terim bu sayfanın kazanımını kanıtlamaz. "
         "Kısa da olsa ilk tercih, üstünlük, istisna ve yasağı koşuluyla karşılaştır. Konu değişip geri dönüyorsa veya karar gerekçesi kayıpsa KALIR.",
         "Başlıkları gizleyince ders adı, plan ve yeni bölümün odağı duyulmalı. Kaynak görüntülerini tek tek kontrol et. "
         "Eksik görüntü anlatımı, doğrulanmamış yön, bulgu veya tanı varsa KALIR. Görüntüleme paragrafı ile kaynak sayfasını eşleştir.",
         "3. **Anlaşılırlık.** Tıp öğrencisi için kopuk konu geçişi, gereksiz kimyasal yapı veya sayı dökümü, tanımsız terim, açılmamış kısaltma, atlanan mantık adımı.",
         "4. **Vaka ve çıkmış.** Vakanın kimliği, doğrulanması, hasta ve bulgularını gerçek soru köküyle karşılaştır. Düz anlatımdaki kurgu da KALIR. Hocanın genel elemesini bozan sayı listesi, atlanan öğrenci vurgusu, dayanaksız tercih, gereksiz kıyas veya uydurma neden varsa KALIR. Üstü çizilenle altı çizileni ayır. Eski cevabı güncel öneri sayma. çıkmış paragrafı ölçülen ayrımı ve gerekçesini öğretiyor mu? ★ bilgisi doğru sayfada mı?",
         "5. **Öğreticilik.** Yalnız en kötü ≤5 yer: kopuk geçiş, görsel olmadan anlaşılmayan ilişki, eksik karar gerekçesi, izlem ile yasağın karıştırılması, C'deki yazar kuşkuları.",
         "Her bulgu kanıtlı: kimlik + sorunlu söz + kaynaktaki karşılığı. Biçim, imla, sayım kapıdan geçti; yeniden bakma.", ""]
    ks = rapor.get("kapsam_satir") or []
    kaynak_metin = (K / "kaynak.md").read_text(encoding="utf-8")
    isaretli = Y.kisa_kaynak(_isaretli_kaynak(kaynak_metin,ks))
    (K / "denetim_kaynak.md").write_text(isaretli, encoding="utf-8")
    L.append(f"## A. Kendi sayfasında zayıf eşleşen {len(ks)} aday. denetim_kaynak.md içinde [A1]…[A{len(ks)}] numarasıyla işaretli. Sayı sırasıyla karar ver." if ks else "## A. Aday yok.")
    L.append("\n## B. Gerekçeyle atlanan dolu sayfalar")
    L += [f"- s{x['s']} ({x['kelime']} kelime): {x['neden']}" for x in rapor.get("atla_buyuk") or []] or ["(yok)"]
    notlar = json.loads((K / "yazar_not.json").read_text(encoding="utf-8")) if (K / "yazar_not.json").exists() else []
    for nf in sorted(K.glob("parca_*.not.md")):
        notlar += [f"{nf.stem}: {l.strip()}" for l in nf.read_text(encoding="utf-8").splitlines() if l.strip()]
    if rapor.get("sayi_yogun"):
        L.append("Sayı yoğunluğu (karar için gereklileri koru): " + ", ".join(rapor["sayi_yogun"]))
    L.append("\n## C. Yazarın emin olamadığı noktalar")
    L += [f"- {x}" for x in notlar] or ["(yok)"]
    kalan = K / "dokum_kalan.md"
    if (K/"hoca.json").exists() and kalan.exists() and kalan.stat().st_size:
        L.append(f"Ek kaynak izni: {kalan}. Eşleşmeyen kesitlerde eksik vurgu ara. Genel uyarıları ders boyunca uygula. Yerel sözü ilgisiz sayfaya taşıma.")
        notlar.append(Y.damga(kalan.read_text(encoding="utf-8")))
    notlar.append(Y.damga(_ders_baglami(K)))
    notlar.append((goruntuler,Y.oku(K/"plan.json").get("kaynak_sha")))
    inceleme, odak = Y.incele(K, d, sha, isaretli, Y.oku(cikti), (ks, notlar, rapor.get("atla_buyuk")))
    L += inceleme
    L.append("Başlıkları görmeden her parça geçişini ve ilk tanıtımı izle. Hoca atfını dökümle doğrula. Tüm güvenlik bulgularını yaz.")
    L.append("\n## D. Metin (paragraf: sayfa · tür; satır: kimlik + cümle)")
    kisa = len(taban(k)) + 1
    no, govde = 0, []
    for b in d["bolumler"]:
        L.append(f"### {b['baslik']}")
        for p in b["paragraflar"]:
            no += 1
            bas = len(L)
            L.append(f"P{no} s{p['sayfa']}" + (f" · {p['tur']}" if p.get("tur") else ""))
            L += [f"{str(c.get('id', ''))[kisa:]} {c.get('ekran') or c['ses']}" + (" ★" if c.get("cikmis") else "") for c in p["cumleler"]]
            govde.append(b["baslik"] + "\n" + "\n".join(L[bas:]))
    Y.brif(f,L,odak,govde,"paragraf")
    print(f"denetçi girdisi: {f}  (kapsam adayı {len(ks)}, yazar notu {len(notlar)})")


TEKRAR_ESIK = 0.8   # iki cümle köklerinin %80'i ortaksa aynı bilgi yinelenmiştir (kullanıcı kararı 2026-12-09: kendi içinde tekrar yok)


# H826: yazarın iç durumu (doğrulama, kaynak eksikliği, girdi/kimlik) öğrenci metnine sızamaz
IC_NOT = re.compile(r"doğrulanmamış|doğrulanmış (?:değil|çıkmış|soru|bilgi)|kaynakta (?:yok|yer alm|geçm|belirtilm|bulunm)|\bgirdide\b|"
                    r"model notu|yazar notu|\biç not|kimliği (?:verilme|bulunma|yok)|emin değilim", re.I)
KALIP_SERBEST = re.compile(r"^(tuzak|hatırla|ipucu|kısacası|birincisi|ikincisi|üçüncüsü|bu bilgi|bu konu|bu ayrıntı|sınav)", re.I)


def _kalip(C: list[dict]) -> list[str]:
    """Aynı üç sözcükle açılan ≥5 cümle = kalıp yazım (Luna: "Bu sınav bilgisi, …" ×5). Betiğin uyarı cümleleri ve serbest
    etiketler sayılmaz. Yalnız UYARI."""
    say = collections.Counter()
    for c in C:
        w = re.findall(r"\w+", c["ses"].lower())[:3]
        if len(w) == 3 and not KALIP_SERBEST.match(c["ses"].strip()):
            say[" ".join(w)] += 1
    return [f"'{a} …' ×{n}" for a, n in say.most_common(4) if n >= 5]


KAYNAK_ANMA = re.compile(r"\b(slayt\w*|pdf\w*)", re.I)   # §3.7 yasak; anlatım kapısı klinikte bunu yakalamıyordu
HATIRLA = re.compile(r"\s*Hatırla\b", re.I)   # §3.11: bilinçli tek cümlelik geri çağırma tekrar sayılmaz
BAGLAC = re.compile(r"\b(çünkü|bu yüzden|bu nedenle|oysa|ama|ancak|peki|yani|böylece|sonuçta)\b", re.I)


def _akis(C: list[dict]) -> dict:
    """§3.11 öğreten akış ölçüsü (betik, token yok): yalnız UYARI üretir, K4'ü tetiklemez."""
    n = max(1, len(C))
    L = [len(c["ses"].split()) for c in C]
    ort = sum(L) / n
    return {"soru": round(sum(c["ses"].rstrip().endswith("?") for c in C) / n, 3),
            "baglac": round(sum(bool(BAGLAC.search(c["ses"])) for c in C) / n, 3),
            "ipucu": sum(bool(re.match(r"\s*[İi]pucu\b", c["ses"])) for c in C),   # .lower() "İ"yi "i̇" yapar, eşleşmez
            "tuzak": sum(bool(re.match(r"\s*Tuzak\b", c["ses"], re.I)) for c in C),
            "hatirla": sum(bool(HATIRLA.match(c["ses"])) for c in C),
            "uzunluk_sapma": round((sum((x - ort) ** 2 for x in L) / n) ** 0.5, 1)}


HARITA = re.compile(r"\b(göreceğiz|bakacağız|ele alacağız|ayıracağız|öğreneceğiz|çözeceğiz|konuşacağız)\b", re.I)
TOPARLA = re.compile(r"^\s*(Kısacası|Özetle|Demek ki|Toparlarsak|Sonuç olarak)\b")
YAN = re.compile(r"(yan etki|kontrendike|verilmez|kullanılmaz|seçilmez|kaçınılır|toksik)", re.I)
NEDEN = re.compile(r"\b(çünkü|bu yüzden|bu nedenle|nedeni\w*|yüzünden|dolayı|için|yol açar|bağlıdır)\b", re.I)
GECIS = re.compile(r"\b(gelelim|geliyoruz|görelim|bakalım|geçelim)\b", re.I)


def _yon(d: dict) -> dict:
    """§3.12 yön verme + mekanizma bağı ölçüsü (betik, token yok, yalnız UYARI). Son tekrar ve ≤5 cümlelik bölüm hariç."""
    bol = [b for b in d["bolumler"] if not re.search(r"tekrar|özet", b["baslik"], re.I)]
    bol = [[c["ses"] for p in b["paragraflar"] if p.get("tur") not in ("vaka", "cikmis") for c in p["cumleler"]] for b in bol]
    bol = [b for b in bol if len(b) > 5]
    harita = sum(any(HARITA.search(x) for x in b[:3]) for b in bol)
    topar = sum(any(TOPARLA.match(x) for x in b[-2:]) for b in bol)
    C = [x for b in bol for x in b]
    yan = [j for j, x in enumerate(C) if YAN.search(x) and not GECIS.search(x)]
    bagli = sum(any(NEDEN.search(C[i]) for i in (j - 1, j, j + 1) if 0 <= i < len(C)) for j in yan)
    return {"bolum": len(bol), "harita": harita, "toparlama": topar, "yan_etki_cumle": len(yan),
            "mekanizma_bag": round(bagli / max(1, len(yan)), 3)}


def _tekrar(C: list[dict]) -> list[str]:
    """Ders içi tekrar: ≥6 köklü cümle, daha önceki (bitişik olmayan) bir cümleyle Jaccard ≥ TEKRAR_ESIK. "Son tekrar"
    bölümü (ders sonu özet, KLINIK_MOD §3) ve çıkmış uyarı cümleleri hariç."""
    onceki: list[set[str]] = []
    out = []
    for j, c in enumerate(C):
        if c.get("cikmis") or str(c.get("id", "")).startswith("son") or c.get("_son") or c.get("_ped") or HATIRLA.match(c["ses"]):
            continue
        kk = _kokler(c["ses"])
        if len(kk) >= 6 and any(len(kk & x) / len(kk | x) >= TEKRAR_ESIK for x in onceki[:-1]):
            out.append(c["id"])
        onceki.append(kk)
    return out


def kapi(k: str) -> int:
    K = kd(k)
    D = kaynak(k)
    plan = json.loads((K / "plan.json").read_text(encoding="utf-8"))
    env = dict(os.environ, MEDS_METIN_MAX_W="400000", MEDS_CAPA_BOS_TAVAN="1.0")
    r = subprocess.run([sys.executable, str(MEDS / "scripts/hat/tam_hat/anlatim_kapi.py"), str(K), "--sayfalar", str(D / "sayfalar.json"),
                        "--key", taban(k)], capture_output=True, text=True, env=env, cwd=MEDS)
    hata = [l for l in r.stdout.splitlines() if l.startswith("[")]
    d = json.loads((K / "konusma_v2.json").read_text(encoding="utf-8"))
    atla = json.loads((K / "atlanan.json").read_text(encoding="utf-8")) if (K / "atlanan.json").exists() else {}
    sayf = json.loads((D / "sayfalar.json").read_text(encoding="utf-8"))
    anlatilan = {p["sayfa"] for b in d["bolumler"] for p in b["paragraflar"]}
    for s in sorted(int(x) for x in sayf):
        if s not in anlatilan and str(s) not in atla:
            hata.append(f"[kapsam] s{s} anlatılmadı ve 'atla' gerekçesi yok")
    C = [c for b in d["bolumler"] for p in b["paragraflar"] for c in p["cumleler"]]
    km = plan.get("cikmis_kume") or {}
    var = {i for c in C for i in c.get("cikmis") or []}
    vark = {km.get(i, i) for i in var}
    for i in plan["dogrulanmis_cikmis"]:
        if km.get(i, i) not in vark:
            hata.append(f"[cikmis] doğrulanmış çıkmış {i} derste işaretlenmedi")
    # H824: aynı çıkmış (küme) iki ayrı paragrafta anlatılmaz; çıkmış paragrafları birbirinin tekrarı olamaz
    yer = collections.defaultdict(set)
    for bi, b in enumerate(d["bolumler"]):
        for pi, p in enumerate(b["paragraflar"]):
            if p.get("tur") != "cikmis":
                continue
            for c in p["cumleler"]:
                for i in c.get("cikmis") or []:
                    yer[km.get(i, i)].add((bi, pi))
    for k_, y in yer.items():
        if len(y) > 1:
            hata.append(f"[cikmis_tekrar] aynı çıkmış ({k_}) {len(y)} ayrı paragrafta anlatılıyor — tek kez anlatılır (H824)")
    kml = plan.get("cikmis_kumeleri")
    if kml is not None:   # H824 sonrası hazırlanan derslerde: kimlik zorunlu, küme tekil, anlatılmayan raporlanır
        ters = {x: r for r, ks in kml.items() for x in [r] + ks}
        anl = collections.defaultdict(list)
        for b in d["bolumler"]:
            for p in b["paragraflar"]:
                if p.get("tur") != "cikmis":
                    continue
                ks = p.get("kaynak_cikmis") or []
                if not ks:
                    hata.append(f"[cikmis_kimlik] s{p['sayfa']} çıkmış paragrafı banka kimliği taşımıyor ('## S: <s> cikmis <id,...>', H824)")
                for x in ks:
                    if x not in ters:
                        hata.append(f"[cikmis_kimlik] s{p['sayfa']} '{x}' bu derse verilen çıkmışlardan değil (H824)")
                    else:
                        anl[ters[x]].append(p["sayfa"])
        for r, ss in anl.items():
            if len(ss) > 1:
                hata.append(f"[cikmis_tekrar] {r} (kopyalarıyla) {len(ss)} çıkmış paragrafında anlatılıyor: s{ss} — tek kez (H824)")
        # H824: farklı banka soruları aynı bilgiyi yoklar → aynı bilgi cümlesi iki çıkmış paragrafında (k3-01 s10/s57 ishal süresi)
        govde = lambda t: re.split(r"[,;]\s*bu (?:bilgi|ayrım|tuzak)\b", t)[0]   # betiğin eklediği yıl uyarısı kuyruğu
        S = [(pi, c["id"], _jet(govde(c["ses"]))) for pi, p in enumerate(p for b in d["bolumler"] for p in b["paragraflar"])
             if p.get("tur") == "cikmis" for c in p["cumleler"]
             if len(govde(c["ses"]).split()) >= 7 and not re.match(r"^(Bu bilgi|.{0,60}sorulmuştur\.?$)", govde(c["ses"]))]
        for a in range(len(S)):
            for b_ in range(a + 1, len(S)):
                if S[a][0] != S[b_][0] and len(S[a][2] & S[b_][2]) / len(S[a][2] | S[b_][2]) >= 0.75:
                    hata.append(f"[cikmis_tekrar] {S[a][1]} ve {S[b_][1]}: aynı bilgi iki çıkmış paragrafında — sonrakinde kısa gönderme yap (H824)")
        eks = [r for r in kml if r not in anl]
        if eks:
            print(f"[cikmis_kapsam] UYARI: verilen {len(kml)} tekil çıkmıştan {len(eks)} anlatılmadı: {eks[:10]}")
    cp = [(p["cumleler"][0]["id"], _jet(" ".join(c["ses"] for c in p["cumleler"])))
          for b in d["bolumler"] for p in b["paragraflar"] if p.get("tur") == "cikmis" and p["cumleler"]]
    for a in range(len(cp)):
        for b_ in range(a + 1, len(cp)):
            x, y = cp[a][1], cp[b_][1]
            if x and y and len(x & y) / len(x | y) >= 0.6:
                hata.append(f"[cikmis_tekrar] çıkmış paragrafları {cp[a][0]} ve {cp[b_][0]} birbirinin tekrarı (Jaccard ≥0.6, H824)")
    bil = set(plan["dogrulanmis_cikmis"])
    for i in var - bil:
        hata.append(f"[cikmis] {i} doğrulanmış çıkmış değil — [ç:] yalnız doğrulanmış kimlik (H96)")
    vaka = [p for b in d["bolumler"] for p in b["paragraflar"] if p.get("tur") == "vaka"]
    hata.extend(_baglam_hatalari(K, plan, vaka))
    if plan.get("sunum")==2:
        paragraflar = [p for b in d["bolumler"] for p in b["paragraflar"]]
        niyet = Y.oku(K/"gosterim.json")
        oneriler = niyet.get("oneriler",[])
        if niyet.get("metin") != _metin_sha(d) or len(oneriler) != len(paragraflar):
            hata.append("[görüntüleme] Güncel gösterim planı gerekli. Anlatımı yeniden birleştir.")
        else:
            if plan.get("sablon") == "stitch-1":
                _, kusur = astra_v2.gecisler(Y.paragraflar(d), oneriler)
                for no,tur in enumerate(oneriler,1):
                    kodlar=set(tur.split("+"))
                    if kodlar & {"20","21"} and "goruntuleme" in kodlar:
                        kusur.append(f"p{no} geçişi ve kaynak görüntüsünü ayrı paragraflara ayır")
                hata.extend("[Stitch] "+x for x in kusur)
            goruntulu = {p["sayfa"] for p,t in zip(paragraflar,oneriler) if "goruntuleme" in t.split("+")}
            eksik = set(plan.get("goruntuleme",[])) - goruntulu
            if eksik:
                hata.append(f"[görüntüleme] Kaynak kesitine ayrı ses paragrafı eksik {sorted(eksik)}")
        ilk = paragraflar[0] if paragraflar else None
        if not ilk or len(ilk["cumleler"])<2:
            hata.append("[açılış] İlk paragrafta kapak için ders adı ve İçindekiler için ayrı plan cümlesi gerekli")
    if not any(re.search(r"tekrar", b["baslik"], re.I) for b in d["bolumler"]):
        hata.append("[son_tekrar] `# B: Son tekrar` bölümü yok — son parça en kritik 8–15 klinik bilgiyi toplar (KLINIK_MOD §3.6)")
    for b in d["bolumler"]:
        if re.search(r"tekrar|özet", b["baslik"], re.I):
            for p in b["paragraflar"]:
                for c in p["cumleler"]:
                    c["_son"] = True
        for p in b["paragraflar"]:   # öğretim amaçlı yineleme tekrar değildir: vaka nedeni, çıkmış öğretimi, toparlama, tuzak, ipucu
            for c in p["cumleler"]:
                if p.get("tur") in ("vaka", "cikmis") or PED.match(c["ses"]):
                    c["_ped"] = True
    onar: dict[str, list[str]] = {}   # H832: etiket → TÜM cümle kimlikleri (konsol ilk 8'i basar; onarım brifi hepsini)
    us = onar["cikmis_uslup"] = [c["id"] for c in C if CIKMIS_USLUP.search(c["ses"])]
    if us:
        hata.append(f"[cikmis_uslup] {len(us)} cümle çıkmışı okuyor (kök/şık/banka dili; KLINIK_MOD §5, H802): {us[:8]}")
    sl = onar["uslup"] = [c["id"] for c in C if KAYNAK_ANMA.search(c["ses"])]
    if sl:
        hata.append(f"[uslup] {len(sl)} cümle kaynağı anıyor ('slaytta/PDF'te', KLINIK_MOD §3.7): {sl[:8]}")
    ic = onar["ic_not"] = [c["id"] for c in C if IC_NOT.search(c["ses"])]
    if ic:
        hata.append(f"[ic_not] {len(ic)} cümle iç süreç/doğrulama dilini öğrenciye taşıyor (\"doğrulanmamış\", \"kaynakta yok\", \"girdide\"; "
                    f"bilgi ya anlatılır ya atlanır, durumu yazılmaz — H826): {ic[:8]}")
    tek = onar["tekrar"] = _tekrar(C)
    if tek:
        hata.append(f"[tekrar] {len(tek)} cümle derste daha önce söylenmiş bilgiyi yineliyor (≥%{int(TEKRAR_ESIK*100)} ortak kök): {tek[:8]}")
    uzun = onar["okunus"] = [c["id"] for c in C if len(c["ses"].split()) > CUMLE_UST]
    if uzun:
        hata.append(f"[okunus] {len(uzun)} cümle {CUMLE_UST} kelimeden uzun: {uzun[:8]}")
    at = atesman([c["ses"] for c in C])
    bol = [(b["baslik"], atesman([c["ses"] for p in b["paragraflar"] for c in p["cumleler"]])) for b in d["bolumler"]]
    zor = [f"{a} ({v:.0f})" for a, v in bol if v < ATESMAN_ALT - 10]
    if at < ATESMAN_ALT:
        hata.append(f"[zorluk] Ateşman {at:.1f} < {ATESMAN_ALT} (kolay–orta hedef)")
    if zor:
        hata.append(f"[zorluk] zor bölümler (Ateşman < {ATESMAN_ALT - 10:.0f}): {zor[:6]}")
    w = sum(len(c["ses"].split()) for c in C)
    rapor = {"ders": k, "kelime": w, "dk": round(w / 120), "cumle": len(C), "ort_cumle": round(w / max(1, len(C)), 1),
             "atesman": round(at, 1), "vaka": len(vaka), "cikmis_paragraf": sum(1 for b in d["bolumler"] for p in b["paragraflar"] if p.get("tur") == "cikmis"),
             "atlanan": atla, "hata": len(hata), "akis": (ak := _akis(C)), "yon": (yo := _yon(d))}
    # Klinik sayıların gerekli olup olmadığına yalnız denetçi karar verir.
    yogun = [c["id"] for c in C if len(re.findall(r"\d+(?:[.,]\d+)?", c["ses"])) >= 4]
    rapor["sayi_yogun"] = yogun
    for h in hata[:80]:
        print(h)
    uy = []
    uy += [f"bölüm haritası {yo['harita']}/{yo['bolum']}"] * (yo["harita"] < yo["bolum"] * 0.8) \
        + [f"bölüm toparlaması {yo['toparlama']}/{yo['bolum']}"] * (yo["toparlama"] < yo["bolum"] * 0.8) \
        + [f"yan etki/kontrendikasyonda neden bağı {yo['mekanizma_bag']:.0%} < %50"] * (yo["mekanizma_bag"] < 0.5)
    sayf_i = {int(a): b_ for a, b_ in sayf.items()}
    ks = rapor["kapsam_satir"] = _kapsam_satir(sayf_i, d, atla)
    rapor["atla_buyuk"] = [{"s": int(s_), "kelime": len(sayf_i[int(s_)].split()), "neden": n_} for s_, n_ in atla.items()
                           if int(s_) in sayf_i and len(sayf_i[int(s_)].split()) > 40]
    if ks or rapor["atla_buyuk"]:   # HATA değil: kök eşleşmesi kesin kanıt değil; karar denetçide ve denetim KALIR'la bağlayıcı
        print(f"[kapsam_satir] UYARI: {len(ks)} kaynak satırı kendi sayfasında doğrulanamadı, {len(rapor['atla_buyuk'])} dolu sayfa atlandı — "
              f"denetçi her birine karar yazar (denetim_girdi.md A/B)")
    kal = _kalip(C)
    uy += [f"kalıp açılış {', '.join(kal)} (cümleyi konunun adıyla aç)"] * bool(kal)
    if etiket(k) and at < ATESMAN_HEDEF:
        uy.append(f"Ateşman {at:.1f} < hedef {ATESMAN_HEDEF:.0f} (ayrıntıyı atma; uzun cümleyi böl, terimi gündelik sözle aç)")
    if uy:
        print(f"[akis] UYARI (§3.11–3.12, HATA değil): {'; '.join(uy)}")
    # uyarılar rapora da yazılır: yazar/denetçi ajan konsol çıktısını değil bu dosyayı okur (H827)
    rapor["uyari"] = uy
    rapor["cikmis_anlatilmayan"] = eks if kml is not None else []
    rapor["metin"] = _metin_sha(d)
    (K / "kapi_rapor.json").write_text(json.dumps(rapor, ensure_ascii=False, indent=1), encoding="utf-8")
    _onarim_yaz(k, C, hata, onar)
    _denetim_girdi(k, d, rapor)
    print(f"KLİNİK KAPI {k}: {len(hata)} HATA · {w} kelime ≈ {w // 120} dk · Ateşman {at:.1f} · vaka {len(vaka)}")
    return 1 if hata else 0


ONARIM_IS = {
    "okunus": "cümleyi ikiye böl (her biri ≤ 22 kelime); bilgi atma",
    "tekrar": "bilgi derste daha önce söylendi: cümleyi sil ya da yeni bilgi taşıyan tek cümleye indir",
    "uslup": "slayt/PDF/kaynak anma; bilgiyi doğrudan anlat",
    "cikmis_uslup": "soru/şık/banka dili yasak; yoklanan bilgiyi öğret",
    "ic_not": "iç durum cümlesi (doğrulanmadı/kaynakta yok/girdide): sil",
    "cikmis_tekrar": "aynı bilgi önceki çıkmış paragrafında var: sil ya da tek cümlelik göndermeye indir",
    "dogrula": "satırdaki cümle bozuk bölünüyor: noktalama/kısaltmayı düzelt",
    "metin_denetle": "iletideki sorunu gider (simgeyi yazıyla yaz; paragrafı 'Bu/Burada' ile değil konunun adıyla aç)",
}


def _onarim_yaz(k: str, C: list[dict], hata: list[str], onar: dict[str, list[str]]) -> None:
    """H832: kapı HATA'larını yazar dosyası + satır numarasıyla tek kısa brife (`onarim.md`) döker. Onarım ajanı parçaları ve
    `konusma_metni.md`'yi OKUMAZ; yalnız bu dosyayı okur, satırı Edit ile değiştirir. 0 HATA'da dosya silinir."""
    K = kd(k)
    f = K / "onarim.md"
    if not hata:
        f.unlink(missing_ok=True)
        return
    yer = json.loads((K / "konusma_kaynak.json").read_text(encoding="utf-8")) if (K / "konusma_kaynak.json").exists() else {}
    ses = {c["id"]: c["ses"] for c in C}
    kimlik = re.compile(re.escape(taban(k)) + r"-c\d+")
    is_: dict[tuple, list[str]] = collections.defaultdict(list)   # (parça, satır) → ["[etiket] iş · cümle"]
    genel: list[str] = []

    def ekle(et: str, cid: str, ileti: str = "") -> bool:
        if cid not in yer:
            return False
        s = ONARIM_IS.get(et, "") or ileti
        x = f"[{et}] {s}" + (f" — {ileti}" if ileti and ileti != s and et in ("dogrula", "metin_denetle", "cikmis_tekrar") else "")
        c = f'cümle: "{ses.get(cid, "")}"'
        L_ = is_[tuple(yer[cid])]
        if c in L_:   # aynı cümlenin ikinci hatası: etiket cümlenin üstüne eklenir, cümle yinelenmez
            L_.insert(L_.index(c), x) if x not in L_ else None
        else:
            L_ += [x, c]
        return True

    for et, ids in onar.items():
        for cid in ids:
            ekle(et, cid)
    for h in hata:
        m = re.match(r"\[(\w+)\]\s*(.*)", h)
        et, ileti = (m.group(1), m.group(2)) if m else ("?", h)
        if et in onar or re.fullmatch(r"\d+ HATA, \d+ uyarı", ileti.strip()):
            continue
        ids = kimlik.findall(h)
        if not ids:   # anlatım kapısı cümleyi kimliksiz, metniyle verir
            for aday in re.findall(r'"([^"]{15,})"', ileti) + [ileti.rsplit(": ", 1)[-1]]:
                a = aday.strip()[:40]
                ids = [i for i, t in ses.items() if len(a) >= 15 and a in t][:1]
                if ids:
                    break
        if et == "cikmis_tekrar" and len(ids) > 1:
            ids = ids[1:]   # ilk anlatım kalır, sonraki düzelir
        if not ids or not any([ekle(et, i, ileti[:200]) for i in ids]):
            genel.append(h)
    L = [f"# Onarım brifi — {k}: {len(hata)} HATA",
         "Kurgu vaka ekleme. Ders genelinde uygula: " + _ders_baglami(K),
         "Yalnız bu dosyayı oku. Her maddede verilen satırı o dosyada Edit ile değiştir; başka satıra dokunma, parçayı baştan",
         "okuma/yazma. `satır:` yazar dosyasındaki ham metindir (Edit'in eski metni); `cümle:` o satırdaki hatalı cümlenin okunuşudur.",
         "Kaynak dışı bilgi ekleme. Bitince son mesajın: düzelttiğin madde sayısı + düzeltemediğin madde ve nedeni.", ""]
    for i in sorted({p for p, _ in is_}):
        ad = f"parca_{i:02d}.md"
        sat = (K / ad).read_text(encoding="utf-8").splitlines()
        L.append(f"## {K / ad}")
        for (p, ln) in sorted(x for x in is_ if x[0] == i):
            L.append(f"- satır {ln}: {sat[ln - 1].strip() if ln <= len(sat) else '?'}")
            L += ["  " + x for x in is_[(p, ln)]]
        L.append("")
    if genel:
        L += ["## Satıra bağlanamayan (ders düzeyi) hatalar — karşılığı `docs/DIS_AJAN_SESLI_DERS.md` §5"] + [f"- {h}" for h in genel]
    f.write_text("\n".join(L) + "\n", encoding="utf-8")
    print(f"onarım brifi: {f}  ({len(is_)} satır, {len(genel)} ders düzeyi)")


def _denetim_dosyasi(k: str) -> Path:
    return kd(k) / (f"denetim_{etiket(k)}.json" if etiket(k) else "denetim.json")


def _kapsam_kontrol(j, adet):
    karar = j.get("kapsam", [])
    if isinstance(karar, str):
        kod = "".join(karar.split()).replace("I", "İ")
        if len(kod) != adet or set(kod) - set("VBKİTE"):
            return [f"Kapsam için A sırasıyla {adet} karar gerekli (V/B/K/İ/T/E)."]
        eksik = "E" in kod
    elif isinstance(karar, list):  # daha önce denetlenmiş dersler
        if len(karar) < adet or any(not isinstance(x, dict) or not x.get("durum") for x in karar):
            return [f"Kapsam kararları eksik ({adet} aday)."]
        eksik = any(x["durum"] == "eksik" for x in karar)
    else:
        return ["Kapsam karar biçimi geçersiz."]
    if j.get("karar") == "GEÇER" and eksik:
        return ["Kapsamda eksik varken GEÇER denemez."]
    return []


def _denetim_oku(k: str) -> tuple[dict, list[str]]:
    """(denetim, eksikler). Geçerli denetim: şema tam, `metin` şu anki konuşma metninin sürümü, her kapsam adayına karar verilmiş."""
    K, dn = kd(k), _denetim_dosyasi(k)
    if not dn.exists():
        return {}, [f"{dn.name} yok (K5: yazarı olmayan denetçi, girdisi klinik/denetim_girdi.md)"]
    try:
        j = json.loads(dn.read_text(encoding="utf-8"))
    except Exception as e:
        return {}, [f"{dn.name} JSON değil: {e}"]
    sha = _metin_sha(json.loads((K / "konusma_v2.json").read_text(encoding="utf-8")))
    r = json.loads((K / "kapi_rapor.json").read_text(encoding="utf-8")) if (K / "kapi_rapor.json").exists() else {}
    eks = []
    if j.get("karar") not in ("GEÇER", "KALIR"):
        eks.append(f'{dn.name}: "karar" GEÇER ya da KALIR olmalı')
    if j.get("metin") != sha:
        eks.append(f'{dn.name} başka metin sürümü için yazılmış ("metin": {j.get("metin")!r}, şimdiki {sha}) — son düzeltmeden sonra denetim yinelenir')
    if not isinstance(j.get("bulgular"), list) or (j.get("karar") == "KALIR" and not j.get("bulgular")):
        eks.append(f'{dn.name}: "bulgular" listesi yok ya da KALIR kararı bulgusuz')
    eks.extend(_kapsam_kontrol(j, len(r.get("kapsam_satir") or [])))
    return j, eks


def denetim(k: str) -> int:
    """K5 sonrası: denetimi doğrular. KALIR ise bulguları yazar dosyası + satırıyla `onarim.md`'ye döker (onarım ajanının tek girdisi);
    ana oturum denetim dosyasını ve metni okumaz."""
    K = kd(k)
    j, eks = _denetim_oku(k)
    if eks:
        print("DENETİM GEÇERSİZ:\n  - " + "\n  - ".join(eks))
        return 1
    B = j["bulgular"]
    if j["karar"] == "GEÇER":
        print(f"DENETİM {k}: GEÇER · metin {j['metin']} · not {len(B)}")
        return 0
    yer = json.loads((K / "konusma_kaynak.json").read_text(encoding="utf-8")) if (K / "konusma_kaynak.json").exists() else {}
    L = [f"# Onarım brifi (denetim) — {k}: {len(B)} bulgu",
         "Yalnız bu dosyayı oku (+ bulguda adı geçen kaynak sayfası için `kaynak.md`'nin o sayfası). Verilen satırı o dosyada Edit ile düzelt;",
         "`kapsam` bulgusunda eksik bilgiyi kaynaktaki sözcükleriyle ilgili sayfanın paragrafına EKLE. Başka satıra dokunma, kaynak dışı bilgi ekleme.",
         "Bitince son mesajın: düzelttiğin bulgu sayısı + düzeltemediğin bulgu ve nedeni.", ""]
    for x in B:
        m = re.search(r"c\d+", str(x.get("kimlik", "")))
        cid = f"{taban(k)}-{m.group(0)}" if m else ""
        if cid in yer:
            i, ln = yer[cid]
            sat = (K / f"parca_{i:02d}.md").read_text(encoding="utf-8").splitlines()
            L.append(f"- {K}/parca_{i:02d}.md satır {ln}: {sat[ln - 1].strip() if ln <= len(sat) else '?'}")
        else:
            L.append(f"- (satıra bağlanamadı: {x.get('kimlik')}) ilgili sayfanın paragrafını parça dosyasında `## S: <sayfa>` başlığıyla bul")
        L.append(f"  [{x.get('katman', 'denetim')}] {x.get('sorun', '')} → {x.get('oneri', '')}" + (f" · kaynak: {x['kaynak']}" if x.get("kaynak") else ""))
    (K / "onarim.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print(f"DENETİM {k}: KALIR · {len(B)} bulgu → onarım brifi: {K}/onarim.md  (sonra birlestir → kapi → denetçi yeniden)")
    return 1


def _yayin_on_kosul(k: str, anahtar: str) -> None:
    """Kapı 0 HATA + yazarı olmayan denetçi GEÇER, ikisi de BU metin sürümü için (H827 yalnız dış ajanda zorluyordu; Codex/Claude
    sürümünde hiçbir denetim yoktu). Dış ajanda ayrıca model kaydı (kural 24)."""
    K, eksik = kd(k), []
    sha = _metin_sha(json.loads((K / "konusma_v2.json").read_text(encoding="utf-8")))
    r = json.loads((K / "kapi_rapor.json").read_text(encoding="utf-8")) if (K / "kapi_rapor.json").exists() else {}
    if r.get("hata") != 0 or r.get("metin") != sha:
        eksik.append("kapı 0 HATA değil ya da metinden eski (klinik.py kapi)")
    j, eks = _denetim_oku(k)
    eksik += eks
    if not eks and j.get("karar") != "GEÇER":
        eksik.append(f"{_denetim_dosyasi(k).name} karar=KALIR (klinik.py denetim → onarım → kapı → denetçi)")
    if etiket(k):
        aj = K / "ajan.json"
        if not aj.exists() or not (json.loads(aj.read_text(encoding="utf-8")).get("model") or "").strip():
            eksik.append('ajan.json yok/boş ({"ajan": "<etiket>", "model": "<tam model adı>", "tarih": "YYYY-AA-GG"})')
    if not eksik:
        return
    ileti = f"{k}: yayın ön koşulu eksik →\n  - " + "\n  - ".join(eksik)
    # bu kuraldan önce yayımlanmış Codex/Claude dersi (denetim dosyası tutulmuyordu) yeniden yayımlanabilir; yeni ders ve dış ajan durur
    if SURUM not in {"astra", "astra-v2", "astra-v3"} and not etiket(k) and not _denetim_dosyasi(k).exists() and (MEDS / "data/sesli_anlatim/cumle_zaman" / f"{anahtar}.json").exists():
        print("UYARI (ders bu kuraldan önce yayında; durdurulmadı) " + ileti, file=sys.stderr)
        return
    sys.exit(ileti)


def istem(k: str, n: int | None) -> None:
    """Yazar talimatı + parça girdisi tek dosyada: araçsız modele (ChatGPT) yapıştırılır ya da Codex'e tek yol olarak verilir."""
    K = kd(k)
    plan = json.loads((K / "plan.json").read_text(encoding="utf-8"))
    yazar = (MEDS / "docs/KLINIK_YAZAR.md").read_text(encoding="utf-8")
    for i in ([n] if n else range(1, len(plan["parcalar"]) + 1)):
        g = (K / f"parca_{i:02d}.girdi.md").read_text(encoding="utf-8")
        png = re.findall(r"(\S+\.png)", g)
        L = [f"# GÖREV: {plan['baslik']} — parça {i}/{len(plan['parcalar'])} sesli ders metnini yaz",
             "Yalnız talimata ve parça girdisine dayan.",
             f"Çıktın YALNIZ `parca_{i:02d}.md` içeriğidir (talimattaki biçim); açıklama, özet, kod çiti, soru ekleme.",
             (f"Bu parçada {len(png)} görsel var. Dosya okuyamıyorsan sana yüklenmiş olmalı; yüklenmemişse görseli tahmin etme, "
              f"yalnız 'Görsel içerik' satırlarını kullan ve son satıra `EKSİK GÖRSEL: <sayfa no>` yaz: " + ", ".join(Path(x).name for x in png)) if png else "",
             "", "=" * 20 + " (1) YAZAR TALİMATI " + "=" * 20, yazar,
             "=" * 20 + " (2) PARÇA GİRDİSİ " + "=" * 20, g]
        (K / f"parca_{i:02d}.istem.md").write_text("\n".join(x for x in L if x is not None), encoding="utf-8")
        print(f"{K}/parca_{i:02d}.istem.md  ({len(' '.join(L).split())} kelime, görsel {len(png)})")


def yayinla(k: str, yerel: bool) -> None:
    v1 = tam_anahtar(k)
    _yayin_on_kosul(k, yayin_anahtari(k, v1))
    if v1.get("dosya"):   # meta.json (V1'siz ders)
        h, f = {"deckId": v1["deckId"]}, v1["dosya"]
    else:
        h = json.loads((MEDS / f"data/sesli_anlatim/hizalama/{v1['key']}.json").read_text(encoding="utf-8"))
        f = h["dosyalar"][0]
    e = etiket(k)
    kom = [sys.executable, str(MEDS / "scripts/uretim/ogrenci_drive/sesli_yayinla.py"), "--key", yayin_anahtari(k, v1), "--no", str(v1["no"]),
           "--baslik", v1["baslik"] + (f" · Klinik mod [{e} taslağı]" if e else " · ASTRA v3" if SURUM == "astra-v3" else " · ASTRA v2" if SURUM == "astra-v2" else " · ASTRA" if SURUM == "astra" else " · Deneysel" if SURUM == "deney" else " · Klinik mod"), "--v2", str(kd(k)), "--deck", h["deckId"], "--pdf-yol", f["path"],
           "--pdf-ad", f["name"], "--sayfa", str(f["pages"])]
    if f.get("fileId"):
        kom += ["--file-id", f["fileId"]]
    if e:
        kom += ["--ajan", e]
    if yerel:
        kom += ["--api", "http://127.0.0.1:3000", "--yerel"]
    sys.exit(subprocess.run(kom, cwd=MEDS).returncode)


def birlestir_kapi(k: str) -> int:
    """K2–K3 tek çağrı. Ayrıntılar yerel günlükte, hata kodu aynen döner."""
    from contextlib import redirect_stdout
    gunluk = kd(k) / "birlesim_kapi.log"
    with gunluk.open("w", encoding="utf-8") as f, redirect_stdout(f):
        birlestir(k)
        sonuc = kapi(k)
    satirlar = gunluk.read_text(encoding="utf-8").splitlines()
    if sonuc:
        print(f"Onarım için {kd(k) / 'onarim.md'} · ayrıntı {gunluk}")
    print((satirlar or [f"Çıkış {sonuc}"])[-1][:240])
    print(f"Uyarı satırı {sum('UYARI' in x for x in satirlar)} · {gunluk}")
    return sonuc


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("komut", choices=["hazirla", "birlestir_kapi", "birlestir", "kapi", "denetim", "yayinla", "istem"])
    ap.add_argument("ders", help="k3-05 ya da dış ajan sürümü k3-05-ag-<etiket>")
    ap.add_argument("parca", nargs="?", type=int, help="istem: yalnız bu parça")
    ap.add_argument("--yerel", action="store_true")
    a = ap.parse_args()
    if a.komut == "hazirla":
        hazirla(a.ders)
    elif a.komut == "birlestir_kapi":
        sys.exit(birlestir_kapi(a.ders))
    elif a.komut == "birlestir":
        birlestir(a.ders)
    elif a.komut == "kapi":
        sys.exit(kapi(a.ders))
    elif a.komut == "denetim":
        sys.exit(denetim(a.ders))
    elif a.komut == "istem":
        istem(a.ders, a.parca)
    else:
        yayinla(a.ders, a.yerel)


if __name__ == "__main__":
    main()
