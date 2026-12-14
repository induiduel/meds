# Alternatif (modern) ders PDF'i — ajan talimatı (Codex, ChatGPT, Claude… hepsi için aynı)

Kısa kopya; tek kaynak `docs/ALT_PDF.md`. Sesli dersin konuşma metni bitti (kapı 0 HATA + denetim GEÇER). Şimdi o metne ve dersin orijinal
PDF'ine dayanan, öğrencinin sesi dinlerken izleyeceği ve indirip çalışacağı **yeni bir PDF'i sen tasarlayıp üretirsin**.
Düzen, renk, şema, tablo, çizim senin işin; betik PDF çizmez, yalnız denetler ve metin takibini bağlar.

## Okuyacağın şeyler (başka dosya açma)
1. `alt_pdf/girdi_NN.md` — konuşma metni (paragraf no · orijinal sayfa), ★ = sınavda sorulmuş bilgi, referans olacak orijinal görseller.
2. İnsan çiziyorsan `data/alt_pdf_referans/KARAKTER.md` — iki sabit karakter ve çizim dili (+ aynı klasördeki referans görseller).
3. Yalnız doğrulama için seçtiğin orijinal görselin dosyası. Ham orijinal PDF'i baştan sona okuma; bilgi konuşma metnindedir.

## Çıktı
- `alt_pdf/modern.pdf` (tek dosya, tüm ders). Ürettiğin çizimler `alt_pdf/cizim/` altında kalır (yeniden kullanım için).
- HTML/CSS yazdıysan: `python3 scripts/hat/klinik_mod/alt_pdf.py bas <ders> <dosya.html>` PDF'e basar (`@page` boyutunu sen verirsin).
  Kendi aracınla (ör. ChatGPT'nin dosya üretimi) PDF çıkarıyorsan doğrudan `modern.pdf` olarak kaydet/teslim et.
- Sonra `alt_pdf.py kapi <ders>`: çıktıyı tahmin etme, "geçti" deme; raporu (`alt_pdf/kapi_rapor.json`) oku, yalnız yazan hatayı düzelt.
- Kapıdan sonra PDF'i yazarı olmayan denetçi onaylar (`alt_pdf/denetim.json`); sen kendi PDF'ine onay yazmazsın. PDF'i sonradan değiştirirsen kapı ve denetim yinelenir.

## İçerik kuralları (kapı bunları ölçer)
1. **Kaynak dışına çıkma.** PDF'teki her bilgi konuşma metninde ya da orijinal PDF'te vardır. Yeni tıbbi bilgi, sayı, doz, ilaç,
   sınıflama, "ek bilgi kutusu" ekleme. Emin olmadığın şeyi PDF'e değil son mesajına yaz. (`[kaynak]`, `[kaynak_sayi]`)
2. Her paragrafın ana bilgisini çizim, kısa etiket veya karşılaştırmayla koru. Elenen ayrıntıyı geri getirme.
3. **Konuşmanın sözcükleriyle yaz.** Metin takibi, okunan cümleyi PDF'teki satıra SÖZCÜKLE bağlar. Terimi, ilaç/hastalık adını,
   sayıyı konuşma metnindeki yazımıyla kullan (eş anlamlısıyla, çevirisiyle, kendi kısaltmanla değil). Konuşmada yazıyla geçen
   sayıyı rakamla yazabilirsin ("yüzde yirmi" → %20). (`[takip]`)
4. **Konuşma sırasını izle.** Bölümler ve konular seste geçtiği sırayla ilerler; takip ileri geri zıplamasın. Dersin sonuna tek
   sayfalık özet/karşılaştırma koyabilirsin (konuşmadaki "Son tekrar" bölümünün karşılığı).
5. **Yazı gerçek metin olur.** Bilgiyi görselin içine yazma, sayfayı resim olarak yapıştırma. Şema kutularının, tablo
   hücrelerinin, etiketlerin yazısı seçilebilir metin olmalı (HTML metni / SVG `<text>`). (`[metin_katmani]`)
6. **Sınav bilgisi (★) bir kez, yerinde.** ★'lı bilgi anlatıldığı yerde yazılır ve küçük bir "Sınavda soruldu" işaretiyle
   belirtilir; soru, şık, yıl listesi, "soru bankası" anılmaz; aynı bilgi ikinci kez yazılmaz. (`[cikmis]`, `[uslup]`)
7. **"slayt", "PDF'te", "şık", "doğru cevap", "soru kökü" yazma.** Bilgiyi yaz.

## Biçim (öğreten, modern bir ders notu)
- **Tablet yatay.** Sayfa genişliği yükseklikten büyük olmalı. Öneri 4:3, `@page{size:1024px 768px;margin:0}`. Her sayfada bir öğretim sorusu, merkezde yanıtı gösteren bir düzen, sonda kısa çıkarım. Metin sıkışıyorsa sayfayı böl.
- Çizime alan aç. Mekanizmayı adım adım akışla, iki seçeneği yan yana görsel karşılaştırmayla, klinik bulguyu odaklı çizimle göster. İlişkiyi çizimin yanında kısa etiketle açıkla. Renk tek başına anlam taşımasın. Gereksiz kimyasal formül, atom numarası ve istatistik dökümü kullanma.
- Sıcak açık zemin, koyu yazı, sakin turkuaz ve seçici mercan vurgusu kullanabilirsin. Tek tip kart duvarı, süs ikonları, uzun listeler ve metin küçültme yok. İsteğe bağlı temel stil `scripts/hat/klinik_mod/tablet.css`. Sayfa düzenini anlatıma göre kendin tasarla.
- Vakada ipucundan sonra soruyu, ardından gerekçeli cevabı göster.
- **Görsel.** Önce orijinal PDF üzerinden dersi anlat. Anlatım onaylanınca akışı tek geçişte öğretim sorularına ayır. Modern sayfayı boş zeminde kur. Konuşmayı dışa aktarma, slayt yapıştırma. Doğrulanmış bilgileri koru, kavramları yeni bir düzende ilişkilendir.
  Her derste anlaşılması zor ilişkiyi anlatıldığı yerde özgün çizimle açıkla. Her sayfaya görsel gerekmez. Proteinde bağlanma yerini, ilaçta uygulama yolunu veya klinik bulguda ayırt edici görünümü göster. Yalnız öğrenme hedefi için gereken ayrıntıyı çiz. Temsili şekli gerçek yapı gibi sunma.
  Etiketler seçilebilir olsun. Çizimi kaldırınca hangi ilişkinin kaybolduğunu söyleyemiyorsan yeniden tasarla. Son baskıda yönü, bağlantıyı, etiketi ve anlatımla eşleşmeyi kontrol et. İnsan çiziyorsan karakter referansını kullan.
- **Okunurluk.** Gövde yazısı ≥ 10 pt, tablo ≥ 9 pt; telefon ekranında da okunur. sayfa boş ya da taşmış kalmaz.
- **Dil.** Samimi bir doktor/öğretmenin ders notu: sade, doğrudan, robotik olmayan; TDK imlası; ilaç adı Türkçe yazımla.

## Token ve tur
- Girdi dosyalarını bir kez oku; tasarımı tek geçişte kur. Kapı hatasında yalnız raporda yazan yeri düzelt, PDF'i baştan kurma.
- Düzeni denetlemek için sayfaları tek tek açma: `alt_pdf/onizleme.png` tüm sayfaları tek görselde verir.
- Aynı HATA üçüncü kez çıkarsa dur; hatayı ve denediklerini kullanıcıya yaz. Kapıyı, eşiği, raporu elle değiştirme.
