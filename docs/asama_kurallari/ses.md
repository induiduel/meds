# Aşama kuralları — ses

> ÜRETİLMİŞ DOSYA: elle yazma. Kaynak `docs/KURUL2_YAPILMAYACAK_HATALAR.md`, üreteç `scripts/hat/tam_hat/kural_secici.py`. 59 madde. Tek satırlı maddeleri betik denetler (tam metin: `kural_secici.py --tam <H no|aşama>`).

### H3 — Kısaltma kelime gibi okunuyor ("DNA" → "deneye")
- **Kural:** EMA'ya giden her Kurul 2+ metni uzun harf okunuşuyla ("dee nee aa", `patoloji_cozucu/kisaltma_ses.uzat`).
- **Kapı — EKLENDİ:** `ema_isci.uzun_kisaltma_ayarla` (anahtar `k[2-6]…` → uzun okunuş), Öğren sesi `ema-2`. Kurul 1 eski yolda (toplu yeniden üretim yok).


### H11 — Ses Oracle'a gitmiyor, tarayıcı sesine düşüyor (404)
- **Kapı — EKLENDİ:** zincirin `oracle` adımı canlıda dersin rastgele 5 çözücü/asistan klibini yokluyor (200/206 değilse kod 12).


- H12 — Türev veri (cümle/kelime zamanı, işaret, vurgu) metnin başka sürümünden üretilmiş — betik denetler: `saglik.py`
### H13 — Sesli ders bütünlüğü (yönerge okunması, kapanış patlaması, paragraf/süre uyuşmazlığı)
- **Kural:** EMA için de aynı: modele yalnız okunacak metin gider; eşleşme kapısı korunur.
- **Kapı — VAR:** `metin_denetle` + eşleşme kapısı + v2 kapısı.


- H17 — EMA okunuş ayarı alt süreçte uygulanmıyordu (TBG kampı, 2026-10-20) — betik denetler: `saglik.py`
- H — Okunuş ekrana, rakam sese sızıyordu (kullanıcı, 2026-10-22) — betik denetler: `ekranYazim.ts`
### H58 — EMA cümle ortasında sesi düşürüp es veriyordu (2026-10-24, kullanıcı)


### H81 — Amfi kaydı tek parça + VAD ile verilince Whisper "Altyazı M.K." sanrısıyla erken bitti; eşzamanlı tsc OOM'a yol açtı (2026-10-27)
- **Çözüm / kural:** `hoca_dokum.py`: ham ses, VAD/istem yok, 60 sn parça + 2 sn bindirme, sanrı süzgeci, `.yarim` ile kaldığı yerden sürer; `MemoryMax=4G`. Döküm sürerken `tsc --noEmit` yok.


### H104 · Hoca ses kaydı: tek model dökümü sınav vurgularını bozuyordu; kayıt dersin ortasından başlıyordu (2026-10-27, k2-08)
- **Kural:** Sınav vurgusu tek dökümden çıkarılmaz; alıntı birebir döküm, anlaşılmayan sözcük "düzeltilerek" yazılmaz (düzeltme `not`ta); gen adı/sayı yalnız slayt ve/veya öğrenci notu ile örtüşünce vurgu olur; kaydın hangi slayttan başladığı rapora yazılır.


### H109 · v2 cümlesinin `ses` alanında iç cümle sonu: sunucu cümle sayısı v2 ile tutmuyor (2026-10-27, k2-05 Nörolojik Muayene)
- **Kural:** her v2 `ses` tam bir cümledir; yazım betiğinde ayrıca kendi sınır kontrolü (cümle sayısı = 1, ≤25 kelime) çalıştırılır.


### H126 · Sesli ders ekranında gen sembolleri okunuşla görünüyordu: "hoks, o te iks, me se iks, paks 6" (2026-10-28, k2-08)
- **Kural:** Ekran metni daima yazımla (HOX, PAX6), EMA metni okunuşla. Her yeni v2 metninden sonra `scripts/uretim/sesli_anlatim/yazim_sozlugu.py` çalıştırılır; sembollü cümlede `ekran` alanı boş kalmaz.


### H128 · EMA yabancı terimleri yanlış okuyor; anlatım konu geçişini söylemiyor; panel geç, zoom kısa anlatımda, çizim tek renk (2026-10-28)
- **Kural:** seslendirmeden önce `terim_okunus.py --denetle <anahtar>`, yanlış okunuş sözlüğe. Anlatım önce `anlatim_plani.md`; başlıksız konu geçişi söylenir. Çok resimde `resim: "R#"`, ayrı yapı ayrı renk, belirsiz bölge `boya: true`.


### H448 — `klip_tasi.py` metinle birlikte düzenlenmiş v2'yi eski metne göre yeniden kurup değişen paragrafları boşaltıyordu; `ders-ekle` elle iyileştirilmiş çapayı ezdi (2026-10-30)
- **Önleme:** yayımlanmış ders metni düzeltilince `sesli_yayinla.py`'den SONRA yerel çapa Oracle'a kopyalanır, `pdf_isaret.py --key <key> --zorla` (H93); `ders-ekle` çapasına güvenilmez.


### H468 — Hoca dökümü sessizce CPU'ya düştü; turbo dökümü konuşmanın üçte birini kaçırdı (2026-11-02, Kurul 2 2. parti)
- **Önleme:** E0 öncesi `nvidia-smi --query-gpu=clocks.max.sm` ≤2500; günlükte "bu oturum CPU" görülürse durdurulur. Vurgu iki dökümle çapraz okunur; tek dökümde kalan, slayta bağlanmayan söz dayanak olmaz.


### H469 — Kurul 2 EMA yolu büyük harfli kısaltmayı okumuyordu (NMDA, GABA, IP3) (2026-11-02)
- **Önleme:** Yeni Kurul 2 dersinin metni yazımla tutuluyorsa anahtarı seslendirmeden ÖNCE `MODUL_ANAHTARLAR`'a eklenir ve
  `ema_isci.tts_metni` ile örnek paragraf okunuşu denetlenir; okunuş sözlüğü değişince `meds-ema` yeniden başlatılır.


### H501 — Hoca dökümü sarmalayıcısı model seçimini yutuyordu; turbo dökümüyle hocanın sözü yanlış okundu (2026-11-06)
- **Çözüm/önleme:** sarmalayıcı kalan argümanları aktarır (`"$@"`). Hocanın sınav vurgusu içeren ders kayıtları `--model Systran/faster-whisper-large-v3` ile dökülür; belirsiz pasaj içerikte iddiaya çevrilmez, zaman damgasıyla "emin değil" listesine yazılır.


### H508 — Drive'daki ses dosyasının adı başka dersi gösteriyordu: "TSSB Psikaytr 2" aslında EKT (Tedaviler) dersinin başıydı (2026-11-06)
- **Önleme:** Ses dosyası adla değil içerikle eşleşir (KURUL2_DERS_STANDARDI §1): slayta düşmeyen ≥3 dk blok "ders dışı" işaretlenip kurulun öbür dersleriyle karşılaştırılır.


### H530 — Kısık amfi kaydında hoca dökümü uydurma cümlelerle doluyordu (2026-11-10, k2-22/23/24/58)
- **Çözüm/önleme:** `hoca_dokum.py` ilk 10 dk −28 dB'den kısıksa süzgeç + normalleştirme uygular (normal kayıtta ham ses); kısıkta `--model Systran/faster-whisper-large-v3`. Kaydın dersi dosya adından değil içerikten belirlenir.


### H532 — CPU'lu `meds-ema` birimi açıkken ders EMA işi GPU yerine CPU'ya düşebiliyordu (2026-11-10)
- **Çözüm/önleme:** ders sesinden önce `systemctl --user stop meds-ema` + `cozucu_ses_gpu.sh scripts/uretim/sesli_anlatim/ema_isci.py bekle`; günlükte "EMA Lightning hazır: cuda" görülür, bitince birim yeniden başlatılır.


### H538 — 5. parti derslerinin anahtarları `MODUL_ANAHTARLAR`'da yoktu: yazımla tutulan kısaltmalar (DSM, EEG, SSRI) harf harf okunmamış olabilir (2026-11-09)
- **Önleme:** `sesli_yayinla.py` yeni anahtarı `modul_okunus.modul_mu` ile denetleyip değilse uyarır (yapılacak); el kitabı §19 adım 8'e madde.


### H539 — EMA tam MP3 yüklemesi Oracle'daki başka bir dağıtımın sunucu yeniden başlatmasına denk gelince iş "hata"ya düştü (2026-11-09, k2-22)
- **Önleme:** `dagit.sh` kuyrukta `calisiyor` EMA işi varken beklemeli ya da işçi `tam/bitir`'i 3 kez yinelemeli (yapılacak).


### H540 — `kelime_zaman.py --gpu` elle çağrıda `libcublas.so.12` bulamayıp sessizce CPU'ya düştü (2026-11-10)
- **Önleme:** `kelime_zaman.py` başında `nvidia/*/lib` yollarını `LD_LIBRARY_PATH`'e kendisi ekler (yapılacak); CPU'ya düşüş UYARI değil, belirgin HATA satırı olmalı.


### H586 — Çözücü/asistan/Öğren/terim/ek modül seslerinde terim okunuşu ve kısaltma yolu uygulanmıyordu; okunuş 9 yerde, `seslendir` 4 kopya (2026-11-16)
- **Önleme kuralı:** ses betiği okunuşu yalnız `ses_metin.hazirla`, klibi yalnız `ses_klip` ile üretir; `E.*` ezilmez. Okunuş yolu değişince toplu üretimden önce 10 kliplik dinleme sınaması (kısaltma, şık etiketi, "O", "dede"). Sesli ders ortak yola yalnız `MEDS_OKUNUS_ORTAK=1` ile (kullanıcı kararı).


- H587 — Öğren destesinde 16 klip 14–22 dakika sürüyordu; ses için kalite kapısı yoktu (2026-11-16) — betik denetler: `ses_kapisi.py`
### H595 — Öğren sesinde tek başına sıra imi ("2.") ayrı cümle → bütün adım reddedildi (2026-11-17)
- **Önleme kuralı:** ses cümle bölücüsü sıra/madde imini ayrı cümle bırakmaz; bölme değişikliği tüm gerçek metinlerde eski/yeni karşılaştırmasıyla kanıtlanır. Süre eşiği gevşetilmez.


- H605 — Son derslerde PDF ↔ metin takibi zayıftı: cümlelerin %19–24'ü yalnız sayfa vurgusu alıyordu (2026-11-17, kullanıcı bildirdi) — betik denetler: `scripts/uretim/sesli_anlatim/artik_capa.py`
### H606 — Kurul 3 arşivinde işaret "çapa sayfasından kayıyor", tablo/şema cümleleri yalnız sayfaya düşüyordu (2026-11-17)
- **Önleme kuralı:** İşaret yalnız çapanın sayfasında üretilir (komşu sayfa yalnız çapa sayfası yoksa, `capali` içinde); eşleşmeyen cümle madde/kutuya bağlanır, "sayfa"ya düşmez; eşik gevşetilmez.


### H607 — Arşiv metin üretimi görsel/şema sayfalarında "yanıt yok" verip sayfayı anlatımsız bırakıyordu; ders yayına giremiyordu (2026-11-17)
- **Önleme kuralı:** Üretim adımı yayın kapısı denetimlerini kendi içinde koşmadan "0 HATA" demez; boş yanıt = yeniden dene + kısa istem; yazısız görselde yalnız bölüm/komşu başlık bağlamı, kaynak dışı bilgi yok.


### H609 — Zengin transkript tablo ayrıştırıcısı sayı sözcüğünü kesiyordu (2026-11-17, geliştirme sırasında)
- **Önleme:** yapı (tablo/sıra) çıkaran betik emin değilse yapı kurmaz, cümleyi korur; tıbbi sayı kesilmez.

### H612 — k2-33/34/35 kelime zamanı yoktu; izleyici yanlış alarm verdi (2026-11-17)
- **Önleme:** yayından sonra `kelime_zaman.py --hepsi --saglayici ema-yerel --oracle --gpu` elle (`zaman_isaret`; zamanlayıcı kapalı, kural 20); Oracle katmanı yerelde "yok" sayılmaz.



### H629 — Eski ses varyantı yalnız yerelde silinince dagit.sh Oracle'dan geri getirdi; yedek dosyaları kayıt kapısını kilitledi (2026-11-18)
- **Kural:** Ses varyantı kaldırırken önce Oracle'da, sonra yerelde sil ve `meds-server`'ı yeniden başlat; yedeği `_arsiv_veri/` altında `.zst` olarak sakla, `data/` içinde `.yedek` bırakma.


### H655 · Sesli ders ve örnek soruda metin takibi yanlış yeri gösteriyor / geç kalıyor (2026-11-24)
- **Önleme:** Anlatım ↔ slayt/metin eşlemesinde birebir metin beklenmez; sözcük eşleşmesi tek ölçüt olamaz (anlam + sıra). Seste olmayan metin için zaman uydurulmaz: metni değişen ses varyantı ya yeniden seslendirilir ya da sunulmaz.

### H657 — Kurul 3 arşivinde metin üretimi "0/75 sayfa, hata:metin" oluyordu: kelime tavanı kapıda ölçeklenmiyordu (2026-11-25)
- **Önleme kuralı:** bir dersin kapıları **iki ayrı betikte** koşuyorsa eşik/ortam değişkenleri tek yerden türetilir; üretim kapısı ile
  yayın kapısı aynı ortamı kurar. "Kapı 0 HATA" diyen her yol, ölçeklenen eşiği kendisi hesaplamak zorunda.


### H684 — Sesli ders ekranında "M bir, M üç" yazıyordu; doğrusu M1, M3 (2026-11-25)
- **Önleme kuralı:** Özel terim/kod ekranda daima yazıldığı gibi (M1, H2, CD4) görünür; okunuş yalnız EMA metnindedir. Yeni kod biçimi görülünce `ekranYazim.ts` geçişine örnek cümleyle eklenir, sözlüğe tek tek yama yapılmaz.


### H692 — Sesli ders ekranında kısaltmalar okunuşla kalıyordu: "o ka be", "te se se be", "ka el pe", "dee see mee" (2026-11-26)
- **Önleme kuralı:** Sözlük her yenilendiğinde tüm ders metinleri eski/yeni ekran çıktısıyla karşılaştırılır; önceden büyük harfli kod olan yerin değişmesi gerileme sayılır ve tek tek bakılır. Harf adı kalıntı taraması 0 olmalı. Okunuş sınaması `ses_ortak/sinama_okunus.py` 0 HATA.


### H696 — Betik anahtar/gönderim tuzakları: kısa anahtar 400, anonim Oracle 500, kelime zamanı gönderilmedi (2026-11-26)
- **Kural:** Terim/kısaltma/ders_icerik betiklerine TAM anahtar verilir; `--oracle` sonrası kelime zamanı `betik_tamamla --denetle` ile doğrulanır. Açık iş: kelime_zaman güncel olsa da göndermeli.


### H698 — Drive ses eşlemesi: ad yanıltıcı, kayıt birden çok ders, eski ses yeni sanıldı (2026-11-26)
- **Kural:** Yeni ses tespiti adla değil md5 ile; kısa döküm + 5 dk dilim eşlemesiyle ders(ler) belirlenir.


### H699 — EMA okunuşunda yazılı kalıntılar: α1A, beta2, 7q, Xq27.3, Gq/Go, 3P, "Ödem / Herniasyon" (2026-11-26)
- **Önleme kuralı:** Kurul 2+ ses metni değişince ya da yeni ders eklenince tüm derslerin `hazirla` çıktısı yazılı kalıntı için taranır (büyük harf dizisi, harf+sayı, w/q/x, Yunan/simge); eski/yeni çıktı karşılaştırılır, yalnız amaçlanan satırlar değişmeli. Mevcut klipler kendiliğinden yeniden üretilmez — aday listesi `okunus_farki.py`, ses GPU'da yalnız kullanıcı komutuyla.


### H700 — Sesli derste slaytta olmayan örnek uyduruldu: Küçük Albert'e "köpek" (2026-11-27, k2-56)
- **Kural:** "Örneğin …" ile başlayan somut örnek yalnız o sayfanın slaytında/hoca sesinde geçiyorsa yazılır; dersin başka sayfasındaki sözcük kanıt sayılmaz. Denetçi örnek cümlelerin sayfa kanıtını ayrıca sorar.

- H711 — Yeni ders yalnız Oracle'a eklenince yerel betikler dersi bulamıyor; cümle zamanı sırası (2026-11-27, k2-63) — betik denetler: `sesli_cek.sh`
### H712 — Ortak okunuş "mg/gün"ü "mg, gün", "mmol/L"yi "mmol/lee" diye çeviriyor (2026-11-27, k2-63 tespiti)
- **Kural:** Bileşik birimler (mg/gün, mg/kg, mmol/L, mL/dk) `ses_metin` birim tablosuna tek okunuşla girer ("miligram bölü gün" ya da "günde … miligram"); eklenince `sinama_okunus.py`'ye örnek konur.


### H767 · Ek modül ses metninde gen/enzim adı rakamla yazılınca EMA kapısı düştü (2026-12-03)
- **Kural:** `ses` alanı ekran metninin kopyası değildir; her gen, enzim, varyant ve pozisyon adı okunuşuyla yazılır. Kapı düştüğünde gen adını sessizce silmek değil, okunuşunu yazmak gerekir.

### H775 — Çözücü sesinde öncül "IV" "i ve" okundu; "Iki" noktasız, cümle sonunda çift nokta; çıkmış kök sınırı (2026-12-06, y3c01)
- **Kural:** Öncül numaraları seste sözcükle yazılır ("Bir, İki, Üç, Dört"); "i ve" yalnız damar içi (IV) anlamında kalır. Açık iş: okunus_denet öncül IV'ü yakalamalı.


### H782 — Yerel ders-ekle Oracle'sız yapılamıyordu; yerel EMA işi işçiye ulaşmadı; kelime zamanı CPU'ya düştü (2026-12-06, k3-02)
- **Kural:** Yayın izni olmayan oturumda ders-ekle `--yerel --api http://127.0.0.1:3000`; yerel EMA işi için işçi yerel sunucuya yönlendirilir ve sonra `meds-ema` geri açılır.


### H792 — K3 yeni ders: kelime zamanı GPU'da cuBLAS yok, MODUL_ANAHTARLAR eksik, şekil cümlesi resme gitmiyordu (2026-12-08, k3-04)
- **Kural:** Yeni K3+ dersinde `MODUL_ANAHTARLAR` ve kelime zamanı GPU LD yolu ilk adımda; şekil anlatan her cümle görsele bakılarak yazılır ve resim çapası+çizim alır. `ders_bilgi`/`baglam` kısa ders kimliği (`k3-04`) ile koşulur.



### H799 — EMA 128 kbps'e geçti, sunucu klipli tam sesi 64 kbps varsayıp reddetti (2026-12-09)
- **Kural:** MP3 bit hızı tek yerde (işçi) belirlenir ve meta ile sunucuya taşınır; bit hızını değiştiren her iş sunucunun süre ölçümünü de sınar (bir klipli dersi uçtan uca yükleyerek).


### H803 — Kurul 3 derslerinde kısaltma ya ham okunuyor ya da yapay uzatılıyordu: "UDP" → "uu dee pee" (2026-12-09, kullanıcı bildirdi)
- **Kural:** Kurul 3+ metninde kısaltma standart yazımıyla yazılır (UDP); okunuşu betik verir, yazar yazmaz. Okunuş genel kullanımdaki söyleyiştir: harf harf söylenen harf adıyla ("Udepe"), kelime gibi söylenen kelime olarak (HIV → "hiv") ve `ses_metin.KELIME_K3`'e girer (`modul_okunus.KELIME`'ye değil). Kural değişince `sinama_okunus.py` 0 HATA, toplu üretimden önce 10 kliplik dinleme.


### H805 — Kurul 3'te seste söylenen slayt satırı PDF'te işaretlenmiyordu; cümlelerin %35'i "slaytta yok" görünüyordu (2026-12-10, kullanıcı bildirdi)
- **Kural:** PDF eşlemesinde soru iki yönden sorulur (cümle → madde, madde → cümle); kapsam geçişi atlanmaz. Yeni benzerlik kuralı önce yanlış eşleşme örnekleriyle sınanır ("nefrotik/nefritik"). Yeniden seslendirilen ders, yeni ses varsayılan yapılmadan bitmiş sayılmaz. Kurul 3+ dersinde `takip_kapisi` T8 0 HATA olmadan ders tamamlanmaz. Anlatım slayt maddesini slayttaki adıyla anar.


### H808 — Görselden ibaret slaytta aynı yazı 2–3 kez madde oluyordu; "seste söylenmeyen madde" sayısı şişiyordu (2026-12-10)
- **Kural:** Kapsam oranı düşük çıkan derste önce `okunmayan` dökümüne bakılır: görsel yazısı mı, gerçek slayt maddesi mi? Anlatım yalnız gerçek slayt maddesi için düzeltilir; İngilizce şekil yazısını söyletmek için cümle uydurulmaz. Aynı kutuyu iki kez okuyan kaynak (OCR, katmanlı PDF) tekilleştirilmeden sayıma girmez.


### H809 — Tireli kısaltma tek sözcüğe yapışıyordu ("B-UGT" → "Beugete"); İ ile başlayan kısaltma "ı" okunuyordu (2026-12-10, kullanıcı bildirdi)
- **Kural:** Kısaltma okunuşunda yazımdaki ayraç (tire) duraktır, silinmez. Türkçe metinde büyük/küçük harf çevirisi `str.upper/capitalize` ile yapılmaz (ı/i); `_tr_kucuk`/`_bas_buyuk` kullanılır.


### H818 — EMA okunuşunda sayı + birim, tansiyon, iyon, kromozom kolu ham gidiyordu; yüzde ekinde hece kopuyordu (2026-12-12)
- **Kural:** Okunuşa yeni kural katmanı ancak `ses_metin.hazirla` içinden ve `sinama_okunus.py` 0 HATA + gerçek cümle önce/sonra farkıyla girer; dış kütüphanenin kısaltma aşaması kurul yolunu ezmez. Mevcut klipler yeniden üretilmez (klip karması değişmez).


### H819 — medsor ve Türkçe Fonetik sözlükleri ayrı yaşıyordu: aynı terim iki farklı okunuşla, Kurul 3 kısaltmaları açılımsız (2026-12-12)
- **Kural:** İki sözlük çakışınca karar `fonetik_sozluk.py kiyas` çıktısıyla tek tek verilir, toptan bir taraf seçilmez; tr_fonetik verisi değişince `fonetik_sozluk.py aktar` + `sinama_okunus.py` 0 HATA; yeni eklenen her sözlük girişi gerçek ders metninde Türkçe ek/sözcük çakışmasına karşı taranır.


- H820 — Sesli derste metin/PDF takibi "her seferinde" bozuluyordu: kapı yanlış sesi denetliyordu, eski sesler kaymış zamanla sunuluyordu (2026-12-12, kullanıcı bildirdi) — betik denetler: `dagit.sh`
### H821 · Kurul 3 mikroorganizma adları Türkçe harf kuralıyla okunuyordu (2026-12-13)
- **Önleme:** yeni Kurul 3+ dersinde mikroorganizma cinsi CINS listesinde yoksa eklenir; seslendirme öncesi okunuş çıktısı yabancı iz için taranır.


### H822 · Mikroorganizma/hastalık/ilaç adları yalnız derste geçenle sınırlıydı (2026-12-13)
- **Önleme:** yeni ad listeye eklenir, üret + aktar koşulur; kuralın tutmadığı ad `istisna.tsv`/`ilac_istisna.tsv`'ye.


### H823 · Yeniden seslendirilen ders eski sesi çalıyor, kapı eski sesi denetliyordu (2026-12-13)
- **Önleme:** yeniden seslendirme kuyruğu `{"varsayilanYap": true}` ile alınır; kapı sonucu hangi varyant için olduğu satırda okunur.


### H828 · Klinik birleştirme sayı/birim okunuşunu ortak katmandan önce bozuyordu; harf–rakam–harf bitişiyordu (2026-12-14)
- **Önleme:** Ses metnine giden her yol aynı ön katmandan geçer; hatta özel sayı/birim kuralı yazılmaz, eksik kural `fonetik_on`'a eklenir. Yeni okunuş kuralı gerçek ders cümlelerinde eski/yeni farkıyla sınanır. Yayındaki klipler kendiliğinden yenilenmez: 36 cümlenin sesi ancak kullanıcı komutuyla (`birlestir` → `yayinla` → `ses.sh`) yenilenir.


### H831 · Klinik ses betiği kapı hatasını gizliyordu; canlıya çıkış ve denetçi kaynağı elle yapılıyordu (2026-12-14)
- **Önleme:** Boru hattıyla özetlenen her kapı adımının çıkış kodu ayrıca toplanır. Belgede "elle" yazan her yinelenen adım betiğe bağlanır. Hat belgesi araç adı değil iş tarif eder. `canli.py --uygula` gerçek dağıtımda henüz koşulmadı: ilk kullanımda çıktısı satır satır izlenir.


### H871 · Dağıtım sırasında K6 ses sırası değişti
- **Kural** — K6 ses işçisi dağıtımla ortak kilit alır. K7 varsayılan ses doğrulanana dek ayrıca dağıtım başlatma.

