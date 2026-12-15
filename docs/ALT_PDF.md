# Alternatif (modern) ders PDF'i — kurallar ve hat (kullanıcı kararı 2026-12-14)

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

## 14 Aralık 2026 · Öncelik

Tasarım ve kabul ölçüleri için Stitch seçim rehberini ve ALT_PDF_YAZAR.md içindeki öğretim seçeneklerini kullan. Her sayfada özgün öğretici çizim ve ders boyunca 2–10 karakterli sahne gerekir. Sayfaları seçili model elle oluşturur. Betik yalnız baskı, eşleme ve denetim yapar.


Tek kaynak. Klinik mod sesli dersi biten her ders için, konuşma metnine ve dersin orijinal PDF'ine dayanan **ikinci bir PDF**
üretilir. Öğrenci oynatıcıda "Orijinal / Modern" arasında geçer; metin takibi ikisinde de çalışır; ikisi de indirilebilir.
Ajanın okuduğu kısa kopya: `docs/ALT_PDF_YAZAR.md` (§2–§4 değişirse ÖNCE burası, sonra o). Betik: `scripts/hat/klinik_mod/alt_pdf.py`.

## Yerel renk seçimi

Önceki ASTRA şablonundaki beyaz, mor (#420093) ve pembe (#B81059) palet `--palet mor` ile seçilir. Önceki paletler korunur. Hazır HTML ve varlıklarla model çağrısı yapılmaz. `adim.py baski $K` dersin yerel paletini korur. Yeni baskıda `--palet mor-beyaz-pembe` eklenebilir. Ana PDF değiştirilirse kapı ve bağımsız onay yinelenir.
`adim.py palet $K --palet mor-beyaz-pembe` mevcut baskıyı korur ve yanına `modern-mor-beyaz-pembe.pdf` yazar. Varsayılan girdi `birlesik.html` veya `ders.html`, başka girdi için `--html` kullan. Sayfalar, sözcük koordinatları, kart bağları veya alt çizgi kayıtları değişirse kopya reddedilir. Yerel kopya yayına girmez.
`--palet renk.json` ile örneğin `{"cobalt":"#372366","teal":"#92215E"}` verilebilir. Eksik renkleri mor-beyaz-pembe tamamlar. İzinli alanlar `palet.py` içindeki MOR_PEMBE anahtarlarıdır. Yazı kontrastı en az 4,5 ve alt çizgi kontrastı en az 3 olmalıdır. Fotoğraf ve çizime gömülü renkler değişmez.

## 1. Kim ne yapar
| iş | kim |
|---|---|
| PDF'in tasarımı, düzeni, maddeleri, tabloları, şemaları, özgün çizimleri, `modern.pdf` dosyası | **yazar ajan** (yalnız ChatGPT) |
| Girdi hazırlığı, HTML→PDF baskısı (yeni üretim), denetim kapısı, önizleme, metin takibi, yayına kopya | **betik** (`alt_pdf.py`) |
| Tıbbi doğruluk + kaynak + çizim doğruluğu denetimi | **yazarı olmayan** denetçi (K5c: ayrı kısa tur, girdi `alt_pdf/denetim_girdi.md`) |
| Onay, dağıtım | **kullanıcı** |
Betik PDF **çizmez**, şablon dayatmaz (ilk taslakta betik şablonu yazılmıştı; kullanıcı düzeltti — H829). Ajan yalnız cümle aralığını verir. Baskıda kartların gerçek koordinatları PDF içine kaydedilir. Sözcük eşlemesi yalnız o kartta yapılır. Eski işaretsiz baskılar için paragraf sayfası kullanılır.

## Anlatım sırası ve baskı

- Kaynağın konu sırasını izle. Her bağımsız alt konuya ayrı kart ayır. Gerekirse sayfayı böl. Yukarıdan aşağı, aynı hizada soldan sağa ilerle. Karar gerekçesini sonraki konunun altına taşıma.
- HTML'de anlatımı karşılayan blokta `data-iz="3"` üçüncü paragrafın tamamıdır. Bölmek için `data-iz="3.1-2"` ve `data-iz="3.3-5"` kullan. Her cümleyi tam bir kez kapsa. Sıra numaraları 1'den başlar. İç içe bağ kurma. Etiketi konumlu bir blokta kullan, tablo için dış kapsayıcı seç.
- Ana konuya kapsamı ve önemini gösteren bir girişle başla. Devam sayfasında önceki sonuçla yeni ayrımı bağla. Karşılaştırmayı kısa tabloyla, süreci açıklamalı akışla göster. Soruyu olguya veya ayırt edici karara sakla.
- Parçalı HTML'de uygun kartları kısa yaz. `<k-spot iz="3.3" ad="Spot">…</k-spot>` örneğinde türler `giris mekanizma karsilastirma spot yasak gebelik hoca vaka akis`. İçerik gerçek HTML, takip sırası aynı. `spot` ve `hoca` otomatik bilgi kartıdır. `gebelik` dikkat, `yasak` yalnız açık kontrendikasyon içindir. İç içe kısa kart kurma. Özgün yerleşim ve karakter için normal HTML kullan. Kısa biçimi yalnız `adim.py baski` ile birleşen parçalarda kullan.
- **Anlatı sırası** Sesin kurduğu durumu aynı sırayla görselleştir. Her sayfada bir ana fikir olsun. Değişimi, dayanağını ve sonucu aynı görsel grupta tut. Devam sayfası önceki sonuca bağlansın. Bağımsız konuya yeni sayfa ve başlık aç. İlişkisiz kartları boşluk doldurmak için birleştirme, aralarına ok koyma.
- **Görsel arşivi** Çizmeden önce girdideki arşiv adaylarını incele. Yalnız anlamı, yönü ve klinik bağlamı bugünkü kaynakla örtüşen görseli verilen yerel yoluyla kullan. Uygun değilse özgün çiz. Her görsel için neyin nasıl değiştiğini tek başına anlatan Türkçe `alt` veya SVG `aria-label` yaz. Aramaya yardımcı terimleri `data-etiket` içinde ver. Yerel `cizim/` altındaki img veya bağımsız, kendi stillerini içeren SVG kullan. Öğretici görseli CSS arka planına koyma. Kişisel veri, slayt ve referans paftasını arşive katma.
- **Renk** Tek HTML yaz. Kart ve şemalarda etkin stilin sınıflarını ve CSS değişkenlerini kullan. Temaya özel metin, ikinci tasarım veya sabit dekoratif renk üretme. Tıbbi anlam taşıyan renkleri ve özgün görselleri koru.
- **Çıkmış** için girdideki `<soru no="1"/>` etiketini iki section arasında tek başına kullan. Baskı doğrulanmış tam kökü ve bütün seçenekleri tek sayfaya ekler. Cevabı, işareti veya ipucunu gösterme. Hemen sonraki sayfaya sırayla “Çözüm 1”, “İpucu” ve belirleyici bulgu, “Eleme” ve en yakın çeldiricinin neden uymadığı, “Yanıt B)” ve gerekçeyi yaz. Numarayı ve harfi girdiden al. Ses bağı çözümde ilgili paragraftadır. Aynı paragrafta birkaç soru varsa cümle aralıklarını sırayla paylaştır. Bilgi uydurma. Taşmayı kısaltarak geçiştirme. Bu istisna yalnız modern PDF'e aittir.
- **Alt çizgi** Her ★ için sorgulanan doğru bilgiyi koşuluyla birlikte çözümde veya anlatıldığı kartta bir kez `<u data-cikmis="3.2">…</u>` içine al. Girdideki numarayı kullan. ★ uyarı cümlesindeyse önceki cümledeki bilgiyi çiz. Rozeti, tüm paragrafı, soru kökünü ve seçenekleri çizme. Soru çözülmeden yanıtı belli etme.
- **Spot** için onaylı anlatımdaki açık hoca vurgusunu ve “en önemli”, “en verimli”, “en çok”, “en sık”, “en etkili”, “ilk tercih” ayrımlarını yerinde bir kez öne çıkar. `<aside class="bilgi" data-iz="3.3" data-bilgi>` örneğindeki bağı ilgili cümleye uyarla. Ölçütü, grubu, koşulu ve istisnayı koru. ★ yalnız doğrulanmış çıkmış içindir.
- **Güvenlik** bilgisini ayrı ve belirgin yaz. İlaç, risk grubu, varsa gebelik dönemi ve kullanım kısıtı birlikte görünsün. “Önerilmez” ile “kontrendike”yi ayır. Metni veya takip bağını çoğaltma.
- Karakterli kartta tek sahne kullan. `data-karakter` değeri `kadin`, `erkek` veya `kadin erkek` olur. Yüz, saç, yaş, kıyafet, kontur ve renk sabit kalır. Poz ve eylem konuya uyarlanır.
- Detay öğrenme amacını izlesin. Mekanizmada ilgili yapıyı, etki noktasını, yönü ve sonucu seçilebilir etiketlerle göster. Olguda ilgili bulgu veya kararı eylem, nesne ve yakın planla ilişkilendir. Yalnız kaynağın desteklediği ayrıntıları çiz. Doğruluk ve karakter benzerliğine denetçi karar verir.


## 2. İçerik kuralları
1. **Kaynak** = konuşma metni (`konusma_v2.json`) + dersin orijinal PDF'i. Dışına çıkılmaz (AGENTS 4). Yeni sayı/doz/ilaç/sınıflama yok.
2. **Kapsam** — onaylı anlatımdaki her paragrafın ana bilgisini koru. Elenen ayrıntıları orijinalden geri taşıma.
3. **Konuşmanın sözcükleri:** terim, ad ve sayı konuşmadaki yazımıyla (takip sözcükle bağlanır; eş anlamlı işaretlenemez).
4. **Sıra:** konuşma sırası izlenir. Dersin sonunda tek özet/karşılaştırma sayfası serbest.
5. **Gerçek metin katmanı:** bilgi görsele gömülmez; şema/tablo yazısı seçilebilir metindir.
6. **Çıkmış bilgi** yerinde, bir kez, küçük "Sınavda soruldu" işaretiyle; tam soru yalnız ayrılmış okuma sayfasında yer alır.
7. **Klinik:** vaka kutuları (öykü → soru → ipucu → cevap → neden), tuzak/hatırla/klinikte kutuları konuşmadaki karşılıklarından.

## 3. Önceki sürümler için ASTRA tablet düzeni

Yatay 1194 × 834 px, gerekirse 1280 × 800 px. Saf beyaz zemin, 32 px yan pay, 16 px aralık, gölgesiz yüzey. Başlık Outfit 34–44 px, gövde Source Sans 3 20 px, tablo 18 px, sayılar JetBrains Mono 18 px. Üstte konu rozeti, açıklayıcı başlık, branş ve modern sayfa numarası. Altta konunun sonucu veya geçişi. İçerik sığmıyorsa böl. Şema harfleri ve iç kaynak numaraları öğrenciye gösterilmez.

Parçalı baskıda `kart_NN.html` yalnız bölüm bloklarıdır. Tek dosyalı HTML için `alt_pdf/` içinde `<link rel="stylesheet" href="astra-stil/tablet.css">` kullan. Her sayfa ayrı `<section class="sayfa">`. Sıra `header` (içinde `.ust`, `h1`), içerik, `footer.sonuc`. `.izgara` çocuklarına `.s3`–`.s9` ile 12 sütunu paylaştır. `.dizi` dikey, `.akis` yatay oklu, `.karsilastir` eşit ikili. `.kart` veya `.serit` ile aşağıdaki anlam sınıfını birleştir. Başlık `h2`, etiket `.etiket`, değer `.sayi`. Gerekmedikçe ek CSS yazma.

## ASTRA v2 · tek odak veya birleşik sayfa

`⟨akis+resim⟩` ses yazarının niyetidir. İlişkiyi koru. Aynı kararı açıklıyorsa bileşenleri yan yana veya art arda kullan. Ayrı konuları böl. İpucu seçimi serbesttir, ekrana yazma. Sayfa türü ana yerleşimi, par türü yerel vurguyu belirler.

`<v2 metin ad="Başlık"><par 1>Gerekçe</par><par 2.1-3 spot ad="Ayrım">Koşul ve sonuç</par></v2>`

- `akis` basamaklar, `tablo` HTML tablo ve tek sonuç, `olgu` öykü ve karar, `cozum` çıkmışın ardından İpucu → Eleme → Yanıt.
- `spot` kritik bilgi, `tuzak` uyarı ve ayrım, `ezber` son tekrarda kısa soru başlığı ve yanıt, `grafik` üstte ortak ölçek altta iki karşılaştırma, `resim` metin ve özgün şekil, `metin` düz anlatım, `madde` ortak başlıkla liste.
- `par` numarası data-iz ile aynıdır. Tür ve ad isteğe bağlı. `bilgi` data-bilgi üretir. `risk verilmez karar ipucu` da par türleridir. Karakter ve özel yerleşimde normal HTML kullan. Her öğeyi yalnız bir kez bağla. `.cubuk` için `--pay` aynı ölçeğin yüzdesi, birim ve değer görünür. Veri yoksa grafik yok.

**Önceki düzenler.** İçeriğe uyanı seç veya birleştir. Kısa açıklama tek başına yeterliyse kart ekleme.
- A · Yolak çizimi ve hedef tablosu. 7/5 veya üstte yolak, altta kısa karşılaştırma.
- B · Tam genişlikte tablo, altında farkı gösteren yatay grafik ve istisna. `.cubuk` için `--pay` aynı ölçeğin yüzdesi. Birim, payda ve gerçek değer görünür. Veri yoksa grafik yok.
- C · Olgu bandı, uygulama yeri görseli, iki seçimin ayrımı ve gerekçeli karar.
- D/E · Sıralı değişimler, organlara göre yan etkiler veya etkileşimde tetikleyici → sonuç → kaynakta varsa izlem.
- F · Etkileşim akışı ve hemen altındaki grafik veya karşılaştırma. Aynı sayıyı iki kez göstermeyi gerekçelendir.
- G/I · Akıcı metin ve kısa kenar notu (7/5) veya tek sütun ara başlıklı anlatım. Uzun paragraf yok.
- H · Olgu, gerekli bulgular, soru, ipucu, karşılaştırma, sonra karar. Cevabı başlıkta verme.
- J/K · Ana görsel için 6/6, tek bulgu için 8/4 veya 9/3. Çizimin yanına neyi ayırt ettirdiğini yaz.

**Bilgi türü ve renk.** Her anlamı yazıyla da belirt. Kobalt `.mekanizma` ve `.olgu`, turkuaz `.ayrim` ve `.bilgi` (“Spot”), zümrüt `.karar` ve `.koruma`. Kehribar `.ipucu`, `.dikkat`, `.tuzak`, `.sinav`. Kızıl `.yan-etki`, `.risk` ve yalnız açık kontrendikasyonda `.verilmez`. İzlem gerektiren durumun başlığı “İzlem” olur. Yalnız kaynakta bulunan sonuç, istisna ve koşulu kullan.

**Eşleşme.** Orijinal sayfa → onaylı paragraf → modern içerik. Ana terimler, yön, birim ve koşul aynı kalır. Yan yana panelleri ses sırasına göre diz. Birbirini tamamlayan komşu paragraflar birleşebilir. Olgu ve yanıtı bölme. “Sınavda soruldu” yalnız ★ ile doğrulanmış bilgi yanında bir kez. Kısa özgün soru → belirleyici ipucu → gerekçeli yanıt. Yıl ve kimlik yazma. Yıldızsız ayrım “İpucu” veya “Tuzak” olabilir.

## 4. Anlatımdan özgün tasarıma
Önce orijinal PDF üzerinden dersi anlat. Anlatım onaylanınca akışı tek geçişte öğretim hedeflerine ayır. Modern sayfayı boş zeminde kur. Konuşmayı dışa aktarma, slayt yapıştırma. Doğrulanmış bilgileri koru, kavramları yeni bir düzende ilişkilendir.
Her derste anlaşılması zor ilişkiyi anlatıldığı yerde özgün çizimle açıkla. Her sayfada bir öğretici çizim zorunludur. Proteinde bağlanma yerini, ilaçta uygulama yolunu veya klinik bulguda ayırt edici görünümü göster. Yalnız öğrenme hedefi için gereken ayrıntıyı çiz. Temsili şekli gerçek yapı gibi sunma.
Etiketler seçilebilir olsun. Çizimi kaldırınca hangi ilişkinin kaybolduğunu söyleyemiyorsan yeniden tasarla. Son baskıda yönü, bağlantıyı, etiketi ve anlatımla eşleşmeyi kontrol et. İnsan çiziyorsan karakter referansını kullan.
Çizimleri `alt_pdf/cizim/` altında sakla. Vektör adayı sayfalar otomatik tahmindir. İlgiyi ve doğruluğu bağımsız denetçi değerlendirir.

## 5. Akış (D = ders, örn. `k3-05` ya da `k3-05-ag-luna`)
```bash
cd /home/indu/medsor/meds
python3 scripts/hat/klinik_mod/alt_pdf.py hazirla $D        # alt_pdf/girdi_NN.md (konuşma metni numaralı, ★ çıkmış, görsel listesi)
python3 scripts/hat/klinik_mod/alt_pdf.py istem   $D        # yalnız araçsız model için: talimat + girdi tek dosyada
#   → ajan alt_pdf/kart_NN.html parçalarını tasarlar
python3 scripts/hat/klinik_mod/adim.py baski      $D        # 0 HATA olana dek: yalnız rapordaki yer düzeltilir
#   → denetçi: alt_pdf/denetim_girdi.md (kapı yazar) → alt_pdf/denetim.json {"karar", "pdf": <sürüm>, "bulgular"} (§6)
bash scripts/hat/klinik_mod/ses.sh <yayın anahtarı>          # ses adımının sonunda `alt_pdf.py isaret` kendiliğinden koşar
```
Ön koşul: konuşma metni kapısı 0 HATA + metin denetimi GEÇER (PDF bitmiş ve doğrulanmış metinden kurulur; yanlış metni çoğaltmaz). Ses önce üretilmiş, PDF sonra bitmişse yalnız
`alt_pdf.py isaret $D` koşulur (3000 açık). Çıktı: `data/sesli_anlatim/alt_pdf/<anahtar>.pdf` + `.json` (işaretler + `metinHash`).
ChatGPT (araçsız): kullanıcı `istem_NN.md`'yi ve referans görselleri verir; ChatGPT PDF dosyasını üretir, kullanıcı
`alt_pdf/modern.pdf` olarak kaydeder; kapıyı oturum sahibi koşar. Çok parçalı derste parçalar tek PDF'te birleştirilir.

## 6. Kapı (`alt_pdf.py kapi`) ve denetim
| çıktı | anlamı | yapılacak |
|---|---|---|
| `[metin_katmani]` | yazı görsele gömülü / PDF resim | yazıyı gerçek metin olarak diz |
| `[kaynak_sayi]` | konuşmada ve orijinalde olmayan sayı | sayıyı kaynaktaki gibi yaz (sayfa no yalnız alt şeritte) |
| `[kaynak]` | sözcüklerin > %12'si kaynakta yok | kaynak dışı eklemeyi sil, konuşmanın terimini kullan |
| `[eksiksiz]` | paragrafın bilgisi PDF'te yok | o paragrafı madde/tablo/şema olarak ekle |
| `[takip]` | bilgi cümlelerinin < %70'i işaretlenebiliyor | listelenen cümlelerin bilgisini konuşmadaki sözcüklerle yaz |
| `[sinav_etiketi]` | ★ ile etiket uyuşmuyor | kanıtsız etiketi kaldır, eksik etiketi doğrulanan ayrımın yanına koy |
| `[cikmis]` | sınavda sorulmuş bilgi yazılı değil | bilgiyi yerine yaz, işaretini koy |
| `[uslup]` | slayt/PDF/şık/soru kökü anıldı | bilgiyi yaz, kaynağı/soruyu anma |
| `[yogun]` | 110 sözcük üzerinde uyarı, kesin sınır yok | okunurluğu denetle |
| `[yatay]` | dikey veya kare sayfa | sayfayı yatay yeniden tasarla |
| `[bos_sayfa]`, `[boyut]`, `[pdf]` | boş sayfa, > 40 MB, şifreli | düzelt |
| `UYARI` | takip < %85, küçük yazı, hiç görsel yok, kaynak dışı %6–12 | HATA değil; denetçi bakar |
Rapor `alt_pdf/kapi_rapor.json` dosyasındadır. Ayrı `alt_pdf/sayfa_haritasi.json` her paragrafın orijinal ve modern sayfalarını gösterir. Rozet sayfası uyuşmazlığı uyarıdır, denetçi ilgili cümlenin gerçekten aynı ayrımı öğrettiğini doğrular. `onizleme.png` tüm sayfalar tek görsel; `metin.md` sayfa sayfa düz metin.
Kapı ölçemez, **denetçi bakar** (yazarı olmayan; metin denetiminden SONRA ayrı kısa tur — PDF doğrulanmış metinden kurulduğu için
metin denetimiyle aynı turda olamaz): eksik/kaynak dışı bilgi, tablo hücresinin doğru satıra/sütuna yazılması, şema ok yönü, çizimin
doğru organı/tarafı göstermesi, karakterlerin referansa uyması, okunurluk. Karar `alt_pdf/denetim.json`'a PDF sürümüyle yazılır
(`"karar": "GEÇER", "pdf": "<sürüm>"`); bu olmadan ya da PDF sonradan değişmişse `isaret` HİÇBİR sürümde çalışmaz (H838).
Eşikler ilk gerçek derste ölçülüp ayarlanır (KLINIK_MOD §8 "önce TEK derste" kuralı): ilk modern PDF kullanıcıya gösterilir,
onaydan sonra öteki derslere geçilir.

## 7. Oynatıcı ve dağıtım
- Sunucu: `GET /api/canli-ders/<key>` yanıtında `pdfAlt` (yalnız `metinHash` tutarsa), dosya `GET /api/canli-ders/<key>/alt-pdf`.
- Ön yüz: PDF araç çubuğunda "Orijinal / Modern" düğmesi (`CdPdfBolme`); seçim cihazda saklanır; "PDF'i indir" görünen PDF'i indirir.
  Modern PDF'te öğrenci notu, terim katmanı ve canlı çizim yoktur (orijinale özgü katmanlar).
- PDF dosyası git'e girmez (`.gitignore`); K7'de `alt_pdf/` klasörü ses dosyaları gibi Oracle'a rsync edilir.
- Konuşma metni değişirse `metinHash` tutmaz, modern PDF kendiliğinden gizlenir: `kapi` + `isaret` yeniden koşulur.

## 8. Token
Ajan yalnız `girdi_NN.md` + görüntülemede ilgili kaynak sayfası + karakterli sahnede `referans/KARAKTER.md` ve ilgili pafta + seçtiği görselleri okur (ham PDF topluca taranmaz, eski ders metni, kod ve başka belge okunmaz).
Genel düzen denetimi önizlemeyle (`onizleme.png`), metin denetimi `metin.md` ile. Kapı hatasında PDF baştan kurulmaz. Konuşma
metnini yazan ajan aynı oturumda PDF'i de üretirse girdiyi yeniden okumaz (metin bağlamındadır) — en ucuz yol budur.

## Dersler arası görsel arşivi

Baskıda yerel img, gömülü base64 ve satır içi SVG dosyaları SHA-256 ile `meds_database_v2/modern_pdf_gorseller/dosyalar/` altında tekilleşir. Her açıklama, etiket, ders, tasarım sayfası ve kart bağı ayrı JSON kaydında saklanır. Açıklama yoksa baskı durur. `gorsel_kayit.json` baskı özetine bağlıdır. K5c açıklamayı da denetler. `adim.py kontrol` veya `alt_pdf.py isaret` ancak güncel onayla kaydı aramaya açar. Eski baskı kayıtları korunur.
`python3 scripts/hat/klinik_mod/alt_pdf.py ara "DNA giraz"` yalnız onaylı adayları listeler. Hazırlık en fazla dört genel adayı `cizim/` altına, ilk iki parçada ayrıca en fazla üç karakter adayını `sahne_…` adıyla yerleştirir. Eski kayıtta rol tahmini yalnız öneridir. Yeni sahnede rol ve pafta özeti korunur. `kaynak/` klinik görüntüleri arşivlenmez. Arşiv yeni tıbbi bilgi kaynağı değildir. Renk kopyası için yeniden kayıt açılmaz.

## Modern PDF'de önem ve kaynak renkleri

İlk sayfanın başlık alanında kullanılan işaretleri kısa bir anahtarla tanıt. Renkler tüm temalarda aynı anlamı taşır. Normal metin siyaha yakındır. Tıbbi çizimlerin doğal renklerini koru.

- Kırmızı çift çizgiyi `<mark data-kritik>` ile yalnız kaynakta açıkça belirtilen en kritik karar veya tehlikede kullan.
- Sarı `<mark>` kısa dikkat notunu, `data-bilgi` hap bilgi kartını gösterir.
- Mor düz alt çizgi `<u data-cikmis="3.2">` yalnız doğrulanmış soruda ölçülen doğru bilgiye ayrılır. Beklenen soru tahminini bu renkle gösterme.
- Turkuaz noktalı çizgide `<mark data-hoca="21:18">` için gerçek ses zamanını gir. Öğrencinin işaretini hocaya atfetme.
- Uzun paragrafı boyama. Koşul ve olumsuzluğu koru. Aynı sözde birkaç anlam varsa tek zemin kullan, diğer anlamı kısa yazılı etiketle belirt. Saydam gradyan kullanma. Denetçi renkleri, kaynağı ve siyah beyaz okunabilirliği baskıda kontrol eder.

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
