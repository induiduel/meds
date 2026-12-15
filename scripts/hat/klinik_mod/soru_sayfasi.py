"""Modern PDF'de tam çıkmış ve çözüm sırası. Sesli metni değiştirmez."""
from html import escape
import re
import unicodedata


def kayit(q):
    sec = q.get("options") or []
    dogru = [i for i,o in enumerate(sec) if o.get("isCorrect")]
    metinler = [(o.get("text") or "").strip() for o in sec]
    if not dogru:
        cevap = q.get("correctAnswer")
        dogru = [i for i,m in enumerate(metinler) if m == cevap]
        if not dogru and isinstance(cevap,str) and re.fullmatch("[A-Z]",cevap):
            dogru = [ord(cevap)-65]
    harf = chr(65+dogru[0]) if len(dogru)==1 and 0<=dogru[0]<len(sec) else ""
    return dict(kok=(q.get("stem") or "").strip(), sec=metinler, harf=harf)


def secim(v2, havuz):
    if "sorular" not in havuz:  # eski hazırlıklar
        return []
    banka = havuz["sorular"]
    temsil = havuz.get("temsil",{})
    sonuc, gorulen, sorulmus = [], set(), {}
    for p, par in enumerate((p for b in v2["bolumler"] for p in b["paragraflar"]),1):
        for c in par["cumleler"]:
            for kimlik in c.get("cikmis") or []:
                kimlik = temsil.get(kimlik,kimlik)
                if kimlik in gorulen:
                    continue
                gorulen.add(kimlik)
                q = banka.get(kimlik)
                if not q or not q["kok"] or not q["harf"] or len(q["sec"])<2 or not all(q["sec"]):
                    raise ValueError(f"Çıkmış {kimlik}: eksik kök, seçenek veya belirsiz anahtar. Kaynağı doğrula.")
                # Farklı yılların aynı sorusu, şık sırası değişse de yalnız bir kez.
                norm = lambda x: " ".join(unicodedata.normalize("NFC",x).casefold().split())
                iz = norm(q["kok"]), tuple(sorted(map(norm,q["sec"])))
                yanit = norm(q["sec"][ord(q["harf"])-65])
                if iz in sorulmus:
                    if sorulmus[iz] != yanit:
                        raise ValueError(f"Çıkmış {kimlik}: aynı soru için çelişkili anahtar")
                    continue
                sorulmus[iz] = yanit
                sonuc.append(dict(q,p=p,no=len(sonuc)+1))
    return sonuc


def satirlar(q):
    return [f"Soru {q['no']}",q["kok"]]+[f"{chr(65+i)}) {t}" for i,t in enumerate(q["sec"])]


_KALIN = re.compile(r"\*\*([^*\n]+?)\*\*")


def _baski(t):
    return _KALIN.sub(r"<strong>\1</strong>", escape(t))


def ac(html, sorular):
    def ekle(m):
        n = int(m[1])
        if not 1 <= n <= len(sorular):
            raise ValueError(f"Tanımsız çıkmış {n}")
        baslik,kok,*sec = map(_baski,satirlar(sorular[n-1]))
        return (f'<section class="sayfa sinav" data-soru="{n}"><h1>{baslik}</h1><p>{kok}</p>'
                + ''.join(f'<div>{s}</div>' for s in sec)+'</section>')
    return re.sub(r'<soru no="(\d+)"\s*/>',ekle,html)


def sade(t):
    return "".join(unicodedata.normalize("NFC",t).split())


def kontrol(sorular, sayfalar, kartlar):
    """Sadece tam eşleşen soru sayfasını ses eşlemesinden ayır."""
    soru, hata, son = set(), [], 0
    metin = [sade(t) for t in sayfalar]
    for q in sorular:
        n,p = q["no"],q["p"]
        tam = sade(" ".join(_KALIN.sub(r"\1", t) for t in satirlar(q)))
        yer = [i+1 for i,t in enumerate(metin) if t==tam]
        if len(yer)!=1 or yer[0]<=son or yer[0]>=len(metin):
            hata.append(f"[soru] {n}: kök ve tüm seçenekler sırayla tek sayfada, ardından çözüm gerekli")
            continue
        s = son = yer[0]
        soru.add(s)
        t = metin[s]
        if not re.search(fr"Çözüm{n}İpucu.+Eleme.+Yanıt{q['harf']}[):.]",t):
            hata.append(f"[çözüm] {n}: hemen sonraki sayfada başlık, ipucu, eleme ve anahtarla uyumlu yanıt gerekli")
        if not any(k[0]==s+1 and k[1].split('.')[0]==str(p) for k in kartlar):
            hata.append(f"[çözüm] {n}: s{s+1} çözümünü {p}. anlatım paragrafına bağla")
    return soru,hata


def hedef(taban):
    return (max(1,(taban*115+99)//100),max(1,(taban*120+99)//100),max(1,(taban*190+99)//100))
