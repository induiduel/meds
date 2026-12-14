"""ASTRA v2 kısa sayfa ve iz etiketleri. İçerik ve sıralama yazardan gelir."""
import re

TURLER = ("akis","tablo","olgu","cozum","spot","tuzak","ezber","grafik","resim","metin","madde")
SAYFA = re.compile(r'<v2 ([a-z]+) ad="([^"<>]+)">(.*?)</v2>',re.S)
BLOK = re.compile(r'<par (\d+(?:\.\d+(?:-\d+)?)?)(?: ([a-z]+))?(?: ad="([^"<>]+)")?>(.*?)</par>',re.S)


def sayfalar(html):
    def sayfa(m):
        tur,ad,ic = m.groups()
        if tur not in TURLER:
            raise ValueError(f"Geçersiz ASTRA v2 türü: {tur}")

        def blok(b):
            iz,stil,baslik,metin = b.groups()
            if stil and stil not in (*TURLER,"bilgi","risk","verilmez","karar","ipucu"):
                raise ValueError(f"Geçersiz bileşen: {stil}")
            ek = ' data-bilgi' if stil=="bilgi" else (f' class="{stil}"' if stil else "")
            bas = f"<h2>{baslik}</h2>" if baslik else ""
            return f'<article data-iz="{iz}"{ek}>{bas}{metin}</article>'

        ic = BLOK.sub(blok,ic)
        if not ic.strip() or re.search(r'</?v2\b|</?par\b',ic):
            raise ValueError("Boş veya hatalı ASTRA v2 sayfası")
        return (f'<section class="sayfa v2 v2-{tur}"><header><h1>{ad}</h1></header>'
                f'<main>{ic}</main></section>')

    sonuc = SAYFA.sub(sayfa,html)
    if re.search(r'</?v2\b|</?par\b',sonuc):
        raise ValueError("ASTRA v2 sayfa veya paragraf etiketi hatalı")
    return sonuc


def ayir(ek):
    """Başlıktaki isteğe bağlı öğretim ipucu konuşmaya ve soru kimliğine girmez."""
    tur, ayirac, fikir = ek.partition("|")
    if not ayirac or tur.startswith("atla"):
        return ek, ""
    secim = [s.strip() for s in fikir.split("+")]
    if any(s not in TURLER for s in secim):
        raise ValueError(f"Geçersiz öğretim ipucu: {fikir}")
    return tur.strip(), "+".join(dict.fromkeys(secim))
