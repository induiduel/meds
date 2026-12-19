# Hata defteri — on_yuz_oynatici_ders (sesli ders oynatıcısı, ders ekranı, ders hattı ön yüz kayıtları)

> Tam metin (kelimesi kelimesine taşındı, 2026-11-16; `hatalar/on_yuz.md` 4 konuya bölündü). Dizin: `docs/KURUL2_YAPILMAYACAK_HATALAR.md`.
> Yeni madde bu dosyanın SONUNA `## H<n> — …` başlığıyla eklenir + dizinin sonuna tek satır.

## H82 — Çıkmış soru penceresi şık seçilince kayboldu, ders sürmedi (2026-10-27, sınamada yakalandı)
- **Belirti:** Slayt 3'teki chip'e basıp şık seçince pencere kapandı, görünüm slayt 1'e döndü, ses sürmedi.
- **Kök neden:** Pencere durumu slayt katmanındaki chip bileşenindeydi. Ses durunca görünüm canlı konuma döndü, PDF
  görüntüleyici ekran dışı slaytı (chip + pencere) kaldırdı; durum ve "çalıyordu" bilgisi kayboldu.
- **Çözüm / kural:** Durum modül düzeyinde (`useSyncExternalStore`), pencere `CdCikmisPencereKok` ile `document.body`'ye
  portal; sanal listede çizilen bileşen kalıcı durum tutmaz. Sınama: çalarken aç → ses durur, kapat → aynı saniyeden sürer.

## Sesli derste geri oku "Ders çalış"a atıyordu (2026-10-27)
- **Belirti:** Sesli ders listesinden bir ders açılıp geri oka basılınca liste yerine "Ders çalış" sayfası açılıyordu.
- **Kök neden:** Ders içindeki geri oku her zaman ders ayrıntı sayfasına (`ders_detay`) gidiyordu; o sayfanın geri bağlantısı da kurul/branş merkezine çıkıyordu. Liste doğrudan derse açıldığı için ayrıntı sayfası hiç görülmeden araya girip yolu bozuyordu.
- **Çözüm / kural:** Uygulama içinden gelindiyse (`navigateTo` `__icGezinti` bayrağını koyar) ok `history.back()` yapar; doğrudan bağlantıyla açıldıysa ayrıntı sayfasına gider. Geri düğmeleri sabit hedefe değil, geldiği yere dönmelidir.

## Sesli derste canlı konum bazen çalışmıyor / bozuk çalışıyordu (2026-10-27)
- **Belirti:** Okunan cümle bazen izlenmiyor, bazen metin yanlış yere atlıyor, "Canlı konuma dön" kendiliğinden çıkıyordu.
- **Kök neden:** (1) Paragraf henüz çizilmemişken kaydırma tek denemeyle vazgeçiyordu. (2) Gizli (display:none) bölmede ölçüm sıfır çıkıp yanlış konuma kaydırıyordu. (3) Yerleşim kaynaklı küçük scroll olayları elle gezinme sayılıp takibi 8 sn durduruyordu.
- **Çözüm / kural:** Eksik öğede kısa aralıkla yeniden dene; sıfır boyutta kaydırma yapma; 3 px altı scroll farkını kullanıcı eylemi sayma. Yeni takip/kaydırma kodu bu üç durumu karşılamalı.

## H117 · Tam ekranda ayar düğmesi araç şeridini göstermiyordu (2026-10-27)
- **Belirti:** Sesli ders tam ekranda sağ üstteki ayar düğmesine basınca şerit açılmıyor, kenarda ince "s." şeridi kalıyordu.
- **Kök neden:** `.cd-pdf-bar` `container-type: inline-size` taşıyor; tam ekranda mutlak konumlanınca genişliği 0'a çöküyordu. Ayrıca `:is(> svg, …)` geçersiz seçiciydi, kural tümden atılıyordu.
- **Çözüm/kural:** tam ekran şeridinde `container-type: normal; width: max-content`; seçici düzeltildi. Mutlak konumlu öğeye `container-type: inline-size` verilirse genişlik açıkça verilir; `:is()` içinde başa combinator yazılmaz.

- **Geri düğmesi gelinen listeye dönmeli (2026-10-27):** Sayfa başlığındaki sabit `geri` hedefi her zaman push yapıp gezinme yığınını bozuyordu (liste→ders→Geri ≠ liste). Geri hedefi için `geriHedefe` kullanılır; sabit hedefe doğrudan `navigateTo` yok.

## H111g · İzleme hızı kaydırıcısı: dokunma hedefleri 10–19 px, boş durumda imleç metinle çelişiyordu (2026-10-28, Sınav planı/Bitirdiklerim)
- **Belirti:** Telefonda hız durakları (1×…2,5×) 19 px, kaydırıcı rayı 10 px yüksekti; seçim yokken metin "kalan süre 1× gösteriliyor" derken imleç 1,5×'te duruyordu.
- **Kök neden:** `IzlemeHizi.tsx` boş değer için `?? 1.5` kullanıyordu; `takip.css` rayın ve durakların görünür boyutu dokunma alanı olarak bırakılmıştı.
- **Çözüm:** boş durumda imleç 1×; ray `padding: 9px 0` + `background-clip: content-box` (görünüş aynı, 28 px dokunma), duraklara `::before` ile 40 px dikey alan + `min-width: 40px`. Bugün akışındaki "Tümü" bağlantısı (14 px) negatif kenar boşluklu 40 px alana alındı (`today.css .t15-more`). Takvim, kronometre ve tam ekran ayarlarındaki `kre-tgl` anahtarlarına `aria-label` eklendi (adsız düğme).
- **Kural:** Görünür öğe küçük olabilir ama dokunma alanı ≥40 px (dolgu/`::before`); yer tutucu değer ile açıklama metni aynı varsayımı göstermeli; her `role="switch"` düğmesinin erişilebilir adı olur (label içi olmak yetmez).

## H111p · Sesli derste hatalı adreste sunucu hata kodu ham gösteriliyordu (2026-10-28, Ders çalış)
- **Belirti:** `/dersler/canliders/kurul1/<eski/hatalı anahtar>` açılınca ekranın ortasında yalnız küçük harfle "geçersiz ders" yazıyordu.
- **Kök neden:** `CanliDersDers.tsx` hata durumunda `fetch` hatasının `message` alanını (sunucunun iç kodu `{error:'geçersiz ders'}`) olduğu gibi basıyordu.
- **Çözüm:** "geçersiz ders / bulunamadı / 400 / 404" öğrenciye "Bu adreste bir sesli ders yok. Bağlantı eski ya da hatalı olabilir; listeden dersi seçebilirsin." olarak çevrilir; liste düğmesi kalır.
- **Kural:** Sunucu hata kodu (`error` alanı) öğrenci metni değildir; ekranda bilinen hatalar Türkçe açıklamaya çevrilir, bilinmeyen hata için genel cümle kullanılır.

## H111q · Sesli ders telefonda: başlık 75 px'e sıkışıyor, Kalem düğmesi eziliyor, bölme hızlı düğmeleri 23×21 px (2026-10-28, Ders çalış)
- **Belirti:** 375 px'te üst bar başlığı "Tümör …" (75 px), PDF şeridinde Kalem düğmesi 25 px'e ezilip boş daire görünüyor, dosya adı 18 px'e inip "1…" kalıyordu; Metin/PDF ayracının hızlı düğmeleri (35/50/65, yön, sıfırla) dokunmatikte 23×21 px.
- **Kök neden:** `.cd15-ad` tek satır `nowrap` + yanında 4–5 sabit simge düğmesi; `.cd15-pb` `flex: none` almadığı için `flex-shrink` ile küçülüyordu; `.cd-pdf-ad` dar kapta gizlenmiyordu; `.cd-ayrac-hizli button` için dokunmatik boyutu yoktu.
- **Çözüm:** `styles/v15/sesli.css` telefonda başlık iki satıra sarılır (16 px, line-clamp 2); `.cd15-pb { flex: none; min-width: 32px }`; `@container (max-width: 460px)` dosya adı gizli. `canli-ders.css` `(pointer: coarse)` hızlı düğmeler 36×36.
- **Kural:** Esnek şeritteki simge/düğmeler `flex: none` alır, yalnız metin öğesi küçülür; metin öğesi 40 px altına inecekse gizlenir ya da sarılır.

## H330–H334 — Sesli ders araç çubukları kalabalıktı (2026-10-28, sayfa denetimi; kullanıcı isteği)
- **Belirti:** Masaüstünde üst çubukta 11 düğme (görünüm, A−/A+, yıldız, bilgi, tam ekran, ayar, ⋯), PDF çubuğunda Çıkmış/Kalem/tema/zoom; telefonda üstte 4 simge.
- **Çözüm/kural:** Görünür kalanlar ders boyunca sık dokunulanlar: görünüm kipi, tam ekran (masaüstü), Çıkmış, Kalem, yakınlaştırma (masaüstü). Seyrekler `CdTasmaMenu` ⋯ menüsünde: yazı boyutu (menü açık kalır, değer yazar), yıldızlı paragraflar, terim yardımcısı (✓; açıkken çubukta etkin göstergesi), görünüm ayarları, tüm ders seçenekleri, tam ekran; PDF ⋯: sayfa teması, yakınlaştır/uzaklaştır/sığdır. Menü erişilebilir (aria-haspopup, ↑/↓/Home/End, Esc/dışarı/Tab kapatır, odak düğmeye döner), kısayollar değişmedi, tanıtım turu yeni hedeflere bağlandı (9/8 durak). Çizim/zamanlama mantığına dokunulmadı (kural 17/18). Açık: TV kipinde menü ok tuşları TV katmanına takılabilir; telefonda Kalem 33 px, küçült düğmesi 36×22 px.
- **Kural:** Sesli ders ekranına yeni düğme eklenirken önce sık/seyrek kararı verilir; seyrekse ⋯ menüsüne girer, durum taşıyorsa menüde ✓ ve çubukta etkin göstergesi olur.

## H335–H337 — TV kipinde ⋯ menüsü ve ders ekranında TV kumandası (2026-10-28)
- **H335 Belirti:** TV kipinde ⋯ menüsü açıkken Esc menüyü kapatmıyor, odak menüden düşüyordu; Geri tuşu (GoBack/461/10009) menüyü hiç kapatmıyordu.
- **Kök neden:** TV kumanda dinleyicisi pencere düzeyinde yakalama aşamasında (capture) Esc/Geri'yi alıp odağı bırakıyordu (menünün belge düzeyi dinleyicisinden önce çalışır); menü yalnız `Escape`'i tanıyordu.
- **Çözüm/kural:** Odak `[role="menu"]` içindeyse TV katmanı tuşu menüye bırakır; menü Geri tuş kodlarını da kapatma sayar. Düzeltmeli/düzeltmesiz karşılaştırmayla doğrulandı. Kural: pencere düzeyinde capture dinleyici yazan her katman açık menü/diyalog içindeki tuşları bırakır.
- **H337 Belirti:** Ders ekranında TV kumanda gezinmesi ve kumanda tanıtımı hiç çalışmıyordu.
- **Kök neden:** `cbff0844`'te başlık yeniden yazılırken `<CdTvKumanda />` kaldırılmış, `import` kalmıştı (derleme uyarı vermez).
- **Çözüm/kural:** Bileşen ders ekranına geri bağlandı (TV dışında hiçbir şey çizmez), Kumanda düğmesi köşeye sabit. Kullanılmayan içe aktarma, kaybolmuş bir özellik işareti olabilir; büyük başlık yeniden yazımlarında eski bileşenlerin hâlâ çizildiği kontrol edilir.
- **H336:** PDF şeridindeki Kalem ve Çıkmış düğmeleri dokunmatikte `::after` ile ~44 px dokunma yüksekliği (görünüm aynı). "Oynatıcıyı küçült" zaten H206 ile 44 px'ti; tarama `::after`'ı göremediği için küçük ölçüyordu.

## H432 — Ders PDF ekranı kaydırırken "parçalanıp geri geliyordu" (2026-10-28, kullanıcı bildirdi)
- **Kök neden:** Önizleme iframe'i içerik boyunda (~89.000 px) ve telefonda en az 1000 px genişti; tarayıcı bu dev katmanı karo karo çizip ekran dışını atıyor, kaydırırken karolar boş/kırık görünüp yeniden çiziliyordu (iPhone'da katman belleği düşük). Telefonda belge yana da taşıyordu.
- **Çözüm/kural:** Çerçeve ekran boyunda, belge içinde kayar; dar ekranda belge çerçeve genişliğine `zoom` ile sığar, yazdırmadan önce ölçek kalkar (afterprint ile geri gelir). Ölçüm: telefonda çerçeve 358×642, ölçek 0,358, yatay taşma 0; masaüstünde 1010×694. Önizleme/gömülü belge iframe'i içerik boyuna büyütülmez.

## H449 — Ders/ses sürümleri (V1/V2/V3) sitede görünmüyordu; Nörolojik Muayene V2'ye branş listesinden ulaşılamıyordu (2026-10-30)
- **Belirti:** kullanıcı eski/yeni seslere v1/v2/v3 adı verilmesini istedi; adlar API'ye ve oynatıcıya eklendi ama "sitede canlıda göremedim".
- **Kök neden:** (1) v15 kabuğunda branş listesi (`BransV15`) ve ders sayfası (`DersDetayV15`) hiç sürüm çizmiyordu; ses seçici yalnız oynatıcının
  "Oynatıcı" panelinde (⋯ menüsü) vardı. `SesliListeV15`'teki V1/V2 bağlantıları öğrencinin girdiği branş sayfasında yoktu → `k2-05-…-v2`
  dersi (öğrenci önem geliştirmeleri orada) listeden açılamıyordu. (2) Dağıtımdan sonra açık sekme service worker önbelleğindeki eski paketi
  çalıştırır; yeni ekran ancak "Site güncellendi" ile yenilenince gelir.
- **Çözüm:** `SurumSecV15` + `dersSurumleri` (ders sürümü …-v2 ve `kayit.json surumAd` tek sırada V1…Vn, en yenisi "güncel"); branş listesi,
  sesli ders listesi ve ders sayfasında seçici; seçim ders başına cihazda hatırlanır (`cdDersSesSurumu`), `cdOynat` o sesi çalar.
- **Önleme:** yeni bir ders/ses sürümü yayımlandığında canlıda öğrencinin GİRDİĞİ sayfalarda (branş listesi + ders sayfası) görünürlüğü
  tarayıcıyla denetlenir; yalnız API alanını görmek yetmez. Denetim öncesi sayfa yeni pakete yenilenir (yüklü `chunk-main` = sunucudaki).

## H491
- **Belirti (2026-11-04):** "Hedef tamamlandı" başarım penceresi yatay telefonda / yarım ekranda (yükseklik ≤420) madalyası ekranın üstünden kesik açılıyordu.
- **Kök neden:** `.bs-k-madalya` kartın üstüne `margin-top:-76px` ile taşıyor; kap (`.bs-k`) kartı dikeyde ortalıyor, üst boşluk 16 px ve kaydırma yok.
- **Çözüm:** `.bs-k` üst boşluğu madalya payı kadar (84 px + güvenli alan), `overflow-y:auto`, kart `margin-block:auto`; `max-height:480px`'te küçük madalya; perde `fixed`.
- **Önleme:** negatif kenar boşluğuyla kartın dışına taşan süs, kapta o kadar iç boşluk ister; ortalanan katman her zaman kaydırılabilir olur. Yeni katman 390×420 ve 844×390'da taranır.

## H492
- **Belirti (2026-11-04):** asistan düğmesi çekmece/diyalog/aramanın üstünde; tostlar KMB/Son Prova tam ekranının altında; kronometre çekmece perdesinin üstünde; klavye açıkken alt sekme çubuğu yazı alanını kapatıyor; mobilde mini oynatıcı sekme çubuğuyla çakışıyor.
- **Kök neden:** z-index değerleri dosya dosya rastgele seçilmiş (900, 100000, 2147483000); `shell.css` yorumundaki "klavyede sekme çubuğu gizlenir" kuralı hiç yazılmamış; `rebuild.css` tanımsız `--sh-tab-h` değişkenine bağlıydı (doğrusu `--sh-tabs-h`).
- **Çözüm:** `styles/katman-duzeni.css` (kb-open gizleme, scroll-locked'ta asistan gizli, hover:none'da görünür denetimler); asistan 55, kronometre 64, tost 2147483050/51; çekmece `--vvh/--vvt`'ye uyar; değişken adı düzeltildi.
- **Önleme:** katman sırası: sabit çubuk 30–40 < yüzen düğme 45–64 < çekmece 70–80 < diyalog 85 < tam ekran 1000–2000 < tost. Yeni yüzen öğe bu aralıktan değer alır ve `html.kb-open` gizleme listesine eklenir.

## H493
- **Belirti (2026-11-04):** Soru çöz özet kartlarında yatay telefonda ve yarım ekranda açıklama "He…", "Yanlı…", "Kurul …" diye okunmaz kesiliyordu.
- **Kök neden:** 600 px+ kompakt düzende etiket gizlenip tek açıklama satırı `nowrap + ellipsis` yapıldı; 600–959 px'te sütun ~60 px kalıyordu.
- **Çözüm:** bu aralıkta süs ikonu gizlenir, açıklama iki satıra sarar (`line-clamp:2`).
- **Önleme:** tek bilgi taşıyan satır asla tek satır üç noktaya düşürülmez; en dar kapsayıcı genişliğinde ekran görüntüsüyle denetlenir.

## H494
- **Belirti (2026-11-04):** bir pencere kapandıktan sonra sayfa kaydırılamaz kalabiliyor ya da diyalog açıkken arka sayfa kayıyordu (ör. spot süre diyaloğu, arama + diyalog, KMB filmi + pencere).
- **Kök neden:** 16 bileşen sayaçlı `utils/scrollLock`'u atlayıp `body.style.overflow`'u kendisi yazıyordu. Üst üste açılan iki katman birbirinin "eski değerini" saklıyordu (`hidden` geri yazılıyordu); KMB filmleri kapanırken `overflow`'u koşulsuz boşaltıp açık diyaloğun kilidini kaldırıyordu. `SpotsSureDiyalog` efekti `[onKapat]`'a bağlı olduğundan her yeniden çalışmada `hidden`'ı "eski" olarak saklıyordu.
- **Çözüm:** hepsi `lockScroll()/unlockScroll()`'a geçirildi (LessonPlayer'daki `documentElement` yazımı dahil).
- **Önleme:** `body/documentElement.style.overflow`'a doğrudan yazmak yasak; yalnız `utils/scrollLock`. Denetim: `grep -rn "body.style.overflow\s*=" src` boş dönmeli.

## H495
- **Belirti (2026-11-04):** 640–767 px'te (büyük telefon yatay, yarım ekran) alt sekme çubuğu görünürken çekmece ortada pencere olarak açılıyordu; klavye açıkken patoloji asistanı tam ekranı, kurulum çekmecesi, tam ekran menü perdesi ve açılır menüler klavyenin altında kalıyordu; sohbet kabuğu yakınlaştırmada yanlış yükseklik alıyordu; güncelleme penceresinde Esc yalnız odak içerideyken çalışıyordu.
- **Kök neden:** çekmece kesme noktası (640) kabuğun kesme noktasından (768) ayrıydı (`Sheet.tsx` JS 639 da); `.pa.is-tam` `100dvh` kuralı klavye kuralından özgüldü; diğer katmanlar `--vvh`'yi hiç kullanmıyordu; `.ms-chat-shell` 768+ kuralında `/ var(--in-zoom)` unutulmuştu; Esc dinleyicisi perdenin `onKeyDown`'ındaydı.
- **Çözüm:** çekmece/pencere eşiği 768 (CSS + `Sheet.tsx isSheet`); `katman-duzeni.css` kb-open kuralları; zoom bölmesi eklendi; Esc belge düzeyinde.
- **Önleme:** kabuğa bağlı her bileşen kabuğun 768 eşiğini kullanır; sabit konumlu tam yükseklik katmanı `--vvh/--vvt` kalıbıyla yazılır; Esc dinleyicisi `document` üzerinde olur.

## H496
- **Belirti (2026-11-04):** sözlükte "Hastalıklar'a git" bağlantısı telefonda 17 px yükseklikte, dokunması zor.
- **Kök neden:** satır içi bağlantı, dokunma alanı yazı yüksekliği kadar.
- **Çözüm:** `pointer: coarse`'ta dikey dolgu + eksi kenar boşluğu (görünüm aynı, alan 43 px).
- **Önleme:** dokunmatik hedef ≥44 px (tasarım sistemi kuralı); `sayfa_tarama.mjs` `small` listesi her turda süzülür.

## H491 — Ara soru kodu başka dersin numarasını aldı (2a17 = k2-07; 2026-11-05)
- **Belirti:** yeni k2-07 dersinin ara soruları 2a17 koduyla yayınlandı; gelecekteki k2-17 dersi aynı kodu isteyecekti.
- **Kök neden:** `hoca_ara_soru/kur.py kimlik()` kodu yalnız ders numarasından türetiyordu; aynı numaralı eski SINAMA dersi 2a07'yi tuttuğu için ajan elle "sıradaki boş" kodu seçti.
- **Çözüm:** `kimlik()` önce dizinde bu anahtara kayıtlı kodu kullanır; numara başka anahtarla doluysa HARF EKİ verir (2a07b, 2a07c…). 2a17 → 2a07b taşındı (veri, ses, kaynak, Oracle).
- **Kural:** ara soru kodunu elle seçme; `kur.py iskele` atar.

### H492 — Hoca vurgu alıntısı bozuk CPU dökümünden kuruldu (2026-11-05)
- **Belirti:** k2-07/k2-15 vurgularında hocanın söylemediği ayrıntılar ("yüzde 2-3", "kaçıngan", "renarkotizasyon") hoca alıntısı gibi duruyordu.
- **Kök neden:** ilk döküm göreli yol hatasıyla GPU'da koşmadı; düşük kaliteli dökümün boşlukları yazar tarafından slayt bilgisiyle dolduruldu.
- **Çözüm/önleme:** döküm `hoca_dokum_gpu.sh` (realpath) ile yeniden yapıldı, 54 alıntı ±60 sn pencerede dökümle karşılaştırıldı, 4'ü düzeltildi. Kural: `alinti` yalnız dökümde geçen sözdür; slayt bilgisi `konu`'ya yazılır, alıntıya karıştırılmaz.

### H493 — Saat kilidi kalktı, hoca dökümü sessizce CPU'da yapıldı (2026-11-05)
- **Belirti:** k2-17/k2-18 hoca dökümü CPU'da; ~35 "İzlediğiniz için teşekkür ederim" türü uydurma cümle, resim anlatılan aralıklar boş.
- **Kök neden:** `nvidia-clock-lock` (300–1500) etkin görünürken `nvidia-clocks` servisi tavanı 3000'e açmış; `hoca_dokum.py` saati >2500 ölçünce kural gereği CPU'ya döndü, hazırlık bunu "OK" saydı.
- **Çözüm/önleme:** `hoca_dokum_gpu.sh` başlamadan kilit servisini yeniden uygular. Döküm başlığında `cihaz: cpu` ise A1b'ye geçilmez; döküm GPU'da yeniden alınır (vurgu/alıntı CPU dökümünden kurulmaz).

### H494 — Boş çapa satırı ("‖") çapasız cümleyi çapalı gösterdi (2026-11-05)
- **Belirti:** k2-06 (6), k2-09 (6), k2-16 (11) cümlede PDF işareti boş satıra gidiyordu.
- **Kök neden:** v2 üreteci (`_uret.py`, dersten derse kopyalandı) çapasız cümleye `satir: ["‖"]` yazdı; `konusma_v2.dogrula` katlanmış boş dize her metinde "geçtiği" için yakalamadı.
- **Çözüm/önleme:** `konusma_v2.dogrula` 3 harften kısa çapa satırını HATA sayar; yayındaki 23 kayıt `slayt: null` yapıldı. Çapasız cümle her zaman `slayt: null` yazılır.

### H495 — Ok glifi (↓ ⟸ ←) ve "Gpi/ SNr" boşluğu kanıt eşleşmesini bozdu (2026-11-05)
- **Belirti:** k2-18 şema slaytlarında (s8) doğru alıntılar "kanıt s8'de yok" HATA'sı verdi.
- **Kök neden:** `degerlendirme_dogrula.norm` yalnız → okunu siliyordu; pymupdf metni ↓/⟸/← ve "/ " boşluğu taşıyor.
- **Çözüm/önleme:** doğrulayıcı ve `kanit_onar.py` aynı norm: tüm ok blokları (U+2190–21FF, U+27F0–27FF, U+2794–27BF) ve noktalama çevresi boşluk yok sayılır. Kanıt düzeltilince `cikmis_konum_yaz.py` yeniden çalıştırılır (konum dosyası eski kanıtı tutar).

### H496 — Kısa şık açıklaması betikle kalıp ekle uzatıldı (2026-11-05)
- **Belirti:** k2-17 örnek sorularda 93, çözücüde 36 şıkta "; soruda aranan yanıt ise X (s. N)" eki; seste her yanlış şıkta aynı cümle.
- **Kök neden:** yazar 20 kelime alt sınırını geçmek için açıklamaları betikle doldurdu (k2-16'dan kopyalanan yol); `sik_aciklama.py` bu kalıbı tanımıyordu.
- **Çözüm/önleme:** kalıp `BOS_KALIP`'a eklendi (HATA); sayısal alt sınır ancak şıkka özgü bilgiyle aşılır, betikle ek yazılmaz. k2-16 dahil yayındakiler taranır.
- **H496 ek (2026-11-05, temizlik):** yayınlanmış 59 dosyada 111 eşleşme tarandı; 109'u yeniden yazıldı (2 meşru tıbbi ifade gerekçeyle bırakıldı). Kök neden 2: src/data'daki düzeltme sesi yenilemez — ses `meds_temp/.../cikti_tam` ve `asistan/cikti` içindeki `ses` alanından üretilir; metni değişen her açıklamada `ses` alanı da güncellenmeli, sonra ses.py/asistan_ses.py. Not: `patoloji_onem/asistan_ses.py` CUDA'yı kendisi kapatır (GPU sarmalayıcıda bile CPU'da çalışır).

### H507 — iPad'de sesli dersten geri çıkılamıyordu; "başlığa bas = geri" çalışmıyordu (2026-11-06)
- **Belirti:** iPad'de geri tuşu görünmüyor (sistem düğmeleri kapatıyor); sesli ders başlığına basınca da geri gidilmiyordu.
- **Kök neden:** (1) başlık-geri yalnız kabuk üst barındaki `.v15-top-h.is-geri`'ye bağlıydı; sesli ders odak ekranı kabuk barını çizmez, kendi `.cd15-baslik`'ını çizer → işleyici yoktu. (2) Alt "‹ Geri" hapı yalnız pencere kipi algılanınca (`data-pencere="dar"`) ya da 2 yedek kullanımdan sonra çıkıyordu; tam ekran Safari'de algı tutmadığı için hiç görünmüyordu.
- **Çözüm:** `shell/ipadPencere.tsx` — iPad'de `.cd15-baslik` tıklaması `geriTetikle()`; hap iPad'de her zaman (geri varken) gösterilir.
- **Kural:** Geri yolu eklerken odak ekranlarını (kabuk dışı başlıklar) ayrıca kapsa; "algılanırsa göster" türü güvenlik yollarını algının başarısız olduğu durumda da sına.

### H519 — Sesli ders › Oynatıcı çekmecesinde "Hız" başlığı ve hız hapları içeriden/ortadan başlıyordu (2026-11-09)
- **Belirti:** Çekmecede "Ses", "Tekrar", "Bölüm sonunda dur" satırları sola dayalıyken "Hız" başlığı ~28 px içeride, yatay telefonda hız hapları ortada ve dar duruyordu.
- **Kök neden:** `sesli.css` sonundaki `.cd15-sat.cd15-sat-blok { align-items: stretch }` kök öneksiz (özgüllük 0,2,0); dosyanın başındaki iç içe `:root[data-v15='on'] { & .cd15-sat { align-items: center } }` (0,2,1) kazanıyordu. Yön (`column`) çakışmadığı için uygulanıyor, hizalama uygulanmıyor, hata yarım göründüğünden fark edilmemişti.
- **Çözüm/önleme:** üç kurala `:root[data-v15='on']` öneki. Kural: v15 iç içe bloktaki bir sınıfı sonradan ezen kural aynı kök önekini taşır; öneksiz "ek" kural yazılmaz.

### H520 — Sesli ders listesinde süzgeç hapları sıralama düğmesinin altına giriyordu (telefonda "Arşiv" üstüne simge, tablette "Bitti" yarım) (2026-11-09)
- **Belirti:** `/dersler/canliders` üst satırında "Bu yıl · Arşiv" seçicisinin "Arşiv" yazısının üstüne sıralama (⇅) simgesi biniyor; tablette son hap yarım kesiliyordu.
- **Kök neden:** `.v15-hscroll` kenardan kenara kaysın diye `margin-inline: calc(var(--v15-pad) * -1)` ile iki yana taşar; bu satır tam genişlikte tek başına durduğunda doğrudur. Sesli liste, Öğren kitaplığı, Özetler gibi ekranlarda aynı satırın **sağında** sıralama/arama düğmesi var; sağ eksi boşluk hapları 16 px düğmenin altına sokuyordu.
- **Çözüm/önleme:** `dersler.css`: `.o15-ust > .o15-cipler.v15-hscroll:not(:last-child) { margin-right: 0 }` (aynı kalıbı kullanan bütün ekranları kapsar). Kural: `.v15-hscroll` yanında kardeş öge varsa o yandaki taşma kapatılır.


### H602 — Sesli ders telefon/tablet: oynatıcı düğmeleri 30–34 px, konum çubuğu 16 px, tablette başlık kesik; PDF parçası geç isteniyordu (2026-11-17)
- **Belirti:** Telefonda (375 px) alt oynatıcıda ileri/geri/bölüm düğmeleri 34×30, hız 31×28, konum çubuğu 16 px yüksekti; düğmeler sola yığılı, hız yazısı düğme gibi görünmüyordu. Tablette (768 px) başlık "Tümör Biyolojisi ve…" diye kesiliyordu. Paragraf yıldız/kopya 30 px, "örnek sorular" çipi 26 px. Açılışta slaytlar sesten ~2 sn sonra geliyordu.
- **Kök neden:** (1) "Minimal alt çubuk" (2026-10-29) ölçüleri medya sorgusuz, yani masaüstü fare ölçüsü dokunmatik ekrana da gidiyordu; üstüne `max-width: 380px` kuralı düğmeleri 30 px'e daha da küçültüyordu (en dar ekranda en küçük hedef). (2) H111q başlık sarması yalnız `max-width: 767px` içindi; 768–1099 px'te görünüm seçici (250 px) + 3 simge başlığa ~210 px bırakıyor. (3) `PdfDocView` (pdfjs) tembel parçası ancak ders JSON'u gelip PDF bölmesi çizilince isteniyordu: ders verisi → bölme → parça → worker → sayfa sıralı zincir.
- **Çözüm:** `styles/v15/sesli.css` sonu: `@media (pointer: coarse), (max-width: 1024px)` altında taşıma düğmeleri 44, oynat 48, hız kenarlıklı hap 48×36 (+`::after`), ⋯ 44, `.cd-cubuk` dokunma yüksekliği 28 (iz ince kalır); ≤380/≤340 px'te genişlik daralır, yükseklik 44 kalır; paragraf yıldız/kopya ve çıkmış/örnek çipine `::after` dokunma alanı; 768–1099 px'te başlık iki satır. `CanliDersDers.tsx`: modül yüklenirken `import('../learn/pdf/PdfDocView')` koşut başlatılır. Çizim/zamanlama mantığına dokunulmadı (kural 17/18).
- **Kural:** Oynatıcıya "küçült/minimal" ölçüsü verilirken dokunmatik karşılığı aynı değişiklikte yazılır; dar ekran kuralı dokunma hedefini 44 px altına indirmez (genişlik daralır, yükseklik kalmaz). Başlık sarma kuralının eşiği, yanındaki sabit genişlikli ögelerin göründüğü aralığı da kapsar. Her derste gereken tembel parça, verisi beklenirken koşut istenir.

### H636 — KMB videolarında bazen ses gelmiyor, ancak ekrana dokununca başlıyor (2026-11-18)

- **Belirti:** KMB ders videosu/hedef filmi oynarken görüntü sürüyor ama ses yok; ekrana dokununca ses geliyor (özellikle iOS/Safari, ses henüz inmemişken ve otomatik sıradaki videoda).
- **Kök neden:** `LottieVideo` sesi blob olarak `fetch` sonrası src'ye koyup `play()`'i rAF döngüsünden, `HedefFilmi.sesBaslat` ise `await sesOnYukle(...)` sonrasında her klip için YENİ `Audio` öğesiyle çağırıyordu → `play()` kullanıcı dokunuşunun dışında kalıyor, tarayıcı NotAllowedError veriyordu; hata `catch(() => {})` ile yutulup görüntü sessiz sürüyordu.
- **Çözüm:** `kmb/sesKilit.ts::sesKilidiAc` dokunuş anında (eşzamanlı, await'ten önce) öğeyi sessizce oynatıp kilidini açar; blob inmediyse ağ adresiyle başlanır; `HedefFilmi` tek kalıcı ses öğesi + çağrı sayacı kullanır; engel yine olursa görüntü sessiz sürmez, film durup ▶ gösterilir.
- **Kural:** Ses `play()`'i asla yalnız `await`/zamanlayıcı/rAF sonrasında ilk kez çağrılmaz; öğe dokunuş işleyicisinde eşzamanlı açılır ve yeniden kullanılır. NotAllowedError yutulmaz, oynatıcı durdurulup kullanıcıya ▶ gösterilir.

### H637 — KMB seslerinde başta 1-2 sn ve cümle başlarında kesikler (2026-11-18)

- **Belirti:** KMB videosu açılışında 1-2 sn ses kesiliyor, bazı cümlelerin başı yutuluyor.
- **Kök neden:** (1) H636 düzeltmesi blob inmeden ses öğesine AĞ adresini koydu; akışta her cümle başı konumlaması tampon bekletti. (2) Döngü, duraklamış sesi `play()` ederken söz çözülene dek görüntü saatini ilerletiyordu; ses geride kalınca >0,3 sn farkla ileri konumlanıp cümle başını atlıyordu.
- **Çözüm:** Kilit kısa sessiz WAV ile açılır, gerçek ses yalnız blob inince konur (`sesKilit.ts::sesYok`); `play()` sözü beklerken görüntü de bekler.
- **Kural:** Kilit açmak için gerçek klip ağdan akıtılmaz; ses başlatılırken görüntü saati sesin hazır olmasını bekler, sesi ileri konumlayarak "yetiştirmek" yasak.

### H638 — KMB video oynatıcıda tam ekrana girip çıkamama, tam ekranda dokunma sorunları (2026-11-18)

- **Belirti:** Tam ekran bazen açılmıyor/kapanmıyor; tam ekrandan sonra telefon yatayda kalıyor; tam ekranda dokunuşlar yanlış yere gidiyor, sağ kenarda arkadaki sayfa dokunulabiliyor.
- **Kök neden:** (1) Telefonda satır içi oynatıcıya verilen `margin: 0 -12px` sahte (iOS) tam ekran katmanını 12 px sola kaydırıyordu; sağda sayfa açıkta kalıyor, arkadaki sayfa da kaydırma kilidi olmadığı için kayıyordu. (2) Ders videosu katmanı (DersVideo) zaten tam ekranken iç oynatıcının düğmesi kendi öğesini ayrıca tam ekrana alıyordu (iç içe): üst çubuk ve Kapat düğmesi kayboluyor, düğme durumu yanlış ("Tam ekran" görünüyor) kalıyordu. (3) Girişte `screen.orientation.lock('landscape')` konuyor, hiçbir çıkışta `unlock` edilmiyordu. (4) Site yazı boyutu (uiZoom, ata öğede CSS zoom) tam ekran katmanını da büyütüp denetimleri ekrandan taşırıyordu.
- **Çözüm:** Tam ekran/sahte kipte kenar payı sıfır; sahte kipte kaydırma kilidi; doldur kipinde tam ekran hedefi Kapat çubuğunu da içeren katman, durum `fullscreenElement.contains(...)`; her çıkışta ve film kapanışında `yonKilidiAc()`; tam ekranda ata zoom'u tersiyle nötrlenir; Fullscreen API yoksa film katmanlarında işe yaramayan tam ekran düğmesi gizlenir.
- **Kural:** Tam ekran katmanına satır içi düzenin kenar payı/zoom'u taşınmaz; iç içe tam ekran istenmez (katman varsa onu hedefle); her yön kilidi çıkışta kaldırılır; sahte tam ekranda sayfa kaydırması kilitlenir.

## Sesli ders "İlerlemeyi temizle" yenileyince eski ilerleme geri geliyordu (2026-11-21)
- **Belirti:** Temizle/sıfırla sonrası sayfa yenilenince (ya da öteki cihaz eşitlenince) süre, bitti işareti ve soru sayıları geri geliyordu.
- **Kök neden:** `medsoru_calisma_takip_v1` korumalı birikimli anahtar (mezar taşıyla silinmez); `mergeKvJsonValue` sn/soru'da `max`, konu kayıtlarında birleşim alır. Yerelde kaydı silmek sunucudaki eski kaydı ezemiyor, eşitlemede geri yazılıyordu.
- **Çözüm:** `konuSifirla`/`modulSifirla` kaydı silmek yerine `sif` zamanlı boş kayıt bırakır; birleşme bunu yönetici düzeltmesi (`adm`) gibi, kendinden eski kayıtlara üstün sayar. Listeler `sifirlanmisMi` ile bu kaydı "yok" sayar.
- **Önleme:** Birikimli (max/birleşim) eşitlenen bir anahtarda silme = kayıt silmek değil, zaman damgalı sıfır kaydı yazmaktır.

### Sesli ders listesinde V2/V3 sürümleri yanlış numaraya düşüyordu (2026-11-24)
- **Belirti:** Mesane V2/V3 "Patoloji 26" (Böbrek'in yanında), İnvaziv Serviks V2/V3 "Patoloji 39" (listenin en sonunda) görünüyordu.
- **Kök neden:** Kurul 1 numarası PDF'in Drive dosya adındaki "26)" gibi sayıdan okunuyor; çakışan numaralar `canliDers.ts › BRANS_DUZELT` ile yalnız V1 anahtarına düzeltilmişti. `…-v2/-v3` anahtarları düzeltmeyi bulamayıp aynı PDF'in hatalı numarasına düşüyordu.
- **Çözüm/önleme:** `bransBilgisi` elle düzeltme ve yedek tabloda sürüm ekini (`-v\d+`) atıp V1 kaydına da bakar. Yeni sürüm anahtarı eklerken V1 düzeltmesi kendiliğinden geçer; ayrı kayıt yazma.

## H652 — Sesli derste "Derste kendiliğinden göster" ayarı bulunamıyordu (2026-11-24)
- **Belirti:** Kullanıcı ara soruların derste kendiliğinden çıkmasını açıp kapatacak yeri göremedi.
- **Kök neden:** Ayar yalnız ara soru sayfasının alt çubuğundaydı; varsayılan kapalı olduğu için sayfa ancak elle açılınca görünüyordu, "hepsini çöz" (ünlem) akışında ise hiç gösterilmiyordu. Ayar ile ayara ulaşmanın tek yolu aynı kapalı kapının arkasındaydı.
- **Çözüm:** `CdHocaAra.tsx › useHocaAraTercih` (abone olunabilir ortak tercih) eklendi; Görünüm çekmecesi › Okuma sekmesinde "Soruları derste kendiliğinden göster" ve "Soruyu otomatik çöz" anahtarları her zaman görünür. Soru sayfasındaki kutular aynı tercihi okur/yazar.
- **Önleme:** Bir özelliği açan/kapatan ayar, o özellik kapalıyken de ulaşılabilir kalıcı bir yerde (ayar çekmecesi) durur; yalnız özelliğin kendi ekranına konmaz.

## H653 · Ses yüklenirken sessizlik "ses yok" sanılıyor (2026-11-24)
- **Belirti:** Örnek soru çözücü, sesli ders, terim sesi vb. ilk tıklamada bir süre sessiz; öğrenci sesin olmadığını sanıyor.
- **Kök neden:** Her oynatıcı kendi `Audio`'sunu açıyor; dosya inene/arabelleğe alınana kadar hiçbiri durum göstermiyordu.
- **Çözüm:** `src/services/sesYukleniyor.ts` (`main.tsx`'te kurulur) `HTMLMediaElement.prototype.play`'i sarar; `HTMLAudioElement` `readyState<3` iken ya da `waiting`'de 250 ms sonra üst ortada "Ses yükleniyor…" gösterir, `playing/pause/ended/error`'da kaldırır. Stil `styles/motion.css`.
- **Önleme:** Yeni sesli işlev ayrıca gösterge yazmaz; `play()`'i atlayan (Web Audio API) oynatıcı eklenirse aynı gösterge ona da bağlanır.

## H654 · Ders analizi `ozetEksik.join is not a function` (2026-11-24)
- **Belirti:** canlı derste analiz sekmesi açılınca sayfa çöker.
- **Kök neden:** `src/data/ders_analizi/k2-41.json` içinde `ozetEksik` elle düz metin yazıldı (cfc10441); `CdDersAnaliz.tsx` liste bekleyip `.join` çağırır; `uret.py --dogrula` alanın türüne bakmıyordu.
- **Çözüm:** veri listeye çevrildi; doğrulayıcı tür denetimi ekledi; ekran metin/listeyi kabul eder.
- **Önleme:** şemadaki liste alanı elle yazılırken tür korunur; `uret.py --dogrula` 0 HATA olmadan yayın yok.

## H655 · Sesli ders ve örnek soruda metin takibi yanlış yeri gösteriyor / geç kalıyor (2026-11-24)
- **Belirti:** Sesli derste konuşulan cümlenin PDF'teki karşılığı işaretlenmiyor, yanlış maddeye gidiyor ya da vurgu geç yanıyor; örnek soru çözücüde okunan yer cümle değişiminde gecikiyor, cümle içinde kelime takibi yok.
- **Kök neden 1 (PDF yeri):** `pdf_isaret.eslestir` slayt maddesini yalnız ortak 5 harf kökle arıyordu, yani anlatımın slaytı birebir okumasını bekliyordu. Hocanın anlatımı slaytı başka sözcüklerle anlatır → ~6.000 cümle "sayfa"/"kelime"ye düştü ya da tek yaygın kelimeyle yanlış maddeye gitti.
- **Kök neden 2 (geç vurgu):** Kelime kutusu yalnız slaytta birebir geçen kelimeye veriliyordu; istemci `useFocus` yalnız tam eşleşen kelimede yanıyordu → aradaki (hocanın kendi) kelimelerde vurgu sönüyor, ortak kelime gelene dek bekliyordu.
- **Kök neden 3 (çözücü):** Etkin cümle `t < e + 0,4` kuyruğuyla seçiliyordu → yeni cümleye 0,4 sn geç geçiş; cümle içi kelime takibi yoktu.
- **Kök neden 4 (kelime zamanı, eski varyantlar):** Hizalama ekran metniyle yapılıyordu (ses EMA okunuşunu söyler: "5 mg" → "beş miligram"), 2 harflik rastgele bloklar çapa sayılıyordu. Ayrıca metni sonradan genişletilmiş ESKİ ses varyantlarında (23 varyant, 11 ders) metnin bir kısmı seste hiç yok → kelimeler paragraf sonuna yığılıyor. Varsayılan (en yeni) varyantların hepsi sağlam.
- **Çözüm:** `scripts/uretim/sesli_anlatim/anlam_esle.py` (bge-m3 CPU vektörü + kelime kanıtı, eşik 0,65 / fark 0,025; ölçümle: 0,50–0,62 aynı konudaki ilgisiz madde) kelime kanıtı zayıf cümlede atanan sayfa ±1'deki maddeyi anlamca seçer; `w_doldur` ortak kökleri çapa alıp aradaki konuşma kelimelerini maddenin kelimelerine sırayla dağıtır. `pdf_isaret` SURUM 9, tüm dersler yeniden üretildi. İstemci: vurgu son karşılıkta kalır (`CanliDersDers.tsx`); çözücü başlamış son cümleyi alır ve okunan kelimeyi CSS Highlight API ile işaretler (`SoruCozucu.tsx`, `vurgu-kalemi.css`). `kelime_zaman.py`: okunuşla hizalama, ≥3 harf blok, hız sınırlı tutarlı çapa zinciri, ASR önbelleği (`meds_temp/kelime_zaman/asr/`).
- **Önleme:** Anlatım ↔ slayt/metin eşlemesinde birebir metin beklenmez; sözcük eşleşmesi tek ölçüt olamaz (anlam + sıra). Seste olmayan metin için zaman uydurulmaz: metni değişen ses varyantı ya yeniden seslendirilir ya da sunulmaz.
- **Ek (aynı gün):** Erişim sınırından (H647) sonra Oracle'daki `meds-cumle-zaman` zamanlayıcısı (cumle_zaman + pdf_isaret) kimliksiz istek attığı için her derste HTTP 500 alıyordu; yeni ses/metinde canlıda zamanlama ve işaret üretilmiyordu. Çözüm: `scripts/kok.py::panel_basligi()` (MEDS_PANEL_SECRET, ortam ya da `.env`); `pdf_isaret`, `cumle_zaman`, `kelime_zaman` API isteklerine eklendi. Önleme: erişim kapısı değişince sunucuya istek atan zamanlayıcı günlükleri okunur (H579).
- **Ek 2 (2026-11-25, SURUM 14):** (a) Zayıf eşik (0,52) ve koşulsuz devralma yanlış yer gösteriyordu → eşik 0,65/0,72; eşleşmeyen cümle artık zorla maddeye bağlanmaz, `t:"ek"` ("Hocanın ek açıklaması · slaytta yok") olur; takip kapısı T7 ek payı >%20 UYARI. (b) Çapalı cümle geniş anlam aramasıyla komşu sayfaya kaçıyordu (T5 "işaret s.X ≠ çapa s.Y") → çapası olan cümle yalnız çapa sayfasında aranır. (c) Sunucu ucu desteye PDF vermeyince `pdf_indir` 60 sayfalık hat kopyasına düşüyordu; ders 72 sayfalık slayta yazılmıştı (k2-07, 61–71. sayfalar "yalnız sayfa") → önce önbellek, sayfa sayısı hizalamayla tutmayan PDF reddedilir. (d) Kurul 1'e toplu müdahale yok: `--hepsi` k1-* atlar. (e) Arşiv 25-26 (Kurul 2/3) çizim/lazer adımlarını korumak için baştan üretilmez: `scripts/uretim/arsiv_25_26/anlam_onar.py` yerinde onarır (sayfa değişmez; çapa sayfası dışındaki işaret çapa sayfasına alınır). Önleme: işaret sayfası çapa sayfasından ayrılamaz; PDF seçiminde sayfa sayısı doğrulanır.
- **Ek 3 (2026-11-25):** **Belirti:** k2-41'de ses "α-metiltirozin feokromositomada…" cümlesini okurken PDF Hemikolinyum kutusunda kaldı. **Kök neden:** veri doğruydu; istemci `sayilariDuzelt` ekran yazımında "Alfa-" → "α-" yapıyor, `cumleSinirlari` noktadan sonra küçük harfi cümle devamı sayıyor → 8 cümle 6'ya iniyor, istemcinin cümle numarası işaret dosyasının (ses metni bölmesi) numarasından kayıyordu (k2-41'de 48 dönüşen paragrafın 9'u). **Çözüm:** cümle sonları dönüşümden ÖNCE ses metninden hesaplanır, `r.konum` ile yeni metne taşınır (`CdParagraf.sinir` → `paras.cumleler`). Arşivde görsel ağırlıklı slaytta (≤9 kelime) "sayfa" → en büyük görsel; arşiv 0 HATA. **Önleme:** ekran/görüntü dönüşümü cümle sınırını asla yeniden hesaplatmaz; sınır tek kaynaktan (ses metni) gelir.
- **Ek 4 (2026-11-25, çözücü):** **Belirti:** canlıda k2-41 sesli çözücüde B şıkkı açıklaması okunurken kelime vurgusu 2. cümleye gidip 1. cümleye geri sıçradı. **Kök neden:** ses klibinin zaman kaydı cümle başınadır (`ses_klip.cumlele`), adımın `metinler`i ise parça başına (bir açıklama = 2 cümle = 2 kayıt). İstemci her cümle süresini parçanın bütün kelimelerine yaydı; `onCumle`, `bas`, `kes` kayıt sırasını parça sırası sandı. **Çözüm:** `SoruCozucu.tsx` kayıt → (parça, cümle) haritası (`cumleBol` = `cumlele` ile aynı kural); vurgu yalnız okunan cümlenin kelimelerinde; `onCumle`/`bas`/`kes` parça sırasıyla. **Önleme:** zaman kaydı ile ekran ögesi arasındaki eşleme açıkça kurulur; iki tarafın bölme kuralı tek kaynaktan (ses_klip) alınır.
- **Ek 5 (2026-11-25):** Hocanın sorabileceği soru penceresine (`CdHocaAra.tsx`) okunan kelime takibi eklendi; kayıt → (parça, cümle) eşlemesi ve kelime bulma ortak `spots/cozucu/okunanKelime.ts`'de (`cumleBol` = `ses_klip.cumlele`). Eski parça vurgusu da kayıt sırasını parça sanıyordu (kök 2 cümleyse 2. cümlede A şıkkı yanıyordu) — aynı eşlemeyle düzeldi. Çözüm klibi (`c-`/`d-`) ekranda yazılı olmadığı için yalnız parça vurgusu.
- **Ek 6 (2026-11-25):** Canlı örneklemede şık geçişinde önceki şıkkın son kelimesi ~0,25 sn yanık kaldı. **Kök neden:** etkin cümle `timeupdate` (≈4 Hz) ile, kelime her karede hesaplanıyordu; geçişte eski cümlenin süresi aşılınca oran 1'e kenetlenip son kelimede kalıyordu. **Çözüm:** cümle de her karede sesin anlık zamanından (`CdHocaAra` `konum`, `SoruCozucu` `okumaFn`); çözücüde ekran ögesi henüz güncellenmediyse vurgu o karede boş. **Önleme:** aynı vurguyu besleyen iki değer farklı sıklıkta güncellenmez. Ek: ara soru penceresinde öge `is-okunan` sınıfından değil sırasından (`:nth-child`) seçilir — sınıf React'in sonraki çiziminde taşındığı için geçiş karesinde yeni cümlenin zamanı eski şıkka uygulanıyordu (canlı kare ölçümü: B okunurken A'nın "İki" kelimesi).
- **Ek 7 (2026-11-25):** Canlı örneklemede ara soru slayt anlatımında vurgu paragrafı 4 kez baştan taradı. **Kök neden:** klip cümleleri sesin okuduğu metinden bölünür; "13. slayt" bazı kliplerde bölünmüş, bazılarında ("on üçüncü", noktasız) bölünmemiş. İstemci tek kuralla saydı, sayı tutmayınca her kayıt bütün paragrafa yayıldı. **Çözüm:** `okunanKelime.ts` iki kuralı dener (sıra sayısında bölmeyen / bölen), kayıt sayısını tutturanı seçer; yine tutmazsa tek parçada vurgu parçanın toplam süresinde bir kez ilerler. Sesli çözücü de aynı yardımcıyı kullanır (kopya kod kaldırıldı). Ölçüm: 4.284 ara soru klibinde uyum %74 → %85; kalan %15 tek geçişli. **Önleme:** ekran metninden ses bölmesi tahmin edilecekse her üretim kuralı denenir; tutmazsa geri sıçramayan yedek.
- **Ek 8 (2026-11-25):** Ara soru penceresinde klip aralıklı "Format error / no supported source" verip anlatım sessizce atlanıyordu. Dosya (mp3 24 kHz mono), sunucu yanıtı (206, geçerli bayt) ve önbellek sağlam; temiz yüklemede tekrarlanmadı (kök neden bulunamadı, hata veren turlarda sayfa otomasyonla donuyordu). **Önlem:** `CdHocaAra.sesCal` yükleme hatasında (`error` / `NotSupportedError`) klibi önbellek kıran ekle bir kez yeniden yükler, konsola uyarı yazar; ikinci hatada eskisi gibi geçer. Oynatma izni reddi (`NotAllowedError`) denenmez. İlk sürüm canlı benzetimde çalışmadı: aynı hata hem play() reddi hem error olayı olarak geliyor, eski ögenin gecikmeli olayı ikinci hata sayılıp klip yine atlanıyordu → deneme yeni ses ögesiyle, olay yalnız kendi ögesi etkinse işlenir; AbortError atlatma sayılmaz.
- **Ek 9 (2026-11-25) — anlatım klibinin aralıklı hatasının KÖK NEDENİ:** canlı ağ kaydı: ara soru ve ders analizi ses istekleri `nofrostlife.com.tr/api/cozucu-ses/...` → **500** (erişim kapısı, kimliksiz). `<audio>` `Authorization` taşıyamaz; kimlik HttpOnly `medsor_medya` çerezindedir ve bu çerez `auth.ts` tarafından **API alanına** (`api.nofrostlife.com.tr`) yazılır. `CdHocaAra`/`CdDersAnaliz` klip adresi göreliydi (ana alan) → çerez gitmiyordu. Yalnız `?v=` aynı kalan klipler 30 günlük tarayıcı önbelleğinden çaldığı için "çalışıyor" görünüyordu; önbellekte olmayan her klip "Format error" verip atlanıyordu. Sesli çözücü ve ders özeti `getCustomApiUrl()` ön ekiyle doğruydu; çevrimdışı indirme de API alanını kullandığı için pencere çevrimdışı kopyayı da bulamıyordu. `fetch` testleri yanıltıcıydı: uygulama `fetch`'e yönetici jetonunu ekler (çerezsiz fetch de 200). **Çözüm:** iki bileşende ses adresi `getCustomApiUrl()` ön ekli (canlı: aynı önbelleksiz klip API alanından 31,9 sn çaldı, ana alandan hata). **Önleme:** `<audio>/<img>` ile istenen `/api/*` adresi DAİMA `getCustomApiUrl()` ile kurulur; ses testi `fetch` ile değil önbelleksiz (benzersiz sorgulu) ses ögesiyle yapılır. `altCozucu/altVeri.ts` de aynı biçime getirildi (onem 930); canlı ölçüm: alternatif çözücü ses ucu çerezsiz de 200/206 döner (erişim kapısının dışında), yani bu bileşen hatadan etkilenmiyordu — düzeltme yalnız tutarlılık. Önbelleksiz klip API alanından çaldı (68 sn).
- **Ek 10 (2026-11-25):** **Belirti:** Kurul 2'de 5 cümle hâlâ "yalnız sayfa" (k2-24 s.46 "Epilepsi tedavisi", k2-32 s.9 "Kas gücü azalmasında ayırıcı tanı", k2-54 s.27 "Teşekkürler · Sorular · Tartışma"). **Kök neden:** slayt yalnız başlık/kapanıştı, anlatılan içerik slaytta yoktu; "ek" kuralı sayfada ≥2 gerçek madde istiyordu (görsel slayta yanlış "slaytta yok" dememek için) → az yazılı metin slaytı da dışarıda kalıyordu. **Çözüm:** `sayfa_onar` son adımı görselsiz ve ≤9 kelimelik slaytta da "ek" verir; 3 ders `--zorla` yeniden üretildi, yalnız bu 5 cümle değişti, takip 0 HATA; Kurul 2'de "sayfa" 0. SURUM artırılmadı (diğer derslerde bu durum yok). **Önleme:** "ek" kararı slaytta metin olup olmadığına değil, anlatılanın slaytta karşılığı olup olmadığına bakar; görsel slayt hariç.
- **Ek 11 (2026-11-25, arşiv):** **Belirti:** arşiv 25-26'da 879 cümle "kelime" işaretindeydi: slayttaki ortak kelimeler tek tek kutulanıyor, anlatılan madde satır olarak işaretlenmiyordu. **Kök neden:** arşiv üreteci ortak kelimeyi buldu ama maddeye bağlamadı; `anlam_onar` yalnız anlam eşiği (0,72) tutanı düzeltiyordu. **Çözüm:** `anlam_onar.kelime_maddeleri` — ≥2 kutu ve hepsi en çok 3 maddede ise o maddeler `eslestir_capa` ile satır vurgusuna (metin/tablo) çevrilir; kutular dağınıksa dokunulmaz. 859 kelime → madde (60 örnekte elle denetim: hepsi doğru madde), 8 anlamca metin, 20 kaldı; ayrıca 31 görsel slayt "sayfa" → en büyük görsel. Arşiv takip kapısı 86 ders 0 HATA. **Önleme:** kelime kanıtı varsa işaret maddenin satırına çıkar; kelime kutusu tek başına son çıktı değildir.

## H766 · PDF anlatım oynatıcısında üst-alt düzende metin paneli oynatıcı çubuğunun üstüne taştı; metin takibi kaymadı (2026-12-03)
- **Belirti:** Ek modül `pdf-anlatim` (`EkPdfAnlatim.tsx`), Metin + PDF üst-alt düzeni ve telefon: metin paneli alt çubuğu örttü, çubuk gezinme çubuğunun arkasında kaldı. Bunun yanında etkin cümle görünmüyordu, panel başta duruyordu.
- **Kök neden:** (1) Panelin alt boşluğu `padding-bottom: 40vh` olarak verilmişti. `border-box` kutu dolgusundan kısa olamadığı için panel ızgara satırını (231 px) aşıp 323 px oldu. Yan yana düzende satır yüksek olduğu için bu görünmüyordu. (2) Yükseklik `100dvh` ile verilmişti, ama içerik `zoom` ile ölçeklenmiş (uiZoom); dvh `--in-zoom`'a bölünmediği için oynatıcı ekrandan uzun çıktı. (3) Kaydırma hedefi satır içi öğenin `offsetTop`'u ile hesaplanıyordu; bu değer paneli değil konumlu bir üst öğeyi esas alır. Ayrıca binlerce piksellik `smooth` kaydırma yarıda kalıyordu.
- **Çözüm:** Alt boşluk `::after` içerik öğesine taşındı. Yükseklik `calc(var(--vvh,100dvh)/var(--in-zoom,1) - var(--sh-top-h) - …)` ile verildi (`.ekm-pdf-kutu` kalıbı). Hedef `getBoundingClientRect` farkı + `scrollTop` ile hesaplanıyor; panel yüksekliğinin 1,5 katından uzak atlama anında, yakını yumuşak. Panel boyutu değişince takip yeniden ortalanıyor.
- **Önleme:** Izgara/flex içinde kayan panele büyük `padding` verme; boşluğu içerik sonu öğesiyle ver. Zoom'lu içerikte dvh/vh daima `--in-zoom`'a bölünür. Kayan panelde konum, `offsetTop` ile değil rect farkı ile hesaplanır. Her düzen (yan yana, üst-alt, telefon) ölçümle sınanır: panelin alt kenarı ≤ çubuğun üst kenarı.

## H768 · PDF anlatım oynatıcısı telefonda "Ses açılamadı" dedi; PDF yazısı okunmayacak kadar küçüktü (2026-12-03)
- **Belirti:** Canlıda telefonda oynat'a basınca "Ses açılamadı. Bağlantını kontrol edip yeniden oynat". Ayrıca PDF sayfası 375 px genişlikte ~5 px yazıyla görünüyordu.
- **Kök neden (ses, güçlü aday; canlıda üretim anahtarı girilmeden doğrudan gözlenemedi):** `<audio preload="metadata">` sesi sayfa açılır açılmaz istiyordu. Medya çerezi ise açılışta ayrı ve gecikmeli bir istekle (`auth.ts › jetonCereziYaz`) API alanına yazılıyor. Çerezden önce giden istek erişim kapısında 500 aldı; öğe hata durumunda kaldı ve sonraki `play()` "desteklenen kaynak yok" ile düştü. Kimliksiz istek canlıda 500 dönüyor (doğrulandı). Çalışan ek modül oynatıcısı (`ekOrtak.tsx`) kaynağı yalnız oynatırken veriyor, o yüzden bu yarışa girmiyor.
- **Çözüm:** `preload="none"`; istenen konum `konum` ref'inde bekler, `loadedmetadata`'da uygulanır. Hata olursa oynatma isteği varken iki kez `load()` + `play()` (1,2 ve 2,4 sn sonra) yapılır; mesaj yalnız bunlar da başarısızsa çıkar. Oynat'a basınca hata durumundaki öğe önce `load()` edilir. PDF: büyütme kademesi 1/1,5/2/2,5×, telefonda varsayılan 2×; blok sığmıyorsa satır başı gösterilir, sahne sürüklenerek kaydırılır. Sayfa görselleri 2000 px'e çıkarıldı.
- **Ek bulgu:** `pdf_anlatim.py hazirla` ses zamanlarını korurken bölüm başlangıcını (`bas`) düşürüyordu; görseller yeniden üretilince bütün bölümler 0. saniyeye düşecekti. Kapı (`dogrula`) bunu yakaladı, betik `bas`'ı da taşıyacak şekilde düzeltildi.
- **Önleme:** Kimlik çereziyle korunan medya `preload` ile önceden istenmez; kaynak kullanıcı oynatırken verilir ve hata olayında yeniden denenir. Telefonda PDF/slayt gösteren her görünüm 375 px'te okunabilirlik açısından sınanır. Türetilmiş veriyi yeniden üreten adım, korunan bütün alanları taşır; kapı her yeniden üretimden sonra çalıştırılır.

## H771 · PDF anlatım oynatıcısı telefonda hiç başlamadı: 40 dk'lık tek MP3 yerine bölüm klipleri (2026-12-03)
- **Belirti:** H768 düzeltmesinden sonra da telefonda ne ses çaldı ne PDF/metin ilerledi.
- **Kök neden (güçlü aday; kesin mekanizma kanıtlanmadı):** API alanı (`api.nofrostlife.com.tr`) kimlikli istekte tam.mp3 için 206 + audio/mpeg veriyor; aynı telefonda ve aynı yoldan küçük ek modül klipleri çalışıyor. Fark yalnız dosya: 19 MB'lık tek parça, açılışta kaldığı yere (ör. 31:40) Range ile atlama. Service worker (`sw.js` PAKET_SES_RE) bu yolu yakalayıp yeniden `fetch` ediyor. Dosyada "SW fetch Range/206 akışlarını kilitler/tamponlar" notu var; başka kökenden gelen no-cors medya isteğinde Range başlığı yeniden çekimde düşebiliyor. Masaüstü Chrome'da başka köken + SW koşulu taklit edildi ve sorun tekrarlanmadı. Telefon tarayıcısı görülemedi (Chrome eklentisi bağlı değildi, üretim sitesine anahtar girilmedi). Kesin mekanizma kanıtlanmadı.
- **Çözüm:** Kanıtlanmış yola geçildi. `pdf_anlatim.py ses` bölüm kliplerini de `data/ek_moduller/ses/<m>/bNN.mp3` olarak sunuyor (28 klip, ≤1,3 MB, `?v=<bölüm özeti>`). Oynatıcı tek `<audio>`'da bölüm bölüm çalıyor, bitince sonrakine geçiyor. Genel zaman = `bas` + klip içi saniye. Sarma ve kaldığı yer ilgili klibin içinde yapılıyor; kapı bölüm klibi eksikse HATA veriyor. tam.mp3 diskte kalıyor ama kullanılmıyor.
- **Önleme:** Telefonda çalacak uzun ses tek büyük dosya olarak verilmez; sitenin çalışan medya yolundaki boyutta (klip/bölüm) parçalanır. Service worker'ın yakaladığı yollara büyük Range akışı konmaz. Telefonda çalmayan medya, çalışan kardeş yolla karşılaştırılarak daraltılır.

## H833 — Sesli ders açılışı sıralı istek zinciriyle gecikiyordu; telefonda küçük dokunma hedefleri kalmıştı (2026-12-14)
- **Belirti:** Ders adresle açılınca metin/PDF geç geliyordu; her ders açılışında kullanılmayan 125 KB veri iniyordu. Telefonda konum çubuğu 28 px, ders içi soru/PDF şeridi/bölme düğmeleri 32–34 px, hız penceresi düğmeleri 30–34 px.
- **Kök neden:** (1) Ayrıntı isteği ekran parçası inip çizildikten sonra başlıyordu (ana paket → parça → çizim → istek). (2) PDF deste bilgisi PDF bölmesi bağlanınca isteniyordu (metnin çizimi kadar bekliyordu). (3) `araResimVeri.ts` 22 dersin verisini `eager` içe aktarıyordu. (4) H602/H111q sonrası eklenen düğmelere dokunma alanı verilmemişti.
- **Çözüm:** `App.tsx` açılış rotasında `cdDetayGetir` + `CanliDersView` parçası paralel; `cdDetayGetir` içinde `resolveDeckPdf` ve ders başına `araResimYukle` (tembel parça); listede `dersAc` isteği gezinmeden önce başlatır. Yerel ölçüm: ayrıntı 177→131 ms, deste bilgisi 451→232 ms, PDF ilk bayt 782→449 ms. `sesli.css` sonunda `(pointer: coarse)` bloğu: sözde öğeyle ≥42 px.
- **Kural:** Adresten bilinen veri, ekran parçası beklenmeden rota çözülürken istenir; ders başına veri `import.meta.glob` ile `eager` alınmaz. Sesli ders ekranına eklenen her düğmenin dokunma alanı ≥40 px olur.

## H834 — "Bağlantın yavaş" sorusu hızlı bağlantıda, ders açılır açılmaz çıkıyordu (2026-12-14)
- **Belirti:** Ses anında yüklendiği hâlde (65 sn tampon) ders açılınca "Bağlantın yavaş, ses yüklenmekte zorlanıyor" sorusu çıkıyordu.
- **Kök neden:** `kaynakKur` soruyu `navigator.connection.effectiveType === '3g'` / `downlink < 1` tahminiyle açıyordu; bu değer tünel, VPN ya da yüksek gecikmeli hızlı hatta da "3g" gelir. Metin ise ölçülmemiş bir takılmayı kesin gibi söylüyordu.
- **Çözüm:** Açılışta yalnız kesin işaretle sorulur (`kesinYavas`: veri tasarrufu açık ya da 2G). Tahminî yavaşlıkta gerçek ilk takılma (≥2 sn) beklenir. Metin: "Bağlantın yavaş görünüyor."
- **Kural:** `navigator.connection` tahmindir; kullanıcıya soru/uyarı ölçülen olaya (takılma) ya da kullanıcının açık tercihine (saveData) dayanır.

## H835 — "Derste dinle" sonrası sekme arka plana geçerse ses sessiz kalabiliyordu (2026-12-14, kod incelemesi)
- **Belirti (olası):** Check-up'tan "Derste dinle" ile açılan ders, ilk 0,4 sn içinde sekme değişirse ses düzeyi 0'da kalır.
- **Kök neden:** `cdParagraftanCal` sesi `requestAnimationFrame` döngüsüyle yükseltiyordu; gizli sekmede kare gelmez, döngü yarıda kalır.
- **Çözüm:** 700 ms sonra ses düzeyini kesin geri veren zamanlayıcı. Tarayıcıda yeniden üretilmedi; kod yolundan çıkarıldı.
- **Kural:** Ses düzeyi/oynatma durumunu değiştiren geçiş yalnız `requestAnimationFrame`'e bağlanmaz; bitişi zamanlayıcıyla güvenceye alınır.

## H836 — Dar ders alanında metin sütunu satıra 2–3 kelime sığdırıyordu (2026-12-14)
- **Belirti:** 1024 px pencerede yan menü açıkken "İkisi" görünümünde metin sütunu ~215 px kalıyor, cümleler 2–3 kelimelik satırlara bölünüyordu; her paragrafın sağında 72 px boş şerit vardı.
- **Kök neden:** (1) Yan yana/alt alta kararı pencere genişliğine (`min-width: 900px`) bakıyordu; yan menü açıkken ders alanı ~770 px'ti. (2) Yıldız + kopyala düğmeleri yan yana durduğu için paragrafa `padding-right: 72px` veriliyordu.
- **Çözüm:** `CanliDersDers.tsx` kararı ders alanının kendi genişliğinden verir (`YAN_YANA_ENAZ` 860 px; alan `ResizeObserver` ile izlenir, yatay telefon istisnası sürer). Alt alta dizilimde `PdfDocView` `fit='yatay'`: yatay slayt bölmeye tam sığar, dikey sayfa genişliğe yayılır. Paragraf düğmeleri alt alta, şerit 38 px (`yildizli-paragraflar.css`). Başlık `text-wrap: pretty`.
- **Kural:** Bölme/dizilim kararı pencereye değil bileşenin kendi alanına bakar; okuma sütununda kalıcı boş şerit ≤40 px.

## H837 — Sesli derste dersin iskeleti ekranda yoktu; yapışkan bölüm başlığının içinden metin okunuyordu (2026-12-14)
- **Belirti:** Öğrenci dersin kaç bölüm olduğunu, hangisinde olduğunu ve ne kadar kaldığını ancak oynatıcıdaki küçük menüyü açarak görüyordu. Telefonda metin kayarken bölüm başlığının üstüne alttaki satır biniyordu.
- **Kök neden:** (1) Ekran iskeleti yalnız [slayt | metin] idi; bölüm listesi açılır menüde saklıydı. (2) `sesli-akis.css` yapışkan başlığa saydam biten geçiş zemini vermişti; alttan kayan satır geçişin içinde görünüyordu.
- **Çözüm:** `CdBolumGezgin.tsx` + `styles/v15/sesli-gezgin.css`: ders alanı ≥1180 px ise gövdenin solunda bölüm sütunu (süre, dinlenen işareti, okunan bölümün içi ilerleme, ders yüzdesi + kalan dakika); dar alanda/telefonda üst bardaki "Bölüm 3 / 7" düğmesi aynı listeyi çekmece açar. Sütun gizlenebilir (`medsoru_cd_gezgin`). Gövde `.cd-sahne` ile sarıldı; yan yana/alt alta kararı sütundan kalan gövde genişliğinden. Yapışkan başlık zemini opak.
- **Kural:** Oynatıcı durumuna seçiciyle abone ol (yüzde, dakika, dilim); `s.t`'yi ham okuyan bileşen kare başına çizilir. Yapışkan başlığa saydam zemin verilmez.

### H843 — ASTRA yardım düğmesi erişilemezdi (2026-12-14)
- **Belirti:** 390×720 ekranda Anlamadım düğmesine dokununca oynatma konumu değişebiliyordu. Eski tanıtım da ASTRA'yı kapatıyordu.
- **Kök neden:** Yüzen ses çubuğu belgenin yerleşimine katılmıyor. Yeni panel ölçülen alt örtüyü kullanmıyordu. Klasik tur zaman aşınca kendi hedefi olmadan açılıyordu.
- **Çözüm:** Panel alt payını --cd-ortu ile bir kez ayır, PDF içindeki ikinci payı kaldır. Klasik tur ve görünüm düğmelerini kendi görünümünde tut.
- **Kural:** Dokunma testine tam ses çubuğunu ve yeni kullanıcı turunu dahil et. Mobilde ilk açılışta yardım, ara, kaydet, dön ve cümleden oynat adımlarına gerçek tıklama yap.

### H845 — PDF sürümü değişirken bekleyen istek (2026-12-14)
- **Belirti:** Hızlı orijinal ve modern PDF geçişinde Worker was terminated hatası.
- **Kök neden:** Belge kapanırken ilk sayfanın, görünür sayfanın veya küçük önizlemenin bekleyen isteği reddedilebiliyordu. İlk sayfada ikinci then bağımsız değişkeni asenkron callback reddini yakalamıyordu.
- **Çözüm:** Kapanan belgenin yuvaları bırakıldı. Bekleyen istekler kapanıştan sonra güncel belgeyi etkilemiyor. Aktif sayfanın hata yolu korundu.
- **Kural:** Yükleme sürerken PDF değiştir ve görünümden çık. Yakalanmamış retleri ve iki sürümde çizimi denetle.

### H847 · ASTRA cümle işlemleri
- **Belirti:** Yardım tüm sahnenin altında kaldığı için cümleden uzaktı.
- **Kök neden:** Ortak stil de ses çubuğunun boyutunu ve rengini eziyordu.
- **Çözüm:** İşlemleri takip alanına bağla, çubuk stilini ASTRA ile sınırla.
- **Kural:** Mobil ve geniş ekranda gerçek oynatma sırasında çakışmayı kontrol et.

### H849 — Sesli çalışma ekranında soru ve okuma alanı (geri alınan yerel deneme)
- **Belirti:** K3-05 ASTRA’da soru listesi boştu. Üst üste binen araçlar okumayı zorlaştırıyordu.
- **Kök neden:** Örnek soru dizini ana ders kimliğini kullanıyor. Sürüm ekiyle arama eşleşmiyordu. Sabit araç katmanları PDF üzerinde kaldı.
- **Çözüm:** Yerel denemede örnek sorular cdAnaKey ile alındı. Ses ve yakınlık ayrı satırlara taşındı. Deneme kullanıcı isteğiyle geri alındı, yayımlanmadı.
- **Kural:** Ana ders ve sesli sürümde soru açma, şık seçimi, oynatmaya dönüş ve taşma birlikte sınanır.

### H858 · ASTRA Anlamadım
- **Belirti** — Takılınan konu yerine kısa ipucu ve bazen başka bir konunun cümlesi gösteriliyordu.
- **Kök neden** — Önceki eşleştirme tüm bölümde ortak sözcük arıyordu. Örnek ve gerekçeyi taşıyan ayrı bir anlatım yoktu. Tek başına miktar benzerliği farklı ilaçları karıştırabiliyordu.
- **Çözüm** — K3-05 için üç adımlı yerel açıklamalar ve gerekçeli örnekler oluşturuldu. Öncelik aktif cümleye verildi. Yakın cümle ve seçenekler aynı paragraftan seçiliyor. Küçük ekranda örneğin başına doğrudan gidiliyor.
- **Kural** — Yeni ders için açıklamayı kaynağından hazırla. Başka dersten kart aktarma. Kısa geçişi, benzer sayıları, konu değişimini, duraklamayı ve kaldığı yerden devamı iki ekran genişliğinde sına.

### H867 · Anlamadım panelinde açıklama yerine komşu cümle tekrarı
- **Belirti** — Öğrenci hangi cümlenin ve hangi mekanizmanın açıklandığını ayırt edemiyordu.
- **Kök neden** — Ayrıntılı içerik pilot dersle sınırlıydı. Diğer derslerde komşular sıralanıyor ve ilk hasta ifadesi örnek seçiliyordu.
- **Çözüm** — Seçili cümleyi koru. Tam sürüm, bölüm, seçili terim ve paragraf odağıyla temel bilgiyi, süreci ve sonucu açıkla. Sözlük ve bağlamı ayrı göster.
- **Kural** — Başlık kapsamını ve kısa devam cümlelerini denetle. İlgisiz terim, dersler arası sızıntı, ses dönüşü ve mobil taşma testlerini uygula.

### H868 · Aynı başlıktaki cümlelerde tekrarlanan açıklama
- **Belirti** — Seçim değişince alıntı değişiyor, açıklama aynı kalabiliyordu.
- **Kök neden** — Konu ve paragraf seçicisi farklı yargıları aynı bilgiye bağlıyordu.
- **Çözüm** — Önce sürüm, paragraf ve tam cümleyle özel notu getir. Eksikliği belirt, terim ve konu desteğini ayır. İlk kapsam iki derste 23 cümle.
- **Önleme** — Aynı paragraftaki farklı yargıları ve değişen metni ayrı test et. Başlık sayısını cümle kapsamı olarak raporlama.

### H870 · Çıkmış sayfası, çözüm sırası ve cümle eşleşmesi
- **Belirti** — K3-01 soru 6 son seçenek taştı. Çözüm sırası ve çizimler eksikti. Yedi açıklama açılmadı.
- **Kök neden** — Uzun kökte sabit boşluk, kart dışındaki çizim, PDF’de farklı metin sırası ve ses ile ekran kısaltmalarının farklı yazımı.
- **Çözüm** — Soruyu tek sayfaya yerleştir, açıklama ve sıralı metni bağlı karta al. Çizimleri soru başlığına, açıklamaları oynatıcının tam metnine bağla.
- **Kural** — Baskıda her sorunun tüm seçeneklerini ve çözüm sırasını kontrol et. Her son düzenlemede görsel konumlarını ve gerçek oynatıcıdaki cümle eşleşmesini yeniden sına.

### H872 · Karakter benzerliği, boş görsel ve tekrar
- **Belirti** — Karakterler paftaya benzemedi, bazı soru çizimlerinde boş renk alanı kaldı, hap bilgiler ayırt edilemedi ve aynı soru yinelendi.
- **Kök neden** — Karakter etiketi basit SVG ile geçiyordu. Raster boyutu denetleniyor, çizgilerin kaybı görülemiyordu. Soru tekilliği kimliğe bağlıydı. Başlıklar ayrıca karşılaştırılmadı.
- **Çözüm** — Paftayla iki yeni sahne üretildi. Çizimler tarayıcıda basılıp kontrol edildi. Soru kökü ve seçenekleri tekilleştirildi. Doğrulanmış ayrımlar ve hap bilgiler görünür biçimde vurgulandı.
- **Kural** — Karakteri gerçek baskıdan referansa göre doğrula. Soru görselinde çizgiler, anlam ve yanıt sızıntısı kontrol edilir. Eşdeğer başlık, kaynak dışı ekleme veya belirsiz karakterde yayın yok.

## H873 — Modern PDF’de siyah vurgu
- **Belirti** — K3-01 s.6 cevap altındaki koyu yazı siyah zeminde kayboldu.
- **Kök neden** — Saydam CSS geçişi PDF’de karmaşık gölgelendirme olarak basıldı. Aynı alan farklı okuyucularda sarı ve siyah göründü.
- **Çözüm** — Atlas çıkmış vurgularını opak açık sarıya sabitle.
- **Kural** — Baskı testinde düz dolguyu ve temayı doğrula. 99 sayfada metin ve konum korundu.

## H874 — Gastroenteritler soru vurgusu, zaman grafiği ve ses durağı
- **Belirti** — Eski renk testi, çözüm sırası ve bir soru durağı doğrulanmadı. Süre grafiğinde koyu üçgen, dördüncü çözümde eksik eleme görüldü.
- **Kök neden** — Test eski çizginin tek kanalına bakıyordu. Rozet çözüm başlığı ile ipucu arasındaydı. Sesle yazılan sayı ekranda rakama dönüştü. Açık SVG ekseni varsayılan dolguyla kapandı. Bir öncül birden çok seçenekle uyumluydu.
- **Çözüm** — Morun RGB değerleri sınandı. Rozet ölçülen söze alındı, durak ekran metnine bağlandı. Eksen dolgusu kapatıldı. Elemeden kalanlar ve eski anahtarın kapsamı açıklandı.
- **Kural** — Baskıda başlık, ölçek ve vurguyu kontrol et. Her elemede kalan şıkları say. Durakları ekran yazımıyla doğrula.

## H875 — Kısaltma içeren Gastroenteritler notları
- **Belirti** — 11 cümlenin açıklaması yerel veri testinde var, oynatıcıda yoktu.
- **Kök neden** — Ses paragraflarında kısaltmalar virgülle, notlarda parantezle yazılmıştı. Ekran dönüştürücü NAAT ifadesini iki kez gösterdi, SGLT1 sayısını ayrı yazdı.
- **Çözüm** — Kısaltmalar konum eşlemesi korunarak düzeltildi. Notların ilk alanı gerçek oynatıcıdaki cümlelerle eşlendi.
- **Kural** — Eşleşme koşulunu gevşetme. Oynatıcıda dizin ve seçili cümle notunu her cümle için birlikte sına.

## H876 — Çözümden önce çıkmış soru atlanması
- **Belirti** — Ders soruyu göstermeden çözümü anlatıyordu. K3-01 ve K3-02'de üçer soru eksikti.
- **Kök neden** — Elle yazılan önceki paragraf bağlantıları dersin tüm çıkmışlarını kapsamıyordu. Tek soru alanı birden çok kimlik taşıyan paragrafı temsil edemiyordu.
- **Çözüm** — v2 paragrafındaki tüm soru kimlikleri bir kez, sırayla gösterilir. Kaynakta bağlantı yoksa eski elle doğrulanmış eşleme korunur. Ses bekler, tercih edilince çözümün başına döner.
- **Kural** — Çözüm paragrafında tüm kimlikleri doğrula. Oynatıcıda ardışık soru, yanıtta bekleme, atlama tercihi ve sesin dönüş konumunu tarayıcıda sına.

## H877 — Birleştirilmiş soruların eski ses kayıtları
- **Belirti** — GİS motilite dersinde üç soru isteği 404 dönüyordu.
- **Kök neden** — Ses işareti kopya kimliğini koruyor, tek soru servisi yalnız görünür ana kimliği arıyordu.
- **Çözüm** — Doğrudan kayıt yoksa onaylı birleştirme grubunun yayındaki üyesini bul. İstek kimliğini koru, kaynak kimliğini ayrıca döndür.
- **Kural** — Gizli içeriği sunma. Klinik etkileşim kontrolünde eski kimlikleri, seçenekleri ve doğru yanıtı doğrula. Gerçek sesle bekleme ve geçme davranışlarını sına.

## H878 — Eski soru duraklarının görünüm bağımlılığı
- **Belirti** — K3-09/10/11/15 sesli soruları PDF bölmesi yoksa açılmıyor, açıldığında otomatik çözüm başlayabiliyordu.
- **Kök neden** — Dinleyici PDF bileşenine bağlıydı. Beş saniyelik sayaç elle açılan çözüm tercihini ders içinde de kullanıyordu.
- **Çözüm** — Dinleyiciyi ders kökünde tek kez çalıştır. V2 soru planı varsa eski otomatik akışı kapat. Ders içi otomatik durakta yanıtı veya açık geçişi bekle, oynat tuşuyla kilidi kaldırma.
- **Kural** — PDF bileşeni olmadan da gerçek sesle test et. Aynı soruyu iki kaynaktan açma.

## H879 — Yayından önce ses varsayılanının değişmesi
- **Belirti** — K3-03 yerel takip kontrolünden sonra yayın kapısı eski sesi seçti ve durdu.
- **Kök neden** — Kod dağıtımındaki Oracle kayıt eşitlemesi yeni ses yayımlanmadan önce eski varyantı ilk sıraya aldı.
- **Çözüm** — Kayıt yedeği alındı, zamanlarla eşleşen yeni varyant başa taşındı ve dersin canlı API kontrolü geçti.
- **Kural** — Yeni ders için commit ve push sonrası önce klinik yayını yap, ardından genel dağıtım ve canlı takip kontrolünü tamamla. Oynatıcı değişikliği önkoşulsa kod dağıtımını ses üretiminden önce bitir.

## H880 — Soru kökünde biçim işaretleri
- **Belirti** — Antihelmintik İlaçlar PDF’sinde olumsuzluk sözcüğünün yanında çift yıldızlar görünüyordu.
- **Kök neden** — Baskı soru kökünü düz metin olarak kaçırıyor, denetim de biçim işaretlerini sorunun parçası sayıyordu.
- **Çözüm** — Kaçırılmış metindeki eşli çift yıldızları kalın yazıya dönüştür. Metin denetiminde yalnız eşli işaretleri kaldır. Olumsuzluk değişirse reddet.
- **Kural** — Biçimli soru kökünü ve şıkları baskıda denetle. Metin ve seçenek sırası korunmalı.

## H881 — Eski sesli soru eşleşmesinin korunması
- **Belirti** — K3-09 hazırlığında iki denetlenmiş çıkmış olmasına rağmen yeni soru listesi boştu.
- **Kök neden** — Hazırlık yalnız V1 anlatımından kimlik alıyordu. Yalnız klinik kaydı bulunan derste kaynak sayfa ve sınav kanıtı ayrı çıkmış konum dosyasında kalmıştı.
- **Çözüm** — V1 bulunmadığında ders numarası tekil olan doğrulanmış konum kaydının kanıtlı q satırlarını kaynak sayfalarıyla al. Elenen ve aday kayıtları kullanma.
- **Kural** — Birden çok dosyada veya eksik sayfa ve kanıtta dur. Önceki durak sayısı ile yeni dersin kimliklerini yayın öncesinde karşılaştır.

## H882 — Sarılıkta cümle takibi
- **Belirti** — Beş cümlede PNH çift veya OATP1B1, OATP1B3, UGT1A1 bölünmüş görünüyor ve açıklama bulunamıyordu.
- **Kök neden** — Sesin sayı okunuşu ve otomatik kısaltma ekleme, yazarın ekran metni ile oynatıcının metnini ayrıştırdı.
- **Çözüm** — Eşlemeli son dönüşümde sadece bu üç gen yazımını ve çift PNH dizisini normalleştir.
- **Kural** — Ham kayıt sayısına ek olarak oynatıcıdaki bütün cümleleri kendi açıklamalarıyla eşleştir.

## H883 — Çıkmışın yanıtı yerine istisna vurgulanıyor
- **Belirti** — GİS Kanamaları dersinde sınanan bulgu yerine istisna ve genel sınav tavsiyesi işaretlendi.
- **Kök neden** — Çözüm paragrafında kimliği taşımak tek başına kapanış cümlesine işlenen yıldızı taşımadı.
- **Çözüm** — İstisnayı önce açıkla, sorgulanan bilgiyi sona yerleştir. İki soru da yeniden denetlendi.
- **Kural** — Birleştirilmiş metinde yıldız ve soru kökünü karşılaştır, sesin paragraf başında durduğunu ayrıca denetle.

## H884 — V1 var, soru kimliği yok
- **Belirti** — Sirozda dört onaylı bağlantıya rağmen hazırlık sıfır doğrulanmış soru üretti.
- **Kök neden** — H881 yalnız V1 dosyası olmayan derslere uygulanıyordu. Boş bağlantı listesi aynı sonucu doğurdu.
- **Çözüm** — Dosya varlığı yerine kimlik kümesini kontrol et. Boşsa tekil dosyadaki kanıtlı soru ve sayfaları doğrula. Dört soru iki parçada geri geldi.
- **Kural** — Hazırlık sayısını önceki sürümle karşılaştır. Tekrarlı kayıtlar tekilleşebilir, diğer farkları incele.

## H885 — PaO2 ile eşik değeri birleşiyor
- **Belirti** — Siroz dersinde ses metnindeki PaO iki altmış, ekranda PaO 62 görünüyordu.
- **Kök neden** — Sayı dönüştürücü gaz adındaki ikiyi sonraki ölçümle topluyordu.
- **Çözüm** — Gaz adını önce konum eşlemesiyle birleştir. Ardından bağımsız ölçümü yaz.
- **Kural** — Gerçek 60 ve 62 değerlerini ayrı örneklerle koru, yeni dersin tüm cümlelerini tarayıcıda eşleştir.

## H886 — Dislipidemi kısaltmaları
- **Belirti** — B-yüz ve PCSK dokuzu ekranda seslendirme biçiminde kaldı, cümle açıklamaları eşleşmedi.
- **Kök neden** — Ekran sözlüğü birleşik kodların Türkçe sayı ve ek biçimlerini tanımıyordu.
- **Çözüm** — Kodları ekleriyle dönüştür, açıklamaları ekrandaki metinle eşleştir.
- **Kural** — Kısaltma örneklerini ve tüm cümleleri oynatıcıda doğrula.

## H887 — Antifungal PDF ve cümle takibi
- **Belirti** — İlaç adı bölündü, birleşik krem ile genel tedavi süresi karıştı. K3-04 açıklaması eşleşmedi.
- **Kök neden** — Dar sütun, iki koşulun aynı başlık altında kısaltılması ve CYP3A4 yazımının değişmesi.
- **Çözüm** — Sütunu genişlet, koşulları ayır, vurgu zamanını ve çizim açıklamasını doğrula. Cümle anahtarını güncelle.
- **Kural** — Baskıyı ve yazım değişikliğinden sonra önceki derslerin cümle eşleşmelerini denetle.

## H888 — Ders sonu soruları
- **Belirti** — Anlatım soruyla bölünüyor, geçilse bile çözüm okunuyordu. Kapanışta pencere yinelenebiliyordu.
- **Kök neden** — Soru paragrafı ana ses ve PDF sırasındaydı. Yuvarlanmış süre dosya sonunu aşabiliyordu.
- **Çözüm** — Soru çiftlerini sona taşı, EMA ile kökü ve seçenekleri ayrı oku. Öğrenci seçerse çözüm aralığını çal. Medya süresini kullan.
- **Kural** — İki bitiş seçeneğini, çoklu soru sınırlarını ve kapanışı gerçek sesle sına.

## H889 — Spot özeti ve görsel dizini
- **Belirti** — Önemli ayrımlar dağınıktı. Görsel dizini spotları sorulardan sonra gösterdi.
- **Kök neden** — Tekrara ayrı alan yoktu. Arşiv, soru çiftleri taşınmadan önceki HTML sırasını kullandı.
- **Çözüm** — Kaynak numaralı spotları ayrı tut, görselleri baskı sırasıyla diz.
- **Kural** — Özeti, hoca vurgularını, ses bağlarının tekilliğini ve ilk soru öncesi konumu denetle.

### H893 · Sesli ders görünürlüğü düzeltmesi (2026-12-15)
- **Belirti** — Kurul 1 ve 2 ile güncel K3 dersleri gizlendi.
- **Kök neden** — Kurul ve dönem ayrılmadan tüm ses klasörleri ASTRA ekiyle süzüldü.
- **Çözüm** — Canlı ayar 20 için 18 yedeği temel alındı. Yalnız güncel K3 derslerinde en yeni mevcut ses kaydı seçildi.
- **Kural** — Önce kapsamı sınırla, sonra her ders için tek açık sürümü ve kapsam dışının yedekle eşitliğini doğrula. 13 ders geçti.

## H904 — Çözümden önce ders sonu açılmıyor (2026-12-19)
- **Belirti** — Kolera ses kaydı 1056. saniyede takılıyor. Çıkmış soruya geçiş açılamıyor.
- **Kök neden** — soruSaati, her karede ve seeked olayında currentTime değerini tekrar süre sonuna çekiyordu. Chromium sona ulaşsa bile seeking açık kalıyor, ended olayı oluşmuyordu.
- **Çözüm** — Sona yalnız sarma sürmüyorsa ve zaman henüz süreye ulaşmadıysa git. Normal bitiş olayını koru.
- **Kural** — Gerçek sesle son çözümden önce başlat. PDF kapalıyken dersi durdurma, soru sesi, seçim, çözüm, soruyu geçme ve geri sarma yollarını sına.
