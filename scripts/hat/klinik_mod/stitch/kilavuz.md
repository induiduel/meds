## Stitch · ders için seçim rehberi

Sayfayı öğretim amacına göre elle kur. Kodlar ve örnekler yazara aittir. Öğrenci yalnız dersin kendi başlıklarını, bilgilerini ve görsellerini görür. Şablondan tıbbi metin, sayı, süre, soru, cevap, kişisel veri, dış bağlantı veya betik aktarma. Dersin her bölümünde aynı kart dizilimini yineleme.

**Baskı** · 1280 × 720, yatay 16:9, 12 sütun, 48 px yan pay. Yerel `astra-stil/tablet.css` bu ders için Stitch stilini de içerir. Açık gri beyaz zemin, koyu camgöbeği #004352, dikkat için kehribar #D97707. Kritik tehlikede kırmızı, doğrulanmış olumlu sonuçta yeşil. Hoca, çıkmış, dikkat ve kritik işaretlerinin mevcut anlamını koru. Ana başlık Plus Jakarta Sans 40–44 px, gövde Source Sans 3 18 px, sayısal ölçüler JetBrains Mono. İnce ayraç, 8 px panel ve 12 px resim köşesi. Sayfa tek odağı iki ya da üç ana bölgeyle anlatsın. Tablo ve sınavda okunurluğa göre böl. Taşanı gizleme.

**Zorunlu sayfalar ve doldurulacak alanlar**

Önce 01 veya 01b, 00, 13 ve planlanan 20/21 görsellerini aç. Her sayfada seçilebilir bir `h1` ve dersle ilişkili çizim kullan. Aşağıdaki her kodu section üzerinde `data-stitch="…"` ile bildir. Sınıfları ve içerikleri birlikte uygula.

- 01 `.sayfa.kapak` veya 01b `.sayfa.kapak.koyu`. Üstte ders grubu, solda büyük ders adı, `.hedef` içinde kazanım ve `.odaklar` içinde ayırıcı kavramlar. Sağda büyük konu çizimi (iki kenarı en az 220 px). İlk ses cümlesi `data-iz="1.1"`. Anahtar altta kısa kalsın.
- 00 `.sayfa.icindekiler`. Başlık “İçindekiler”. Kalan açılış cümlelerini konu haritasına bağla. `.rehber` içinde anlamlı gruplara ayrılmış kutular ve gerçek adlarıyla `<a href="#bolum-3">Bölüm adı</a>` satırları kullan. Hedef yeni bölümün ilk sayfasıdır. Varsa spot ve ilk soru için #sorular dahil olsun. Ayrı bir alt geçiş yeni ana bölüm sayılmaz.
- 13 `.sayfa.ara-baslik`. Yeni sayfadaki `header` içinde `.serit` ile bölüm adını belirgin göster. Altındaki h1 konuya özgü kararı bildirir. Aynı sayfada içerik başlar. Görüntülemede ayrıca goruntuleme sınıfını koru.
- 20 `.sayfa.gecis.koyu`. Koyu zemin, üstte bölüm numarası, büyük bölüm adı, `.kopru` içinde önceki sonuçtan yeni odağa tek cümle ve `.odaklar` içinde kısa kavram etiketleri.
- 21 `.sayfa.gecis`. Açık zeminde solda bölüm adı ve `.kopru` içinde odak sorusu veya geçiş cümlesi, sağda `.odaklar` içinde ilişkili alt başlıklar.
- 20 ve 21 kendi sayfasında tek `article data-iz="N.1"` taşır. Devam varsa sonraki sayfada N.2 ile başla. Geçişe ayrıntı tablosu veya normal konu kartlarını doldurma. Başlığın tam adını görünür tut. Her ana bölümün İçindekiler hedefini geçişe bağla. Planın verdiği geçişleri atlama.
- 22 yalnız gerçek sınav geçişinde ilgili ses veya spot alanında kullanılır. K3 spotları ile ilk soru arasına bağımsız sayfa koyma. Süre uydurma.

## Öğretici tıbbi çizim · 15 Aralık 2026

Öğrenci paragrafı kapattığında şekilden neye baktığını, nerede ne değiştiğini ve bunun sonucunu anlayabilmeli. Her sayfada bu işi görecek büyüklükte özgün görsel tasarla. Şemanın yanında görünen gerçek Türkçe metin kullan. Etiket sayısı sınırsızdır. Adları ilgili yapıya kısa kılavuz çizgileriyle bağla. Nokta, çizgi, renk veya düz bir şerit tek başına doku, sıvı, ilaç ya da reseptör yerine geçemez. Alt metin öğrenciye görünen etiketi karşılamaz.

- Anatomide önce organı ve bölgeyi göster. Kesitte hangi tarafın lümen, duvar veya çevre olduğunu belirt. Kritik ayrıntıyı yakın planda göster. Kaynağın desteklemediği histolojik katman, kanal veya mekanizma çizme.
- Farmakolojide hedefi, etkeni, yönü ve sonucu yerinde adlandır. Akış oku, engelleme ve karşılaştırmayı ayır. Aynı olayın önce ve sonrasını aynı açı ve ölçekte, değişen öğe görünür biçimde ver. Nicel dayanak yoksa sembol sayısından oran çıkarma. Damar örneğinde duvarı, damar içini, çevre dokuyu ve sıvı geçişini tanımla. Kaynak elveriyorsa artış veya azalışı karşılaştır.
- Temel öğretim ilişkisi için büyük, ayrıntılı odak çizimi kullan. Gerçek görüntüyü kimliksiz, değiştirmeden göster. Yönlendirme çizimini ayrı tut. Karakterlerin yüzü ve tarzı sabit kalır. Arşiv görselini yeniden kullanmadan aynı ölçütlerle değerlendir. Soruda ipucunu cevap sızıntısına dönüştürme.
- Anatomik ve mekanizma şemalarında görünür etiketleri SVG text, bitişik figcaption veya doğrudan ilişkili .gorsel-etiket içinde gerçek metinle yaz. Alan yetmiyorsa sayfayı böl. Anlamı renge bırakma. Salt dekor, belirsiz soyutlama, tekrarlanan genel ikon veya etiketsiz mekanizma KALIR.
- Tam çıkmış sayfasında metin katmanına yalnız soru numarası, doğrulanmış kök ve tüm seçenekler girer. Başlık sonuna CSS ile metin ekleme. Öğretici görselin nötr etiketlerini elle hazırladığın özgün SVG içinde sakla. Yalnız bu sayfada çizimin etiketli baskı kopyasını yüksek çözünürlüklü PNG olarak kullanabilirsin. Sığmayan veya cevabı ele veren etiketi kaldırarak şekli belirsizleştirme. Soruyla ilgili başka bir görünüm seç ve nedeni çözümde anlat.
- Son baskıda her oku başlangıcından ucuna kadar izle. Bir engel birden fazla yolu etkiliyorsa hiçbir dal yanlışlıkla engelin ilerisinde birleşmesin. Kılavuz çizgisinin ucu adlandırılan yapıya değsin. Grafiğin başlığı neyin değiştiğini söylesin. Tablo, şekil ve uyarıları öğrencinin okuyacağı sırayla sesle karşılaştır.
- K5c’de her sayfayı baskı boyutunda incele. Paragrafı okumadan yapıyı, değişimi ve sonucu söyle. Kaynak ile karşılaştır. Belirsizliği sayfa numarasıyla bildir ve yeniden çizdir. Otomatik ölçü görünürlüğe yardım eder. Tıbbi doğruluk ve öğreticilik kararını bağımsız denetçi verir.

**Bilginin anlatımı**

- 02 büyük karşılaştırmalı kesit ve iki kısa açıklama. 12 ortak başlangıçtan ayrılan hedef → değişim → sonuç sütunları. 03 `.zaman` boyunca soldan sağa zaman aralıkları, altta doğrulanmış istisna. Çakışan aralıkları koru.
- 04 kısa kıyas tablosu ve karar cümlesi. 14 uzun karşılaştırmada `table.matris` ve tekrarlanan sütun başlıkları. 10 karşılıklı iki profilde aynı ölçütler aynı hizada. 09 laboratuvar yönteminde örnek ve test solda, kullanım koşulu, sonuç ve sınır sağda.
- 05 yaklaşım ve sakınca, 05b koşula bağlı basamaklar. 08 yalnız doğrulanmış vakalı çıkmışta belirleyici bulgu ve karar gerekçesi. Kurgu, uydurma tetkik veya kaynak dışı tedavi yok.
- 15 dağılım ve grafikler için elle SVG çiz. Süreleri başlangıç ve bitişten oluşan aralık çubuklarıyla, frekansı ortak payda ve birimle göster. Logaritmik ekseni açıkça belirt. Eşikleri eşitlik gibi çizme. Sayı verilmemişse nitel kıyas kullan.
- 18 radyolojide `.goruntuleme` ve `figure.film` içinde büyük kimliksiz kaynak kesiti, yanında yöntem, bölge ve bulgu. 19 endoskopi ve cerrahide doğal renkli kaynak görüntüsü, karşılaştırılabilir ayrıntılar ve gözlenen fark. Yalnız kaynakta birlikte bulunan görüntüleri eşleştir. Ek açıklama çizimini ayrı tut, gerçek kesiti değiştirme.
- 06 koyu odak bandı ve kısa spot satırları. 06b sık karışan iki durum ile alarm koşulu. 11 iki sütunlu hızlı hatırlama. 07 konu sonunda akıl yürütmeyi toparla. 16 aynı kazanımdaki farklı sorular için okunursa iki sütun veya 2 × 2. `<soru no="1 2 3 4"/>` sonrasında dört bağımsız çözüm sayfası gerekir. Soru bölümünde anahtar, işaretli seçenek, yönlendirici çizim veya çözüm bulunmaz.

**17 ve 23 yalnız üretim rehberi**

Önce arşiv adayının ilişki, yön ve stile uyumunu doğrula. Her görselin görevini seç. Mekanizma, yapı veya bulgu gösterimi, etkileşim, belirti ve etki, hareket ve tutum, soyut kavramı betimleme, klinik durum. Ana yapı, değişen öğe, yön ve görünüm açısını tarif et. Uygun olduğunda şu altı biçimden yararlan.

1. Anatomik kesitte aynı açı ve ölçekte iki evreyi karşılaştır.
2. Laboratuvar çiziminde ilgili örneği, aracı ve gözlenen yapıyı ayır.
3. Bakım çiziminde kaynağın anlattığı eylemi ve aracı öne çıkar.
4. Karakter sahnesinde tek eylem ve anlamlı duruş kullan. `ikili-2.jpeg` paftasının yüz, kıyafet, çizgi ve doku bütünlüğü önceliklidir.
5. Radyoloji açıklama şemasında kaynak kesitinin yönüne sadık bir kontur kullan.
6. Endoskopi şemasında alanı ve seçili yüzey farkını göster. Şemaları açıkça “Şema” diye işaretle.

Nörolojide uyarı ve hareket yönü, dolaşım ve iç hastalıklarında anatomik akış, farmakolojide hedef etkileşimi, psikiyatri ve aile hekimliğinde iletişim ve duruş, solunumda dallanma, ortopedide hareket ekseni, pediatride gelişim veya bakım, ürogenital sistemde sürecin yönü, GİS'te lümen ve duvar ilişkisi seçilebilir. Birbirinden bağımsız branşları katalogdaki gibi tek resme sıkıştırma.

Yeni medikal çizimin stil tarifi aşağıdadır. Kaynak kesitine ve karakter paftasına uygulanmaz. Türkçe etiketleri sonradan gerçek metinle ekle.

> Crisp editorial medical vector illustration, flat clean line art, deep clinical teal (#004352) and warm amber (#D97707) accents on a pure soft off-white (#F8F9FB) background, high contrast, anatomically coherent structure, spatial context and enlarged focal detail, clear connections to visible Turkish labels typeset in the PDF, no drop shadows.
