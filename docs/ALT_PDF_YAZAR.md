# Alternatif (modern) ders PDF'i — ajan talimatı (yalnız ChatGPT)

## Başlığı göremeyen öğrenci hangi konuyu okuduğunu anlayabilsin

- K5b’de her içerik ve devam sayfasının ilk bilgi cümlesinde ana konuyu adlandır. Alt konunun bu konuyla ilişkisini aynı cümlede kur. Örneğin “Demir eksikliği anemisi → Laboratuvar” altında “Ferritin düşer” yerine “Demir eksikliği anemisinde düşük ferritin düzeyi tanıyı destekler” yaz. Yalnız onaylı anlatımın desteklediği ilişkiyi kullan.
- Aynı sayfada alt konu değiştiğinde yeni bölümün ilk cümlesiyle bağı yeniden kur. Tablo, şema ve spot grubunda bu işi kısa bir açıklama yapabilir. Başlığı tekrarlama, “Bu durumda” gibi göndermeleri açık özneyle değiştir. Mevcut cümle yeterliyse ek giriş yazma. Çıkmışın kökünü koru, yanıtı açığa çıkarma.
- K5c’de başlıkları ve şeridi kapat. Ses ve önceki sayfa olmadan metinden ana konuyu, alt konuyu ve aralarındaki bağı çıkaramıyorsan KALIR ver. Sayfayı ve kopuk cümleyi belirt.

## Yeni derslerde Stitch · 15 Aralık 2026

K0'da `stitch-1` seçilen derslerde baskı 1280 × 720, 16:9. Girdideki Stitch seçim rehberi eski boyut, yerleşim ve çizim stili tariflerinin önündedir. `astra-stil/tablet.css` yerel yazı tiplerini ve Stitch bileşenlerini içerir. Her sayfayı elle kur. 00 İçindekiler'de ana bölüm başına `<a href="#bolum-3">Bölüm adı</a>` biçiminde gerçek hedef kullan. İlgili `section` üzerine aynı `id` değerini koy. Varsa spot ve soru hedeflerini baskı sırasıyla ekle. İlk soru hedefi `#sorular` hazır gelir. Bağlantıları, yer imlerini ve ses takibini son PDF'de denetle. 17 ve 23 yalnız üretim rehberidir.


K5b girdisindeki zorunlu section satırlarını uygula. 01/01b kapakta .hedef, .odaklar ve büyük konu çizimi, 00 İçindekiler’de .rehber içinde gruplu bağlantılar kullan. Her bölümün adı ses planıyla aynı yazılır. 13 için .ara-baslik ve .serit, 20 için .gecis.koyu, 21 için .gecis kullan. 20 ve 21’de yalnız N.1 cümlesine bağlı bağımsız sayfada h1, .kopru, .odaklar ve çizim bulunur. Ayrıntıyı sonraki sayfaya taşı. Gerçek kodu section üzerinde data-stitch ile belirt. K5c’de her birini şablon önizlemesiyle karşılaştır. Sıradan ders kartına geçiş etiketi koymak KALIR.

## Kapak, İçindekiler ve görüntüleme · 15 Aralık 2026

- İlk parça `section.sayfa.kapak` ile başlar. Ders adı, öğrenme hedefi ve konuyu tanıtan özgün çizimi kapağa yerleştir. İlk cümleyi `data-iz="1.1"` ile bağla. İkinci sayfa `section.sayfa.icindekiler` içinde “İçindekiler” başlığı, görsel konu haritası ve gerçek bölüm adları yer alır. Plan cümlelerini kendi aralığına bir kez bağla. Bölüm sırasını son baskıyla karşılaştır. Yalnız mevcut tekrar, spot ve soru bölümlerini göster. Konu değişiminde yeni sayfada belirgin ara başlık ve önceki sonuçla bağlantı kullan.
- `⟨goruntuleme⟩` için `section.sayfa.goruntuleme` aç. Yalnız ilgili gerçek kaynak görüntüsünü kimliksiz kırp. Oranı, taraf işaretini, yönü ve gerekli ölçeği koru. İlgili paragrafın `article data-iz` alanında `<img src="kaynak/p3.png" data-kaynak-s="7" alt="…">` kullan. Burada 3 paragraf, 7 kaynak sayfasıdır. Kaynak kesitini geniş göster. Yanına ayrı özgün SVG yönlendirme çizimi ve seçilebilir kısa açıklama koy. Sesi yöntem, yapı, bulgu ve anlam sırasıyla izle. Görüntüyü yeniden üretme, ters çevirme, ortak arşivden ikame etme. Kimlik, okunamayan bulgu veya yanlış eşleşme varsa durumu bildir.
- Stitch rehberindeki sayfa, bileşen ve görsel tariflerini uygula. İçeriğe uygun özgün çizim de yapabilirsin. Nicel grafik ve dağılımlarda kaynak değerlerini, paydayı, birimi ve ölçeği koru. Sayısal dayanak yoksa yalnız desteklenen nitel ilişkiyi göster. Etiketler ve açıklama gerçek metin olmalı.
- **Toplu çıkmış isteğe bağlıdır.** Aynı kazanımı ölçen farklı ve ardışık sorular tam ve okunur sığıyorsa tek tek etiketler yerine örneğin `<soru no="1 2"/>` yaz. Ortak sayfaya yanıtı sezdirmeyen öğretici görsel koy. Ardından sırasıyla Çözüm 1 ve Çözüm 2 için ayrı sayfa, ayrı ses bağı, kendi ipucu, elemesi ve yanıtını kullan. Kökü, seçenekleri veya yazıyı küçülterek sığdırma. Taşarsa tekli düzene dön. Aynı sorunun kopyaları bir kez kalır.


## Karakter ve sınav vurgusu · H872

- Her derste iki özgün karakteri de kullan. Önce onaylı sahnenin konusu, eylemi ve stili uyuyorsa verilen `sahne_…` yoluyla aynen kullan. Aynı derste aynı sahneyi yineleme. Yeni karakter sahnesi için üretim aracına `referans/ikili-2.jpeg` dosyasını görsel girdi olarak ver. Paftanın aynısını, silueti veya elle çizilmiş SVG insanı koyma. Uygun sahne yoksa ve üretim yapılamıyorsa taslağı eksik bırak ve durumu bildir. Karta `data-karakter="kadin"` veya `"erkek"` ve `data-referans="ikili-2.jpeg"` yaz. Sahne dosyası `<img src="sahne_01.png" alt="…">` biçiminde görünür olmalı. Denetçi iki karakterin basılı halini yeterli çözünürlükte açıp referansla yüz, saç, kıyafet, çizgi ve hareket bakımından karşılaştırır. Görünmeyen veya doğrulanamayan karakter KALIR.
- Her sayfada öğretici bir resim olmalı. Soruda `.sinav[data-soru="1"]` veya toplu sayfada `.sinav[data-soru="1 2"]` gibi soru numarasına bağlanan özgün çizim kullan. Yanıtı açık etme. Boş zemin, işaret, simge ve dekor tek başına yetmez. Basılı sayfada görselin çizgileri kaybolduysa düzelt. Son baskıdaki tüm soru görsellerini ve karakterli sayfaları aç.
- Kaynağa dayanmayan bilgi ekleme. Öğrenci işaretleri ve hocanın vurgularındaki önemli ayrımları kısa, belirgin hap bilgi kutusuna taşı. Koşul, risk grubu ve istisnaları koru. Sınavda soruldu ifadesi ve alt çizgi yalnız doğrulanmış çıkmış içindir. Aynı soruyu başka kimlik, seçenek sırası ya da farklı başlıkla tekrarlama. Aynı konu farklı bir ayrım sorguluyorsa o ayrımı açıkça göster.

## 15 Aralık 2026 · Modern PDF görsel dili

Vaka yalnız sesli dersteki doğrulanmış vakalı çıkmıştan gelir. Karakter çizimi için hasta öyküsü veya ilaç tercihi üretme. Hocanın elediği ayrıntıları kartlara geri ekleme.

Kırık beyaz zemin, koyu camgöbeği ve kehribar vurgular kullan. Doku renklerini doğal, aynı yapının biçim ve rengini tutarlı tut.

## Öğretici tıbbi çizim · 15 Aralık 2026

Stitch baskısında etiketin gerçekten göründüğünü denetle. K5c’de yalnız bağımsız denetçi geçer kararı verebilir. PDF sürümüne bağlı denetim dosyasında `gorsel_kapsam` tüm incelenen sayfa numaralarını artan sırayla, `gorsel_okuma` otomatik incelemede işaretlenen sayfa numaralarına karşılık baskıdan okunabilen somut ilişkiyi içerir. Eksik incelemeyle görseli onaylı arşive aktarma. Kaynak görüntüsünü değiştirme.

Öğrenci paragrafı kapattığında şekilden neye baktığını, nerede ne değiştiğini ve bunun sonucunu anlayabilmeli. Her sayfada bu işi görecek büyüklükte özgün görsel tasarla. Şemanın yanında görünen gerçek Türkçe metin kullan. Etiket sayısı sınırsızdır. Adları ilgili yapıya kısa kılavuz çizgileriyle bağla. Nokta, çizgi, renk veya düz bir şerit tek başına doku, sıvı, ilaç ya da reseptör yerine geçemez. Alt metin öğrenciye görünen etiketi karşılamaz.

- Anatomide önce organı ve bölgeyi göster. Kesitte hangi tarafın lümen, duvar veya çevre olduğunu belirt. Kritik ayrıntıyı yakın planda göster. Kaynağın desteklemediği histolojik katman, kanal veya mekanizma çizme.
- Farmakolojide hedefi, etkeni, yönü ve sonucu yerinde adlandır. Akış oku, engelleme ve karşılaştırmayı ayır. Aynı olayın önce ve sonrasını aynı açı ve ölçekte, değişen öğe görünür biçimde ver. Nicel dayanak yoksa sembol sayısından oran çıkarma. Damar örneğinde duvarı, damar içini, çevre dokuyu ve sıvı geçişini tanımla. Kaynak elveriyorsa artış veya azalışı karşılaştır.
- Temel öğretim ilişkisi için büyük, ayrıntılı odak çizimi kullan. Gerçek görüntüyü kimliksiz, değiştirmeden göster. Yönlendirme çizimini ayrı tut. Karakterlerin yüzü ve tarzı sabit kalır. Arşiv görselini yeniden kullanmadan aynı ölçütlerle değerlendir. Soruda ipucunu cevap sızıntısına dönüştürme.
- Anatomik ve mekanizma şemalarında görünür etiketleri SVG text, bitişik figcaption veya doğrudan ilişkili .gorsel-etiket içinde gerçek metinle yaz. Alan yetmiyorsa sayfayı böl. Anlamı renge bırakma. Salt dekor, belirsiz soyutlama, tekrarlanan genel ikon veya etiketsiz mekanizma KALIR.
- Tam çıkmış sayfasında metin katmanına yalnız soru numarası, doğrulanmış kök ve tüm seçenekler girer. Başlık sonuna CSS ile metin ekleme. Öğretici görselin nötr etiketlerini elle hazırladığın özgün SVG içinde sakla. Yalnız bu sayfada çizimin etiketli baskı kopyasını yüksek çözünürlüklü PNG olarak kullanabilirsin. Sığmayan veya cevabı ele veren etiketi kaldırarak şekli belirsizleştirme. Soruyla ilgili başka bir görünüm seç ve nedeni çözümde anlat.
- Son baskıda her oku başlangıcından ucuna kadar izle. Bir engel birden fazla yolu etkiliyorsa hiçbir dal yanlışlıkla engelin ilerisinde birleşmesin. Kılavuz çizgisinin ucu adlandırılan yapıya değsin. Grafiğin başlığı neyin değiştiğini söylesin. Tablo, şekil ve uyarıları öğrencinin okuyacağı sırayla sesle karşılaştır.
- K5c’de her sayfayı baskı boyutunda incele. Paragrafı okumadan yapıyı, değişimi ve sonucu söyle. Kaynak ile karşılaştır. Belirsizliği sayfa numarasıyla bildir ve yeniden çizdir. Otomatik ölçü görünürlüğe yardım eder. Tıbbi doğruluk ve öğreticilik kararını bağımsız denetçi verir.

## 14 Aralık 2026 · Modern PDF tasarım ve kabul kuralları

Sayfaları oturumda seçili model tek tek elle tasarlar. Betik, döngü, liste dönüşümü, slayt kopyası ve otomatik şablonla sayfa, içerik veya çizim üretme. Araç yalnız hazır HTML’yi basar, ölçer ve ses takibini bağlar. Özgün HTML, CSS ve elle çizilmiş SVG kullan. Konu değişiminde ara başlık ve önceki konuyla bağlantı kur. Her sayfanın ana düşüncesi ve izlenecek yolu ilk bakışta anlaşılsın. Aynı düzen art arda en fazla iki sayfa. Konu bütünlüğüne göre 2–5 anlamlı bölüm kullan. Sırf sayfayı doldurmak için kart ekleme. Her ses cümlesi kendi anlamlı görsel veya metin alanına yalnız bir kez bağlanır.

- Her sayfaya, açılış ve sorular dahil, en az bir özgün öğretici çizim koy. Konuyu öğretsin ve merak uyandırsın. Aynı süsü, genel simgeyi veya yalnız ok ve renkten oluşan boş şekli yineleme. Çizim baskıda rahatça okunur, kartın içinde svg[aria-label] ya da img[alt] olmalı. Soru sayfasında cevabı ele vermeyen özgün resim kullan. Ders genelinde 2–10 ayrı karakterli sahne, iki referans karakter de en az bir kez. İkisi birlikteyse tek sahne. Her sahne tek kartta. data-karakter doğrudan data-iz taşıyan article üzerinde. Denetçi sahne sayısını ve anlatımla uyumu baskıdan doğrular.
- Çizime ve metne ayrı alan ayır. Eşlik eden görselde açık width ve yükseklik ver. Yan yana düzende .yan-yana kullan. Yüzde yüz genişliği küçülmeyen çizimle birleştirme. H864 için önce ölçüleri incele. Metne alan aç, gerekirse tek sütuna geç. Tipografi küçülterek, taşanı gizleyerek, cümleyi silerek veya yalnız sayfayı değiştirerek çözme. Taşma, kesilme, kart üst üste binmesi, sığmayan grafik etiketi ya da okunamayan kontrast varsa yayımlama. Baskıda her sayfayı küçük önizlemede, yoğun ve farklı yerleşimleri gerçek ölçekte denetle.
- Sesin içinde gelişen klinik tabloyu sayfalar boyunca aynı anlam renkleriyle izle. Kararın değiştiği noktada belirleyici bulguyu görselde işaretle. Başlık, kısa açıklama ve çizim birbirini tekrar etmesin. Renk tek ayırt edici olmasın. Grafik için kaynakta sayı yoksa karşılaştırmayı nitel göster.

| Öğrencinin sorusu | Öğretim düzeni |
|---|---|
| Bu derste neyi çözeceğim? | Konu haritası, hedefler, örnek karar |
| Bu terim ne demek? | Etiketli yapı, gündelik karşılık, bağlam |
| Nerede etki ediyor? | Hedef ve komşuluğunu gösteren yakın plan |
| Mekanizma nasıl değişiyor? | Önce ve sonra, kesilen basamak, sonuç |
| Hangileri aynı grupta? | Dallanma ve ayırt edici istisna |
| İki ilaç nasıl ayrılır? | Karşılaştırma tablosu, nitel yön veya ölçekli grafik |
| Ne zaman hangisini seçerim? | Olgu, bulgu, karar, gerekçe ve elenen seçenek |
| Hangi koşulda karar değişir? | Kaynakta belirtilen koşullar ve karar ağacı |
| Hangi etkileşime dikkat edeceğim? | Birlikte kullanım, değişen düzey, klinik etki |
| Yan etkiyi nasıl tanırım? | Organ çizimi, uyarıcı bulgu ve kaynakta varsa izlem |
| Ne zaman ortaya çıkar? | Zaman çizelgesi, dönüm noktası ve kaynaklı aralık |
| Bu sonuç nasıl yorumlanır? | Ölçüm, birim, eşik, yorum, sınır örneği |
| Hoca hangi ayrımı vurguladı? | Kanıtlı vurgu, yanlış çıkarım, doğru gerekçe |
| Geçmiş soruyu nasıl çözerim? | Tam soru, ayrı sayfada ipucu, eleme, yanıt ve dayanak |
| Hangi hata sık yapılır? | Karıştırılan iki ifade ve ayrım işareti |
| Nasıl hatırlarım? | Görsel çağrışım, kısa geri çağırma, aralıklı tekrar |
| Sıradaki konuya nasıl geçerim? | Önceki karar, açık soru, ara başlık ve yeni harita |

Bu seçenekler sınırlayıcı değildir. Konuya daha uygun özgün bileşeni tasarla. Her tasarımda kaynak ve takip sırası korunur.


`docs/ALT_PDF.md` kısa kopyası. Kapı ve denetimden geçen sesli ders için yeni bir çalışma PDF’i tasarla. Betik yalnız denetim ve takibi bağlar.

## Okuyacağın şeyler (başka dosya açma)
1. `alt_pdf/girdi_NN.md` — konuşma metni (paragraf no · orijinal sayfa), ★ = sınavda sorulmuş bilgi, referans olacak orijinal görseller.
2. Karakterli sahne için `referans/KARAKTER.md` ve ilgili referans paftası.
3. Doğrulama ve görüntüleme sayfası için girdide belirtilen kaynak görüntüsü. Ham orijinal PDF'i baştan sona okuma; bilgi konuşma metnindedir.

4. Girdideki arşiv adaylarını ve seçilen Stitch düzenlerinin yerel önizlemelerini inceleyebilirsin.

## Çıktı
- `alt_pdf/modern.pdf` (tek dosya, tüm ders). Ürettiğin çizimler `alt_pdf/cizim/` altında kalır (yeniden kullanım için).
- Girdin `girdi_NN.md` ise yalnız `kart_NN.html` yaz. Kısa v2 veya `<section class="sayfa">` blokları ver. Yerel tablet stili ve parçalar otomatik birleştirilir. `adim.py baski <ders>` son baskıyı ve kapıyı çalıştırır.

## Anlatım sırası ve baskı

- HTML'de anlatımı karşılayan blokta `data-iz="3"` üçüncü paragrafın tamamıdır. Bölmek için `data-iz="3.1-2"` ve `data-iz="3.3-5"` kullan. Her cümleyi tam bir kez kapsa. Sıra numaraları 1'den başlar. İç içe bağ kurma. Etiketi konumlu bir blokta kullan, tablo için dış kapsayıcı seç.
- Parçalı HTML'de uygun kartları kısa yaz. `<k-spot iz="3.3" ad="Spot">…</k-spot>` örneğinde türler `giris mekanizma karsilastirma spot yasak gebelik hoca vaka akis`. İçerik gerçek HTML, takip sırası aynı. `spot` ve `hoca` otomatik bilgi kartıdır. `gebelik` dikkat, `yasak` yalnız açık kontrendikasyon içindir. İç içe kısa kart kurma. Özgün yerleşim ve karakter için normal HTML kullan. Kısa biçimi yalnız `adim.py baski` ile birleşen parçalarda kullan.
- **Anlatı sırası** Sesin kurduğu durumu aynı sırayla görselleştir. Her sayfada bir ana fikir olsun. Değişimi, dayanağını ve sonucu aynı görsel grupta tut. Devam sayfası önceki sonuca bağlansın. Bağımsız konuya yeni sayfa ve başlık aç. İlişkisiz kartları boşluk doldurmak için birleştirme, aralarına ok koyma.
- **Görsel arşivi** Çizmeden önce girdideki arşiv adaylarını incele. Yalnız anlamı, yönü ve klinik bağlamı bugünkü kaynakla örtüşen görseli verilen yerel yoluyla kullan. Uygun değilse özgün çiz. Her görsel için neyin nasıl değiştiğini tek başına anlatan Türkçe `alt` veya SVG `aria-label` yaz. Aramaya yardımcı terimleri `data-etiket` içinde ver. Yerel `cizim/` altındaki img veya bağımsız, kendi stillerini içeren SVG kullan. Öğretici görseli CSS arka planına koyma. Kişisel veri, slayt ve referans paftasını arşive katma.
- **Renk** Tek HTML yaz. Kart ve şemalarda etkin stilin sınıflarını ve CSS değişkenlerini kullan. Temaya özel metin, ikinci tasarım veya sabit dekoratif renk üretme. Tıbbi anlam taşıyan renkleri ve özgün görselleri koru.
- **Çıkmış** için girdideki `<soru no="1"/>` etiketini iki section arasında tek başına kullan. Baskı doğrulanmış tam kökü ve bütün seçenekleri tek sayfaya ekler. Cevabı, işareti veya ipucunu gösterme. Hemen sonraki sayfaya sırayla “Çözüm 1”, “İpucu” ve belirleyici bulgu, “Eleme” ve en yakın çeldiricinin neden uymadığı, “Yanıt B)” ve gerekçeyi yaz. Numarayı ve harfi girdiden al. Ses bağı çözümde ilgili paragraftadır. Aynı paragrafta birkaç soru varsa cümle aralıklarını sırayla paylaştır. Bilgi uydurma. Taşmayı kısaltarak geçiştirme. Bu istisna yalnız modern PDF'e aittir.
- **Alt çizgi** Her ★ için sorgulanan doğru bilgiyi koşuluyla birlikte çözümde veya anlatıldığı kartta bir kez `<u data-cikmis="3.2">…</u>` içine al. Girdideki numarayı kullan. ★ uyarı cümlesindeyse önceki cümledeki bilgiyi çiz. Rozeti, tüm paragrafı, soru kökünü ve seçenekleri çizme. Soru çözülmeden yanıtı belli etme.
- **Spot** için onaylı anlatımdaki açık hoca vurgusunu ve “en önemli”, “en verimli”, “en çok”, “en sık”, “en etkili”, “ilk tercih” ayrımlarını yerinde bir kez öne çıkar. `<aside class="bilgi" data-iz="3.3" data-bilgi>` örneğindeki bağı ilgili cümleye uyarla. Ölçütü, grubu, koşulu ve istisnayı koru. ★ yalnız doğrulanmış çıkmış içindir.
- **Güvenlik** bilgisini ayrı ve belirgin yaz. İlaç, risk grubu, varsa gebelik dönemi ve kullanım kısıtı birlikte görünsün. “Önerilmez” ile “kontrendike”yi ayır. Metni veya takip bağını çoğaltma.
- Karakterli kartta tek sahne kullan. `data-karakter` değeri `kadin`, `erkek` veya `kadin erkek` olur. Yüz, saç, yaş, kıyafet, kontur ve renk sabit kalır. Poz ve eylem konuya uyarlanır.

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
5. **Yazı gerçek metin olur.** Etiketleri raster görüntüye gömme. Seçilebilir SVG veya HTML metnini yapının üzerinde ya da yanında konumlandır. Şema kutularının, tablo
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

Yatay 1194 × 834 ölçüsü yalnız eski ASTRA baskılarına aittir. `astra-stil/tablet.css` yazı ve paleti sağlar. Sığmazsa böl. Önceki serbest düzen de geçerli. `.izgara` içinde `.s3`–`.s9` ile 12 sütun, `.dizi` dikey, `.akis` yatay oklu, `.karsilastir` eşit ikili kullanılır.

**Eşleşme.** Komşu paragrafları ses sırasıyla birleştirebilirsin. Olgu ve yanıtı bölme. Yıldızsız ayrım “İpucu” veya “Tuzak” olabilir.

- **Görsel.** Modern sayfayı boş zeminde kur. Konuşmayı dışa aktarma, slayt yapıştırma. Her derste zor bir ilişkiyi yerinde özgün çizimle açıkla. Her sayfada özgün öğretici çizim gerekir. Temsili şekli gerçek yapı gibi sunma. Çizimi kaldırınca hangi ilişkinin kaybolduğunu söyleyemiyorsan yeniden tasarla. Baskıda yönü, bağlantıyı, etiketi ve anlatımla eşleşmeyi kontrol et.
- **Okunurluk.** Gövde yazısı ≥ 10 pt, tablo ≥ 9 pt; telefon ekranında da okunur. Sayfa boş ya da taşmış kalmaz.
- **Dil.** Samimi bir doktor/öğretmenin ders notu: sade, doğrudan, robotik olmayan; TDK imlası; ilaç adı Türkçe yazımla.

## Token ve tur
- Girdi dosyalarını bir kez oku; tasarımı tek geçişte kur. Kapı hatasında yalnız raporda yazan yeri düzelt, PDF'i baştan kurma.
- Ayrıntılı baskı kontrolünden önce genel düzeni incele. `alt_pdf/onizleme.png` tüm sayfaları tek görselde verir.
- Aynı HATA üçüncü kez çıkarsa dur; hatayı ve denediklerini kullanıcıya yaz. Kapıyı, eşiği, raporu elle değiştirme.

### Elle tasarım için yerel Atlas stilleri
Yeni sürümde doğrudan HTML yaz. `<section class="sayfa atlas"><header><small>Konu · ara başlık</small><h1>Odak</h1></header><main class="ikili"><article data-iz="1">…</article>…</main></section>`. Her sayfada konuyu belirten küçük üst başlık ve farklı anlamlı başlık. main normalde tek sütun, ikili eşit, odak solda geniş, uclu üç sütun. article sınıfları tam (tüm sıra), sade, vurgu, karar, risk. yan sınıfı içindeki SVG veya img ve kardeş div yan yana durur. SVG’ye açık width, height, viewBox ve aria-label ver. Basit dekor sayılmaz. Karakterli sahne doğrudan article içinde ve ilgili veri niteliği bu kartta. Bilgi niteliği gereken kartta data-bilgi kullan. Ana alan yaklaşık 1090×610 px. Tekdüze kart duvarı kurma. Görsel alanı, akışı, gerçek tabloları, çizimi ve kısa anlatımı dengeli dağıt. Kapağı yalnız ders başında kullan.

## Modern PDF'de önem ve kaynak renkleri

İlk sayfanın başlık alanında kullanılan işaretleri kısa bir anahtarla tanıt. Renkler tüm temalarda aynı anlamı taşır. Normal metin siyaha yakındır. Tıbbi çizimlerin doğal renklerini koru.

- Kırmızı çift çizgiyi `<mark data-kritik>` ile yalnız kaynakta açıkça belirtilen en kritik karar veya tehlikede kullan.
- Sarı `<mark>` kısa dikkat notunu, `data-bilgi` hap bilgi kartını gösterir.
- Mor düz alt çizgi `<u data-cikmis="3.2">` yalnız doğrulanmış soruda ölçülen doğru bilgiye ayrılır. Beklenen soru tahminini bu renkle gösterme.
- Turkuaz noktalı çizgide `<mark data-hoca="21:18">` için gerçek ses zamanını gir. Öğrencinin işaretini hocaya atfetme.
- Uzun paragrafı boyama. Koşul ve olumsuzluğu koru. Aynı sözde birkaç anlam varsa tek zemin kullan, diğer anlamı kısa yazılı etiketle belirt. Saydam gradyan kullanma. Denetçi renkleri, kaynağı ve siyah beyaz okunabilirliği baskıda kontrol eder.
- Her çözümde önce `<small>Çözüm 1</small><h1>İpucu · …</h1>`, sonra Eleme ve Yanıt. “Sınavda soruldu” ibaresini çözüm numarasına değil mor ifadenin yanına koy. Elemede kalan seçenekleri ve anahtarın dersle uyuşmayan yönünü açıkça belirt.
- `data-bilgi` yalnız ses metnindeki üstünlük ve tercih ifadeleri içindir. Diğer kısa notlarda `<mark>` kullan. SVG'de açık eksen yollarına `fill="none"` yaz, basılı ölçeği doğrula.

## Ders sonu soruları (H888)

Konu ve son tekrar kesintisiz tamamlanır. Ardından **Ders bitti** uyarısı gösterilir. Öğrenci **Dersi bitir** veya **Sorulara geç** seçer. Yalnız doğrulanmış çıkmışlar kullanılır. Soru bölümü dışında öğrenciye çözüm okunmaz. Soru yoksa bölüm ekleme.

- Her çözümü ayrı bir paragrafta tut. Konu bilgisini ve sonraki konuya geçişi bu paragrafa koyma. Soru kimliğini çözümün ilk cümlesine bağla. Yeni derslerde çözümleri son tekrardan sonra sırala. Eski kayıtlarda oynatıcı ilgili ses aralıklarını sona alır.
- Modern PDF’de tekli veya toplu tam soru sayfası ve her sorunun ayrı çözümü sırayla ders sonuna taşınır. Çözüm kartında yalnız o sorunun ses bağı bulunur. Baskıdan sonra metin takibini yeniden eşleştir. Daha önceki bölüm içi soru talimatları yerine bu sıra geçerlidir.
- K6 sırasında soru kökü ve bütün seçenekler ayrı EMA kaydına okunur. Yanıt bu kayda girmez. Öğrenci seçim yapana veya geçene kadar çözüm başlamaz. Aynı paragraftaki eski sorularda sonraki sorunun ilk cümlesi önceki çözümün bitişidir.
- Denetimde tekli veya toplu sayfalardaki soru ve ayrı çözüm sayılarını, sırasını, ses sınırlarını, bitirme, geçme ve dinleme seçeneklerini sınayın. Kapanışta gerçek medya süresini kullanın.

## K3 · Sorulardan önce spot bilgiler (H889)

Mevcut ve yeni Kurul 3 modern PDF’lerinde anlatım ve son tekrar bittiğinde **Spot bilgiler** bölümü başlar. Sonraki sayfa ilk çıkmış sorudur. Soru yoksa belge bu özetle tamamlanır. Kısa tekrar kartlarını tüm dersten seç. Anlatımın ortasındaki vurgular ve sesli son tekrar bu ayrı bölümün yerini tutmaz.

- K5b’de ana yazar bütün parçaları birlikte değerlendirerek aynı dizinde ayrı `spot.html` yazar. Soru veya çözüm metnini çoğaltma. Kaynağın izin verdiği ölçüde tanıyı ayıran bulgu, mekanizma, kritik karar, koşul ve istisnaları birbirine bağla. Hocanın önemli saydığı bilgileri ve doğrulanmış sınav ayrımlarını öncele. Önemsiz denilen sayıları, yeni vaka veya kaynak dışı bilgi ekleme.
- Konuları ayrı tablet sayfalarında grupla. Her sayfa `<section class="sayfa atlas spot-ozet">` ile başlar. Başlığa “Spot bilgiler” ve konuyu yaz. Her `article` üzerinde `data-spot="12 13"` gibi, bilgiyi dayandırdığın gerçek paragraf numaralarını boşlukla ayır. Tek kaynak da olabilir. Tekrarı ikinci bir ses cümlesine bağlama, `data-iz` ve tekrar eden sınav alt çizgisi ekleme.
- Kırmızı kritik karar, sarı dikkat ve turkuaz hoca vurgusu anlamlarını korur. Her sayfaya konuyu öğreten ayrı açıklamalı görsel koy. Şemada etkeni ve sonucunu açıkça eşleştir. K5c denetçisi `karsilastir.md` içindeki spot kaynaklarını basılı kartlarla karşılaştırır. Sayfa taşması, eksik vurgu, yanlış ilişki veya koşul kaybında düzeltme gerekir.
