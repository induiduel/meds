# Alternatif (modern) ders PDF'i — ajan talimatı (yalnız ChatGPT)

`docs/ALT_PDF.md` kısa kopyası. Kapı ve denetimden geçen sesli ders için yeni bir çalışma PDF’i tasarla. Betik yalnız denetim ve takibi bağlar.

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
- Ana konuya kapsamı ve önemini gösteren bir girişle başla. Devam sayfasında önceki sonuçla yeni ayrımı bağla. Karşılaştırmayı kısa tabloyla, süreci açıklamalı akışla göster. Soruyu olguya veya ayırt edici karara sakla.
- Parçalı HTML'de uygun kartları kısa yaz. `<k-spot iz="3.3" ad="Spot">…</k-spot>` örneğinde türler `giris mekanizma karsilastirma spot yasak gebelik hoca vaka akis`. İçerik gerçek HTML, takip sırası aynı. `spot` ve `hoca` otomatik bilgi kartıdır. `gebelik` dikkat, `yasak` yalnız açık kontrendikasyon içindir. İç içe kısa kart kurma. Özgün yerleşim ve karakter için normal HTML kullan. Kısa biçimi yalnız `adim.py baski` ile birleşen parçalarda kullan.
- **Anlatı sırası** Sesin kurduğu durumu aynı sırayla görselleştir. Her sayfada bir ana fikir olsun. Değişimi, dayanağını ve sonucu aynı görsel grupta tut. Devam sayfası önceki sonuca bağlansın. Bağımsız konuya yeni sayfa ve başlık aç. İlişkisiz kartları boşluk doldurmak için birleştirme, aralarına ok koyma.
- **Renk** Tek HTML yaz. Kart ve şemalarda ASTRA sınıflarını ve CSS değişkenlerini kullan. Temaya özel metin, ikinci tasarım veya sabit dekoratif renk üretme. Tıbbi anlam taşıyan renkleri ve özgün görselleri koru.
- **Çıkmış** için girdideki `<soru no="1"/>` etiketini iki section arasında tek başına kullan. Baskı doğrulanmış tam kökü ve bütün seçenekleri tek sayfaya ekler. Cevabı, işareti veya ipucunu gösterme. Hemen sonraki sayfaya sırayla “Çözüm 1”, “İpucu” ve belirleyici bulgu, “Eleme” ve en yakın çeldiricinin neden uymadığı, “Yanıt B)” ve gerekçeyi yaz. Numarayı ve harfi girdiden al. Ses bağı çözümde ilgili paragraftadır. Aynı paragrafta birkaç soru varsa cümle aralıklarını sırayla paylaştır. Bilgi uydurma. Taşmayı kısaltarak geçiştirme. Bu istisna yalnız modern PDF'e aittir.
- **Alt çizgi** Her ★ için sorgulanan doğru bilgiyi koşuluyla birlikte çözümde veya anlatıldığı kartta bir kez `<u data-cikmis="3.2">…</u>` içine al. Girdideki numarayı kullan. ★ uyarı cümlesindeyse önceki cümledeki bilgiyi çiz. Rozeti, tüm paragrafı, soru kökünü ve seçenekleri çizme. Soru çözülmeden yanıtı belli etme.
- **Görsel sayısı** önceki modern sürüme göre yaklaşık %15–20 artsın. Yoğun konularda ihtiyaç varsa %90'a çık. İlk sürümde kaynak görselli sayfa sayısı başlangıç tahminidir. Hedef ders toplamıdır. Aynı resmi, uyarı ikonunu veya süsü sayma. Önemli hastalık, etken, organ, sendrom, ilaç, madde, araç, tedavi, etki, yan etki ve klinik bulguyu ayırt ettiren özelliği çiz. İlişkili örnekleri `.tibbi-paneller` içinde 2–3 sütun, en çok iki sıra halinde grupla. Açık mavi yuvarlak kartta özgün renkli tıbbi illüstrasyon, gerekirse büyütülmüş kesit veya yön oku ve kısa seçilebilir figcaption kullan. Kalabalıkta böl. Görselden yeni tıbbi çıkarım yapma.
- **Spot** için onaylı anlatımdaki açık hoca vurgusunu ve “en önemli”, “en verimli”, “en çok”, “en sık”, “en etkili”, “ilk tercih” ayrımlarını yerinde bir kez öne çıkar. `<aside class="bilgi" data-iz="3.3" data-bilgi>` örneğindeki bağı ilgili cümleye uyarla. Ölçütü, grubu, koşulu ve istisnayı koru. ★ yalnız doğrulanmış çıkmış içindir.
- **Güvenlik** bilgisini ayrı ve belirgin yaz. İlaç, risk grubu, varsa gebelik dönemi ve kullanım kısıtı birlikte görünsün. “Önerilmez” ile “kontrendike”yi ayır. Metni veya takip bağını çoğaltma.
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
   belirtilir; özgün kısa soru kullanılabilir. Tam soru sayfası dışında kök ve seçenekler kopyalanmaz, aynı bilgi ikinci kez yazılmaz. (`[cikmis]`, `[uslup]`)
7. **"slayt", "PDF'te", "şık", "doğru cevap", "soru kökü" yazma.** Bilgiyi yaz.

## ASTRA tablet düzeni

Yatay 1194 × 834 px, gerekirse 1280 × 800 px. Saf beyaz zemin, 32 px yan pay, 16 px aralık, gölgesiz yüzey. Başlık Outfit 34–44 px, gövde Source Sans 3 20 px, tablo 18 px, sayılar JetBrains Mono 18 px. Üstte konu rozeti, açıklayıcı başlık, branş ve modern sayfa numarası. Altta konunun sonucu veya geçişi. İçerik sığmıyorsa böl. Şema harfleri ve iç kaynak numaraları öğrenciye gösterilmez.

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

**Bilgi türü ve renk.** Her anlamı yazıyla da belirt. Kobalt `.mekanizma` ve `.olgu`, turkuaz `.ayrim` ve `.bilgi` (“Spot”), zümrüt `.karar` ve `.koruma`. Kehribar `.ipucu`, `.dikkat`, `.tuzak`, `.sinav`. Kızıl `.yan-etki`, `.risk` ve yalnız açık kontrendikasyonda `.verilmez`. İzlem gerektiren durumun başlığı “İzlem” olur. Yalnız kaynakta bulunan sonuç, istisna ve koşulu kullan.

**Eşleşme.** Komşu paragrafları ses sırasıyla birleştirebilirsin. Olgu ve yanıtı bölme. Yıldızsız ayrım “İpucu” veya “Tuzak” olabilir.

- **Görsel.** Modern sayfayı boş zeminde kur. Konuşmayı dışa aktarma, slayt yapıştırma. Her derste zor bir ilişkiyi yerinde özgün çizimle açıkla. Her sayfaya görsel gerekmez. Temsili şekli gerçek yapı gibi sunma. Çizimi kaldırınca hangi ilişkinin kaybolduğunu söyleyemiyorsan yeniden tasarla. Baskıda yönü, bağlantıyı, etiketi ve anlatımla eşleşmeyi kontrol et.
- **Okunurluk.** Gövde yazısı ≥ 10 pt, tablo ≥ 9 pt; telefon ekranında da okunur. Sayfa boş ya da taşmış kalmaz.
- **Dil.** Samimi bir doktor/öğretmenin ders notu: sade, doğrudan, robotik olmayan; TDK imlası; ilaç adı Türkçe yazımla.

## Token ve tur
- Girdi dosyalarını bir kez oku; tasarımı tek geçişte kur. Kapı hatasında yalnız raporda yazan yeri düzelt, PDF'i baştan kurma.
- Düzeni denetlemek için sayfaları tek tek açma: `alt_pdf/onizleme.png` tüm sayfaları tek görselde verir.
- Aynı HATA üçüncü kez çıkarsa dur; hatayı ve denediklerini kullanıcıya yaz. Kapıyı, eşiği, raporu elle değiştirme.
