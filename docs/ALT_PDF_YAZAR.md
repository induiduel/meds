# Alternatif (modern) ders PDF'i — ajan talimatı (yalnız ChatGPT)

`docs/ALT_PDF.md` kısa kopyası. Kapı ve denetimden geçen sesli ders için yeni bir çalışma PDF’i tasarla. Betik yalnız denetim ve takibi bağlar.

## Okuyacağın şeyler (başka dosya açma)
1. `alt_pdf/girdi_NN.md` — konuşma metni (paragraf no · orijinal sayfa), ★ = sınavda sorulmuş bilgi, referans olacak orijinal görseller.
2. Karakterli sahne için `referans/KARAKTER.md` ve ilgili referans paftası.
3. Yalnız doğrulama için seçtiğin orijinal görselin dosyası. Ham orijinal PDF'i baştan sona okuma; bilgi konuşma metnindedir.

4. Yalnız kendi girdinde listelenen arşiv adaylarının ilgili görsellerini inceleyebilirsin.

## Çıktı
- `alt_pdf/modern.pdf` (tek dosya, tüm ders). Ürettiğin çizimler `alt_pdf/cizim/` altında kalır (yeniden kullanım için).
- Girdin `girdi_NN.md` ise yalnız `kart_NN.html` yaz. Kısa v2 veya `<section class="sayfa">` blokları ver. Yerel tablet stili ve parçalar otomatik birleştirilir. `adim.py baski <ders>` son baskıyı ve kapıyı çalıştırır.

## Anlatım sırası ve baskı

- HTML'de anlatımı karşılayan blokta `data-iz="3"` üçüncü paragrafın tamamıdır. Bölmek için `data-iz="3.1-2"` ve `data-iz="3.3-5"` kullan. Her cümleyi tam bir kez kapsa. Sıra numaraları 1'den başlar. İç içe bağ kurma. Etiketi konumlu bir blokta kullan, tablo için dış kapsayıcı seç.
- Parçalı HTML'de uygun kartları kısa yaz. `<k-spot iz="3.3" ad="Spot">…</k-spot>` örneğinde türler `giris mekanizma karsilastirma spot yasak gebelik hoca vaka akis`. İçerik gerçek HTML, takip sırası aynı. `spot` ve `hoca` otomatik bilgi kartıdır. `gebelik` dikkat, `yasak` yalnız açık kontrendikasyon içindir. İç içe kısa kart kurma. Özgün yerleşim ve karakter için normal HTML kullan. Kısa biçimi yalnız `adim.py baski` ile birleşen parçalarda kullan.
- **Anlatı sırası** Sesin kurduğu durumu aynı sırayla görselleştir. Her sayfada bir ana fikir olsun. Değişimi, dayanağını ve sonucu aynı görsel grupta tut. Devam sayfası önceki sonuca bağlansın. Bağımsız konuya yeni sayfa ve başlık aç. İlişkisiz kartları boşluk doldurmak için birleştirme, aralarına ok koyma.
- **Görsel arşivi** Çizmeden önce girdideki arşiv adaylarını incele. Yalnız anlamı, yönü ve klinik bağlamı bugünkü kaynakla örtüşen görseli verilen yerel yoluyla kullan. Uygun değilse özgün çiz. Her görsel için neyin nasıl değiştiğini tek başına anlatan Türkçe `alt` veya SVG `aria-label` yaz. Aramaya yardımcı terimleri `data-etiket` içinde ver. Yerel `cizim/` altındaki img veya bağımsız, kendi stillerini içeren SVG kullan. Öğretici görseli CSS arka planına koyma. Kişisel veri, slayt ve referans paftasını arşive katma.
- **Renk** Tek HTML yaz. Kart ve şemalarda ASTRA sınıflarını ve CSS değişkenlerini kullan. Temaya özel metin, ikinci tasarım veya sabit dekoratif renk üretme. Tıbbi anlam taşıyan renkleri ve özgün görselleri koru.
- **Çıkmış** için girdideki `<soru no="1"/>` etiketini iki section arasında tek başına kullan. Baskı doğrulanmış tam kökü ve bütün seçenekleri tek sayfaya ekler. Cevabı, işareti veya ipucunu gösterme. Hemen sonraki sayfaya sırayla “Çözüm 1”, “İpucu” ve belirleyici bulgu, “Eleme” ve en yakın çeldiricinin neden uymadığı, “Yanıt B)” ve gerekçeyi yaz. Numarayı ve harfi girdiden al. Ses bağı çözümde ilgili paragraftadır. Aynı paragrafta birkaç soru varsa cümle aralıklarını sırayla paylaştır. Bilgi uydurma. Taşmayı kısaltarak geçiştirme. Bu istisna yalnız modern PDF'e aittir.
- **Alt çizgi** Her ★ için sorgulanan doğru bilgiyi koşuluyla birlikte çözümde veya anlatıldığı kartta bir kez `<u data-cikmis="3.2">…</u>` içine al. Girdideki numarayı kullan. ★ uyarı cümlesindeyse önceki cümledeki bilgiyi çiz. Rozeti, tüm paragrafı, soru kökünü ve seçenekleri çizme. Soru çözülmeden yanıtı belli etme.
- **Görsel sayısı** önceki modern sürüme göre yaklaşık %15–20 artsın. Yoğun konularda ihtiyaç varsa %90'a çık. İlk sürümde kaynak görselli sayfa sayısı başlangıç tahminidir. Hedef ders toplamıdır. Aynı resmi, uyarı ikonunu veya süsü sayma. Önemli hastalık, etken, organ, sendrom, ilaç, madde, araç, tedavi, etki, yan etki ve klinik bulguyu ayırt ettiren özelliği çiz. İlişkili örnekleri `.tibbi-paneller` içinde 2–3 sütun, en çok iki sıra halinde grupla. Paletle uyumlu açık zeminli kartta özgün renkli tıbbi illüstrasyon, gerekirse büyütülmüş kesit veya yön oku ve kısa seçilebilir figcaption kullan. Kalabalıkta böl. Görselden yeni tıbbi çıkarım yapma.
- **Spot** için onaylı anlatımdaki açık hoca vurgusunu ve “en önemli”, “en verimli”, “en çok”, “en sık”, “en etkili”, “ilk tercih” ayrımlarını yerinde bir kez öne çıkar. `<aside class="bilgi" data-iz="3.3" data-bilgi>` örneğindeki bağı ilgili cümleye uyarla. Ölçütü, grubu, koşulu ve istisnayı koru. ★ yalnız doğrulanmış çıkmış içindir.
- **Güvenlik** bilgisini ayrı ve belirgin yaz. İlaç, risk grubu, varsa gebelik dönemi ve kullanım kısıtı birlikte görünsün. “Önerilmez” ile “kontrendike”yi ayır. Metni veya takip bağını çoğaltma.
- Ders boyunca kadın ve erkek karakteri en az birer kez, konuyla ilgili bir eylemde çiz. `referans/ikili-2.jpeg` ve gerektiğinde 3–4 numaralı paftaları görsel üretimine referans ver. Paftayı sayfaya kopyalama. Karakterli kart üzerinde `data-karakter="kadin"`, `"erkek"` veya `"kadin erkek"` kullan. Kartın içinde açıklamalı SVG (`aria-label`) veya img (`alt`) bulunur. Diğer kartlarda karakter gerekmez.

- Sonra `alt_pdf.py kapi <ders>`: çıktıyı tahmin etme, "geçti" deme; raporu (`alt_pdf/kapi_rapor.json`) oku, yalnız yazan hatayı düzelt.
- Kapıdan sonra PDF'i yazarı olmayan denetçi onaylar (`alt_pdf/denetim.json`); sen kendi PDF'ine onay yazmazsın. PDF'i sonradan değiştirirsen kapı ve denetim yinelenir.

## İçerik kuralları (kapı bunları ölçer)
1. **Kaynak dışına çıkma.** PDF'teki her bilgi konuşma metninde ya da orijinal PDF'te vardır. Yeni tıbbi bilgi, sayı, doz, ilaç,
   sınıflama, "ek bilgi kutusu" ekleme. Emin olmadığın şeyi PDF'e değil son mesajına yaz. (`[kaynak]`, `[kaynak_sayi]`)
2. İlk sayfada kapsamı ve önemini açıkla. Her paragrafın ana bilgisini çizim, kısa etiket veya karşılaştırmayla koru. Elenen ayrıntıyı geri getirme.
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

## ASTRA v2 · tek odak veya birleşik sayfa

`⟨akis+resim⟩` ses yazarının niyetidir. İlişkiyi koru. Aynı kararı açıklıyorsa bileşenleri yan yana veya art arda kullan. Ayrı konuları böl. İpucu seçimi serbesttir, ekrana yazma. Sayfa türü ana yerleşimi, par türü yerel vurguyu belirler.

`<v2 metin ad="Başlık"><par 1>Gerekçe</par><par 2.1-3 spot ad="Ayrım">Koşul ve sonuç</par></v2>`

- `akis` basamaklar, `tablo` HTML tablo ve tek sonuç, `olgu` öykü ve karar, `cozum` çıkmışın ardından İpucu → Eleme → Yanıt.
- `spot` kritik bilgi, `tuzak` uyarı ve ayrım, `ezber` son tekrarda kısa soru başlığı ve yanıt, `grafik` üstte ortak ölçek altta iki karşılaştırma, `resim` metin ve özgün şekil, `metin` düz anlatım, `madde` ortak başlıkla liste.
- `par` numarası data-iz ile aynıdır. Tür ve ad isteğe bağlı. `bilgi` data-bilgi üretir. `risk verilmez karar ipucu` da par türleridir. Karakter ve özel yerleşimde normal HTML kullan. Her öğeyi yalnız bir kez bağla. `.cubuk` için `--pay` aynı ölçeğin yüzdesi, birim ve değer görünür. Veri yoksa grafik yok.

Yatay 1194 × 834. `astra-stil/tablet.css` yazı ve paleti sağlar. Sığmazsa böl. Önceki serbest düzen de geçerli. `.izgara` içinde `.s3`–`.s9` ile 12 sütun, `.dizi` dikey, `.akis` yatay oklu, `.karsilastir` eşit ikili kullanılır.

**Eşleşme.** Komşu paragrafları ses sırasıyla birleştirebilirsin. Olgu ve yanıtı bölme. Yıldızsız ayrım “İpucu” veya “Tuzak” olabilir.

- **Görsel.** Modern sayfayı boş zeminde kur. Konuşmayı dışa aktarma, slayt yapıştırma. Her derste zor bir ilişkiyi yerinde özgün çizimle açıkla. Her sayfaya görsel gerekmez. Temsili şekli gerçek yapı gibi sunma. Çizimi kaldırınca hangi ilişkinin kaybolduğunu söyleyemiyorsan yeniden tasarla. Baskıda yönü, bağlantıyı, etiketi ve anlatımla eşleşmeyi kontrol et.
- **Okunurluk.** Gövde yazısı ≥ 10 pt, tablo ≥ 9 pt; telefon ekranında da okunur. Sayfa boş ya da taşmış kalmaz.
- **Dil.** Samimi bir doktor/öğretmenin ders notu: sade, doğrudan, robotik olmayan; TDK imlası; ilaç adı Türkçe yazımla.

## Token ve tur
- Girdi dosyalarını bir kez oku; tasarımı tek geçişte kur. Kapı hatasında yalnız raporda yazan yeri düzelt, PDF'i baştan kurma.
- Düzeni denetlemek için sayfaları tek tek açma: `alt_pdf/onizleme.png` tüm sayfaları tek görselde verir.
- Aynı HATA üçüncü kez çıkarsa dur; hatayı ve denediklerini kullanıcıya yaz. Kapıyı, eşiği, raporu elle değiştirme.
