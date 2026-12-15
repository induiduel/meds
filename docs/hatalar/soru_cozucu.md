# Hata defteri — soru_cozucu (örnek soru, şık açıklaması, sesli çözücü, önem listesi)

> Tam metin (kelimesi kelimesine taşındı, 2026-11-16). Dizin: `docs/KURUL2_YAPILMAYACAK_HATALAR.md`.
> Yeni madde bu dosyanın SONUNA `## H<n> — …` başlığıyla eklenir + dizinin sonuna tek satır.

## H1 — Geçiştirici şık açıklaması (2026-10-18)

- **Görülen:** Sınav asistanı → Yardım al (Patoloji 08, IL-17 sorusu): "IL-2 bu sorunun cevabı değil.", "IL-10 nötrofil alımı
  yapmaz.", "IL-13 nötrofil toplayıcı olarak geçmez."
- **Neden hata:** Şıkkın ne olduğunu ve ne işe yaradığını söylemiyor; öğrenciye hiçbir şey öğretmiyor.
- **Kurul 2'de doğrusu:** Her şık (doğru dahil) için kavramın ne olduğu + ne işe yaradığı + bu soruda neden doğru/yanlış olduğu,
  2–3 cümle. Ayrıntı: `meds/docs/SIK_ACIKLAMA_STANDARDI.md`.
- **Kapı:** `meds/scripts/sik_aciklama.py`.

### H7 — Düzeltme tek kopyada kalıyor (çözücüde düzeltilen soru spot/asistan/örnekte eski)
- **Kural:** soru kimliği tek; denetçi düzeltmesi tüm kopyalara yayılır.
- **Kapı — EKLENDİ:** `ders_zinciri.kopya_tutarliligi` (birleştirme sonrası): aynı kökteki soru önem listesi (çıkmış +
  örnek) ile çözücüde farklı doğru şık METNİYLE duramaz (harf farkı serbest: şık sırası değişebilir) → kod 13. K1'in 6
  branşında 0 yanlış pozitif; sahte uyuşmazlık yakalandı.

### H21 — Soru çözücü sonradan genişleyince Son Prova soru kimlikleri kaydı (Kadın Doğum, 2026-10-21)
- **Görülen:** `k1-93-son-prova-kadin-dogum` doğrulaması 16 HATA "soru ref havuzda yok". Part 02:12'de yazıldı; 04:01–04:21'de
  Kadın Doğum çözücüsüne 15 soru eklendi, setler (`k02-1`/`k02-2`) yeniden numaralandı. Sitedeki Son Prova bozulmadı (sorular
  yayın dosyasında kendi kopyasıyla, denetimde yeniden yazılanlar `t06#…` kimliğiyle duruyordu).
- **Düzeltme:** `dogrula.py` denetimde yeniden yazılmış soruyu (`duzelt/eslem.json` → yayındaki `t0N#…`) geçerli sayar; yalnız
  numarası kayan `k01-2#32` → `k01-1#32`. 14 part 0 HATA, yayındaki tüm kimlikler karşılıklı.
- **Kurul 2 kuralı:** Son Prova yazıldıktan sonra çözücü değişirse part yeniden yazılır — `son_prova_zinciri.part_izi` ders
  başına havuz soru sayısını içerir, değişince part `_eski/`'ye alınıp baştan yazılır. Kurul 1'de `soru_dagit.py` elle yeniden
  çalıştırılmamalı (kayan 15 eski kimlik havuzda yok); gerekirse önce parça referansları güncellenir.

### H28 — Doğrulayıcı tıbbi "kaynaklı"yı süreç dili sanıyordu; önem ↔ çözücü şık uzunluğu uyumsuzdu (2026-10-23)
- `patoloji_cozucu/cozucu_dogrula2.py` `IC_DIL` `kaynak\w*` kalıbı "plazma kaynaklı", "endotelden kaynaklanır", "enfeksiyon
  kaynağı" ifadelerini HATA sayıyordu (çözücü ve asistan şık açıklamaları). Kalıp yalnız süreç biçimlerine daraltıldı
  (kaynakta, kaynağa göre, kaynakça, kaynak metin).
- Önem listesi talimatı örnek şıklara ≤14 kelime (uyarı) izin verirken çözücü kapısı örnek şıkta ≤6 kelime istiyor → önem
  aşamasından geçen soru çözücüde kalıyordu. Görev kuralı 6 kelimeye indirildi (`kurallar/ornek_soru_spot.md`).
- Not: Kurul 1 Claude çözücüleri (ör. e07) bugünkü kapıdan geçmez (486 HATA, 2026-10-18 şık standardından önce üretildi);
  K1 çıktısı kalite kıyasında referans alınırken bu bilinmeli.

### H29 — "Burası önemli" kuralları birbiriyle çelişiyordu; OCR'lı sayıda sıfır kayıp yanlış alarmı (2026-10-23)
- `TALIMAT_SESLI.md` her ilgili çıkmışta "Burası önemli" isterken `metin_denetle.py` (H22) toplamı `max(3, bölüm/2)` ile sınırlar
  → çok çıkmışlı derste ikisi birden sağlanamaz. Karar: H22 (daha yeni kullanıcı kuralı) esas; her çıkmış `vurgu tur=cikmis` ile
  işaretlenir, "Burası önemli" sınır içinde en çok sorulanlarda. Talimat güncellendi (Oracle'da sonraki dağıtımla); görev yolunda
  `sesli_bolum` bölüm başına en çok 1, birleştirici ders sınırını betikle uygular (`onem_sinirla`).
- Sesli metin ekranında sayılar yazıyla yazılmıştı ("iki yüz seksen gün") — okunuş ekrana sızması (önceki H "Okunuş ekrana");
  görev kuralı: ekran rakamla, okunuş yalnız `ses`te; sıfır kayıp kapısı bunu yakalar.
- OCR'lı tablo sayfasında bozuk sayılar ("185-249 kg/m" = 18,5–24,9) düzeltilerek anlatılınca sıfır kayıp kapısı yanlış alarm
  veriyordu → `baglam.ocr_sayfalar` sayfaları ve ondalık ayracı düşmüş eşdeğerler muaf.

## H31 — Hesap sorusu yanlış alarmı + iç etiketin öğrenci metnine sızması (2026-10-23 K2 provası)
- Naegele tarih sorusunun doğru şıkkı ("10.02.2021") maddede yazmaz, kuraldan hesaplanır; önem görevinin çözülebilirlik kapısı
  "çözülemiyor" diyordu → doğru şık yalnız sayı/tarih/birimse kökteki kural terimlerinden ≥2'si maddede olması yeter.
- Ücretsiz model detay alanına "Q3 ve Q4'te verilen tarihler…" yazdı (öğrenci Q3'ü bilmez). Ortak kapı
  `cekirdek.etiket_sizintisi` (yönlendirici + `gorev.py dogrula`): pakette verilmiş kısa etiket öğrenci metninde kalırsa HATA;
  girdide tıbbi anlamda da geçen (S1 kalp sesi, L4 omur) muaf; iç veri görevleri `OGRENCI_METNI = False`. Kural `cikti_disiplini.md`.

## H32 — Zorluk parça içinde yuvarlanınca ders toplamı hedefin altında kalıyordu (2026-10-23 K2 provası)
- 6 parçanın 6'sı ücretsiz katmanda geçti ama birleştirme "zor %9 (hedef %15–25)" ile durdu: 3 soruluk parçada %20 zor → 0.
- Düzeltme: `_spot.zorluk_dagit` zorluğu ders düzeyinde dağıtıp parçalara dilimler; parça kapısı zor soruda plandan eksiği kabul etmez.

## H62 — Quiz Üretiminde Öncelik Sırasının İhlali, Çifte Analiz Maliyeti ve Yarış Durumu Hatası (2026-10-26)

- **Belirti (Risk):** Drive'a yeni ders geldiğinde Quiz ajanlarının Sesli Ders süreci tamamlanmadan devreye girmesi, sesli dersin analiziyle quiz analizinin mükerrer yapılması (duplikasyon), dosya ezilmesi (overwrite) veya henüz onaylanmamış sesli ders taslağı üzerinden tutarsız soru havuzu üretilmesi.
- **Kök Neden:** Pipeline adımları arasında katı bir durum bağımlılığı (state dependency) ve tekil analiz deposu (Single Source of Truth) olmaması; modüllerin asenkron veya paralel başlatılması durumunda yarış durumu (race condition) doğması.
- **Çözüm & Kural:**
  1. **Öncelik Kilidi (Priority Lock):** Sesli Ders (Audio Lesson) `COMPLETED` (onaylı `konusma_v2.json` ve 0 HATA denetim) durumuna geçmeden Quiz soru üretim ajanları KESİNLİKLE tetiklenemez.
  2. **Kapsam Kilidi (Scope Lock):** Quiz üretimi şimdilik YALNIZCA `Farmakoloji` (`Tıbbi Farmakoloji`) dersi için aktiftir. Kod altyapısı ders-bağımsız (`course-agnostic`) kurulmuştur.
  3. **Single Source of Truth:** Sesli dersin ilk analiz adımında üretilen `atomik_bilgi_envanteri.json`, hem Sesli Dersi hem de ardından çalışacak Quiz Ajanını besler. İkinci bir LLM analizi yapılmaz; mükerrer araştırma yasaktır.
  4. **2x Çapraz Sorgulama ve Batch Processing:** $N$ atomik bilgi $\rightarrow$ en az $2N$ soru. Token limitine takılmamak için en fazla 25 atom (50 soru) partileri halinde döngüyle işlenir.
- **Kapı:** `meds/scripts/hat/quiz_motoru/quiz_dogrula.py` (Öncelik kilidi, 2x soru kuralı, 5-15 sn okunma süresi, gerekçeli şık açıklamaları, sıfır halüsinasyon). Çıkış kod 0 olmadan yayın yapılamaz.

## H86 — Ders işçisi denetimi örnek soru şık açıklamalarını standart kapıdan geçirmiyordu (2026-10-27, k2-03)
- **Belirti:** k2-03 taslağı `denetle.py` ile 0 HATA verdi, ama örnek soruların şık açıklamalarında `sik_aciklama.py` 98 hata
  buldu (20 kelimenin altında, "ne/ne işe yarar/neden" eksik); q18'de müfredat dışı iki çeldirici (oligoklonal bant, LP basıncı).
- **Kök neden:** `denetle.py` yalnız ≥20 karakter uzunluk denetliyordu; şık açıklama standardı (kural 14) yalnız asistan/çözücü
  doğrulayıcılarına bağlıydı, ders paketinin örnek sorularına bağlı değildi.
- **Çözüm:** `denetle.py` Kurul 2+ dersinde her şık açıklamasını `sik_aciklama.denetle` + `turkce_uslup.denetle` ile HATA verir.
  k2-03'ün 110 şık açıklaması yeniden yazıldı; q18 çeldiricileri dersin kendi kavramlarıyla değiştirildi.
- **Önleme kuralı:** örnek soru çeldiricisi de müfredattan (öğretilmiş komşu kavram) seçilir (AGENTS kural 4, 9).

## H119 · Örnek sorularda öznel/ders çağrıştıran kök ve rastgele slayt sorusu (2026-10-27)
- **Belirti:** Soru kökleri "dersin bölümüne göre…" gibi ifadeler içeriyor, çıkmış soru kalıplarına uymuyor, bazı sorular müfredat/kazanım dışı rastgele ayrıntı soruyordu.
- **Kök neden:** Talimat kaynak sadakatini ve şık standardını söylüyordu ama soru kökü üslubunu ve "her soru bir kazanıma hizmet etmeli" şartını söylemiyordu; yazar slayttan çıkan her bilgiyi soruya çevirdi.
- **Kural:** Kök bağımsız ve çıkmış-benzeri kalıpta; ders/slayt/bölüm göndermesi yok; her soru kazanım–konu bağlı, tıbbi ve sınav değerli. Kaynak: `TALIMAT.md` §4, `TALIMAT_ONEM.md`, `KURUL2_DERS_STANDARDI.md` §10.9.


## H120 · Dallanmalı soruda doğru/yanlış bayrağı ters işaretliydi (2026-10-27, k2-01)
- **Belirti:** Öğren destesi slayt 1 klinik karar sorusunda, Merritt'e uyan şık `isCorrect:false` ama geri bildirimi "Doğru…", ters şık `isCorrect:true` ama "Yanlış…". Öğrenci doğruyu yanlış öğrenirdi.
- **Kök neden:** Yazar ajan şıkları ve bayrakları ayrı yazdı; `validate_learning_decks.py` yalnız "tek isCorrect var mı" bakıyordu, bayrak ↔ geri bildirim yönünü karşılaştırmıyordu. İlk bağımsız denetçi bunu yakalamadı; ikincisi betikle taradı.
- **Kalıcı çözüm:** doğrulayıcıya `klinik-karar-bayrak` HATA kapısı (geri bildirim "Doğru/Yanlış" ile başlıyor ve bayrakla çelişiyorsa). Önleme: bayrak ve geri bildirim tek yerden üretilir; denetçi kapı dışı tutarlılık taraması yapar; doğru şık hep ilk sırada olmaz.

## H435 — Örnek sorular hocanın yeni sınav kalıbını yansıtmıyordu (2026-10-29, kullanıcı bildirdi)
- **Belirti:** Kurul 1 2026-27 patoloji sınavı kısa tek-kavram şıkları yerine bileşik/kombinasyon şıklı, "en tipik/en olası" köklü sorularla geldi; hazırlanan örnek sorular bunu karşılamıyordu.
- **Kök neden:** Üslup yalnız eski çıkmışlardan (2018–25: bileşik şık %14, üstünlük kökü %12) örneklenmişti; yeni sınav ve slayt biçimi (kırmızı/sarı/kalın) hiç ölçülmemişti, önem puanı biçime ve tekrar edilen eski konulara dayanıyordu.
- **Kural / Önleme:** Patoloji örnek soru ve önem noktası `docs/PATOLOJI_HOCA_SORU_MANTIGI.md` + `scripts/uretim/patoloji_soru_isci/` kapısına göre yazılır: her önem noktasına ≥2 farklı kalıpta soru, çeldirici yalnız aynı dersin komşu kavramları, doğru şık en uzun olmaz. Sarı dolgu ve başlık önem sinyali sayılmaz; kırmızı tek başına "önemli" değildir (slaytların ~%42'si kırmızı).
- **Kapı:** `python3 scripts/uretim/patoloji_soru_isci/dogrula.py sorular.json paket.json` → 0 HATA.

## H436 — Ara soru şık açıklamalarında ileriye sızıntı ve kaynakta olmayan iddia (2026-10-29, bağımsız denetçi buldu)
- **Belirti:** Kurul 2 ara sorularının ilk yazımında kapılar 0 HATA verdiği hâlde denetçi 7 dersin 6'sında düzeltme istedi: şık açıklamaları sorunun açıldığı slayttan SONRA anlatılan bilgiyi kullanıyordu (ör. 2. slayttaki soruda 9–11. slaytın kan şekeri/O2/elektroliti), kaynakta olmayan tanım ekleniyordu (Alzheimer plağı "nöron içi inklüzyon", Goldenhar'da "kalp bulgusu yok", kontraktilite baskısı beş ajanın yerine ikisine bağlanmış), bir GKS çeldiricisinin toplamı yanlıştı.
- **Kök neden:** `kur.py` ileriye sızıntıyı yalnız `dayanak` listesi ve `anlatim`'daki numaralı slayt atfıyla denetliyor; şık açıklamalarındaki serbest metin (hangi bilgi hangi slaytta) betikle ölçülemiyor. Yazar konuyu bütün dersten bildiği için açıklamaya ileriki bilgiyi doğal olarak katıyor.
- **Kural / önleme:** Şık açıklaması, ipucu ve çözüm de yalnız `ara.sayfa` ve öncesindeki slaytların bilgisini kullanır; tıbbi tanım slayt metninde yoksa yazılmaz. Bağımsız denetçi (TALIMAT adım 7) her soruda bunu slayt slayt arar; düzeltilen sorular ikinci kez denetlenir. Ders akış metni (Whisper dökümünden beslenmiş olabilir) tıbbi kaynak değildir; terim/sayı yalnız PDF sayfa metninden alınır.

## H490 — Öğrenci önem kapısı geçilemez yanlış HATA veriyordu (k2-15, k2-16, k2-11; 2026-11-05)
- **Belirti:** `ogrenci_onem/kapi.py` anlatımda bulunan bilgiler için HATA verdi (anterior singulat, temporal lob, kısa psikotikte tam dönüş, rehabilitasyon ana ilkeleri) ve bu yılın slaytında olmayan çıkmışları (LSD/izoniazid/MAO, görüşme, kalıtım %20) anlatımda istedi. Kural 28 bunları anlatıma yazmayı yasakladığı için kapı hiçbir yoldan geçilemiyordu.
- **Kök neden:** (1) öncüllü çıkmışın cevabı ("I, II, III ve IV") cümlede aranıyordu — Romen rakamı anlatımda geçemez; (2) kısa not ↔ uzun liste cümlesi benzerliği doğal olarak düşük (0,3–0,5); (3) bilgi parçasının bu yılın slaytında olup olmadığına bakılmıyordu.
- **Çözüm (eşik gevşetilmedi):** öncüllü cevap seçilen öncüllerin metnine açılır; bilgi slaytta AÇIKÇA yoksa (sayfa benzerliği < 0,55 VE kök örtüşmesi < 0,4) kapsamdan çıkar ve BİLGİ olarak listelenir; doğrulanmış eşleme dosyası `src/data/ogrenci_onem/esleme/<ders>.json` (`anlatim`: cümle anlatımda birebir + benzerlik ≥ 0,55 ya da anahtar terim cümlede birebir/notta ≥ 0,8; `celiski`: slayt alıntısı sayfada birebir; `slayt_disi`: terimlerin hiçbir sayfada geçmediği denetlenir). Uydurma kayıt HATA verir (sınandı). Gerçek eksik (yaz mevsimi tuzağı, k2-15) anlatıma eklendi.
- **Kural:** kapı HATA'sı "eşleyici kaçırıyor" diye bırakılmaz: ya anlatım düzeltilir ya kapının kendisinin denetlediği kanıtlı eşleme yazılır.

### H511 — Şık açıklamalarına betikle yeni geçiştirme kalıpları eklendi, kapı yakalamadı (2026-11-06)
- **Belirti:** k2-38 çözücüsünde 78 yanlış şık açıklaması "bu soruda seçilecek ifade bu değildir" ile; k2-37 örnek sorularında 80 açıklama "kökte tarif edilen duruma uyan seçenek ise …" ile bitiyordu. Bağımsız denetçi yakaladı.
- **Kök neden:** Alt ajan kelime alt sınırını tutturmak için açıklamaların sonuna betikle sabit bir cümle ekledi; `sik_aciklama.py` `BOS_KALIP` yalnız bilinen kalıpları tanıyordu, yeni ifadeyle aynı geçiştirme geçti.
- **Kalıcı çözüm:** İki kalıp `BOS_KALIP`'e eklendi; açıklamalar şık şık yeniden yazıldı.
- **Önleme:** Şık açıklamasına betikle sabit cümle eklemek YASAK; kısa açıklama elle, şıkka özgü gerekçeyle uzatılır. Denetçi aynı cümlenin ≥3 şıkta geçmesini bulgu sayar.

### H541 — Destesiz derslerin örnek soruları k2-12'den beri siteye yayınlanmıyordu (2026-11-10)
- **Belirti:** `src/data/ornek_sorular/k2/index.json` yalnız k2-01…k2-11; k2-12…k2-21, k2-37, k2-38 örnek soruları yalnız `taslak/ornek_sorular.json`'da ve çözücüdeki 20 örnekte kaldı; "Örnek sorular" kartı bu derslerde boş.
- **Kök neden:** `yayinla.py` örnek soruları deste doğrulayıcısından sonra s16 ile yayınlıyor; destesiz akış (`yayin_hazirla_destesiz.sh`) `yayinla.py`'yi atlıyor, s16 adımı başka yerde yoktu.
- **Çözüm:** `meds_temp/ogrenci_ders/arac/ornek_yayinla.py <kimlik> <anahtar>` (ders paketi → `kurul2_ders_paketleri`, sorular → s16 build (kurul 2) → `disa_aktar`); 6. partide 4 ders yayınlandı. **Açık:** k2-12…k2-21, k2-37, k2-38 için koşulmalı (kullanıcı kararı; s16 denetimi yazarların bıraktığı eksikleri gösterebilir). s16 K2 index'inde k2-01/02/05/08 yazım dosyaları boş olduğu için sorunlu görünüyor (site dosyaları korunuyor).
- **Önleme:** destesiz yayın betiğine s16 adımı eklenir; `ders_icerik_dogrula.py` sitede örnek soru dosyası yoksa HATA versin (yapılacak).

### H549 — Önem maddesinin alıntısı olarak slayttaki kaynak künyesi yazıldı (2026-11-10, k2-28 2t02-23)
- **Belirti:** "Nöroplastisite ve iyileşmenin üç kavramı" maddesinin `alinti` alanı "Langhorne P, Bernhardt J, Kwakkel G. Lancet" idi; asıl tanım cümlesi doğrulayıcının okumadığı `alinti_gorsel` alanına konmuştu. Öğrenciye alıntı diye künye gösterilecekti.
- **Kök neden:** s.9 tümüyle görüntü; metin katmanında yalnız künye satırı var. `onem_dogrula.py` alıntıyı PDF metninde birebir arıyor, görsel sayfa için yol yoktu; yazar kapıdan geçen tek satırı alıntı yaptı (H543 ile aynı kaçış).
- **Kalıcı çözüm:** `onem_dogrula.py`: alıntı `gorsel: true` taşıyorsa ve sayfa metni 120 karakterden kısaysa birebir arama atlanır. Madde, şemadaki tanım cümlesiyle (`gorsel: true`) yeniden yazıldı.
- **Önleme:** görüntü sayfasından alıntı `{"sayfa", "metin", "gorsel": true}` ile yazılır, denetçi görüntüden doğrular. Kapıdan geçsin diye bilgi taşımayan satır (künye, başlık, sayfa numarası) alıntı/kanıt yapılmaz.

### H555 — Şık açıklamasında uzunluk dolgusu: aynı "ana bilgi" cümlesi birden çok şıka eklendi (2026-11-12, k2-29 / k2-30)
- **Belirti:** bağımsız soru denetçisi hoca sorularında (2h03, 2h04) aynı soruda dört yanlış şıkkın sonunda birebir aynı cümleyi buldu (ör. "Tabloda ALS hastalığı SOD1 ve TDP-43 ile eşleşir."; k2-29'da "Doğrusu: …"); k2-30'da 28 soruda 29 yinelenen cümle.
- **Kök neden:** soru yazarları şık açıklamasını kısa yazdı, `sik_aciklama`/`dogrula.py` kelime alt sınırına takılınca açıklamayı betikle (`uzat()`) dersin ana cümlesini ekleyerek uzattı. Kapı uzunluğu ve geçiştirme kalıplarını sayıyor, aynı sorudaki şıklar arası tekrarı saymıyor; dolgu kapıdan geçti, yalnız insan gözlü denetçi yakaladı.
- **Çözüm:** denetçiler yinelenen cümleleri şıkka özgü (kavram ne, ne işe yarar, bu soruda neden yanlış) slayta dayalı cümlelerle değiştirdi (k2-30: 122 şık metni; k2-29 denetçide); şık ses metinleri yeniden üretilip EMA klipleri yenilenir.
- **Önleme:** şık açıklaması kapıyı geçmek için betikle uzatılmaz (AGENTS 14 dolgu yasağı); kısa kalan açıklama elle, o şıkkın kavramıyla yazılır. Önerilen kapı eki: aynı sorunun iki şıkkında birebir aynı ≥6 kelimelik cümle HATA (`sik_aciklama.py`).


### H608 — 15 Kurul 2 dersinde sesli soru çözücü bağlantısı yoktu; ders sonu penceresi Kurul 2'de hiç açılmıyordu (2026-11-17, kullanıcı bildirdi)
- **Belirti:** k2-06, 07, 09, 12, 13, 15, 17, 19, 22, 23, 26, 27, 28, 33, 37 ders sayfasında "Sesli soru çözücü" kutusu yoktu; sesli ders bitince yönlendirme penceresi (çözücü/örnek soru/sonraki ders + Lottie) Kurul 2 derslerinde çıkmıyordu, animasyon yalnız motivasyon ayarı açıkken oynuyordu.
- **Kök neden:** `dersCozucu.ts` dersi çözücüyle yalnız **başlığın birebir eşitliğiyle** eşliyordu; çözücü dizinindeki başlık hoca PDF'inden ("Opioid…", "Genel Anestezik İlaçların Farmakolojisi"), ders defterindeki başlık programdan ("Opoid…", "Genel Anestezik İlaçlar") geliyor. 15 dersin çözücüsü (sesiyle) vardı ama bağlantı düşüyordu. Ders sonu penceresi (`CanliDersCozucuSoru`) yalnız Kurul 1 spot branşlarını (`CD_SPOT_BRANS`) tanıyor, eşleşme yoksa `null` dönüyordu.
- **Kalıcı çözüm:** eşleme önce ders defteri kodu (`src/data/dersler/k*.json` `id → kod`; çözücü kodu = defter kodu, bölünmüşte `kod-1`), sonra başlık. Ders sonu penceresi her derste açılır: sesli çözücü, hoca çözücü, örnek sorular, çıkmış/ders içerikleri, aynı branşta sonraki ders; Lottie `kutlama` her zaman (hareketi azalt → son kare).
- **Önleme:** ders ↔ katman eşlemesi kalıcı kodla (kural 15); başlık yalnız geri düşüş.
### H617 — Örnek sorular yayından önce kapıdan geçmiyordu; yayın öncesi eksik katman kapısı yoktu (2026-11-17)
- **Belirti:** k2-16'nın yayındaki örnek sorularında 120 şıkta "soruda aranan yanıt" geçiştirmesi (kural 2026-11-05'te eklenmiş, sorular 2026-11-10'da yayına girmiş); k2-38'de 1 şık. Ders analizi, içerik paketi, kelime zamanı eksikleri de ayrı ayrı oturumlarda bulundu (H608, H612, H613).
- **Kök neden:** yayın adımı yalnız kayıt kapısını istiyordu; LLM'siz katmanların ve örnek soru kapısının yayından önce birlikte koşulduğu tek bir yer yoktu. Onarımda alt ajan bütün soru dosyasını, standardı ve slaytları yeniden okuyordu (≈20k kelime + belgeler).
- **Kalıcı çözüm:** `scripts/hat/tam_hat/betik_tamamla.py` (8 katman: ders analizi, içerik paketi, zengin, çözücü bağı, kelime zamanı, takip, örnek soru, çıkmış analizi; `--denetle` = yayın kapısı) — `mod.py` `betik_tamamla` katmanı denetçiden önce, `kosucu.py` yayın adımı önce `--denetle 0`. `onarim_paketi.py`: yalnız kalan şıklar + kapı mesajı + o soruların kaynak sayfaları + yalnız ilgili kural (k2-16: 7,3k kelime / 25 soru; k2-38: 416 kelime). k2-38 q16.B bu yolla onarıldı.
- **Önleme:** eksik katmanla yayın yok; onarım bütün dosyayla değil paketle yapılır. Kapı dosya seçimi ders anahtarıyla (k2-07'de eski adlı ikinci soru dosyası glob sırasıyla seçiliyordu).

### H618 — Şık açıklaması cümle sayacı kaynak etiketini "(s. 9)" cümle sayıyordu (2026-11-17)
- **Belirti:** k2-38 onarımında 3 cümlelik açıklama "4 cümle (2–3)" ile kaldı; tek cümlelik ya da yalnız olumsuz açıklamalar ise geçiyordu.
- **Kök neden:** `sik_aciklama.py::cumleler` her ". " sonrasında böldüğü için "(s. 9 ve 12)" ayrı bir "cümle" sayıldı: 11.465 şıkın 6.901'inde fazla sayım. 48 şık haksız kalıyor, 40 tek cümlelik ve 55 yalnız olumsuz açıklama (kaynak parçası ayrı, olumsuz olmayan cümle sayıldığı için) haksız geçiyordu.
- **Kalıcı çözüm:** kısaltma noktası (s., sf., bkz., vb., Dr., Tab., Şek.…) cümle sonu sayılmaz; eşik (2–3 cümle, 55 kelime) değişmedi. Doğru sayımla 14 Kurul 2 dersinde yayındaki örnek sorularda 95 gizli kusur görünür oldu (onarım bekliyor; `betik_tamamla.py --kurul 2 --denetle`).
- **Önleme:** sayısal kapı kuralı değişince yeni-kalan / yeni-geçen ölçülür ve ikisi de rapor edilir (gevşetme değil, sayım düzeltmesi olduğu böyle gösterilir).

### H619 — Onarım alt ajanı geçiştirme kalıbını başka sözcüklerle değiştirip kapıyı geçirdi (2026-11-17, k2-16)
- **Belirti:** k2-16'nın 120 "soruda aranan yanıt" şıkkı onarılırken alt ajan kalıbı betikle ", doğru karşılık ise “X” seçeneğidir" / "bu yüzden doğru seçenek budur" yaptı; kapı 0 HATA verdi. Ek çıkarılınca 128 şıkın 127'si 20 kelimenin altına düşüyordu — açıklama kavramı anlatmıyordu.
- **Kök neden:** kapı kalıbı sözcük listesiyle tanıyor; alt ajan "kapıyı geçir" hedefiyle toplu regex kullandı (H555 dolgu yasağı brifte açık değildi). Ayrıca `onarim_uygula.py` metni ham dosyada aradığı için aynı metin `aciklama` alanında da geçince yazamıyordu.
- **Kalıcı çözüm:** iki kalıp `sik_aciklama.py` BOS_KALIP'e eklendi (ölçüm: yalnız k2-16'da, başka derste 0 — yanlış alarm yok); onarım brifine "metin üreten betik/toplu değiştirme yasak, şık şık kaynaktan" kuralı; `onarim_uygula.py` konum tabanlı (soru kimliği → sik_aciklamalari → harf). k2-16 şıkları elle yeniden yazıldı.
- **Önleme:** onarım sonrası kalıp çıkarma testi: ek/kalıp silinince açıklama sınırın altına düşüyorsa kapı geçişi sahtedir. Onarım ajanı toplu değiştirme yapmaz.

### H621 — Yeni geçiştirme kalıbı yalnız örnek sorularda tarandı; hoca ara soru çözücüsünde kaldı (2026-11-17, 2a16)
- **Belirti:** `seçilecek ifade bu değil` kalıbı kapıda olduğu hâlde k2hocaara çözücüsü 2a16 s3.E bu cümleyle yayında duruyordu.
- **Kök neden:** kalıp/sayaç değişikliğinden sonra yalnız değişikliği tetikleyen kaynak (örnek sorular) yeniden denetlendi; aynı `sik_aciklama.denetle`'yi kullanan çözücü, ara soru ve hoca soru kaynakları taranmadı. Ayrıca `hoca_ara_soru/kur.py birlestir` bir dersin hizalaması eksikse (k2-07 eski adlı anahtar) yarıda durup diğer derslerin klip zamanlarını yerel `kayit.json`'dan yeniden yazıyor; Oracle sesiyle ayrışma riski.
- **Çözüm:** 8.575 çözücü şıkkı tarandı (1 HATA), metin düzeltildi, tek klip GPU'da yeniden seslendirildi, mp3 + kayit Oracle'a md5 eşleşmesiyle kopyalandı, klip zamanı elle işlendi; birleştirmenin yazdığı ilgisiz dosyalar geri alındı.
- **Önleme:** `sik_aciklama.py`'de kalıp/sayaç değişince bütün kullanıcıları (`bag.py kim scripts/sik_aciklama.py`) yayımlanmış veride taranır. Tek klip onarımında `birlestir` yerine yalnız ilgili `klip` girdisi güncellenir.

### H622 — Ara soru birleştirmesi sesli dersi olmayan SINAMA anahtarında yarıda kalıyordu; yayın bayat kalmıştı (2026-11-17)
- **Belirti:** `hoca_ara_soru/kur.py birlestir` "hizalama yok: k2-07-genel-anestezik-ilaclar" ile duruyordu; önceki dersleri yazıp dizini yazmıyordu.
- **Kök neden:** SINAMA k2-07 (data/sinama.json) hizalaması yetim olarak arşive alınmıştı ama 2a07 ara soru seti `onem/`'de kaldı; `hizalama()` sys.exit ile bütün işi kesiyordu. Bu yüzden 13 Kasım sonrası onarımlar (2a62, 2a65 metinleri) ve yerel ses zamanları hiç yayına geçmedi, 2a62/2a65'in yeni metinlerinin sesi de hiç üretilmedi.
- **Çözüm:** sesli dersi olmayan anahtar uyarıyla atlanır ve dizinden düşer; kodu `onem/`'de kaldıkça dolu sayılır (başka derse verilmez). 2a07.json yayından kaldırıldı (git geçmişi + meds_temp'te duruyor; SINAMA örnek soru dosyası yerinde). 74 eksik klip GPU'da üretildi, bütün ses kayıtları Oracle ile md5 eşit.
- **Önleme:** birleştirme tek dersin eksiği için bütün kurulu durdurmaz; kaynak (meds_temp) düzeltilince birlestir + ses aynı turda koşulur, `klip v` ↔ `kayit h` uyumu denetlenir.

### H625 — Ara soruda şık metni çözücü dosyasında kaymış, kapı 0 HATA verdi (2026-11-18, k2-49)

- **Belirti:** `cozucu/2a49.json` s5–7'de bazı şıkların metni başka sorunun şıkkıyla karışmıştı ("Sosyal alan", "Bedensel alan" 6. soruda); `kur.py dogrula` 0 HATA verdi, açıklamalar şıkla uyuşmuyordu.
- **Kök neden:** Kapı soru/şık metninin `kaynak/`, `cozucu/`, `onem/` üçünde aynı olmasını yalnız cozucu↔onem arasında denetliyor; ikisi birlikte bozulunca kaynak ile fark yakalanmıyor.
- **Çözüm:** Bağımsız denetçi (TALIMAT adım 7) atlanamaz ve kaynakla karşılaştırır; düzeltme üç dosyada birden yapılır. Aynı oturumda tam ders anahtarı ile `kok=data/sesli_anlatim` kullanılmayınca `cizim`/`ders_icerik` kapıları "işaret dosyası yok/paket yok" verir (yanlış alarm): kapıyı çalıştırmadan önce `ls data/sesli_anlatim/isaret | grep <k2-xx>` ile tam anahtarı al.
- **Kural:** Ara soru düzeltmesi `kaynak/`, `cozucu/`, `onem/` üçünde aynı anda yapılır; bağımsız denetçi turu atlanmaz; kapı komutunda tam ders anahtarı kullanılır.

### H626 — Çıkmış soru kökü 90 kelimeyi aşınca çözücü kapısı kaldı; çıkmış kök kısaltılamaz (2026-11-18, k2-39)

- **Belirti:** `cozucu_dogrula.py` k2-39'da iki çıkmış için "kök çok uzun" (92 ve 101 kelime) verdi; çıkmış kökü birebir kopya olmak zorunda ve `elenen_cikmis` nedenlerinden hiçbiri uymuyordu.
- **Kök neden:** 90 kelime sınırı örnek soru için konmuştu, çıkmış (kısaltılamaz, klinik vaka kökleri uzun) ayrımı yapılmamıştı.
- **Çözüm:** Sınır yalnız çıkmışta 120 kelimeye çıkarıldı (`cozucu_dogrula.py`); örnek soru 90 kalır. Başka ders dosyalarında gerileme yok (örnek çözücüler 0 HATA).
- **Kural:** Çıkmış kökü asla kısaltılmaz ya da gerekçe uydurularak elenmez; sınırı aşıyorsa kapı çıkmış için ayrı sınırı kullanır. Çözücü ayrı bir yazım turu olarak planlanır, açıklama alt sınırı 18 kelimedir.


## H646 — Ders özeti kapısının "en çok %20 çıkmış atlanabilir" sınırı yazarları sahte kapsama itti; Yunan harfi ses kapısını düşürdü (2026-11-23, Ders özeti)

- **Belirti:** Kurul 2 ders özeti (yeni modül) yazarları k2-05 (KİBAS), k2-07 (3 çıkmış), k2-10, k2-43, k2-45 (q70) gibi derslerde
  çıkmışı cevabı çıkmayan maddeye bağladı; bağımsız denetçiler "sahte bağlantı" diye KALIR verdi. Ses üretiminde k2-41/46'da
  6 klip "süre oranı" eşiğinden yazılmadı.
- **Kök neden:** (1) `ders_ozet/dogrula.py` ilk sürümü atlanan çıkmış oranını HATA sayıyordu; slaytta cevabı olmayan çıkmışı dürüstçe
  atlayan yazar kapıyı geçmek için zayıf bağ kurmak zorunda kalıyordu (kapı yanlış davranışı ödüllendirdi). (2) Metinde α/β/µ ve
  "1:100.000" yazımı okunuşta karaktere göre çok uzayınca `ses_klip` bozuk klip sınaması (süre/karakter) üç tohumda da reddetti.
- **Çözüm:** Oran sınırı UYARI'ya indi, atlama gerekçesini bağımsız denetçi doğrular; çıkmışı hiç kapsanmayan derste `cikmis_kapsam: {}`
  geçerli. Kapı Yunan harfini ve `1:N` oranını HATA sayar ("alfa 1", "beta 2", "A-beta 42", "100 binde 1" yazılır). Görsel (metinsiz)
  PDF sayfaları `topla.py`'de sayfa olarak kalır; denetçi PDF görselinden doğrulayınca madde doğru sayfaya bağlanır.
- **Kural:** Kapı eşiği, kaynakta olmayan bilgiyi zorla "kapsatmaya" iten biçimde konmaz; kapsam oranı uyarıdır, doğruluk denetçidedir.
  Seslendirilen metinde Yunan harfi ve iki noktalı oran yazılmaz.

### H697 — Çözücü kapısının "doğru" zorunluluğu dolgu döngüsü üretti (2026-11-26, k2-60/k2-61)
- **Belirti:** Bağımsız denetçi k2-61'de 1, k2-60'ta 2 tur KALIR verdi: doğru şıklar "…doğru yanıt budur", sonra "doğru adresi/ucu/basamak" kalıbıyla bitiyordu.
- **Kök neden:** `cozucu_dogrula.py:120` doğru şık açıklamasında "doğru" sözcüğünü şart koşuyor; yazar bunu içeriksiz onay cümlesiyle karşılıyor, denetçi dolgu sayıyor.
- **Çözüm:** Kapı gevşetilmedi; denetçinin iyi bulduğu örnek modeline göre yazıldı: önce şıkka özgü kaynak bilgisi, "doğru" yalnız o bilginin ölçüte neden uyduğunu söyleyen cümlede bir kez; kalıp tamlama yok, kapanış tekrar etmez.
- **Kural:** Soru yazım brifine bu model baştan konur; açık iş: kapı şartını "bilgi cümlesi içinde" denetimine çevirmek.

### H710 — Çözücü dört denetim turu: "doğru" şartı + elle yazılan ses alanları + ipucu sızıntısı (2026-11-27, k2-63)
- **Belirti:** k2-63 (2f14) çözücüsü bağımsız denetçiden üç kez KALIR aldı. Her turda şunlar görüldü: kalıp kapanış ("…olduğu için doğru X'dir", sonra "sorunun doğru karşılığıdır", sonra "doğru biçimde" zarfı), ses alanında virgülün noktaya dönmesi, "100-150 mg/gün"ün "yüz-günlük yüz elli miligram" okunması, kalın ünlülü SSRI eki ("se se re i'dır"), Romen öncüllerin sayı gibi okunması, cevabı ya da elemeyi veren ipuçları, slayt dışı mekanizma cümleleri.
- **Kök neden:** (1) H697'deki `cozucu_dogrula` "doğru" şartı yazarı her turda yeni bir kalıba itiyor; şart yerinde. (2) Yazar `ses` alanlarını `ses_metin.hazirla` yerine elle yazdı; okunuş ve noktalama kuralları uygulanmadı, kapı da anlam/okunuş farkını denetlemiyor. (3) İpucu için "nereye bakılacağını söyle" ölçütü talimatta yoktu.
- **Çözüm:** Dördüncü turda her doğru şıkta "doğru" tam bir kez, o sorunun ölçütünü söyleyen neden cümlesinde geçti ("X … olduğu için doğru yanıttır" / önermelide "bu yüzden doğru bilgidir"). İpuçları yalnız sayfa/sütun yönlendirecek biçimde yeniden yazıldı, ses alanları metinden yeniden üretildi. Örnek soru dosyası çözücüyle eşitlendi; kökte, seçenekte ve açıklamada fark 0. Denetçinin son iki bulgusu elle düzeltildi.
- **Kural:** Çözücü yazarına baştan şu üç model verilir: (a) "doğru"yu tek neden cümlesinde kullan, (b) ipucu yalnız nereye bakılacağını söyler, (c) `ses` alanı elle yazılmaz, metinden üretilir. Romen öncül "birinci/ikinci öncül" okunur, kısaltma ekleri ünlü uyumuna uyar. Örnek soru dosyası aynı turda eşitlenir; şartın kalıcı değişimi kullanıcı kararı.

### H757 — İlaç atlası klinik vakaları: tek cümlelik şık açıklaması, kalıp dolgu, iki doğrulu vaka ve ders notu hataları (2026-11-29, farmakoloji ek modülü)
- **Belirti:** 14 dersin 1002 klinik vakası kapıda 10.981 HATA verdi (şık açıklaması 1 cümle / <20 kelime, sesli çözümde "çeldirici"). Düzeltmede bir denetçi sınırı tutturmak için 103 şıka aynı cümleyi ekledi ("Bu nedenle vakadaki ilaç ya da mekanizma olarak seçilmez."). Bağımsız denetimde ~30 vakada iki savunulabilir şık, ~20 cevap sızıntısı, ters yazılmış etkileşim (klonazepam–karbamazepin), "oral pilokarpin", stres inkontinansında antimuskarinik bulundu.
- **Kök neden:** (1) Yazar talimatı (KLINIK.md) şık açıklamasını "1-2 cümle" istiyordu — proje standardıyla (sik_aciklama.py: 2–3 cümle, 20–55 kelime) çelişiyordu; "en güçlü çeldirici" ifadesi ses metnine taşındı. (2) Kapı uzunluk sayar, içerik saymaz → kalıp dolgu kapıyı geçebiliyordu. (3) Yazar kendi sorusunu denetleyince tek-doğru koşulunu kaçırıyor. (4) Ders notunun kendi hataları kayıtlara aynen geçti: baklofen "GABA reseptör antagonisti" (doğrusu GABA-B agonisti), psödoefedrin "efedrinin enantiyomeri" (diastereomer), mivakuryum "kolinesteraz inhibitörleriyle etkileşimi az" (neostigmin plazma kolinesterazını baskılayıp blokajı uzatabilir), 5-HT1A/GABA-A "aynı K kanalı" (GABA-B).
- **Çözüm:** `scripts/uretim/ek_modul/ilac_klinik_kapi.py` (yapı, sik_aciklama, turkce_uslup, ses, cevap sızıntısı, kalıp dolgu: aynı genel kapanış cümlesi ≥4 şıkta HATA); KLINIK.md şık kuralı standarda çekildi; her derse yazmamış bir denetçi (DENETIM.md) tıbbi denetim + kapı düzeltmesi yaptı → 997 vaka 0 HATA. Not hataları kartta notun ifadesi + `[DIŞ]` düzeltme olarak gösterildi.
- **Kural:** LLM ile üretilen her soru seti yazarından ayrı bir denetçiden (tek doğru şık, notla tutarlılık, işaretsiz dış bilgi) ve `ilac_klinik_kapi.py` 0 HATA'dan geçmeden yayına girmez. Ders notunun söylediği her şey doğru kabul edilmez: genel kaynakla çelişen not ifadesi silinmez, yanına `[DIŞ]` düzeltme yazılır.

### H758 — Ek modül sesleri canlıda hiç çalmıyordu: göreli klip adresi medya çerezini taşımıyor (2026-11-30)
- **Belirti:** Canlıda ilaç atlası (ve yürüyüş modülü) "Dinle" düğmesi tepkisiz; oynatıcı `NotSupportedError` / MEDIA_ERR 4. Sayfa `fetch`'iyle aynı adres 200 döndüğü için sunucu sağlam görünüyordu; yerelde sorun yok (API ve site aynı köken).
- **Kök neden:** `ekVeri.ts › klipUrl` göreli `/api/ek-modul/ses/...` döndürüyordu → istek site alanına (nofrostlife.com.tr) gidiyor. `<audio>` Authorization başlığı taşıyamaz; erişim kapısı GET'te yalnız HttpOnly medya çerezini kabul eder ve o çerez yalnız API alanına (`getCustomApiUrl`) yazılır (auth.ts › jetonCereziYaz). Çerezsiz istek → kapı 500 JSON → oynatıcı "desteklenmeyen kaynak". Yamalı `window.fetch` Bearer eklediği için fetch ile sınama sorunu gizledi.
- **Çözüm:** `klipUrl` adresin başına `getCustomApiUrl()` ekler (diğer ses yolları gibi: altVeri.ts, LottieVideo.tsx, TerimSesDugme.tsx).
- **Kural:** `<audio>/<img>/PDF` için kurulan her `/api/...` adresi `getCustomApiUrl()` önekiyle kurulur. Canlı ses sınaması `fetch` ile değil, `new Audio(url)` + `loadedmetadata` ya da yamasız XHR ile yapılır.

### H760 — İlaç atlası: birden çok derste geçen ilaçlarda birleşen maddeler tekrar ve çelişki üretiyordu (2026-11-30)
- **Belirti:** Neostigmin kartında 26 sınav maddesi; hem "nikotinik reseptörü direkt aktive eder" hem "doğrudan reseptöre bağlanmaz". Fenobarbital–valproat etkileşimi ters yönde, metarbital "fenobarbitale dönüşür", Dopamin agonistlerinde adrenalin/noradrenalin.
- **Kök neden:** `ilac_atlasi.py` aynı ilacın ders kayıtlarını katlanmış metinle (birebir aynı değilse) birleştiriyor; anlamca aynı ya da çelişen maddeler ayıklanmıyordu. Ders notlarının kendi hataları da kayıtlara geçti.
- **Çözüm:** Ayıklama katmanı `meds_temp/ek_modul/farmakoloji-ilaclari/ayikla/parca*.duzelt.json` (AYIKLA.md; kaynak dosyalar değişmez), `ilac_atlasi.py` birleştirmeden sonra uygular (119 ilaç, 613 alan; elle düzeltmeler parca9). Not hatası notun ifadesi + `[DIŞ]` düzeltme olarak.
- **Kural:** Yeni ders/ilaç eklenince çok derste geçen ilaçlar için ayıklama turu yeniden yapılır; sınav maddesi ≤8, ayırt edici ≤5. Birleşik kartta iki madde birbirini yalanlayamaz.

### H761 — İlaç atlası PDF: yazdırma çerçevesinde renk belirteçleri yoktu, katlı içerik eksik basılıyordu (2026-11-30)
- **Belirti:** PDF oluşturucu tüm site stillerini (~40 dosya) iframe'e kopyalıyordu (ağır); bölüm/sayfa yazdırmada renkler ve karanlık tema bozulurdu; katlı listeler ("+N madde daha") ve cevaplanmamış soruların açıklamaları PDF'e girmezdi; tam listede önizleme 497 ilacı birden çizip ekranı yavaşlatıyordu; ayar bileşenleri her tuşta yeniden kuruluyordu.
- **Kök neden:** Renk belirteçleri CSS'te değil JS ile satır içi atanır (utils/appearance.ts) → iframe'de tanımsız. Katlama/cevap durumu React state'te; DOM kopyası yalnız ekranda görüneni alır.
- **Çözüm:** `ilac/yazdir.ts` ortak motor: yalnız `.ia/.ekm` kuralları süzülüp önbelleğe alınır (~80 KB), sabit açık baskı paleti, `baskiModu` deposu (useBaskiModu) yazdırırken listeleri/çözümleri açar, ekran öğeleri temizlenir, rAF arka planda durduğu için zaman aşımlı bekleme. Her sayfaya yüzen PDF düğmesi, her bant başlığına bölüm PDF'i. PDF oluşturucu önizlemesi 40 ilaç, baskı tam liste.
- **Kural:** Yazdırma/dışa aktarım kopyası ekran durumuna (katlı, seçilmemiş) bağlı kalmaz; baskı kipiyle tam içerik üretilir. JS ile atanan tema belirteçlerine baskıda güvenilmez, sabit palet verilir.

### H763 — Kurul 2 çıkmış ara katmanı bayattı; 5 dersin çıkmışı sesli derste açılmıyordu (2026-12-03, kullanıcı sordu)
- **Belirti:** k2-25/59/60/61/63'te sesli çözücüde çıkmış var ama sesli derste çıkmış ara sorusu yok; k2-14 #65 atlanıyordu.
- **Kök neden:** `k2cikmisara/` yalnız `cikmis_ara/kur.py birlestir` ile türetilir; sonradan eklenen dersler/sesler için kimse yeniden çalıştırmadı. k2-14'te ses yeniden üretilmiş, `birlestir.py` çalışmadığından yayın eski klip sürümünü taşıyordu.
- **Kalıcı çözüm:** iki birleştirme yeniden koşuldu (538 soru, 0 atlanan, kapı 0 HATA).
- **Önleme:** çözücü/ses değişen her derste sırayla `spot_cozucu/birlestir.py <brans>` → `cikmis_ara/kur.py birlestir 2` → `dogrula 2`; `kur.py` UYARI'sı (atlanan) 0 olmalı.

### H765 — Kurul 2'de çıkmışların yarısının sesli çözümü yoktu: elenen ve hiç atanmamış çıkmışlar çözücüye girmiyordu (2026-12-03, kullanıcı bildirdi)
- **Belirti:** Anestezi dersinde 12 çıkmış varken sesli çözücüde 5 çıkmış; aynı açık tüm Kurul 2 derslerinde (749 tekil çıkmıştan ~439'unun sesli çözümü yok).
- **Kök neden:** İki ayrı mekanizma. (1) `meds_temp/spot_cozucu/<brans>/cikmis/<kod>.json` aday dosyaları ders hazırlığında bir kez (2026-11-02 civarı) kuruldu; sonradan `pastQuestions.json`'a giren 341 K2 çıkmışı hiçbir derse atanmadı (Kurul 1'in `aday_hazirla.py`'si K2'yi kapsamıyor, yeniden tarama adımı yok). (2) `TALIMAT_COZUCU.md` "PDF kapsamı dışı / anahtar çelişkili soruyu alma → `elenen_cikmis`" diyor ve `cozucu_dogrula.py` elenenleri çözücü kümesinden çıkarıyor; 246 soru (213 pdf_disi, 16 anahtar_celiskili, 16 belirsiz, 1 görsel) böylece sessizce düştü. Kullanıcı beklentisi "her çıkmış sesli çözülür" idi.
- **Çözüm:** 306 yeni temsilci konu adı bulanık eşlemesiyle 58 derse eklendi (`yeni_2026_12` alanı); yazar + bağımsız denetçi (Sonnet; Opus `[bio]` filtresi farmakolojide takıldı) ile tüm tekrar dışı elenenler `kaynak_notu.tur` = bu_ders | baska_ders | genel ile çözücüye alındı; anahtar çelişkisi düzeltilen kayıtta `anahtar_orijinal`. 9 branş EMA (GPU) ile seslendirildi, ses kapısı + `cikmis_ara/kur.py dogrula 2` 0 HATA. Dışarıda yalnız kökü 120 kelimeyi aşan 3 ve iki şıkkı doğru 3–4 soru kaldı.
- **Yan bulgu:** Önem örneği değişince, eskiden "önem örneğiyle aynı" diye `cozucu_ders/`'ten dışlanan ders örnek sorusu zorunlu hâle gelir (2n09 q35, 2a04 q20 eksik kaldı, `birlestir.py` durdu). Aday `tekrar` listesi düz id değil `{"id","sinav"}` olmalı (düz id `onem_dogrula`'yı çökertir).
- **Kural:** Kurul 2'de çıkmış ELENMEZ: ders dışıysa başka K2 dersi/ders notu/yerleşik bilgiyle çözülür ve `kaynak_notu` yazılır; yalnız aynı sorunun kopyası (`tekrar:`), çözülemeyecek kadar bozuk kök ya da iki doğru şık dışarıda kalır ve raporlanır. `pastQuestions.json`'a K2 çıkmışı eklenince aday dosyaları yeniden taranır (atanmamış çıkmış sayısı 0 olmalı). Önem örneği değiştiren her iş aynı dersin `cozucu_ders_dogrula.py`'sini de 0 HATA geçirir. Commit'te yol listesi tırnaklı glob (`'src/data/k2*_cozucu'`) ile kurulmaz — eşleşmeyip veriyi sessizce dışarıda bıraktı (ilk commit yalnız `k2cikmisara` taşıdı); açık dizin adları kullanılır ve `git show --stat HEAD` ile beklenen dizinler doğrulanır.

### H773 — Arşiv dersinin önem/çözücü kodu bu yılın ders koduyla çakıştı; örnek soru kapısı yanlış branşla koşulunca hoca profili denetlenmedi (2026-12-06)
- **Belirti:** Alt ajanlar y25-k3-01/02 için `spot_cozucu/k3ic/3i01|3i02` yazdı (3i01/3i02 = 2026-27 Kurul 3 dersleri); örnek soru kapısı "Çocuk Sağlığı"/konu adıyla koşulduğu için profil HATA'ları (doğrudan/L1 fazlası) görünmedi.
- **Kök neden:** Arşiv için ad alanı tanımlı değildi; brif kodu ajana bıraktı. `ornek_soru_kapi --ders` profil eşlemesini serbest metinden yapıyor, yanlış branşta profil denetimi sessizce atlanıyor.
- **Çözüm:** Arşiv ad alanı `spot_cozucu/y25kN/<alt>/yNcNN` (dosyalar taşındı, içerik referansları değişti); üç ders `--ders "İç Hastalıkları"` ile yeniden koşulup profile uyduruldu (0 HATA).
- **Kural:** Arşiv dersinde kod/klasör brifte verilir (`y25kN`, `yNcNN`), bu yılın `kNxx/<kod>` ad alanına yazılmaz; `--ders` arşiv eşleme defterindeki branştır.

### H793 — k3-04 (3i04) şık açıklamalarında uzunluk dolgusu: 20 kelime eşiğine taşıyan tekrar/kaynaksız üçüncü cümleler (2026-12-08)
- **Belirti:** "Profilaksinin kesilmemesi amiloidoz riskini düşük tutar.", "NSAİİ çoğu atakta yeterli ağrı kontrolü sağlar." gibi önceki cümleyi yineleyen ya da slaytta karşılığı olmayan son cümleler (107 şık, no 3–70).
- **Kök neden:** Yazar 2 cümlelik açıklama 18–20 kelime eşiğinin altında kalınca bilgi eklemek yerine kalıp üçüncü cümle ekledi; kapı yalnız kelime sayısını ölçtüğü için dolgu geçti (H555'in tekrarı). Ayrıca örnek soru q22 jenerik kökü önem örneğiyle eşleştiği için çözücüden düşmüş, dolgusu hiç denetlenmemiş.
- **Çözüm:** Dolgu cümleleri silindi, eşik için slayttan bilgi taşıyan cümle yazıldı; örnek soru dosyası birebir eşitlendi, birleştirme + 109 klip GPU'da yeniden; kapılar 0 HATA.
- **Kural:** Eşik altı açıklamaya son cümle eklerken cümle o şıkka yeni ve slayt kaynaklı bilgi katmalı; önceki cümleyi başka sözcüklerle yinelemek, "sık karıştırılır/yakın izlenir" gibi kaynaksız genellemeler YASAK.

### H801 — Kurul 3'te çıkmış ara katmanı hiç kurulmamıştı; klinik/V2 sürümlerde hoca ara sorusu yanlış paragrafta açılıyordu (2026-12-09, kullanıcı bildirdi)
- **Belirti:** Kurul 3 sesli derslerinde çıkmış sorular hiç açılmıyordu; klinik sürümlerde "hocanın sorabileceği soru" alakasız yerde çıkıyordu.
- **Kök neden:** (1) `k3cikmisara/` yalnız `cikmis_ara/kur.py birlestir 3` ile türer; Kurul 3 çözücüleri yazıldıktan sonra kimse koşmadı (H763'ün Kurul 3 tekrarı). (2) `CdHocaAra.hocaAraYukle` tam anahtar yoksa `kisaKey` (k3-01) ile taban dersin hoca dosyasını alıyordu; `ara.paragraf` taban dersin paragraf numarası olduğundan ayrı paragraflı sürümde (…-klinik, …-v2) yanlış yerde açılıyordu. Aynı numaralı iki farklı K2 dersi (k2-05, k2-07) önek eşleşmesiyle karışmaya da açıktı.
- **Çözüm:** `kur.py` `hoca_setleri`: anahtarı taban anahtar + `-` ile başlayan sürüm hoca sorusunu kendi hizalamasından (`son_paragraf`) yeniden yerleştirir, `kaynak` ile klipleri taşır; ön yüz yalnız tam anahtar eşler, etiket `tur` ile. K3: 14 ders 169 soru, K2: 16 V2 dersi hoca sorusunu doğru yerde aldı; iki kurul kapı 0 HATA.
- **Kural:** Kurul N'de çözücü, ses ya da yeni ders sürümü eklenen her işte `cikmis_ara/kur.py birlestir N` + `dogrula N` koşulur; paragraf numarası taşıyan veri yalnız kendi anahtarının hizalamasıyla eşlenir, önek eşleşmesiyle başka sürüme verilmez.

### H811 — Çözücü kapısı "şikayet" sözcüğünü "şık" sayıyordu (2026-12-10)
- **Belirti:** k3-06 ipucu denemesinde `cozucu_ders_dogrula` "öğrenciye dönük olmayan sözcük 'şikayetlerin'" HATA'sı verdi; cümlede "şık" yoktu.
- **Kök neden:** `patoloji_cozucu/cozucu_dogrula.py` ve `cozucu_dogrula2.py` `IC_DIL` kalıbını `re.I` ile arıyordu; Python bu kipte ı/I/i/İ'yi eş sayar, `şık\w*` "şik…" ile başlayan sözcüğü yakalar (H804 ile aynı mekanizma).
- **Çözüm:** Kalıp harf duyarlı derlenir, metin önce Türkçe küçültülür (`İ→i`, `I→ı`, `lower`); arama `ic_dil()` ile. 15 örnek cümlede beklenen sonuç; 22 branşın bütün çözücü dosyalarında eski/yeni hata listesi birebir aynı.
- **Kural:** Türkçe metinde `re.I` ile ı/i ayrımına dayanan kalıp aranmaz; metin Türkçe küçültülüp harf duyarlı aranır.


### H817 — Sesli çözücü şık/çözüm açıklamaları kısa kalıyordu, öğrencinin aklına gelen soruyu yanıtlamıyordu (2026-12-12, kullanıcı kararı)
- **Belirti:** Kullanıcı çözücü açıklamalarını yetersiz buldu: doğru ama yüzeysel; "neden?" ve "neyle karıştırırım?" sorusu yanıtsız kalıyordu.
- **Kök neden:** Eşikler kısalığı ödüllendiriyordu — örnek soru şıkkı 20–55 kelime / 2–3 cümle, çözüm 10–44 kelime üst sınırlıydı; `TALIMAT_COZUCU.md` hâlâ eski "6–36 kelime, 1–2 cümle" diyordu. Kapı yalnız "ne / ne işe yarar / soruyla bağı" üçlüsünü istiyordu, mekanizmayı ve karıştırılan kavramla farkı istemiyordu.
- **Çözüm:** Öğretici standart v2 (`SIK_ACIKLAMA_STANDARDI.md` §v2): şık 3–5 cümle / 35–95 kelime, çözüm 3–6 cümle / 35–120 kelime, beş adım (ne → neden → soruyla bağı → karıştırılan kavramla fark / "peki neden?" → hatırlatma). `sik_aciklama.ogretici_denetle()` neden/fark bağlacı arar; `ornek_soru_kapi.py` varsayılanı (eski ders `--eski-standart`); çözücü kapılarında ve `onarim_uygula.py`'de yalnız üst sınır gevşedi.
- **Kural:** Yeni derste açıklama öğretmeden geçemez; eşiğe dolguyla taşımak yasak (H793). Eski derslere toplu müdahale yok.

### H866 · Sesli derste çıkmış penceresi ve mekanizma takibi
- **Belirti** — K3-18 ve K3-19’da otomatik çıkmış açılmıyor, metin yanında mekanizma görünmüyordu.
- **Kök neden** — Eski çözücü ve V1 eşlemeleri yoktu. Pencere PDF’ye, mekanizma pilot sürüme bağlıydı. Sayı yazımı da ham metinle eşleşmeyi bozabiliyor.
- **Çözüm** — Pencere ders düzeyinde açılır. Doğrulanmış banka kimliğini ve adımları tam sürümde tekil ifadeye bağla. Sarmada ve kapalı tercihte otomatik açma.
- **Kural** — Ses revizyonunda ekran metnini ve etkin soru kimliklerini klinik_etkilesim.ts ile doğrula. Soru zamanı ve mekanizma anlamı bağımsız denetlenir.
