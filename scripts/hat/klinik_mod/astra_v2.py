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


# 17 ve 23 tasarımcı rehberidir. Açılış kodları yalnız ilk paragrafta kullanılabilir.
STITCH = frozenset("00 01 01b 02 03 04 05 05b 06 06b 07 08 09 10 11 12 13 14 15 16 18 19 20 21 22".split())


def ayir(ek):
    """Başlıktaki isteğe bağlı öğretim ipucu konuşmaya ve soru kimliğine girmez."""
    tur, ayirac, fikir = ek.partition("|")
    if not ayirac or tur.startswith("atla"):
        return ek, ""
    secim = [s.strip() for s in fikir.split("+")]
    if {"18","19"}.intersection(secim):
        secim.append("goruntuleme")
    if any(s not in (*TURLER, "goruntuleme", *STITCH) for s in secim):
        raise ValueError(f"Geçersiz öğretim ipucu: {fikir}")
    return tur.strip(), "+".join(dict.fromkeys(secim))


def gecisler(P, oneriler):
    """İlk paragraf açılıştır. Konu değişimleri ve bölüm içindeki planlı geçişler."""
    plan, hata = {}, []
    if len(oneriler) != len(P):
        return {}, ["Eksik gösterim planı. Anlatımı yeniden birleştir."]
    for i, (p, ipucu) in enumerate(zip(P, oneriler)):
        kodlar = set(ipucu.split("+"))
        if kodlar & {"00", "01", "01b"} and (i or {"01","01b"} <= kodlar):
            hata.append(f"p{i+1} kapak ve İçindekiler yalnız açılışta, tek kapakla kullanılır")
        sec = kodlar & {"13", "20", "21"}
        if len(sec)>1 or (sec and (not i or p["tur"]=="cikmis")):
            hata.append(f"p{i+1} yalnız konu geçişinde tek geçiş kodu kullan")
            continue
        if not i or p["tur"]=="cikmis":
            continue
        yeni = i==1 or P[i-1]["bolum"] != p["bolum"]
        if yeni or sec:
            plan[i+1] = (next(iter(sec), "13"), p["bolum"], yeni)
    konular = [no for no,(_,ad,yeni) in plan.items() if yeni and not re.fullmatch("son tekrar|özet",ad,re.I)]
    if len(konular)>1 and not any(plan[n][0] in ("20","21") for n in konular[1:]):
        hata.append("Ana konu değişimlerini 20 veya 21 ile planla. Tüm ders tek tip kısa başlıkla geçilemez.")
    return plan, hata
