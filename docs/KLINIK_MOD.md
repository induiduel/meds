# KLİNİK MOD (tüm dersler) — sesli ders kuralları ve hattı (kullanıcı kararı 2026-12-09; kapsam 2026-12-14: tam içerik işçisinin varsayılanı)

## 14 Aralık 2026 · Öncelik

KLINIK_YAZAR.md girişindeki ayrıntı, kaynak kapsamı ve geçiş kuralları ile ALT_PDF_YAZAR.md girişindeki elle tasarım ölçütleri önce gelir. Aynı oturum modeliyle çalış. Her sayfanın bağımsız kazanımlarını denetle. Önceki klinik sürümden 1,25–1,75 kat daha ayrıntılı öğret. Konu haritasını, kazanımları, doğrulanmış soru ayrımlarını ve konu bağlarını koru.


**Yeni üretim.** Denetim ve baskı adımları için `SESLI_DERS_CALISANI.md` §1 ve §3'teki kısa komutları kullan. Sayfa içindeki her bağımsız karar ayrı paragraf olsun. Sırayı, gerekçeyi, koşulu ve istisnayı kaynak sayfasında denetle. Başka bir konuda geçen ortak terim kapsam kanıtı olmaz. K5'te `denetim_kaynak.md` içindeki A numaralarını kullan. K5b'de kart bağlarını ve iki referans karakteri ALT_PDF.md uyarınca doğrula.


Tek kaynak. **Kullanıcının belirttiği her ders ve bundan sonra eklenen her ders** (branş ayrımı yok, 2026-12-14) `<tam anahtar>-klinik`
sürümüyle bu belgeden üretilir: "tam içerik işçisi" komutu bu hattı başlatır (AGENTS 22/33). Eski tam hattın süre, kelime,
çapa ve ara soru kuralları burada GEÇERLİ DEĞİLDİR. Sesli ders bitince ajan **alternatif (modern) PDF**'i üretir: `docs/ALT_PDF.md` (aşama K5b). Giriş betiği: `scripts/hat/klinik_mod/klinik.py`.

## 1. Amaç
Önce kavramı öğret. Soru sayısı hedefi yok.
- Tıp öğrencisinin kararı için mekanizmayı, ayırt ettiren bulguyu, güvenliği ve temel kazanımı koru. İlgili çıkmış ile açık hoca vurgusunu öne al. Soru çıkmamış olması eleme gerekçesi olamaz. Sınav olasılığı uydurma.
- Yoğun tabloda önce karşılaştırmanın sonucunu, sonra karar değiştiren istisnayı anlat. Doz, birim, eşik, koşul ve risk grubunu koru. Örneklem sayıları, oran dizileri, kimyasal formül ve karbon konumları yalnız doğrudan kazanım, çıkmış veya karar için gerekliyse yer alır. Salt ayrıntı sayfasına somut atlama nedeni yaz.
- Bir bölümde tek düşünce çizgisi izle. Önce öğrencinin karşılaştığı durumu kur, değişen basamağı açıkla, bulguyu anlamlandır ve gerekçeli kararla kapat. Araya başka bir konunun ayrıntısını sokma. Devam eden parçayı son sonuçtan başlat. Geri dönüş gerekiyorsa hangi yeni ayrımı açıkladığını söyle.
- Bağımsız konuyu kısa sonuçtan sonra yeni `# B:` başlığıyla aç. Sesli geçişte yeni odağı adlandır. PDF’de yeni sayfa ve ayrı başlık kullan. Aynı kaynak sayfasındaki bağımsız konuları da ayır. Olay örgüsü uğruna öykü, neden veya ilişki uydurma.
- Her ana konuya 4–6 kısa, bağlantılı cümleyle gir. Konuyu, kapsadığı grupları, ortak sorunu ve klinik önemini açıkla. Devam sayfasında veya parça sınırında girişi yineleme.
- İlk geçtiği yerde ilacı grubuna, varsa kuşağına yerleştir. Terimin anlamını ve burada neyi açıkladığını söyle. Normal işleyişten değişen basamağa, oradan sonuca ilerle. Kararı bundan sonra sor.
- Konu değişince bir ara cümle kur. Önceki sonuçla yeni konunun ortak veya değişen yönünü adlandır. Bağımsızsa odağın nasıl değiştiğini söyle. Parça başında yalnız verilen komşu bağlamı kullan. Soru isteğe bağlıdır.
- Aynı veriyi bir yerde açıkla. Grup genellemesiyle tekil istisnayı ayır. Sonraki kullanımda yalnız yeni sonucu bağla. Ad, değer, birim, süre, koşul ve olumsuzluk tutarlı kalsın.
- her parçayı **klinik vaka** ve **ilgili çıkmış** ile bitirir.
Süre ve kelime sınırı YOKTUR. Dolgu da yoktur: her cümle ya yeni bilgi taşır ya da bilgiyi anlaşılır kılar.

## 1b. Dört ilke ve öncelik sırası (kullanıcı kararı 2026-12-14; çelişkide üstteki kazanır)
1. **Doğruluk ve kaynak sadakati** — sınanabilir bilgi yalnız kaynaktan (§2b).
2. **Kapsam** — temel kazanımlar, klinik karar, güvenlik, ilgili çıkmış ve açık hoca vurgusu eksiksizdir.
3. **Anlaşılırlık** — tıp öğrencisi bulguyu yorumlar, kararın nedenini açıklar.
4. **Biçim ve akış ölçüleri** (cümle boyu, Ateşman, harita, bağlaç…) — ilk üçüne hizmet eder. Bir biçim ölçüsünü tutturmak için
   bilgi atılmaz, terim adı gizlenmez, yanlış sadeleştirme yapılmaz; ölçü tutmuyorsa cümle bölünür, olmuyorsa yazar notuna yazılır.
Yazar bu sınırların içinde **özgürdür**: sıra içi kurgu, örnek, benzetme, soru, vaka öyküsü, cümle ritmi yazarın kararıdır.

## 2b. Kaynak sınırı: sınanabilir bilgi ↔ açıklama malzemesi
- **Sınanabilir bilgi** (sayı, doz, ilaç, endikasyon, kontrendikasyon, yan etki, sınıflama, mekanizma iddiası, tanı/tedavi adımı,
  sıklık) YALNIZ kaynaktan: slayt, görsel, hoca sesi, öğrenci notu, verilen çıkmış. Kaynakta yoksa yazılmaz (kural 4).
- **Açıklama malzemesi** serbesttir ve beklenir: terimin gündelik anlamı, kaynaktaki bilgiyi anlaşılır kılan bir-iki cümlelik
  temel ön bilgi ("folik asit hücrenin yapı taşlarını yapmak için gereken bir vitamindir"), benzetme, mantık bağı, vaka öyküsü
  (yaş, cinsiyet, yakınma). Koşul: ders kitabı düzeyinde tartışmasız, kaynakla çelişmez, yeni sınanabilir iddia taşımaz, kısa.
  Vakadaki laboratuvar değeri, doz, tanı ölçütü yine kaynaktan gelir. Emin olunmayan açıklama yazılmaz, yazar notuna düşülür.
- Denetçi açıklama malzemesini "kaynakta yok" diye değil yalnız yanlışsa / çelişiyorsa / sınanabilir iddia taşıyorsa bulgular.

- Kaynağın kesinlik derecesini koru. Birlikte görülmeyi nedene, riski yasağa, sık kullanımı ilk seçime dönüştürme.
  Bağ açık değilse iki olguyu ayrı anlat. Sayı, birim, yön, olumsuzluk, hasta grubu ve istisnayı birlikte koru.

## Anlatımdan görsele


Yazmadan önce öğrencinin hangi ilişkiyi görürse anlayacağını seç. Tek başına veya birlikte kullan. Gerekiyorsa yalnız başlığa `## S: 7 | akis+resim` gibi kısa ipucu ekle. Vaka ve çıkmışta tür ve kimliklerden sonra gelir. Ayrı plan yazma. Etiketleri, konumu veya renkleri söyleme. Ekransız dinleyen de izleyebilsin.

- `akis+resim` Yapıyı tanıt, değişen basamağı ve yönü tarif et, sonucu açıkla. Zamansal sıradan nedensellik çıkarma.
- `tablo+grafik` Ortak ölçüt ve birimi ver. Aynı koşulda farkı karşılaştır, istisnanın kararı nasıl değiştirdiğini anlat. Satırları okuma. Sayısal dayanak yoksa grafik isteme.
- `olgu+tuzak` Belirleyici bulgudan karara ilerle. Benzer durumun hangi koşulda ayrıldığını göster. `cozum` için ipucu, eleme, gerekçeli yanıt sırasını koru.
- `spot` kritik bilgiyi koşuluyla kur. `ezber` öğrenilmiş ayrımı son tekrarda kısa hatırlatma ve yanıtla pekiştir. Yeni soru veya ek tur açma.
- `metin` ile gerekçeyi anlat. `madde` ile aynı eksendeki bulguları sırala. Bir örnekte birden çok araç aynı kararı açıklayabilir. İhtiyaç yoksa işaret koyma.

Birleştirme, ipuçlarını paragraf bölündükten sonra metin sürümüne bağlı `gosterim.json` içine ayırır. K5b bunları yalnız karşılık gelen paragrafa taşır. K5 ve K5c dinleyenin gerekçeyi izleyebildiğini ve gösterimin aynı ilişkiyi açıkladığını doğrular. Öneri bulunmaması hata değildir.

## 2. Yasak olan / gerekmeyen (token ve hata kaynağı)
Canlı çizim (lazer/panel), çapa, ara soru sayfası, örnek soru dosyası, çözücü, önem listesi, Öğren destesi, ayrı değerlendirme turu YOK
(yalnız kullanıcı açıkça isterse; istenmediyse raporda "atlandı — klinik mod"). Alternatif PDF'in özgün çizimleri bu yasağın dışındadır (`docs/ALT_PDF.md` §4).
Yazar JSON, kimlik, slayt çapası, okunuş yazmaz — bunları betik yapar (`klinik.py birlestir`). Ajan girdisi tek dosyadır
(`klinik/parca_NN.girdi.md` + kısa yazar kopyası `docs/KLINIK_YAZAR.md`; bu belge yazara verilmez, §1b–§4/§8 değişince yazar kopyası da güncellenir; ikisi çelişirse bu belge geçerlidir ve çelişki hata kaydıdır); ham PDF, V1 anlatımı, başka belge okunmaz. Kaynak dışı tıbbi bilgi YOK (kural 4):
sınır §2b'de (sınanabilir bilgi yalnız kaynaktan; açıklama malzemesi serbest). Klinik eksende kaynakta
yazmayan çıkarım yapılmaz. Yan etkiden gebelikte kullanım yasağı çıkarma.

## 3. Anlatım kuralları (yazar)
1. **Sıra:** sayfa sırasıyla, her sayfa kendi `## S: <no>` başlığıyla. Her sayfayı değerlendir. İçeriksiz veya salt tali ayrıntı içeren sayfada `## S: <no> atla: <somut neden>` kullan.
2. **Basitlik (zorluk kolay–orta):** cümle en çok 18 kelime (betik 22'de keser); bir cümlede bir bilgi. Terimi önce gündelik
   sözle söyle, sonra adını ver ("bakterinin çoğalmasını durduran, yani bakteriyostatik"). Mekanizmayı adım adım, neden–sonuç
   zinciriyle anlat. Benzetme yalnız doğruysa ve kısa ise. Ölçüt: Ateşman okunabilirliği ≥ 50 (kapı ölçer).
3. **Klinik eksenler (her ilaç/grup için kaynak izin verdiği kadar):** en çok kullanıldığı klinik tablo; en etkili olduğu klinik;
   kullanılamayacağı/kontrendike olduğu durum; en zararlı olduğu klinik (risk grubu: çocuk, gebe, yaşlı, böbrek/karaciğer
   yetmezliği, G6PD, etkileşim); ne zaman ve neden seçilir; benzerlerinden farkı ve ayırt edici özelliği; dikkat edilecek nokta
   (izlem, doz ayarı, etkileşim). Bunlar ayrı başlık listesi değil, anlatımın içinde "bu yüzden klinikte…" diye bağlanır.
4. **Vaka paragrafı (her parçada ≥1, `## S: <en ilgili sayfa> vaka`):** kısa hasta öyküsü (yaş, cinsiyet, yakınma, ek durum)
   → soru ("hangi ilacı seçersin / hangisini vermezsin?") → cevap → neden (ve en çok karıştırılan seçenek neden yanlış).
   Vaka bilgisi kaynaktaki endikasyon/kontrendikasyon/yan etkiden kurulur.
5. **Çıkmış paragrafı (`## S: <sayfa> cikmis <id,…>`):** parça girdisindeki her tekil çıkmış bir kez (konu dışıysa atlanır) sesli
   anlatılır, **okunmaz** (H802, kullanıcı kararı 2026-12-09): soru kökü ve şıklar söylenmez; öğretmen/doktor gibi
   **sınavın neyi yokladığı → çözmek için ne bilmek gerektiği → nedeni (mekanizma) → en çok karıştırılan nokta** anlatılır
   ("Sınavda sülfonamidin yenidoğanda neden verilmediği soruldu. Bunu çözmek için bilmen gereken: …, çünkü …").
   "banka", "soruda", "şık", "doğru cevap", "soru kökü" sözcükleri ve "şöyle bir soru soruldu" kalıbı YASAK (kapı `[cikmis_uslup]`).
   Aynı bilgiyi yoklayan çıkmışlar tek paragrafta toplanır. `dogrulanmis=evet` olan çıkmışın bilgisi anlatılan cümlenin sonuna
   `[ç:<id>]` konur ve hemen ardından özgün bir uyarı cümlesi gelir ("… çıkmış sınavda sorulmuştur."); doğrulanmamış
   çıkmışta `[ç:]` konmaz (H96).
6. **Giriş/son tekrar:** ilk parça 3–6 cümlelik yol haritası (dersin ilaç grupları ve klinik önemi); son parça `# B: Son tekrar`
   bölümünde en kritik 8–15 klinik bilgiyi kısa cümlelerle toplar (yeni bilgi yok).
7. **Dil ve imla:** sade, saygılı, **samimi bir doktor/öğretmen** dili, "sen" hitabı; robotik, madde okur gibi anlatım YOK (§3.11). Türkçe imla (TDK), ilaç adı Türkçe yazımla (siprofloksasin,
   sülfametoksazol). Rakam, yüzde, Yunan harfi, parantez yazılabilir — betik okunuşa çevirir; ama kesir/oran ("5:1"), birim
   ("mg/kg"), aralık sözle yazılır ("beşe bir oranında", "kilogram başına miligram"). Kısaltma ilk geçtiğinde açık adıyla;
   sesli metinde mümkünse açık ad. Kısaltma hep standart yazımıyla yazılır (UDP, ALT); okunuşunu yazar yazmaz, betik
   genel kullanımda söylendiği gibi okur (UDP → "Udepe", HIV → "hiv"; H803), tireli kısaltmada tirede kısa durak verir (B-UGT → "Be, Ugete"; H809). Yasak: markdown, madde imi, "slaytta/PDF'te", "hoca vurguladı" (kanıtsız), çeviri mecaz
   (imza, motor, fren, anahtar oyuncu), "bu ilaç/bu durumda" diye adsız paragraf açılışı, papağan tekrar.

7b. **Slaytın sözcükleri (kullanıcı kararı 2026-12-10, H805):** PDF takibi sesteki cümleyi slayttaki satıra SÖZCÜKLE bağlar.
   Öğretim için seçilen madde, anlatıldığı cümlede **slaytta yazan adıyla** anılır; sade anlatım o adın yanına gelir, yerine
   geçmez ("Benign rekürren intrahepatik kolestaz, yani iyi huylu ve tekrarlayan tür"; yalnız "iyi huylu tekrarlayan
   kolestaz" değil). Listeyi tek sözcükle özetleme ("sızıcı hastalıklar"): granülomatöz hastalıklar, karsinom, lenfoma,
   amiloidoz adlarıyla sayılır. Slaytta kısaltma varsa (TPN) cümlede kısaltma da geçer. Seste adıyla geçmeyen madde PDF'te
   işaretlenemez; takip kapısı T8 bunu sayar (>%25 UYARI). İşaret sayısını artırmak için tali bilgiyi geri ekleme.

8. **Dahiliye (iç hastalıkları, kullanıcı kararı 2026-12-09):** klinik eksenler hastalık için: hastayı nasıl tanırsın (en tipik
   tablo, alarm bulgusu); en çok neyle karışır ve nasıl ayırırsın; hangi test ne zaman, neden (ilk test / kesin tanı); tedavide
   ilk seçim, ne zaman neyi vermezsin; komplikasyon ve acil durum; sınavda tuzak. Vaka: hasta öyküsü → "tanın ne / ilk ne
   yaparsın / hangi tetkik?" → cevap → neden. Sınırlama yok, ama her bilgi dersin içinde **bir kez** anlatılır.
8b. **Öteki branşlar** (patoloji, mikrobiyoloji, fizyoloji, biyokimya, halk sağlığı, cerrahi…): her bilgi kaynağın izin verdiği kadar hastaya bağlanır — bu bulgu/mekanizma hastada neye yol açar, hangi belirti, laboratuvar ya da görüntüyle karşına çıkar, neyle karışır ve nasıl ayrılır, tanıda/tedavide ne işe yarar. Etken için: kimde, nasıl bulaşır, tipik tablo, tanı, tedavi, korunma. Kaynakta klinik karşılığı olmayan temel bilgi sade anlatılır; klinik bağ UYDURULMAZ. Vaka yine kaynaktaki bilgiden kurulur (kullanıcı kararı 2026-12-14).
9. **Kendi içinde tekrar YOK (kullanıcı kararı 2026-12-09):** önceki parçada anlatılan bilgi yeniden anlatılmaz, yalnız bir
   cümleyle bağlanır ("az önce gördüğümüz portal hipertansiyon burada da…"). Sayfa dizini (`icindekiler.md`) hangi bilginin
   hangi parçada olduğunu gösterir. Kapı ≥%80 ortak köklü cümleyi `[tekrar]` HATA sayar. **Öğretim amaçlı yineleme tekrar
   DEĞİLDİR** ve ölçülmez: "Son tekrar" bölümü, vaka ve çıkmış paragrafları (bilgiyi uygulatır), "Kısacası/Tuzak/İpucu/Hatırla"
   cümleleri. Yazar bunlarda bilgiyi yeniden söylemekten kaçınmak için cümleyi eğip bükmez.
10. **Hoca sesi ve öğrenci notu:** girdide "Hocanın bu sayfalarda söyledikleri" dökümü ve "ÖĞRENCİ NOTU" görseli (slayta
   derste elle yazılan ekler) varsa ikisi de anlatıma işlenir: hocanın örneği, açıklaması, "sınavda sorarım" uyarısı;
   notun eklediği bilgi. Döküm konuşma dilidir — bilgiyi al, sözü kopyalama; anlaşılmayan yeri yazma. "Hoca vurguladı" yalnız
   dökümde açıkça söylendiyse. Kaynak dışı bilgi yine YASAK (kural 4: kaynak = slayt + hoca sesi + öğrenci notu).

11. **Öğreten akış (kullanıcı kararı 2026-12-11; ek bölüm/tur YOK, aynı yazımda):** madde okur gibi değil öğretmen gibi.
   İlk cümlede hedefi belirt. Bölüm değişiminde dinleyici, yeni konunun neden şimdi geldiğini anlayabilmeli.

12. **Yön verme ve tablo:** kalıp açılış veya kapanış zorunlu değildir.
   Yan etki/kontrendikasyon mümkünse mekanizmaya "çünkü/bu yüzden" ile bağlanır (kaynakta yoksa uydurulmaz). Karşılaştırma
   tablosu ilaç ilaç değil eksen eksen anlatılır (kararı değiştiren özellik ve istisna). Betik ölçüsü `kapi_rapor.json` `yon`
   (harita, toparlama ≥%80 bölüm; mekanizma bağı ≥%50) yalnız UYARI. Taban (2026-12-12, eski dersler): harita/toparlama
   ≈0, bağ %14–43. Önce TEK derste dinletilir (§8).

13. **Dinleyerek çözme:** Her yeni kavramda öğrencinin takılacağı noktayı seç. Ön bilgiyi kısa bir açıklamayla tamamla,
   sonra ayrımı vakada kullandır. Yanıtı gerekçelendiren bulguyu adlandır. Görselde nesneyi, değişimi ve anlamını
   ekranı görmeyen de izleyebilsin. Aynı açılışı harita ve parça girişi için iki kez yazma.
   Yazarken her sayfayı kendi girdisiyle karşılaştır (§2b). Ayrı plan, kontrol çıktısı veya ek tur üretme.

## 4. Yazar çıktı biçimi (`klinik/parca_NN.md`)
```
# B: Sülfonamidlerin etki mekanizması
## S: 6
Bakteriler çoğalmak için folik asit adlı bir vitamini kendileri üretmek zorundadır.
Sülfonamidler bu üretimin ilk basamağını durdurur. [ç:be2d8c6f55c3]
Bu bilgi çıkmış sınavda sorulmuştur.
## S: 9 vaka
Yirmi beş yaşında, gebeliğinin son ayındaki bir kadın idrar yolu enfeksiyonuyla geliyor. …
## S: 1 atla: kapak alıntısı
```
Satır başına bir ya da birkaç cümle; boş satır serbest. Başka işaret, JSON, kimlik YOK.

## 4b. V1'i olmayan ders (yalnız klinik sürüm) ve kaynak hazırlığı
- `meds_temp/ogrenci_ders/<k>/orijinal.pdf` + `sayfalar.json` (pdftotext sayfa başına) + `klinik/meta.json`
  (`key` tam anahtar EKSİZ, `no`, `baslik`, `deckId` = `k3p-<key>`, `dosya` {path, name, pages, fileId}); sanal deste
  `src/services/lecturePdfLocator.ts` `SANAL_DESTELER` ve PDF `meds_downloads/drive_root/<path>` (yerel + Oracle).
- **Okuma ve model bütçesi** Önce dosya üstverisi, yerel PDF metni, not farkı ve mevcut dökümle eşle. Sürümü belirsiz önbelleği doğrula. Bir parça için yalnız yeni notu, ilişkili döküm kesitini ve gerektiği kadar çevre bağlamı bir kez ver. El yazısı belirsizse özgün sayfaya dön. Açık eşleşmeye model çağırma.
- Klinik hattın tüm yorum, yazım, görsel tasarım, onarım ve bağımsız denetim görevleri yalnız oturumda seçilen modele verilir. Geçit model seçicisini ve diğer sağlayıcıları kullanma. Uygun ajan yoksa başka modele geçme. Ajan bağımsızlığını ayrı görev ve bağlamla koru. Doğruluk ve güvenlik önce gelir. Yalnız kanıtlı eşleşmeyi kullan, belirsizliği işaretle. Yeni girdi, çıktı ve düzeltme turunu ayrı ölç.
- Ek öğrenci kaynağının bağlantısı yerel `../meds_temp/ogrenci_ders/DRIVE_KAYNAK.md` dosyasındadır. İlgili kurulun kökünde ve branş klasörlerinde not PDF’lerini, `Sesler/` altında ders kayıtlarını ara. Önce ad ve tarihle daralt. Adsız kayıtları program ve içerikle doğrula. Öğrenci PDF’inde orijinalden farklı not olup olmadığını kontrol et. Erişilemeyen kaynağı “yok” sayma.
- K0 öncesinde öğrenci Drive’ında ders ve tarih eşleşmesini doğrula. Paylaşılan ses ve notu ayrı ayrı kontrol et. Eşleşen mevcut dökümü ve not görsellerini yeniden kullan. Eksikse aşağıdaki hazırlığı uygula (ses için kural 10). Erişim veya eşleşme sorununu kaydet. K1 öncesi ilgili kesitlerin girdiye geçtiğini doğrula.
- Hoca sesi: `scripts/uretim/ogrenci_drive/hoca_dokum_gpu.sh <ses> klinik/hoca.json` (GPU, ders başına ~2 dk); `hazirla`
  dökümü 120 kelimelik pencerelerle slayt köklerine göre parçalara dağıtır (parça başına ≤1400 kelime).
- Öğrenci notu (slayt çıktısına pembe kalemle yazılmış PDF): `klinik/ogrenci_not/not_sNN.png` yalnız mürekkepli sayfalar
  (renk sayımı; tam not PDF'i yazara okutulmaz — token).

## 4c. Eski dış ajan sürümleri (yalnız arşiv, yeni klinik işte kullanılmaz)
Ders yerine `<k>-ag-<etiket>` yazılır (`klinik.py hazirla k3-01-ag-luna`). Kaynak, görsel atomları, çıkmış ve cümle kimlikleri
tabandan (`k3-01`) gelir; çıktı `meds_temp/ogrenci_ders/<k>-ag-<etiket>/klinik/`, yayın anahtarı `<k>-ag-<etiket>`
(`-klinik` sürümüne yazılmaz, `yalniz-yonetici` doğar). Taban klasörü kopyalanmaz. `klinik.py istem` talimat + girdiyi tek
dosyada verir. `yayinla` ön koşulu: kapı 0 HATA + `denetim_<etiket>.json` GEÇER (yazar olmayan denetçi) + `ajan.json` (model adı).
Ajan sürümünde ek UYARI: Ateşman < 70. Ajanın okuduğu tek belge: `docs/DIS_AJAN_SESLI_DERS.md`.

## 5. Aşamalar (sıra; ölçüm her aşamada `scripts/hat/tam_hat/olcum.py basla|bitir <ders> klinik_<aşama>`)
| # | aşama | kim | komut / çıktı | kapı |
|---|---|---|---|---|
| K0 | hazırlık | betik | `klinik.py hazirla <k>` → `klinik/parca_NN.girdi.md`, `plan.json`, `gorsel/` | — |
| K1 | yazım | parça başına 1 `icerik-yazar` ajanı (paralel, Sonnet; tur tavanı 12) | `parca_NN.md` | — |
| K2 | birleştirme | betik | `klinik.py birlestir <k>` → `konusma_v2.json` (okunuş, çapa, kimlik) | — |
| K3 | kapı | betik | `klinik.py kapi <k>` | 0 HATA |
| K4 | onarım | yalnız hatalı cümleler, YENİ kısa `icerik-yazar`; tek girdi `klinik/onarim.md` (kapı ya da `klinik.py denetim` yazar: dosya + satır + iş, H832/H838) | `parca_NN.md` düzelt → K2–K3 | 0 HATA |
| K5 | metin denetimi | ders başına 1 `icerik-denetci` (yazar olmayan); tek girdi `klinik/denetim_girdi.md` (kapı 0 HATA'da yazar: görev, kapsam adayları, yazar notları, kimlikli metin) + `denetim_kaynak.md` | `denetim.json` (`karar`, `metin` sürümü, her kapsam adayına karar, kanıtlı bulgular) → `klinik.py denetim <k>`; KALIR → K4 → K3 → K5 | GEÇER |
| K5b | alternatif PDF | K1 yazarı ya da ayrı ajan (PDF'i AJAN tasarlar; betik yalnız denetler); denetimden GEÇMİŞ metinden kurulur | `alt_pdf.py hazirla` → ajan `alt_pdf/modern.pdf` → `alt_pdf.py kapi` (`docs/ALT_PDF.md`) | 0 HATA |
| K5c | PDF denetimi | 1 kısa `icerik-denetci`; tek girdi `alt_pdf/denetim_girdi.md` | `alt_pdf/denetim.json` (`karar`, `pdf` sürümü) | GEÇER |
| K6 | yayın + ses | betik | `klinik.py yayinla <k> [--yerel]` (ön koşul: kapı 0 HATA + denetim GEÇER, ikisi de bu metin sürümü için) → EMA GPU (§6) → cümle/kelime zamanı → `pdf_isaret --zorla` → `takip_kapisi` → `alt_pdf.py isaret` (ön koşul: PDF kapısı + PDF denetimi) | 0 HATA |
| K7 | canlı | betik | `canli.py <k>` (kuru) → `--uygula`: rsync + Oracle `dersler.json`/`kayit.json` kaydı + doğrulama (H790, H831). Commit ve `dagit.sh --sessiz` yalnız kullanıcı söylerse | TAMAM |

Sıra bağlayıcıdır: metin denetimden geçmeden PDF kurulmaz (PDF yanlış metni çoğaltır); metin değişirse `metin` sürümü tutmaz,
kapı raporu ve denetim kendiliğinden bayatlar, `yayinla` durur. Bu kuraldan önce yayımlanmış dersin yeniden yayını yalnız UYARI alır.

Kapı (`klinik.py kapi`): anlatım kapısı sınırsız kipte (`MEDS_METIN_MAX_W` yüksek, `MEDS_CAPA_BOS_TAVAN=1.0`; imla, okunuş,
üslup, yineleme aynen) + kapsam (her sayfa anlatıldı ya da gerekçeyle atlandı) + doğrulanmış çıkmışların hepsi işaretli +
yalnız doğrulanmış `[ç:]` + HER parçada ≥1 vaka + `Son tekrar` bölümü + cümle ≤ 22 kelime + Ateşman ≥ 50 (bölüm < 40 HATA) + `[ic_not]` (iç
süreç/doğrulama dili öğrenci metninde, H826). Satır düzeyi kapsam (`kapsam_satir`: kökleri derste geçmeyen kaynak satırı; dolu
`atla` sayfası) UYARI'dır ama denetçi her adaya karar yazmak zorundadır; Tali kimya veya istatistik için denetçi ilgili gerekçeyi seçer. "eksik" varken denetim GEÇER olamaz (H838). Rapor `klinik/kapi_rapor.json` (`uyari`, `cikmis_anlatilmayan` alanlarıyla; ajan
konsolu değil bunu okur). Kalıp açılış (aynı üç sözcükle ≥5 cümle) UYARI. Akış ölçüsü (§3.11, betik, token yok, yalnız UYARI): soru/bağlaç/ipucu oranı + cümle uzunluğu
sapması → `kapi_rapor.json` `akis`; UYARI K4'ü tetiklemez (yeniden yazım turu açılmaz), yalnız sonraki dersin kural ayarına girer.

K5 denetiminde başlıkları kaldırarak her konu ve parça sınırını oku. Yeni kavramın dayanağı, geçiş veya istisnanın kapsamı anlaşılmıyorsa iki komşu cümleyi belirt. İlk tanıtımları, yinelenen değerleri ve hoca atıflarını kaynakla karşılaştır. Soru oranını artırmak için soru ekleme.

### K0–K5c veri paylaşımı ve yeniden denetim

- `bilgi.json` yerel çalışma dizinidir. K0 sayfa metnini, görsel kanıtı, notu, parça dökümünü ve çıkmış kimliklerini eşler. K3 paragraf, cümle kimliği ve vurgu adaylarını ekler. K5b aynı metinle eşleşen işaretleri kullanır. İşaretler kanıt veya onay değildir. Dosyayı yazara ayrıca okutma.
- K0 yalnız aynı parçadaki aynı tür ve birebir aynı görüntüyü bir kez gösterir. Önceki sayfanın sonu ve sonraki sayfanın başı geçiş içindir. Kalan döküm uyarısında ilgili kesitin ders ve sayfa bağını K1 öncesi kontrol et. Ses kaynağını değiştirme. K5 eşleşmeyen ekleri de inceler.
- K5 ve K5c ilk geçişte tam denetim yapar. Aynı bağımsız denetçi önceki tam incelemeye hâlâ sahipse, KALIR sonrası `yeniden_incele.md` kullanılabilir. Kaynak veya yapı değiştiğinde, blokların dörtte birinden fazlası değiştiğinde ya da ilişkili inceleme en az yarıyı kapsadığında tam brif kullanılır. Önceki bulguların tümü, her kapsam kararı, genel tutarlılık ve güncel sürüm onayı zorunludur. Belirsizlikte tam denetim. Hiçbir karar otomatik devralınmaz.
- K5c sonrasında `adim.py kontrol <k>` ile güncel kartlı PDF ve metin denetimlerini doğrula. K6 yayın kontrolleri ayrıca çalışır.

Sesli metinde kök ve şık okunmaz. Modern PDF tam soruyu ayrı okuma sayfasında gösterir. Her farklı doğrulanmış sorunun çözümünü kendi anlatım cümlesine bağla.

## 6. Ses (EMA, GPU — kural 10 istisnası, klinik modda tam yetki)
Tek komut: `bash scripts/hat/klinik_mod/ses.sh <tam anahtar>-klinik …` (aşağıdaki yordamın hepsini yapar).
EMA her zaman GPU'da: `meds-ema` durdurulur, yerel işçi `MEDS_EMA_SUNUCU=http://127.0.0.1:3000 bash
scripts/uretim/patoloji_cozucu/cozucu_ses_gpu.sh <abs>/scripts/uretim/sesli_anlatim/ema_isci.py bekle` ile koşar, bitince PID ile
durdurulup `meds-ema` geri açılır (`pkill -f` kendi kabuğunu öldürür). Kelime zamanı GPU'da `.venv-hizala` + `LD_LIBRARY_PATH`
(H792). Uzun ders kuyrukta beklemez: ses işi yalnız bu dersin anahtarı için koşar. Koruyucu kapalıysa açılır; CPU'ya düşülmez.

## 7. Arayüz
`-klinik` eki ders sürümüdür (`CD_SURUM_RE`): ana dersin altında "KLİNİK" adıyla seçilir, varsayılan (güncel) sürüm olmaz,
ayrı ders sayılmaz. Başlık `<ders> · Klinik mod`.

## 8. Tek seferde doğru (yeniden çalışmayı önleyen kurallar — H795)
- Mekanik kapı hataları (rakam, simge, parantez, Yunan, çapa, kimlik, çok cümle) yazara bırakılmaz; betik çevirir/atar.
- Yazar yalnız kendi parçasını yazar; parçalar paralel, girdi ≤ 8 sayfa / ≈1.600 slayt kelimesi (eksiksiz yazılabilir boy).
- Kapı hatası olan parça yeniden yazılmaz, yalnız hatalı cümle düzeltilir.
- Zorluk hedefi yazımın kuralıdır (cümle ≤ 18 kelime, terim önce tanım) — sonradan sadeleştirme turu gerekmez.
- Paragraf "Bu sayfadaki tablo…" diye açılmaz; tablonun adıyla açılır ("Sülfonamidlerin kullanım tablosu …", H434).
- Çıkmış uyarısını yazar genel kalıpla yazarsa ya da hiç yazmazsa betik V1'in özgün uyarısını koyar; yazar kalıp çeşitlemekle uğraşmaz.
- Tablo satırlarında aynı kısa hüküm tekrar ederse betik önceki cümleyle birleştirir (bilgi kaybı yok).
- Paragraf (= EMA klibi) en çok 150 kelime; uzun tablo anlatımını betik cümle sınırından böler (H796, GPU belleği).
- Kısa bağlam (H806) için ChatGPT yazarına yalnız parça dosyalarını, bağımsız ChatGPT denetçisine denetim girdisini ver. Kapıyı betik çalıştırır.
- Yeni kural ya da yeni branş önce TEK derste: ses üretilir, kullanıcı dinler, onaydan sonra toplu üretim (H802: onaysız 11 dersin metni ve sesi yenilendi).
- Görsel süzgeci (2026-12-12): yazı şeridi (en/boy > 4 ya da boy < 130 px), smask ve şablon görseli yazara gitmez; PNG 512 px (metni < 30 kelime olan sayfada 1024 px: bilgi görselin içindedir, H838).
  k3-05 30 → 16, k3-06 26 → 6 görsel sayfa. Slayttaki renkli vurgu pdftotext'te kaybolur (bilinen sınır).
- Tur ölçümü: K1/K4 bitince her ajanın tur sayısı `olcum.py bitir … --tur <en çok> --not "turlar: 2,3,…"`; >3 turlu parça
  brif/girdi sorunu sayılır, nedeni sonraki derse işlenir.
- Okunuş tek kaynaktan (H828): `birlestir` sayı/birim/kesir/sıra sayısı/iyon okunuşunu `ses_ortak/fonetik_on`'dan alır, yerel kural yalnız kalanı çevirir; hatta özel sayı kuralı yazılmaz. `hazirla` girdide boş satır yığınını ve yinelenen alt bilgiyi atar, tablo sütun hizasını korur.
- Bilinmeyen kısaltma kapıda HATA verirse `src/data/kisaltma_sozluk.json`'a okunuşu eklenir (yazar değil, ana oturum).

## 8b. İlk koşu ölçümü (2026-12-09, k3-05/06/31)
| ders | sayfa | parça | kelime | ≈dk | Ateşman | vaka | yazım token | ilk kapı HATA → elle |
|---|---|---|---|---|---|---|---|---|
| k3-05 | 37 | 6 | 7.842 | 65 | 66,0 | 21 | 621k | 20 → 1 |
| k3-06 | 40 | 6 | 6.777 | 56 | 67,2 | 13 | 610k | 26 → 1 |
| k3-31 | 58 | 8 | 11.462 | 95 | 65,4 | 24 | 812k | 34 → 2 |
Yazım duvar saati ~2,5 dk (paralel). Eski tam hatla karşılaştırma: ders başına ~1,5M token ve 330–700 ilk kapı hatası.

## 9. Yol haritası
- Kurul 3 farmakoloji (k3-05, k3-06, k3-31) ilk klinik sürüm 2026-12-09.
- Sonraki: Kurul 2 farmakoloji dersleri (yalnız kullanıcı isterse); öğrenci notu / hoca sesi geldiğinde parça girdisine eklenir.
- 2026-12-14: kapsam tüm derslere genişledi (§3.8b); alternatif PDF aşaması K5b eklendi. İlk modern PDF TEK derste üretilip kullanıcıya gösterilir (§8), eşikler o derste ayarlanır.
- Ölçüm defteri (`meds_temp/hat_olcum/asamalar.jsonl`) her derste K1/K4/K5 token ve hata sayısıyla doldurulur; K4 turu
  0'a inene dek kurallar §3/§8'e işlenir.

## Ders sonu soruları (H888)

Konu ve son tekrar kesintisiz tamamlanır. Ardından **Ders bitti** uyarısı gösterilir. Öğrenci **Dersi bitir** veya **Sorulara geç** seçer. Yalnız doğrulanmış çıkmışlar kullanılır. Soru bölümü dışında öğrenciye çözüm okunmaz. Soru yoksa bölüm ekleme.

- Her çözümü ayrı bir paragrafta tut. Konu bilgisini ve sonraki konuya geçişi bu paragrafa koyma. Soru kimliğini çözümün ilk cümlesine bağla. Yeni derslerde çözümleri son tekrardan sonra sırala. Eski kayıtlarda oynatıcı ilgili ses aralıklarını sona alır.
- Modern PDF’de her tam soru ve onu izleyen çözüm sayfası birlikte ders sonuna taşınır. Çözüm kartında yalnız o sorunun ses bağı bulunur. Baskıdan sonra metin takibini yeniden eşleştir. Daha önceki bölüm içi soru talimatları yerine bu sıra geçerlidir.
- K6 sırasında soru kökü ve bütün seçenekler ayrı EMA kaydına okunur. Yanıt bu kayda girmez. Öğrenci seçim yapana veya geçene kadar çözüm başlamaz. Aynı paragraftaki eski sorularda sonraki sorunun ilk cümlesi önceki çözümün bitişidir.
- Denetimde soru ve çözüm çiftlerinin sayısını, sırasını, ses sınırlarını, bitirme, geçme ve dinleme seçeneklerini sınayın. Kapanışta gerçek medya süresini kullanın.
