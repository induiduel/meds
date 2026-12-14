# ASTRA çalışma kaydı
Pilot ders k3-05, Tıbbi Farmakoloji. Ana sürüm ve öğrenci ilerlemesi korunacak.

1. Kaynak ve mevcut EMA kaydının uygunluğunu doğrula. Bağımsız denetimden geçmeyen içeriği yayımlama.
2. Ayrı sürümde konuya bağlı açıklama, şema, arama ve cihazda tekrar listesi kur.
3. Mobil ve masaüstü yerleşimi, eşzamanlama, çevrimdışı davranış, ses ve PDF kapsamını sına.
4. Yalnız doğrulanan değişiklikleri sessiz dağıt. Canlı sürümü ve geri dönüşü kontrol et.

## Durum
- Ders kayıt defteri, kaynak klasörü ve paralel değişiklikler kontrol edildi.
- Yayın sonucu kökteki DEGISIKLIK_KAYDI.md dosyasına işlenir.

## Uygulanan değişiklikler
- Aynı ders kayıt defteri anahtarıyla bağımsız `-astra` sürümü. Çalışma dizini `meds_temp/ogrenci_ders/k3-05/astra`. Üretim ve gönderim komutlarının her birine `MEDS_KLINIK_SURUM=astra` verilir. K0–K7 sırası için SESLI_DERS_CALISANI.md geçerli. Varsayılan KLİNİK korunur.
- Dinle, İzle, Çalış ve klasik görünüme dönüş. Cümle ve kelime konumu tek oynatıcıdan gelir. Liste cümle değişince yeniden kurulmaz. Elle kaydırmada takip durur.
- Anlamadım mevcut cümleyi sabitler, ses çalıyorsa durdurur ve cihazdaki tekrar listesine ekler. Bölüm veya kavram açıklaması, önceki cümle ve ilişkili metin sesine geçiş sunar. Kullanıcı istediğinde kaydı siler. Sürüm ve ses kimliği saklama anahtarını ayırır. Aynı tarayıcı profilini kullananlar aynı listeyi görür.
- Terim araması Türkçe karakterleri normalleştirir. İlgili kavramlar cümleye bağlanır. Folat şeması SVG ve yerel veri kullanır. Ders dinlenirken model çağrılmaz. Dersin sayfa ve ilaç bilgileri başka branşa uygulanmaz.
- Ana metin 5 parça, 17 bölüm, 5 vaka, 734 cümle. 40 adaydan 12 tekil çıkmış işlendi. Kapsam ve akış uyarıları sürüyor. Bağlaç %11, bölüm haritası 8/16, neden bağı %8. Bu ölçüleri artırmak için kaynak dışı ilişki kurulmadı.
- İlk kapıda bir tekrar, ardından denetimde yedi bulgu ve PDF denetiminde iki belirsiz soru düzeltildi. Metin ve PDF ikinci denetimde GEÇER. İlk PDF 26 sayfa, 3 görsel. Orijinal eşleşme %80, slayt maddesi 299/333, modern PDF %95.
- EMA 81 yeni klip, süre 46:49. Yüksek ve düşük bit hızlı sesler yaklaşık 43 ve 11 MiB. Ses tepe seviyesi −1,3 dB. −45 dB altında 1,7 sn veya daha uzun boşluk çıkmadı. GPU koruyucusu etkin, sistemin dinamik saat tavanı 1800 MHz. Belgedeki 1500 MHz bu çalışma ortamında ayarlanamadı.

## Sınamalar ve açık işler
- Kimlik, sayfa, Türkçe arama ve hedef izolasyonu için `npx tsx --test scripts/kapilar/astra.test.mts`. Tarayıcıda yerel Vite test girişi ile gerçek ders, PDF ve ses çubuğu 390×720 ve 1366×720 boyutlarında sınandı. Klasik tanıtım turu ve alt çubuk çakışması H843, sorular H844, PDF değişiminde bekleyen istek H845. 360×720 testinde indirilen içerik tarayıcı önbelleğinde doğrulandı.
- Girişli gerçek öğrenci, fiziksel telefon, servis işçisiyle tamamen ağsız açılış ve düşük bağlantı testi bekliyor. Laboratuvar yüklenme süreleri saha performansını kanıtlamaz. FPS, tampon, algılanan gecikme ve toplam üretim token maliyeti için karşılaştırmalı ölçüm gerekli.
- Telaffuz ve ton için insan dinlemesi ile doğrudan ses çözümleme erişimi doğrulanmalı. Kuşkulu klip seçimi açık. Kullanıcı dinlemeden toplu üretim yapılmaz.

## Modern PDF ikinci baskı
- Anlatım ve EMA sabit. Slayt kopyaları kaldırıldı. Yapı, uygulama, miktar, folat, DNA ve tendon karşılaştırmaları yeniden çizildi. Düzen kaynakları `meds_temp/ogrenci_ders/k3-05/astra/alt_pdf/` altında. İlk baskı `../pdf_ilk/` içinde.
- İlk pilot geliştirme ve yayın, ana tur ve dört yardımcı toplamı 322.267 yeni girdi, 91.747 çıktı, 36.157.184 önbellek isabeti. Bu toplam tek ders maliyeti olarak kullanılamaz. Sonraki ölçümde yalnız üretim turunun farkı alınır.
- İkinci baskı da51b9c28e08 bağımsız denetimden geçti. 26 sayfa, %95 takip. H846 kapsamında üçüncü sayfadaki çift bağ düzeltildi.

## Üretim altyapısı · H848
- Yeni ders ve yeniden yayın yapılmadı. Yatay tablet kontrolü eklendi. Güncel ölçü aşağıda. Yoğunluk uyarısı yazıyı küçültme gerekçesi değildir. Eski baskı korunur, yeni onay yatay denetim gerektirir.
- Ana geliştirme turu 200 model çağrısı, 29.399.168 önbellek isabeti, 177.652 yeni girdi ve 50.079 çıktı. En büyük yeni girdi 177. çağrıda 19.301 token. Konuşma geçmişi her çağrıda tekrar sayılabilir. Bunlar fatura veya kota değildir.
- 37 sayfa ve beş parça üzerinde araçsız istemin dizin kısmı 17.000 karakterden 1.019 karaktere indi. Üç PDF parçasında karakter referansını koşulsuz tekrarlamamak 6.138 karakteri önler. Toplam token tasarrufu henüz ölçülmedi.
- Sonraki izinli üretimde yeni girdi, çıktı, isabet, çağrı ve onarım turu ayrı karşılaştırılacak. Örneklemde konu geçişi, güvenlik eşiği ve tablette görsel okunurluğu denetlenecek.

## ASTRA tablet sistemi · 14 Aralık 2026
- Kılavuz ve on HTML sayfası incelendi. A, B, C, D/E, F, G, H, I, J, K düzenleri seçimlik. Öncelik orijinal ders, ardından denetlenen anlatım ve bu sıraya göre özgün görsel düzen.
- K5b hazırlığı 1194 × 834 yatay stili, yerel Türkçe yazı tiplerini ve olgu/ayrım işaretlerini verir. Yerleşimler ve kullanım kuralları ALT_PDF.md §3'te. HTML örneklerindeki içerikler hiçbir derse otomatik aktarılmaz.
- Mevcut k3-05 içinden tasarım provası, toplam dört sayfa. Özgün sayfalar 3–4 → 1, 8 → 2, 14 → 3, 36 → 4. Altı paragrafın sayfa eşlemesi, yön, yoğunluk ve sınav etiketi kontrol edildi. Yayın ve EMA değişmedi.
- Prova ve düzenlenebilir kaynaklar `meds_temp/astra/stitch/` içinde. Sonraki izinli derste özgün sayfa, doğrulanmış kazanım ve modern kartı birlikte denetle.

## K3-05 · ASTRA v2
- Ayrı anahtar ve çalışma dizini için hazırlıktan canlı denetimine kadar aynı kabukta `export MEDS_KLINIK_SURUM=astra-v2` kullan. İlk ASTRA'nın `-astra` anahtarına yazma. Ses adımı sürüm ve anahtar uyuşmazlığını reddeder.
- 12 bölüm, 5 olgu ve 11 çıkmış soru. Özgün PDF sırası, 56 paragraf ve 34 yatay tablet sayfası birlikte denetlendi. İlk ASTRA, klinik sürüm ve varsayılan seçim korunur.
- Yayın kontrolü her iki ASTRA için ayrı ses kimliğini, PDF içeriğini, paragraf ve cümle takibini karşılaştırır. Ölçümde önbellek isabetlerini yeni girdiden ayır. Çalışma kaydı `meds_temp/astra/ikinci/rapor.md`.

## Anlamadım · H858

- K3-05'in üç ASTRA sürümünde 37 yerel açıklama var. Her açıklama bir soru, üç kısa adım, somut örnek ve gerekçeli sonuç içerir. Öğrenci aynı paragrafta geçen diğer konuyu seçebilir. Panel açıkken ders durur. Dönüşte önceden çalan ses devam eder.
- Hazır açıklama önce aktif cümleden, ardından aynı paragraftaki en yakın cümleden seçilir. Başka derslerde kendi sözlükleri ve aynı paragrafın mevcut anlatımı kullanılır. Öğrencinin tıklaması model çağrısı yapmaz. Ek anlatım metindir. Yeniden dinleme özgün kayda gider.
- Denetim için `npx tsx --test scripts/kapilar/astra.test.mts` ve `npm run lint` çalıştırılır. Tarayıcıda terim aramasıyla farklı cümlelere git. Örnek, konu seçimi, tekrar listesi, duraklama ve dönüşü doğrula. Eşleşen cümle sayısı pedagojik doğruluğu tek başına ölçmez.

### K3-05 · ASTRA v3
`MEDS_KLINIK_SURUM=astra-v3` hazırlıktan yayına kadar ayrı dizin ve ders anahtarı kullanır. İlk ASTRA ve v2 korunur. Anlatım değişince denetim ve kart girdileri yenilenir. Sıra, eşleşme ve karakter denetiminden sonra her iki PDF takibi sesle sınanır. Yardım cümle ve paragraf içinde çalışır, ağ isteği yapmaz.
