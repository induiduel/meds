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


def imza(q):
    def norm(x):
        return " ".join(unicodedata.normalize("NFC",x).casefold().split())
    return (norm(q["kok"]),tuple(sorted(map(norm,q["sec"])))), norm(q["sec"][ord(q["harf"])-65])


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
                iz, yanit = imza(q)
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
    def panel(n):
        if not 1 <= n <= len(sorular):
            raise ValueError(f"Tanımsız çıkmış {n}")
        baslik,kok,*sec = map(_baski,satirlar(sorular[n-1]))
        return f'<h1>{baslik}</h1><p>{kok}</p>' + ''.join(f'<div>{s}</div>' for s in sec)

    def ekle(m):
        no = list(map(int,m[1].split()))
        if no != list(range(no[0],no[0]+len(no))):
            raise ValueError("Toplu çıkmışlar ses sırasıyla ardışık olmalı")
        hedef = ' id="sorular"' if no[0]==1 else ''
        if len(no)==1:
            return f'<section class="sayfa sinav" data-soru="{no[0]}"{hedef}>{panel(no[0])}</section>'
        govde = "".join(f'<article>{panel(n)}</article>' for n in no)
        return f'<section class="sayfa sinav toplu" data-soru="{m[1]}"{hedef}>{govde}</section>'
    return re.sub(r'<soru no="(\d+(?: +\d+)*)"\s*/>',ekle,html)


def sade(t):
    return "".join(unicodedata.normalize("NFC",t).split())


def kontrol(sorular, sayfalar, kartlar):
    """Sadece tam eşleşen soru sayfasını ses eşlemesinden ayır."""
    soru, hata = set(), []
    metin = [sade(t) for t in sayfalar]
    tam = [sade(" ".join(_KALIN.sub(r"\1", t) for t in satirlar(q))) for q in sorular]
    i = 0
    son = 0
    while i < len(sorular):
        yer = [s for s,t in enumerate(metin,1) if t.startswith(tam[i])]
        if len(yer)!=1 or yer[0]<=son:
            hata.append(f"[soru] {i+1}: eksik, tekrarlı veya sırası yanlış")
            break
        s = yer[0]
        kalan = metin[s-1]
        ilk = i
        while i<len(tam) and kalan.startswith(tam[i]):
            kalan = kalan[len(tam[i]):]
            i += 1
        if kalan or s+i-ilk > len(metin):
            hata.append(f"[soru] s{s}: yalnız tam kök ve seçenekler, ardından her soruya bir çözüm gerekli")
            break
        soru.add(s)
        for j, q in enumerate(sorular[ilk:i],1):
            n,p = q["no"],q["p"]
            son = s+j
            t = metin[son-1]
            if not re.search(fr"Çözüm{n}İpucu.+Eleme.+Yanıt{q['harf']}[):.]",t):
                hata.append(f"[çözüm] {n}: s{son} başlık, ipucu, eleme ve anahtarla uyumlu yanıt gerekli")
            baglar = {k[1].split('.')[0] for k in kartlar if k[0]==son}
            if baglar != {str(p)}:
                hata.append(f"[çözüm] {n}: s{son} yalnız paragraf {p} ile eşleşmeli")
    if soru and (son != len(metin) or len(metin)-min(soru)+1 != len(soru)+len(sorular)):
        hata.append("[soru] Soru ve çözümler kesintisiz olarak ders sonunda olmalı")
    return soru,hata


def hedef(taban):
    return (max(1,(taban*115+99)//100),max(1,(taban*120+99)//100),max(1,(taban*190+99)//100))
