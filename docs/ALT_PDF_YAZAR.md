# Alternatif (modern) ders PDF'i — ajan talimatı (Codex, ChatGPT, Claude… hepsi için aynı)

Kısa kopya; tek kaynak `docs/ALT_PDF.md`. Sesli dersin konuşma metni bitti (kapı 0 HATA + denetim GEÇER). Şimdi o metne ve dersin orijinal
PDF'ine dayanan, öğrencinin sesi dinlerken izleyeceği ve indirip çalışacağı **yeni bir PDF'i sen tasarlayıp üretirsin**.
Düzen, renk, şema, tablo, çizim senin işin; betik PDF çizmez, yalnız denetler ve metin takibini bağlar.

## Okuyacağın şeyler (başka dosya açma)
1. `alt_pdf/girdi_NN.md` — konuşma metni (paragraf no · orijinal sayfa), ★ = sınavda sorulmuş bilgi, referans olacak orijinal görseller.
2. Karakterli sahne için `referans/KARAKTER.md` ve ilgili referans paftası.
3. Yalnız doğrulama için seçtiğin orijinal görselin dosyası. Ham orijinal PDF'i baştan sona okuma; bilgi konuşma metnindedir.

## Çıktı
- `alt_pdf/modern.pdf` (tek dosya, tüm ders). Ürettiğin çizimler `alt_pdf/cizim/` altında kalır (yeniden kullanım için).
- Girdin `girdi_NN.md` ise yalnız `kart_NN.html` yaz. Tam belge yerine `<section class="sayfa">` bloklarını ver. Yerel tablet stili ve parçalar otomatik birleştirilir. `adim.py baski <ders>` son baskıyı ve kapıyı çalıştırır.

## Anlatım sırası ve baskı

- Kaynağın konu sırasını izle. Her bağımsız alt konuya ayrı kart ayır. Gerekirse sayfayı böl. Yukarıdan aşağı, aynı hizada soldan sağa ilerle. Karar gerekçesini sonraki konunun altına taşıma.
- HTML'de anlatımı karşılayan blokta `data-iz="3"` üçüncü paragrafın tamamıdır. Bölmek için `data-iz="3.1-2"` ve `data-iz="3.3-5"` kullan. Her cümleyi tam bir kez kapsa. Sıra numaraları 1'den başlar. İç içe bağ kurma. Etiketi konumlu bir blokta kullan, tablo için dış kapsayıcı seç.
- “En iyi”, “en sık”, “ilk tercih” gibi doğrulanmış ayrımlar için ayrı `<aside class="bilgi" data-iz="3.3" data-bilgi>` kartı hazırla. Üstünlüğü aynı sözcüklerle yaz. Kime, neye göre ve hangi koşulda geçerli olduğunu göster. İstisnayı saklama. ★ yalnız çıkmış kanıtıdır.
- Ders boyunca kadın ve erkek karakteri en az birer kez, konuyla ilgili bir eylemde çiz. `referans/ikili-2.jpeg` ve gerektiğinde 3–4 numaralı paftaları görsel üretimine referans ver. Paftayı sayfaya kopyalama. Karakterli kart üzerinde `data-karakter="kadin"`, `"erkek"` veya `"kadin erkek"` kullan. Kartın içinde açıklamalı SVG (`aria-label`) veya img (`alt`) bulunur. Diğer kartlarda karakter gerekmez.
- Detay öğrenme amacını izlesin. Mekanizmada ilgili yapıyı, etki noktasını, yönü ve sonucu seçilebilir etiketlerle göster. Olguda ilgili bulgu veya kararı eylem, nesne ve yakın planla ilişkilendir. Yalnız kaynağın desteklediği ayrıntıları çiz. Doğruluk ve karakter benzerliğine denetçi karar verir.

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
   belirtilir; özgün kısa soru kullanılabilir. Banka metni, şık, yıl listesi, "soru bankası" anılmaz; aynı bilgi ikinci kez yazılmaz. (`[cikmis]`, `[uslup]`)
7. **"slayt", "PDF'te", "şık", "doğru cevap", "soru kökü" yazma.** Bilgiyi yaz.

## ASTRA tablet düzeni

Yatay 1194 × 834 px, gerekirse 1280 × 800 px. Saf beyaz zemin, 32 px yan pay, 16 px aralık, gölgesiz yüzey. Başlık Outfit 34–44 px, gövde Source Sans 3 20 px, tablo 18 px, sayılar JetBrains Mono 18 px. Üstte konu rozeti, ana soru, branş ve modern sayfa numarası. Altta tek klinik çıkarım. İçerik sığmıyorsa böl. Şema harfleri ve iç kaynak numaraları öğrenciye gösterilmez.

HTML için `alt_pdf/` içinde `<link rel="stylesheet" href="astra-stil/tablet.css">` kullan. Araçsız ortamda stil dosyası yoksa aynı düzeni kendi aracında kur. Her sayfa ayrı `<section class="sayfa">`. Sıra `header` (içinde `.ust`, `h1`), içerik, `footer.sonuc`. `.izgara` çocuklarına `.s3`–`.s9` ile 12 sütunu paylaştır. `.dizi` dikey, `.akis` yatay oklu, `.karsilastir` eşit ikili. `.kart` veya `.serit` ile aşağıdaki anlam sınıfını birleştir. Başlık `h2`, etiket `.etiket`, değer `.sayi`. Gerekmedikçe ek CSS yazma.

**Yerleşim seçimi.** İçeriğe uyanı seç veya birleştir. Kısa açıklama tek başına yeterliyse kart ekleme.
- A · Yolak çizimi ve hedef tablosu. 7/5 veya üstte yolak, altta kısa karşılaştırma.
- B · Tam genişlikte tablo, altında farkı gösteren yatay grafik ve istisna. `.cubuk` için `--pay` aynı ölçeğin yüzdesi. Birim, payda ve gerçek değer görünür. Veri yoksa grafik yok.
- C · Olgu bandı, uygulama yeri görseli, iki seçimin ayrımı ve gerekçeli karar.
- D/E · Sıralı değişimler, organlara göre yan etkiler veya etkileşimde tetikleyici → sonuç → kaynakta varsa izlem.
- F · Etkileşim akışı ve hemen altındaki grafik veya karşılaştırma. Aynı sayıyı iki kez göstermeyi gerekçelendir.
- G/I · Akıcı metin ve kısa kenar notu (7/5) veya tek sütun ara başlıklı anlatım. Uzun paragraf yok.
- H · Olgu, gerekli bulgular, soru, ipucu, karşılaştırma, sonra karar. Cevabı başlıkta verme.
- J/K · Ana görsel için 6/6, tek bulgu için 8/4 veya 9/3. Çizimin yanına neyi ayırt ettirdiğini yaz.

**Bilgi türü ve renk.** Her anlamı yazıyla da belirt. Kobalt `.mekanizma` ve `.olgu`, turkuaz `.ayrim` ve `.bilgi` (“Ne bilmen gerek?”), zümrüt `.karar` ve `.koruma`. Kehribar `.ipucu`, `.dikkat`, `.tuzak`, `.sinav`. Kızıl `.yan-etki`, `.risk` ve yalnız açık kontrendikasyonda `.verilmez`. İzlem gerektiren durumun başlığı “İzlem” olur. Yalnız kaynakta bulunan sonuç, istisna ve koşulu kullan.

**Eşleşme.** Orijinal sayfa → onaylı paragraf → modern içerik. Ana terimler, yön, birim ve koşul aynı kalır. Yan yana panelleri ses sırasına göre diz. Birbirini tamamlayan komşu paragraflar birleşebilir. Olgu ve yanıtı bölme. “Sınavda soruldu” yalnız ★ ile doğrulanmış bilgi yanında bir kez. Kısa özgün soru → belirleyici ipucu → gerekçeli yanıt. Banka kökü, seçenek, yıl ve kimlik kopyalama. Yıldızsız ayrım “İpucu” veya “Tuzak” olabilir.

- **Görsel.** Önce orijinal PDF üzerinden dersi anlat. Anlatım onaylanınca akışı tek geçişte öğretim sorularına ayır. Modern sayfayı boş zeminde kur. Konuşmayı dışa aktarma, slayt yapıştırma. Doğrulanmış bilgileri koru, kavramları yeni bir düzende ilişkilendir.
  Her derste anlaşılması zor ilişkiyi anlatıldığı yerde özgün çizimle açıkla. Her sayfaya görsel gerekmez. Proteinde bağlanma yerini, ilaçta uygulama yolunu veya klinik bulguda ayırt edici görünümü göster. Yalnız öğrenme hedefi için gereken ayrıntıyı çiz. Temsili şekli gerçek yapı gibi sunma.
  Etiketler seçilebilir olsun. Çizimi kaldırınca hangi ilişkinin kaybolduğunu söyleyemiyorsan yeniden tasarla. Son baskıda yönü, bağlantıyı, etiketi ve anlatımla eşleşmeyi kontrol et. İnsan çiziyorsan karakter referansını kullan.
- **Okunurluk.** Gövde yazısı ≥ 10 pt, tablo ≥ 9 pt; telefon ekranında da okunur. Sayfa boş ya da taşmış kalmaz.
- **Dil.** Samimi bir doktor/öğretmenin ders notu: sade, doğrudan, robotik olmayan; TDK imlası; ilaç adı Türkçe yazımla.

## Token ve tur
- Girdi dosyalarını bir kez oku; tasarımı tek geçişte kur. Kapı hatasında yalnız raporda yazan yeri düzelt, PDF'i baştan kurma.
- Düzeni denetlemek için sayfaları tek tek açma: `alt_pdf/onizleme.png` tüm sayfaları tek görselde verir.
- Aynı HATA üçüncü kez çıkarsa dur; hatayı ve denediklerini kullanıcıya yaz. Kapıyı, eşiği, raporu elle değiştirme.
