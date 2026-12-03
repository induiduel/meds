# Psikiyatri Blok Özet — yazar talimatı (Kurul 2, sınav öncesi)

Amaç: 16 psikiyatri dersinin tamamını tek bir **sınav odaklı özet slayt destesi + sesli anlatım** olarak yazmak.
Öğrenci yalnız bunu çalışıp **tüm psikiyatri çıkmış sorularını çözebilmeli**; ama metin KESİNLİKLE özet: dolgu, tarihçe
ayrıntısı, sınava girmeyecek ayrıntı yok. Slaytlar PDF olarak basılır, anlatım EMA sesiyle olduğu gibi okunur ve okunan
cümlenin karşılığı olan slayt maddesi PDF'te işaretlenir (metin takibi).

## Kaynaklar (yalnız bunlar; kaynak dışı bilgi, kendi literatür bilgin, uydurma sayı YASAK)
Ders `<k>` için (kök /home/indu/medsor/meds):
- `src/data/ders_ozet/k2/<k>.json` — **BİRİNCİL**: kapıdan ve denetçiden geçmiş ders özeti. `bolumler[].maddeler[]` (tur: spot/ayirici/klinik,
  `cikmis` = o maddenin karşıladığı çıkmış kimlikleri), `akilda[]`, `cikmis[]` (kimlik, kök, cevap, yıl). Her `cikmis[]` kaydı senin kapsamında.
- `src/data/hoca_vurgu/<k>.json` (varsa) — hocanın derste sesli vurguladığı yerler ("sınavda sorarım", "önemli").
- `src/data/ders_analizi/<k>.json` — çıkmış analizi (açıklama, tuzak).
- `data/ogrenci_onem/analiz/<k>.json` (varsa) — geçmiş yıl öğrenci önem notları (A/B); yalnız özette karşılığı olanı kullan.
- Şüphede slayt metni: `/home/indu/medsor/meds_temp/ogrenci_ders/<k>/sayfalar.json` (sayfa → metin).
Büyük JSON'ları python ile süzerek oku; tamamını ekrana dökme.

## Önceliklendirme
1. Her çıkmış sorunun sınadığı bilgi (doğru cevap + kökün kavramı + karıştırılan çeldiricinin doğru yeri). ZORUNLU.
2. Hoca vurgusu ve öğrenci A önem birimleri, `spot`/`ayirici` maddeler, `akilda` listesi.
3. Tanı ölçütü, süre ölçütleri (ör. en az iki hafta), sınıflama, ilk seçenek tedavi/ilaç ve yan etkisi, en sık/en önemli, ayırıcı tanı çiftleri.
4. Geri kalan: ya hiç yok ya bir cümle. Tarihçe, epidemiyolojik ayrıntı, uzun tanımlar elenir (çıkmışta sorulmadıysa).

## Çıktı: `/home/indu/medsor/meds_temp/psik_ozet/parca/<k>.json`
```json
{
  "ders": "k2-11",
  "baslik": "Psikiyatrik Semiyoloji",
  "slaytlar": [
    {
      "baslik": "Bilinç ve yönelim",
      "maddeler": [
        "**Yönelim bozukluğu** → çoğunlukla organik neden (deliryum)",
        "Sıra: önce zaman, sonra yer, en son kişi yönelimi bozulur"
      ],
      "anlatim": [
        {"t": "Yönelim bozukluğu çoğunlukla organik bir nedeni, özellikle deliryumu düşündürür.", "m": [0]},
        {"t": "Burası çıkmışta soruldu: yönelim önce zamana, sonra yere, en son kişiye göre bozulur.", "m": [1]}
      ],
      "kaynak_s": [12, 13],
      "cikmis": ["past-q-…"]
    }
  ],
  "karsilanan_cikmis": ["…tüm kapsanan çıkmış kimlikleri…"],
  "atlanan_cikmis": {"kimlik": "gerekçe (ör. anahtar slaytla çelişiyor)"}
}
```
- **Slayt** (PDF sayfası): ders başına 3–8 slayt; `baslik` ≤ 60 karakter; `maddeler` 2–7, her biri ≤ 120 karakter, telgraf üslubu
  (ekranda görünür: rakam, %, →, ≥, kısaltma serbest; kalın için `**…**`, başka markdown yok). Karşılaştırma/tablo gerekiyorsa
  her satırı bir madde yap ("Tip I: … | Tip II: …" biçiminde `|` serbest).
- **anlatim**: slayt başına 2–9 cümle; `m` = bu cümlenin anlattığı madde indeksleri (0 tabanlı, en az bir). Her madde en az bir cümleyle anlatılmalı.
  Cümleler slayt maddeleri sırasıyla ilerler.
- Ders başına toplam anlatım **300–650 kelime** (büyük dersler üst sınıra yakın). Sesli özetin tamamı ~60–70 dk olacak.
- `kaynak_s`: bilginin geçtiği orijinal slayt sayfaları (ders_ozet maddelerinin `s` alanından).

## Seslendirme kuralları (anlatim.t — harfi harfine okunur)
- Sayılar YAZIYLA ("iki hafta", "yüzde on beş", "altı ay"). Rakam, %, /, +, →, ≥, ±, parantez, tırnak, noktalı virgül, yıldız YOK.
  Rakam yalnız standart adların içinde serbest: DSM-5, 5-HT2A, D2, SSRI, MAO-B, CYP2D6 gibi.
- İlk geçişte kısaltmanın açılımı: "seçici serotonin geri alım inhibitörleri, yani SSRI".
- Her cümle `.` `?` `!` ile biter; cümle içinde "vs.", "örn.", "Dr." YOK; üç nokta yok; 6–32 kelime.
- Sıcak, hızlı hoca üslubu; selam, kapanış, "bu derste", "şimdi şuna bakalım" geçişleri YOK. Her cümle bilgi taşır, tekrar yok.
- Çıkmışta sorulan yerde (ders başına 2–5 kez, gerçekten sorulan yerde) cümle "Burası çıkmışta soruldu:" ya da "Çok önemli:" ile başlayabilir.
  Hoca vurgusu kanıtlıysa "Hoca bunu özellikle vurguladı:" en çok ders başına bir kez. Yıl, soru no, şık harfi okunmaz.
- Çeviri mecaz ("imzası", "motoru", "anahtar oyuncu") ve iç etiket ("Akılda tut:", "Kısa formül:") YASAK; iç süreç dili
  ("slaytta", "PDF", "özet dosyası", "havuz", "kaynakta") YASAK.

## Bitirmeden (ZORUNLU)
1. `python3 /home/indu/medsor/meds_temp/psik_ozet/dogrula.py <k>` → 0 HATA (her dosya için).
2. ders_ozet `cikmis[]`deki HER kimliği tek tek kontrol et: doğru cevabın bilgisi anlatımda açıkça var mı; kimliği hem ilgili slaytın
   `cikmis`ine hem `karsilanan_cikmis`e yaz. Atlama yalnız gerekçeyle ve ders başına en çok %10.
3. Her sayı/süre/ilaç adı kaynağa birebir uyuyor mu kontrol et.
Son mesajında yalnız: ders, slayt sayısı, kelime, karşılanan/toplam çıkmış, atlananlar ve nedeni. Başka dosyaya yazma, site verisine dokunma.
