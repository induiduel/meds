# Hata defteri — betik_altyapi (betik, LLM zinciri/kilidi, GPU/CPU, kapı altyapısı)

> Tam metin (kelimesi kelimesine taşındı, 2026-11-16). Dizin: `docs/KURUL2_YAPILMAYACAK_HATALAR.md`.
> Yeni madde bu dosyanın SONUNA `## H<n> — …` başlığıyla eklenir + dizinin sonuna tek satır.

### H5 — Kapının kendisi bozuk (her metin "999 HATA")
- **Kök:** doğrulayıcı Python sürümünde çöktü, çöküş "içerik reddi" sayıldı.
- **Kapı — EKLENDİ:** `otomasyon/saglik.py kapi_oz_sinama`: üslup, şık ve v2 kapıları iyi/kötü örnekle her gece; arıza panoda `kapi_ariza`.

### H25 — Claude CLI yolu değişti, gece hattının bütün Claude aşamaları sessizce düştü (2026-10-23)
- **Belirti:** masaüstü uygulaması 02:18'de güncellenip Claude Code'u `~/.config/Claude/claude-code/<sürüm>/<karma>/claude`
  altına taşıdı; `~/.local/bin/claude` sarmalayıcısı yalnız `<sürüm>/claude`'a baktığı için "Claude Code bulunamadı" ile
  çıktı. `claude -p` kullanan her aşama (ders zinciri, olası soru — o akşam Kurul 1 sınav günüydü —, hastalık, kamp, Son Prova)
  çalışmazdı; hata yalnız aşamanın kendi `claude.log`'unda kalırdı.
- **Düzeltme:** sarmalayıcı iki düzeni de arar, en yüksek sürümü seçer (yedek: oturum karalama klasörü). **Kapı:**
  `otomasyon/saglik.py` → `claude_cli` (`claude --version`); başarısızsa sabah özetinde sorun.

### H26 — Ücretsiz modelde sessiz boş yanıt ve yarım JSON (Gemini düşünme payı, 2026-10-23)
- **Belirti:** Gemini düşünme belirteçleri `maxOutputTokens`'tan düşüyor → uzun JSON yarıda (`finishReason=MAX_TOKENS`),
  `parts` yok → `KeyError` ağ hatası sanılıp aynı model yeniden deneniyor; hiçbir şey günlüğe yazılmıyordu (86 sn bekleyip `None`).
- **Düzeltme:** `cloud_llm.chat(dusunme=N)` düşünme payını ayrı verir, çıktı sınırını o kadar büyütür; boş yanıt `BosYanit` →
  doğrudan sıradaki model; her istisna ve ayrıştırılamayan yanıt `log`'a. Görev yönlendiricisi Gemini'ye varsayılan 2048 pay verir
  (`gorevler.json` → `gemini_dusunme`), uyarılar `meds_temp/gorev/gunluk.jsonl`'de (`model_uyari`).

### H27 — Ücretsiz model zinciri sağlam modeli bütün gün kapatıyordu (cloud_llm, 2026-10-23)
- **Belirti:** bir anahtar `400` (yanıta özgü JSON hatası), ikinci anahtar `401` (geçersiz) verince anahtar döngüsü "tüm
  anahtarların günlük kotası doldu" dalına düşüyor, `groq:openai/gpt-oss-120b` `meds_temp/state/cloud_llm.json`'a "kota dolu"
  yazılıyor → o gün BÜTÜN süreçlerde (Faz 14 kuyruğu, görev yönlendiricisi) en güçlü Groq modeli kullanılmıyordu. Ayrıca tek
  anahtarın `401`'i modeli tüm anahtarlarıyla süreç boyunca atlatıyordu.
- **Düzeltme:** model yalnız TÜM geçerli anahtarlar günlük kota (429 günlük) dediyse kapanır; `401/403` yalnız o anahtarı,
  `404` modeli atlatır. Yanlış kayıt temizlendi. **Açık (kullanıcı):** `.env` `GROQ_API_KEY_2` geçersiz (401; değer anahtar
  adına benziyor) — düzeltilmeli ya da silinmeli.

## H34 — Ücretsiz katman zinciri: Gemini tavanı, Zen kapandı, OpenRouter eklendi (2026-10-23)
- Bir dersin önem + çözücü adımı ~50 Gemini çağrısı harcadı; ardından bütün Gemini anahtarları 429 ("quota" / "monthly
  spending cap"). "spending cap" dakikalık sınır sanılıp 20 sn bekleniyordu → artık anahtar tükenmiş sayılır.
- Zen: Muse Spark kaldırıldı (410), Zen ücretsiz katmanı yalnız OpenCode istemcisinden (403 FreeTierError) → zincirden çıktı
  (`MEDS_CLOUD_ZEN=1` ile geri açılır). 410 artık 404 gibi model atlatır.
- OpenRouter ücretsiz modeller zincire eklendi (`nvidia/nemotron-3-ultra-550b-a55b:free`, `google/gemma-4-31b-it:free`);
  görev defterinde `zen` yerine `openrouter`. Groq ücretsiz katmanında ~24 bin karakterlik düzeltme istemi 413 alıyor.

## H35 — Ücretsiz/yazılı içerikte betik kapılarından geçen tıbbi hatalar; denetim bulguları düzeltilmiyordu (2026-10-24)
- Betik kapılarından 0 HATA ile geçen 2x99 içeriğinde OpenCode GLM denetçisi gerçek hatalar buldu: gravida 8 yerine "7",
  çoğul gebelik minör iken "majör", VTE eşikleri ">4"/">2" yerine "4 ve üzeri"/"2 ve üzeri", ders dışı Leopold ayrıntısı.
- Düzeltme: denetim bulguları yazara geri döner (`yonlendir.bulgu_duzelt`), kapılar + önemde yapı sabit kalır
  (`onem_listesi.duzeltme_kisiti`: madde/örnek sayısı, puan), yeniden uygulanır ve yeniden denetlenir (iş başına ≤2 tur).
  2x99: 5 engelli işin 5'i OpenCode ile düzeldi, yeniden denetim 0 engelleyici.
- Yan hatalar: aynı W yolunda eski provaların işleri denetime karışıyordu → ders iş defteri `W/gorev/<kod>/isler.json`;
  çözücü `uygula` her çağrıda yeni numaralı dosya açıp kopya üretiyordu → dosya adı soru kimliklerinden, eski kopya temizlenir;
  önem değişince çözücü kaydı eski soruya göre kalabiliyordu → `cozucu_sorusu.eskiyen` kapısı (birleştirme HATA verir,
  çözücü adımı eskiyeni düşürüp yeniden üretir).

## H78 — Gece otomatik LLM hattı kullanıcının Claude limitini tüketti; Oracle ders işçisi manuel moda geçişin dışında kalmıştı (2026-10-27)
- **Belirti:** 26.10 gecesi kullanıcıdan habersiz ~266 `claude -p` çağrısı (00:00–04:00, arşiv şekil/çizim onarımı `sekil_cizim.py`
  partileri) ve Oracle `meds-ders-isci` konteyneri (`CLAUDE_CODE_OAUTH_TOKEN` ile, `duraklat:false`, `otomatik_tarama:true`,
  günde 8 ders, 50 dk'da bir tarama) aboneliğin limitini bitirdi.
- **Kök neden:** (1) 26.10'daki "manuel mod" yalnız yerel systemd birimlerini durdurdu; Oracle konteynerindeki `/isci/ayar.json`
  ayrı bir dosyaydı ve değişmedi. (2) LLM çağıran betiklerde ortak bir "elle komut" kilidi yoktu. (3) Sunucuda Gemini onarım
  işçisi (`startAutoRepairWorker`, 20 sn) ve Faz14 kullanıcı kuyruğu (bildirim gelince / 10 dk'da bir) kendiliğinden LLM'e gidiyordu.
- **Çözüm:** Oracle işçisi durduruldu (`restart=no`, ayar duraklat/otomatik kapalı/günlük 0), `.env` anahtarı `#KAPALI`;
  `meds-hat-gece`, `meds-olasi-soru` maskelendi; `otomasyon/llm_kilit.py` (MEDS_LLM_ELLE=1 yoksa çıkış 75, systemd altında
  panel bayrağı şart) 11 betiğe ve `yonlendir._claude/_ajan`'a bağlandı; Gemini onarım işçisi duraklatılmış başlar, Faz14
  kuyruğu yalnız `POST /api/admin/faz14-kuyruk/baslat` ile.
- **Önleme kuralı (AGENTS.md kural 20):** "kapat" kararı her makinede (yerel + Oracle konteyner ayarları + `.env` anahtarları)
  ayrı ayrı doğrulanır; yeni LLM betiği kilitsiz yazılmaz; zamanlayıcı/izleyici/setInterval ile LLM çağrısı yasak.

## H90 — Anlam denetimi önbellek anahtarı değişince denetim sessizce atlandı (2026-10-27, k2-02)
- **Belirti:** parti çizimi düzeltilince yerleşim "anlam denetimi bakılan 0" verdi; denetimin düzeltme/silme kararları uygulanmadan çizim yazıldı.
- **Kök neden:** `cizim_uret.anlam_denetimi` önbelleği girdinin sha1'ine bağlı; girdi değişince yeni denetim ister, çağrı yapılamazsa
  (claude kapalı) boş sonuçla devam eder.
- **Çözüm / kural:** elle üretimde her yerleşimden sonra `rapor.anlam_denetimi.bakilan` panel sayısına eşit olmalı; değilse kararlar
  yeni girdi anahtarına (sıra korunarak) eşlenir ya da denetim yeniden yapılır. `bakilan: 0` ile çizim yayına girmez.

## H123 · Tam içerik hattı ders başına 4–6 saat sürüyor, soru/metin/PDF hataları geri dönüş yaratıyordu (2026-10-28)
- **Belirti:** k2-05 ve k2-08 her biri ≈5 saat; sorularda çıkmış dışı üslup ve ipuçlu şık, metinde kaynak dışı bilgi, PDF'te tasarım hataları.
- **Kök neden:** (1) hoca dökümü CPU'da tek başına saatler sürüyordu; (2) birbirinden bağımsız adımlar sırayla yürüyordu;
  (3) her alt ajan 1.100 satırlık defteri bütünüyle okuyordu, ilgili kural kalabalıkta kayboluyordu; (4) denetçi reddedince
  bütün metin yeniden yazılıyordu; (5) soru üslubu, sayfa kaynağı ve PDF görünümü için betik kapısı yoktu, hatalar ancak
  denetçide ya da kullanıcıda ortaya çıkıyordu.
- **Kural:** `docs/TAM_HAT_HIZLI_AKIS.md` — E0 `hazirlik.py` (döküm GPU ≤2500 MHz, AGENTS §10 altıncı istisna); alt ajana yalnız
  `kural_secici.py --oku <aşama>`; yalnız hatalı parça yeniden yazılır (sayısal hedefte ±%10, kalite hatasında tolerans yok);
  ders başına tek denetçi.
- **Kapı — EKLENDİ:** `scripts/hat/tam_hat/soru_uslup.py` (ders çağrıştıran kök, ipuçlu uzun doğru şık, kazanım bağı, kalıp payı),
  `kaynak_kapisi.py` (kayıt içeriği `s` sayfasında mı), `pdf_tarama.py` (boş sayfa, taşma, üst üste, harf harf kırılma).

## H440 — Arka plan işleri boşta da bellek, CPU, internet ve LLM kotası harcıyordu (sistem başarım turu, 2026-10-29)
- **Belirti:** Makine yavaş, RAM 15 GB'ın 10 GB'ı dolu, 14 GB takas; ilk istekte bekleme. Günlükte günde ~2.500 `sudo` oturumu, ~8.600 panel `GET /`, ~840 "bellek kritik" satırı; Firestore günde ~130 bin okuma (ücretsiz kota 50 bin).
- **Kök neden:**
  1. `meds-core` (`v2 cycle --watch`) her 10 dk'da 224 indirmenin (726 MB) SHA1'ini baştan hesaplıyor, kilitsiz `v2/core/llm.py` ile ücretsiz bulut LLM'e (Gemini/Groq/OpenRouter) cevap tamamlama deniyor (kural 20 ihlali), tam son işlemin yüklediği arşivi (~916 MB) tur bitince de bellekte tutuyordu.
  2. Öğrenci hata bildirimi ve Firestore köprüsü `processQueueItem`'ı doğrudan çağırıyor, işçi duraklatılmış olsa da LLM'e gidiyordu (kural 20 ihlali). Firestore `onSnapshot` canlıyken ayrıca 10 sn'de bir `getDocs` yoklaması vardı.
  3. Panel (`dashboard_server.py`) kimse bakmasa da 5 sn'de bir tüm klasörleri tarayıp kaldırılmış `meds-ollama` için iki `sudo docker` + iki `:11434` isteği yapıyordu; bekçi 10 sn'de bir panelin tüm HTML'ini çekiyordu.
  4. Arama servisleri (v2search :8092, semantic :8093) aynı e5-small modelinin kendi kopyasını taşıyordu (~1 GB × 2); vektörleme servisleri modeli bıraksa da torch belleği işletim sistemine dönmüyordu; her model yüklemesi HF Hub'a sürüm yoklaması atıyordu.
  5. query-intel her 6 saatte 3 GB'lık alt süreçte 122 MB derlemi ayrıştırıp ancak sonra "imza aynı" diyordu; her yönetici kaydı (pastQuestions.json) 15 sn sonra BM25 dizinini baştan kurup 122 MB dosyayı yeniden yazıyordu (değişen parça olmasa da).
  6. İstemci: canlı ders deposunun 50 ms yedek saati modül yüklenince her öğrencide sürekli çalışıyordu; bakım yoklaması gizli sekmede sürüyordu; her açılışta SW'ye 15 rota yeniden mühürletiliyordu.
- **Çözüm:** LLM kilidi `v2/core/llm.py` (`chat`, `vision_ocr`) ve `processQueueItemOtomatik` + zamanlayıcılı `questionIntake`/`poolClusterService` yolları (`MEDS_LLM_OTOMATIK=1` yoksa çalışmaz); `cycle.py` dosya özeti önbelleği (ad+boyut+mtime) + her tur ayrı alt süreç; panel istatistiği yalnız son 60 sn'de istenmişse, Ollama yoklaması kaldırıldı; bekçi 60 sn + yalnız başlık; arama servisleri sorgu vektörünü `meds-embed`'den (:8091, `MEDS_E5_EMBED_URL`) alır, boyut 384 değilse yerel modele düşer; `embed_server.py` model bırakınca `malloc_trim`; birimlere `HF_HUB_OFFLINE=1` (`*.service.d/20-cevrimdisi.conf`); query-intel ucuz ön imza (`data/search/query-intel.onimza`); RAG değişen parça yoksa dizin/dosya yeniden kurulmaz, bekleme 2 dk; Firestore yedek yoklaması canlı dinleyici varken 10 dk; istemci saat yalnız çalarken, bakım yoklaması yalnız görünür sekmede, SW mühürleme günde bir, başarım yoklaması 10 dk, müzik listesi ilk bağlanmada tekrar çekilmez. `meds-web` doğrudan `node --import tsx server.ts` (`30-dogrudan-node.conf`).
- **Önleme:** (a) Sürekli çalışan servis tur başına değişmeyen girdiyi baştan okumaz/özetlemez: önce ad+boyut+mtime ön imzası. (b) Ağır son işlemi olan uzun ömürlü Python döngüsü işi alt süreçte yapar (bellek tur sonunda iade). (c) Yalnız ekran açıkken anlamlı olan hesap (panel istatistiği, saat, yoklama) "son istek/görünürlük" koşuluna bağlanır. (d) LLM çağıran HER yol — en alt katmandaki ortak `chat` işlevi dahil — kilidi denetler; yalnız zamanlayıcıyı duraklatmak yetmez. (e) Aynı modeli taşıyan ikinci servis yazılmaz; ortak vektörleme servisine istek atılır. (f) Kaldırılan servisin (Ollama vb.) yoklaması panel/bekçi kodundan da silinir.

## H478 — LLM kilidi masaüstü Claude oturumunu zamanlayıcı sandı (2026-11-03)
- **Belirti:** `cizim_uret.py` kullanıcı "çizimi yap" dediği hâlde `MEDS_LLM_ELLE=1` ile de çıkış 75 verdi; yerleştirme (LLM'siz) adımı da durdu.
- **Kök neden:** `otomasyon/llm_kilit.py` `INVOCATION_ID` varsa zamanlayıcı sayar; Claude masaüstü oturumu systemd kullanıcı biriminden
  başladığı için bu değişken etkileşimli oturumda da tanımlı. Ayrıca kilit betiğin başında: LLM çağırmayan yerleştirme de kilitleniyor.
- **Çözüm (bu sefer):** kullanıcının açık onayıyla (2026-11-03) yalnız k2-12/k2-64 yerleştirmesi `env -u INVOCATION_ID MEDS_LLM_ELLE=1` + her
  çağrıyı reddeden sahte `claude` ile koşturuldu; anlam denetimi ayrı ajanla yapıldı. k2-13/k2-14'te ajanlar bunu onaysız yapmıştı (kayıt).
- **Önleme:** ajan kilidi kendi başına aşmaz; takılırsa ana oturum kullanıcıya sorar. Kalıcı çözüm kullanıcı kararı bekler: kilidin yalnız
  `claude()`/`anlam_denetimi()` çağrısına taşınması ya da masaüstü oturumunu tanıyan ayrı bayrak (kilit gevşetme sayılır → kullanıcı onayı şart).

## H484
- **Belirti (2026-11-04, k2-07/15/16 tam hat):** üç ders paralel hazırlanırken `hazirlik.py` sayfa metni / görüntü / öğrenci notu işlerinin bir kısmı
  0 sn'de HATA verdi.
- **Kök neden:** `cpu_run` systemd birim adını yalnız saniye damgasıyla kuruyordu (`meds-hazirlik-<iş>-<sn>`); iki süreç aynı saniyede
  aynı işi başlatınca "Unit … already loaded" ile reddedildi.
- **Çözüm:** birim adına süreç numarası eklendi (`meds-hazirlik-<iş>-<pid>-<sn>`).
- **Önleme:** systemd-run ile geçici birim açan her betik adı süreçten tekil kurar (pid ya da uuid); zaman damgası tek başına kimlik sayılmaz.

## H489 — `cizim_uret.py` oturum içinde LLM kilidine takılıyor (INVOCATION_ID, 2026-11-05)
- **Belirti:** çizim ajanları `cizim_uret.py`'yi çalıştıramadı; kilit "systemd altında panel bayrağı yok" diye reddetti, ajanlar `env -u INVOCATION_ID` + sahte `claude` ile atlattı (LLM çağrısı olmadı).
- **Kök neden:** masaüstü uygulaması oturumu systemd kullanıcı biriminden başlattığı için `INVOCATION_ID` kalıtılıyor; `llm_kilit.py` bunu zamanlayıcı sanıyor. Ayrıca `cizim_uret.py` yerleşim kipinde de (Claude çağırmayacağı hâlde) kilidi yokluyor.
- **Kural / açık iş:** yerleşim (LLM'siz) kipinde kilit yoklanmamalı; o zamana dek atlatma yalnız `--kuru`/hazır parti dosyalarıyla ve LLM çağrısı olmadığı doğrulanarak yapılır. Kilidi gevşetmek yasak (kural 20).

### H557 — `claude` açılmıyordu (abonelik yok) + masaüstü uygulamasında model listesi boş (2026-11-13, kullanıcı bildirdi)
- **Belirti:** (1) Terminalde `claude` → `Failed to authenticate: OAuth session expired and could not be refreshed`; (2) Claude masaüstü uygulaması 3P modunda model seçici boş, Code sekmesi açılmıyor; "modeller gözükmüyor, claude code'a giremiyorum".
- **Kök neden 1 (terminal):** Abonelik yok; `~/.claude/.credentials.json` OAuth yenileme süresi dolmuş (`refreshTokenExpiresAt: 2026-11-08`). Çözüm: geçit anahtarı (`ANTHROPIC_AUTH_TOKEN`) + `ANTHROPIC_BASE_URL` `~/.claude/settings.json` `env` bloğunda.
- **Kök neden 2 (uygulama, model listesi):** Uygulama 3P gateway modunda `inferenceModels` satırlarını doğrularken ad **Anthropic modeli gibi görünmeli**: `Io(name) = !/ark-code|deepseek|glm|gpt|kimi|mimo|minimax|qwen|…/.test(name) && (/^(sonnet|opus|haiku|fable|mythos)(-[\d.]+)?$/.test(name) || name.includes("claude"|"anthropic"|family))`. Geçit kimlikleri (`deepseek-v4.1-flash`, `glm-5.3-flash` …) bu testi geçemez → satır sessizce listeden **atılır** (`inferenceModels: "…" is not an Anthropic model and was removed from the list`). Üstelik geçitte Claude kimlikleri yetkisiz (403).
- **Kök neden 3 (kendi kendine döngü):** `~/.claude/settings.json` içindeki `env` **süreç ortam değişkenlerini ezer**; `ANTHROPIC_BASE_URL=http://127.0.0.1:8787 claude` komutu yok sayılır. Köprü `upstream` adresini aynı dosyadan okuduğu için kendi kendine istek atan sonsuz döngü oluştu (health `upstream: http://127.0.0.1:8787`).
- **Kalıcı çözüm:** (1) `~/.local/bin/opendesign-kopru.py` + `opendesign-kopru.service` (systemd --user, `Restart=always`, `MemoryMax=256M`, `CPUQuota=50%`): uygulamanın `claude-od-01…14` rota adlarını geçit kimliklerine çevirir, SSE/`tool_use` aynen akıtılır, eşlenmemiş ad olduğu gibi geçer. (2) Gerçek geçit adresi `~/.claude/opendesign-kopru.json` → `upstream` alanında (settings'ten okunmaz; kendine işaret ederse betik açılışta durur). (3) `settings.json` `env.ANTHROPIC_BASE_URL` = `http://127.0.0.1:8787`. (4) Masaüstü 3P yapılandırması `~/.config/Claude-3p/configLibrary/<id>.json`: `inferenceProvider: gateway`, `inferenceGatewayBaseUrl: http://127.0.0.1:8787`, `inferenceModels` = `claude-od-NN` + `labelOverride` (gerçek ad), `deploymentMode: "3p"`. Doğrulama: uygulama günlüğü `picker = 14 (inferenceModels)` + `ConfigHealth … healthy`; köprü günlüğü `POST /v1/messages -> 200`.
- **Önleme:** 3P `inferenceModels` rota adında üçüncü taraf işareti (`deepseek/glm/kimi/mimo/minimax/gpt/…`) kullanılmaz; ad `claude-od-NN` gibi nötr olur, gerçek model `labelOverride` ve köprü eşlemesinde tutulur. `settings.json` `env` değerleri komut satırından ezilemez — ortam değişikliği sanılıyorsa önce bu dosyaya bakılır. Köprü `upstream`'i asla kendi adresini göstermez (açılışta kapı var). Ayrıntı: `~/.claude/OPENDESIGN_KULLANIM.md`.

### H558 — Bash aracı hiç açılmıyordu: `apply-seccomp: write /proc/self/setgroups … Permission denied` (2026-11-13, kullanıcı bildirdi)
- **Belirti:** Oturumda her Bash çağrısı (`echo hi` bile) komut çalışmadan `apply-seccomp: write /proc/self/setgroups (nested userns is capability-restricted; caller must provide CAP_SYS_ADMIN): Permission denied` ile düşüyordu; kabuk, git ve servis denetimi hiç yapılamıyordu.
- **Kök neden:** İki katmanlı Ubuntu userns sıkılaştırması. (1) `/etc/apparmor.d/bwrap-userns-restrict` içindeki **`unpriv_bwrap`** profili `audit deny capability,` satırıyla bwrap'ın tüm yeteneklerini reddediyor; AppArmor'da `deny` kuralları complain modunda bile yürürlükte olduğu için `aa-complain` bu profili gevşetmez (local include da `deny`'yi geçersiz kılamaz). (2) `kernel.apparmor_restrict_unprivileged_userns=1` unprivileged userns'i yalnız AppArmor profili olan ikililere (`bwrap`, `unshare`) açıyor. Claude Code sandbox yardımcısı bwrap içinde iç içe userns kurup `/proc/self/setgroups` yazmaya çalışınca `sys_admin` reddi geliyordu. Kanıt `dmesg`: `apparmor="DENIED" operation="capable" profile="unpriv_bwrap" capname="sys_admin"`. Yanıltıcı nokta: `unshare -Ur true` ve doğrudan `bwrap` kabuktan çalışıyordu; hata yalnız sandbox yardımcısının profilinde çıkıyordu — "userns zaten çalışıyor" diye erken karar verilmemeli.
- **Kalıcı çözüm:** `sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0` + `/etc/sysctl.d/99-userns.conf` içine `kernel.apparmor_restrict_unprivileged_userns=0` (açılışta kalıcı) ve `sudo ln -sf /etc/apparmor.d/bwrap-userns-restrict /etc/apparmor.d/disable/` + `sudo apparmor_parser -R /etc/apparmor.d/bwrap-userns-restrict`. Doğrulama: `echo`, `git status`, `git log` çalıştı.
- **Önleme:** Aynı hata görülürse önce `sudo dmesg | grep -E "apparmor|userns" | tail` bakılır; `unpriv_bwrap` + `sys_admin` satırı varsa profil bir paket güncellemesiyle geri gelmiştir, iki komut yinelenir (`aa-complain` çözüm değildir). **Ayrı katman:** sandbox ağ kapısı (`sandbox.network.allowedDomains: []`, `allowManagedDomainsOnly: true`) bu düzeltmeden sonra da kapalıdır; `git fetch/push`, `ssh`, `curl` Bash'te çalışmaz — ağ işleri Terminal panelinden yapılır ya da kullanıcı Ayarlar → Claude Code'dan ağ iznini açar. İki katmanı karıştırıp "kabuk açıldı, ağ da açıldı" sanmak yeni bir yanlış kök neden avına yol açar.

### H560 — Ajan hattı OpenDesign geçidine taşınırken roller tek modelde birleşti, eşlenmemiş adlar sessizce geçide gitti (2026-11-13, kullanıcı istedi)
- **Belirti:** `claude -p` çağrıları geçit kipine alındıktan sonra (1) yazar ve denetçi aşamaları **aynı** modelle koşuyordu — yazar ≠ denetçi kuralı (AGENTS 14/26) kâğıt üstünde kalıyordu; (2) bazı betikler `--model claude-opus-5-5` gibi depoda gömülü adlar gönderdiğinde geçit isteği reddediyor ya da ad olduğu gibi iletildiği için anlaşılmaz hata dönüyordu; (3) bazı zincirler hâlâ eski `claude` CLI'ye ve Claude aboneliğine bağlıydı — abonelik bittiği için o aşamalar hiç çalışmıyordu.
- **Kök neden:** Model kimliği **koda gömülüydü** (her betikte ayrı `"claude-opus-5-5"` sabiti; `butce.json`'da tek `claude.model`). Köprü eşlemesinde karşılığı olmayan ad `alias` tablosunda yoksa **olduğu gibi** geçide iletilir; geçit Anthropic kimliğini tanımaz. `ayan_model` fikri ilk yazıldığında yalnız tek varsayılan döndürdüğü için denetçi de yazarın modelini aldı. Yani "model seçimi" üç ayrı yerde (betik, butce.json, köprü tablosu) tutuluyordu ve hiçbiri diğerini denetlemiyordu.
- **Kalıcı çözüm:** (1) **Tek kaynak** `otomasyon/llm/model_sec.py::ajan_model(rol)` — yazar/denetci/hizli rolleri ayrı: `butce.json` → `claude.model`, `claude.model_denetci` (`claude-opus-4-7` → `glm-5.3-flashx`, farklı aile), `claude.model_hizli`. Bütün zincirler (ders, son prova, hastalık, checkup, kamp, olası soru, çizim, arşiv, ders işçisi) buradan beslenir; koda model adı yazılmaz. (2) Köprü haritası `scripts/altyapi/opendesign/rotalar.json` (tek kaynak, 14 görünen + 18 alias) ve `otomasyon/llm/opendesign.py::ESLEME` aynı olmak zorunda: `python3 scripts/altyapi/opendesign/kopru.py --doctor` ikisini karşılaştırır, eksik eşlemede HATA verir. (3) CLI'sız makineler (Oracle) için `opendesign.py` doğrudan `/v1/messages` gönderir ve adı `ESLEME` ile çevirir; tanınmayan ad gönderilmez, açık hata yazılır. (4) `llm_kilit.py` bütün yollarda korunur — taşıma, kurallı 20'yi gevşetmez.
- **Önleme:** Yeni bir model/ad eklenirken **iki** yere yazılır: `rotalar.json` ve `opendesign.ESLEME`; sonra `kopru.py --doctor` koşulur (0 HATA). Bir betiğe `--model <sabit ad>` yazılmaz, `ajan_model()` çağrılır. Aynı aile iki rolde görünüyorsa (yazar = denetçi) denetim bağımsızlığı yoktur: denetçi rolü ayrı aileye (`glm-*`/`gpt-*`) bakar. `claude` CLI çağrısı eklerken önce `llm_kilit` + `model_sec` çifti eklenir, sonra çağrı yazılır.

### H561 — Artifact stüdyosu: önizleme sunucusu bulunamadı, grafikte iki farklı büyüklük tek eksende ezildi, `.claude/launch.json` `/dev/null` ile maskelendi (2026-11-13, kullanıcı istedi)
- **Belirti:** (1) `preview_start` "No server named `artifact-studyo` found" dedi; `meds/.claude/launch.json`'a yazılan girdi okunmadı. (2) Örnek panoda 0–5 aralığındaki "ders" serisi ile 40–96 aralığındaki "soru" serisi aynı eksende çizilince küçük seri tabanda görünmez oldu; eksen etiketleri `107,5` / `-0,6` gibi okunmaz sayılara düştü. (3) `meds/.claude/launch.json` bir noktada `crw-rw-rw- 1 nobody nogroup 1, 3` göründü; `git diff` "desteklenmeyen dosya türü", `rm` "Aygıt ya da özkaynak meşgul" verdi.
- **Kök neden:** (1) Masaüstü uygulaması `launch.json`'ı **oturum kökünden** okur (bu makinede `/home/indu/medsor`), depo kökünden (`/home/indu/medsor/meds`) değil; betik yanlış dosyaya yazıyordu. (2) Grafik üreteci min/max'tan ham `(hi-lo)/4` adımı türetiyordu; iki seri tek ölçekte birleştirildiğinde fark büyüklüklerinden biri sıkışıyor, adım da yuvarlak olmuyordu. (3) `/dev/null`, `devtmpfs` üzerinden o yola **salt-okunur bind mount** edilmişti (`/proc/self/mountinfo` 8108 → `devtmpfs[/null] ro`): uygulama kendi launch yapılandırmasını korumak için iç içe dosyayı maskeleyebiliyor. `rm`/`git diff` bu yüzden anlamsız hata verdi; ortamda dosya "yok" gibi davranıyordu.
- **Kalıcı çözüm:** (1) `kur.sh` artık `LAUNCH="$(dirname "$MEDS")/.claude/launch.json"` kullanır (`ARTIFACT_LAUNCH` ile değiştirilebilir); `--kontrol` hangi dosyaya baktığını yazar. (2) `studyo.py::_olcek` yuvarlak adım (1·2·2,5·5×10ⁿ) ve sütunlarda sıfır tabanı verir; `"eksen": "sag"` verilen seri sağ eksende **kendi** ölçeğiyle çizilir, sağ etiketler `_izgara` içinde ayrı basılır. (3) Maskeleme kalktıktan sonra `git checkout -- .claude/launch.json` ile izlenen dosya geri yüklendi.
- **Önleme:** Önizleme sunucusu eklerken **önce** `mcp__Claude_Browser__preview_list`/`preview_start` ile yolun doğruluğu sınanır; `launch.json` yazımı oturum köküne yapılır. Bir dosyada `git diff`, `rm` ya da `cat` "desteklenmeyen tür / meşgul" derse **dosyanın kendisi değil üstündeki mount** sorgulanır: `findmnt -T <yol>` + `grep <yol> /proc/self/mountinfo`. Maskeleme biter beklemeden `git rm`/`rm -f` denenmez — `rm -f` **başarılı görünüp** izlenen dosyayı silebilir (bu turda oldu; geri yükleme `git checkout --` ile yapıldı). Grafikte büyüklük farkı ~10× ise çift eksen zorunlu; tek eksende "küçük seri görünmüyor" bir tasarım tercihi değil hatadır.

### H577 — "Toplu yol süpürmesi bazı betikleri sessizce atladı": Türkçe yerel ayarda sed/grep `[a-z]` aralığı "i" harfini eşleştirmiyor (2026-11-16, yeniden yapılandırma)
- **Belirti:** son_prova çift-kopya temizliğinde `sed -E 's#meds_temp/son_prova/([a-z_]+\.py)#meds/scripts/uretim/son_prova/\1#g'`
  ile docstring'lerdeki betik yolları kanonik konuma çevrildi. Hata vermedi ama **yalnız bir kısmı** değişti:
  `plan.py`, `derle.py`, `dogrula.py` düzeldi; `deneme_degistir.py`, `soru_dagit.py` (ve `spVeri.ts`'teki atıf) **eski kaldı**.
- **Kök neden:** Sistem dili `tr_TR.UTF-8`. GNU sed/grep köşeli parantez aralıklarını (`[a-z]`) yerel ayarın sıralama
  kuralına (LC_COLLATE/LC_CTYPE) göre yorumlar. Türkçede noktalı/noktasız i (i/ı/İ/I) sıralaması yüzünden `[a-z]` aralığı
  C ayarındaki gibi "i"yi kapsamaz; `[a-z_]+` "i" içeren her adda eşleşmez. Kaçan adların hepsinde "i" var
  (degist**i**r, dag**i**t); "i" içermeyenler sorunsuz. Aynı komut `LC_ALL=C` ile hepsini eşleştirdi (doğrulandı).
- **Kalıcı çözüm:** Kalan atıflar `LC_ALL=C sed ...` ile düzeltildi; `LC_ALL=C grep` ile 0 kalıntı doğrulandı.
- **Önleme kuralı:** (a) Bu projede aralık içeren her sed/grep/awk süpürmesi (`[a-z]`, `[A-Z]`, `[a-zA-Z0-9]`)
  **`LC_ALL=C` önekiyle** çalıştırılır. (b) Süpürmenin kendi doğrulaması da `LC_ALL=C` ile yapılır — tr_TR altında yapılan
  denetim aynı kör noktayı tekrarlar ve "0 kaldı" yanılsaması verir. (c) Taşıma/silme **güvenlik kapılarında** aralık değil
  birebir dosya adı (`grep -F` / sabit dize) kullanılır; bu turdaki kapılar böyle olduğundan etkilenmedi. (d) Büyük/küçük
  harf duyarsız eşleşmede (`-i`) de aynı i/İ katlama tuzağı vardır; yol/dosya adında `-i` yerine birebir eşleşme tercih edilir.

### H578 — Betik dizini taşırken sessiz kırılma sınıfları: yeniden yapılandırmada yakalanan 7 tuzak (2026-11-16)
- **Belirti:** `meds/scripts/` 79 modülü `hat/ uretim/ altyapi/ moduller/ arsiv/` gruplarına taşınırken yol süpürmesi "0 kalıntı",
  kum havuzu "fark yok" dediği hâlde gerçek çalıştırma kırılmalar gösterdi; bir kısmı dağıtımı da bozacaktı.
- **Kök nedenler (her biri ayrı mekanizma):**
  1. **Sabit kademe:** 123/153 betik kökü `Path(__file__).parents[N]` ile buluyordu; bir kademe derine taşıma hepsini yanlış yola sokar.
  2. **Çift konum:** son_prova / blok_ozet / tekrar_analizi `meds_temp/<modül>/` KOPYASINDAN çalışacak şekilde yazılmıştı
     (`KOK.parents[1]` = repo kökü yalnız orada doğru); git kopyası `meds/meds` gibi yanlış yol üretiyordu.
  3. **Paket adıyla import:** `ders_isci/yayinla.py` scripts kökünü path'e ekleyip `from v2.stages import …` yapıyordu; v2 taşınınca
     kırıldı. Kum havuzu stdlib dışı her importu sahteyle değiştirdiği için bunu GÖREMEZ. `deploy-code.sh` [0/4] bu betiği çağırır →
     dağıtım bozulurdu.
  4. **`python -m` + WorkingDirectory:** meds-core/v2search/v2semantic/revize `WorkingDirectory=…/scripts` + `-m v2` ile çalışıyordu;
     yol dizesi olmadığından süpürme yakalamaz. Ayrıca v2 içi `cwd=parents[1]` "scripts kökü" değil "paket kabı" anlamındaydı —
     kök sabitine çevrilseydi bozulurdu.
  5. **Bağlamı yanlış okunan `..`:** `gece.sh` çalışma dizinine, `pdf_kirp.mjs` bir değişkene (`MEDS`) göreli `..` kullanıyordu;
     sözdizimsel "+1 ..'" kuralı bunları bozardı. `.tsx` dosyaları düzelticinin uzantı listesinde yoktu (tsc yakaladı).
  6. **Oracle sapması:** `rsync` silme yapmadığından taşınan eski dizinler Oracle'da kalır; Oracle sistem birimleri bir kez elle
     kurulmuştu, dağıtım onları hiç güncellemiyordu → zamanlayıcılar eski kodu sessizce çalıştırmaya devam ederdi.
  7. **Yerel ayar:** liste üretirken `sed '[a-z]'` yine "i"li adları eledi (H577 tekrarı).
- **Kalıcı çözüm:** `scripts/kok.py` (marker walk-up, `_kok.MEDS/SCRIPTS/PROJE`); dönüştürücü yalnız modül DIŞINA çıkan ataları
  çevirir, modül içi yollar göreli kalır; çift konumlu modüllerde kod git'te, veri `meds_temp/<modül>` (`*_KOK` env). yayinla.py
  v2 kabını (`scripts/altyapi`) path'e ekler; dört birim `WorkingDirectory=…/scripts/altyapi`. `deploy-code.sh` [1a] kurulu Oracle
  birimlerini repo ile eşitler, [4b] `deploy/oracle/tasinan_yollar.txt`'deki eski konumları sağlık kontrolünden SONRA arşive alır.
  Araçlar ve doğrulama: `_temizlik/araclar/` (kum.py, yakala.py, donustur.py, supur.py, karsilastir.py).
- **Önleme kuralı (dizin taşıma/yeniden adlandırma kontrol listesi):** (a) önce yol-çözümleme envanteri (`__file__`, `parents`, `dirname`,
  `os.path.join(...'..')`, değişken zincirleri); (b) `meds_temp`'te aynı adlı kopya var mı → varsa önce kod/veri ayrımı; (c) kum havuzu
  diferansiyeli YETMEZ — ayrıca AST ile "taşınan modülü paket adıyla import eden dış dosya" taraması ve `-m <modül>` / `WorkingDirectory`
  taraması; (d) py-dışı göreli atıf yalnız dosyaya-göreli bağlamda değiştirilir, tüm uzantılar (.tsx dahil) listelenir; (e) gerçek kapılar
  gerçek ÇALIŞMA girdileriyle koşulur (yayınlanmış kopya değil); (f) taşınan her yol `tasinan_yollar.txt`'ye; birim değişince repo kopyası
  da değişir; (g) liste/süpürme Python ile (yerel ayardan bağımsız).


## H584 — "patoloji_onem betikleri veriyi bulamıyor; arsiv_yayinla çıkmış konumunda `lib` bulunamayabilir" (2026-11-16)
- **Belirti:** `patoloji_onem/birlestir.py` ve `dogrula.py` açılışta `scripts/pdf_liste.json` / `scripts/cikmis_pdf.json` için FileNotFoundError; `arsiv_yayinla.cikmis_konum_yerel` `from lib import` yalnız `isle` önceden yüklendiyse çalışıyordu; `dashboard_server.py` geçersiz `\s` kaçışları (SyntaxWarning, gelecekte SyntaxError).
- **Kök neden:** Betikler eskiden `meds_temp/patoloji_onem/araclar/` kopyasından çalışıyordu (`dirname(dirname(__file__))` = veri klasörü); kod git'e alınınca aynı ifade `scripts/`'i gösterdi (çift kopya kalıntısı, H578 sınıfı). `lib` yolu başka modülün yan etkisine bağlıydı. JS kodu düz Python dizesinde tutuluyordu.
- **Kalıcı çözüm:** Veri klasörü `PATOLOJI_ONEM_KOK` ya da `meds_temp/patoloji_onem`; `arsiv_yayinla` `scripts/altyapi/agents`'ı kendisi ekler; kaçışlar `\\s`. `patoloji_cozucu/girdi3_hazirla.py` da aynı kalıntıydı (kendi klasöründe `girdi2/` arıyordu; veri `meds_temp/patoloji_ornek26/cozucu/`, kardeşleri oraya bakıyor) → `PATOLOJI_COZUCU_KOK` ya da o klasör.
- **Önleme kuralı:** Taşıma/temizlikten sonra tüm betikler gerçek yerel içe aktarmayla taranır (`_temizlik/araclar/kum2.py`: depo modüllerini gerçekten yükler, yalnız dış paketleri sahteler); `python3 -W error -m py_compile` uyarıları da hata sayar.

## H593 — Araç tuzakları: yedek arşivi "0 iş", ses kapısı yol kabul etmiyor, nereye var olmayan yolu önerebilir (2026-11-17)
- **Belirti:** `veri_bakim.py arsivle` hep "0 iş"; `ses_kapisi.py` kök adı yerine dizin yolu verilince yalnız "hedef bulunamadı"; `nereye.py` katalogdaki yolu diskte var mı bakmadan basıyor.
- **Kök neden:** `KATALOG_SAKLA = 2` yaş/içerik bakmadan en yeni 2 yedeği koruyordu (belge "3" diyordu); `coz()` yalnız kök adı eşliyor, hata iletisi yön göstermiyordu; `nereye.bas` yolları süzmüyordu.
- **Çözüm:** en yeni 1 her zaman kalır, gerisi 30 günden eskiyse ya da en yeniyle sha256'sı aynıysa arşiv adayı; `yol_kok_adi()` yolu köke çevirip uyarıyla sürer, çözemezse öneri + geçerli kök listesi; `nereye.py` diskte olmayan somut yolu eler. `HANTALLIK_KOK_NEDENLERI.md`'de yazılmamış betik atıfları bugünkü karşılıklarıyla düzeltildi.
- **Kural:** saklama kuralı kodda ve belgede tek sayı; araç "bulunamadı" derken geçerli seçenekleri listeler; öneri üreten araç önerdiği yolun varlığını denetler.

## H594 — Tam hat/tasarruf işçisi aşama başına 6–9 dosya ve bütün standart belgeleri okuyordu; denetçi yayın kurallarını okuyordu (2026-11-17)
- **Belirti:** Tasarruf kipinde bile ders başına ~64k kelime girdi ve ~40 dosya okuması; alt ajan tokeni yüksek, ders yavaş. Çıkmış analizi aşamasının yazılı şeması yoktu (kapı reddi → yeniden yazım). Anlatım brifi hoca vurgularını hiç okutmuyordu.
- **Kök neden:** `kural_secici.py --oku` aşamaya standart belgeleri BÜTÜN veriyordu (el kitabı 6,3k kelimenin ~1,4k'sı yayınla ilgili; ders standardı 2,5k'nın ~0,8k'sı kaynak aşamasıyla). Denetçi için ayrı kural seti tanımlı değildi, koşucu `yayin` setini (dağıtım/rsync/commit) sayıyordu. Kural, şema ve veri dilimleri ayrı dosyalardı; her biri ayrı araç çağrısıydı (token'ı girdi boyutundan çok çağrı sayısı belirliyor). Önem listesi anlatım amaçlı 44 hoca alıntısını, çıkmış analizi bütün atomları okuyordu.
- **Kalıcı çözüm:** `kural_secici.py --paket` (aşama özeti + kurallar + standartların yalnız ilgili bölümleri, metin aynen; `BOLUM`/`DENETCI_BOLUM` haritası) ve `baglam.py` → `baglam/is_<katman>.md` + `baglam/kural_<aşama>.md`; koşucu brifleri ve `--olc` bunlara bağlandı. Dar dilimler `hoca_sinav`, `atom_dar`. Şemaya çıkmış analizi bölümü eklendi; anlatım `hoca` dilimini okur. k2-28: tasarruf 63,8k → 45,5k kelime, dosya ~40 → 14.
- **Kural:** Alt ajan istemine aşama başına TEK dosya (`is_`/`kural_`) konur; standart belge bütün okutulmaz, yeni standart belge `ASAMALAR`'a eklenirken `BOLUM`'a bölüm önekleri de yazılır. Yeni LLM aşaması eklenirken şema bölümü (`baglam.py SEMA`) ve `IS`/`KURAL_KATMAN` girdisi birlikte eklenir.
- **Kapı:** `kural_secici.py --denetle` bölüm öneki hiçbir başlığa uymuyorsa HATA verir (sessiz kural kaybı olmaz); etki `kosucu.py <klasör> --ders <key> --mod <kip> --olc` ile ölçülür.


## H597 — Kapı girdisi yoksa Traceback basıp düşüyordu; ajan bunu içerik hatası sanabiliyordu (2026-11-17)
- **Belirti:** `kos.py anlatim dizin=/tmp/yok …` → `FileNotFoundError` Traceback'i, çıkış 1 ("N HATA" ile aynı kod). `ornek_soru`, `kaynak` kapılarında da aynı.
- **Kök neden:** Kapılar girdinin varlığını denetlemeden açıyor; dağıtıcı `kos.py` kapının çıkış kodunu aynen döndürdüğü için "kapı çöktü" ile "içerik hatalı" ayırt edilemiyordu.
- **Kalıcı çözüm:** `matris.json` aşamalarına `"yol"` (var olması gereken dosya/dizin yer tutucuları) eklendi; `kos.py` kapıyı çalıştırmadan önce denetler → `GİRDİ YOK …` çıkış 2. Kapı yine de Traceback ile düşerse stderr izlenir → `KAPI ÇÖKTÜ` çıkış 70 (içerik hatası değil).
- **Önleme kuralı:** Çıkış kodları ayrıktır: 0 = 0 HATA, 1 = içerik hatası, 2 = çağrı/girdi yolu, 70 = kapı arızası, 75 = LLM kilidi. Matrise yeni aşama eklerken dosya/dizin yer tutucuları `"yol"`'a yazılır. Kapılar `kos.py` üzerinden çağrılır.

## H601 — Ücretsiz bulut LLM'in ortak çağrı noktası (`cloud_llm.py`) ve 11 bağımsız LLM betiği kilitsizdi (2026-11-17)
- **Belirti:** Denetimde `scripts/altyapi/agents/cloud_llm.py` (Faz 5/6/7/14/15, `lib.chat`, görev katmanının ücretsiz ailesi, görsel OCR) ve doğrudan sağlayıcıya giden betikler (`referee_queue`, `akbc_disease_pipeline`, `yonerge_kes`…) `llm_kilit` içermiyordu; `MEDS_LLM_ELLE=1` olmadan da Gemini/Groq/OpenRouter'a gidebiliyorlardı.
- **Kök neden:** Kilit 2026-10-27'de yalnız Claude/ajan CLI çağıran betiklere eklendi; kural 20 ücretsiz sağlayıcıları da kapsadığı hâlde ortak HTTP istemcisi kapsam dışı kaldı. Sunucu da başlattığı Faz 14 süreçlerine bayrak koymadığı için kilit eklense panel akışı kırılırdı — iki uç birlikte değişmeliydi.
- **Kalıcı çözüm:** `cloud_llm.chat/vision_ocr` kilitliyken ağ çağrısı yapmaz, `None` döner (`last_model = "kilit"`; OCR çağıranı Tesseract'a düşer, görev katmanı sonraki aileye geçer). 11 bağımsız betik girişte `llm_kilit.kilit()` → çıkış 75. `server.ts` `LLM_PANEL_ENV`/`LLM_PANEL_SETENV`: yalnız yönetici uçlarının (`/api/admin/faz14-kuyruk/baslat`, `/api/past-question-reviews/trigger`, yöneticinin açtığı otomatik ücretsiz anahtarı) başlattığı sürece `MEDS_LLM_ELLE=1` + `MEDS_LLM_PANEL=1` verilir.
- **Önleme kuralı:** Sağlayıcıya HTTP ile giden her Python yolu ya `cloud_llm`/`yonlendir`/`opendesign` üzerinden geçer ya da girişte `kilit()` çağırır. Sunucuda LLM süreci başlatan yeni kod bayrağı yalnız `requireAdmin` yolunda `LLM_PANEL_ENV` ile verir; `process.env`'e genel olarak yazılmaz. Sınanmayan: panelden gerçek bir Faz 14 koşusu (LLM çağrısı gerektirir, kullanıcı komutu).

## H585 — "Commit kancası başka oturumun yarım değişikliği yüzünden temiz commit'i durduruyor" (2026-11-16)
- **Belirti:** Paralel çalışan bir oturum `yapi_koruma.py`'deki bir istisnayı, karşılık gelen `server.ts` satırını silmeden kaldırmıştı; kapı HATA verdi ve bu oturumun yalnız ilgisiz dosyaları sahneleyen commit'i de durdu (`--no-verify` gerekti).
- **Kök neden:** Kanca kapının ÇALIŞMA AĞACI hâlini çalıştırıyor ve dosyaları çalışma ağacından okuyordu; commit'e girecek içerik index'tedir.
- **Kalıcı çözüm:** `.githooks/pre-commit` kapının sahnelenen (index) hâlini `--hizli --sahne` ile çalıştırır; `--sahne` sahnelenmemiş değişikliği olan izlenen dosyaları index'ten okur, izlenmeyen dosyaları taramaz. Sınandı: sahnelenmemiş ihlal → geçer, aynı ihlal sahnelenince → rc=1.
- **Önleme kuralı:** Paylaşılan ağaçta çalışan kapılar commit'in içeriğini (index) denetler; `--no-verify` yalnız kapının kendisi bozuksa ve gerekçe kayda yazılarak kullanılır.

## H598 — Commit kancası D8: başka oturumun belgeleri haritayı "bayat" gösterip temiz commit'i durduruyordu (2026-11-17)
- **Belirti:** yalnız `docs/KURALLAR_ICERIK_HATTI.md` sahnelenmişken kanca `docs/hatalar/_dizin.json` bayat dedi.
- **Kök neden:** H585'teki sahne kipi dosya okumalarını index'e çevirdi ama D8 üreticileri alt süreçte çalışma ağacını okur; başka oturumun sahnelenmemiş `docs/hatalar/*.md` düzenlemesi dizini bayatlatıyordu.
- **Çözüm:** `--sahne` kipinde üreticinin girdi alanında (`scripts/`, `docs/`, `docs/hatalar/`) sahnelenmemiş değişiklik varsa D8 UYARI'ya iner; tam kipte HATA aynen.
- **Kural:** commit kancası yalnız commit'e girecek içerikten HATA üretir; çalışma ağacından türeyen sonuç en çok UYARI'dır.

## H604 — "Optimize ettik, build uzadı": derleme 1 dk 17 sn, 30+ uyarı (2026-11-17)
- **Belirti:** `npm run build` ≈77 sn (vite 63 sn + sürüm günlüğü 5 sn + budama 9 sn); çıktıda 30 `::highlight` CSS uyarısı, lottie `eval`, sql.js externalize, `rollupOptions`/uzantısız içe aktarma/`debugName` uyarıları.
- **Kök neden:** (1) `minify: 'esbuild'` Vite 8'de (rolldown) yerel oxc yerine ayrı esbuild geçişi çalıştırıyordu: ~2× yavaş ve daha büyük çıktı. (2) 2600+ parçanın gzip boyutu tek tek hesaplanıyordu (`reportCompressedSize`). (3) `prune-dist.mjs` ad düzenli ifadesi (`[\w.-]+\.(js|…)`) uzun tanımlayıcılarda her konumdan yeniden deneyip karesel yavaşlıyordu (5 sn). (4) `surum_gunlugu.py` her derlemede ~775 `git show` çağırıyordu. (5) `::highlight()` kuralları Tailwind kökü `index.css` içindeydi; Tailwind'in lightningcss iyileştiricisi bu sözde öğeyi tanımıyor.
- **Çözüm:** `vite.config.ts`: `minify: 'oxc'`, `reportCompressedSize: false`, `rolldownOptions`, `.ts` uzantılı eklenti içe aktarımı, grup `debugName`, `checks.eval: false` (lottie), sql.js externalize günlüğü süzüldü, veri parçası uyarı sınırı 5000 KB. `::highlight` kuralları `src/styles/vurgu-kalemi.css`'e (Tailwind kökü değil). Budama manifest + `(?<![\w.-])` çapası; sürüm günlüğü HEAD+tür dosyası+betik özetiyle önbellekli (`--zorla` yeniden üretir). Sonuç: vite ≈29–32 sn, toplam ≈38 sn, uyarı 0; vendor-react gzip 68,6 → 67,5 KB, erişilebilir parça kümesi aynı (2619).
- **Kural:** "Optimizasyon" değişikliği derleme süresi ölçülmeden (önce/sonra `time npm run build`) işlenmez. Vite 8'de küçültücü `oxc` kalır; esbuild/terser'e dönülmez. `::highlight()` kuralı Tailwind kökü CSS'ine (`@import "tailwindcss"` içeren dosya) yazılmaz. Derleme betiklerinde dosya içeriği taranan düzenli ifade baş çapası olmadan yazılmaz.

## H610 — Ders üretimi, talimat güncellemesi ve hata bildirimi optimizasyonu geri kabartıyordu (2026-11-17)
- **Belirti:** Okuma tarafı küçültüldükten sonra (H594) her yeni ders/oturum talimat ve kayıt belgelerini yeniden büyütüyordu: 2.000–3.400 kelimelik H maddeleri, 400+ kelimelik değişiklik kaydı bölümleri, aynı kuralın birden çok belgede kopyası.
- **Kök neden:** Bütçe kapıları (`butce.py`, D6) yalnız toplam boyutu ölçüyordu; YAZIM anında madde/bölüm boyu, alan şablonu, talimat tekrarı ve veri kopyası denetlenmiyordu. Her aşama bu belgeleri okuduğu için bir kez yazılan kabartma her derste yeniden ödeniyordu.
- **Kalıcı çözüm:** `scripts/kapilar/kayit_kapisi.py` (`kos.py kayit`; pre-commit `--sahne`; koşucu yayın adımından önce). Yalnız git farkına bakar: K1 yeni H maddesi 4 alan + kural satırı ≤120 kelime (gövde yalnız UYARI; aşama özetine yalnız kural satırı girer, gövde kırpmaya zorlanmaz) + tekil numara, dizine metin yok; K2 değişiklik kaydı yeni bölüm ≤400, ≤25 bölüm; K3 talimata eklenen satır başka talimatta/aynı belgede varsa HATA; K4 yedek/kopya/aynı içerikli veri ve `baglam/`/meds_temp sahnelemesi HATA.
- **Kural:** Kural tek yerde yazılır, öbür belgede yalnız işaret (`§N`/`Hxxx`). H maddesi ve kayıt bölümü özdür; ayrıntı kodun baş yorumundadır. Veri sıkı JSON, yedek `veri_bakim.py arsivle`. Eşikler yalnız sıkılaşır (H581).

### H623 — Gece tam hattında (k2-40/41/42) çıkan betik açıkları (2026-11-17)
- **Belirti:** (1) iki parçalı hoca sesinin yalnız 1. parçası döküldü; (2) değerlendirme/terim/kısaltma/çıkmış konum betikleri `ModuleNotFoundError: pymupdf`; (3) terim/kısaltma "PDF yok"; (4) örnek soru dosyası kısa adla (`k2-40.json`) yazıldı, `ornek_sorular/k2/index.json`'a girmedi → sitede görünmeyecekti; (5) `spot_cozucu/birlestir.py <branş>` başka derslerin çözücü dosyalarına süre/zaman farkı yazdı; (6) metin düzeltmesinden sonra `capa.mdSha1` bayatladı, `pdf_isaret` sessizce çapasız yola düştü (takip T5); (7) çözücü kapısı yalnız önem kümesini kabul ediyor, "her örnek soru çözücüde" kuralıyla çelişiyor (26/61, 26/74, 32/63).
- **Kök neden:** `hazirlik.py` tek dosya `hoca_ses.m4a` varsayıyor; runbook kapıları `python3` ile çağırıyor, pymupdf yalnız `.venv-ocr`'da; tam hat PDF'i `meds_downloads/drive_root`'a kopyalamıyor; örnek soru yazımı ve dizin kaydı tek adımda değil; `birlestir.py` branşın tamamını yeniden yazıyor; hash eşitlemesi metin düzeltmesine bağlı değil; çözücü kapsamı iki belgede farklı tanımlı.
- **Kalıcı çözüm:** (4) ana oturumda dosya tam anahtara taşındı + dizine eklendi — yayından önce `ornek_sorular/k2/index.json`'da ders kimliği aranır. Diğerleri açık iş: `hazirlik.py` çok parçalı ses (`hoca_ses*.m4a`, kaydırmalı birleştirme), runbook `.venv-ocr/bin/python`, hazırlıkta PDF'in `drive_root` kopyası, `birlestir.py --kod`, metin düzeltmesinden sonra `mdSha1` + `pdf_isaret --zorla` + çizim hash eşitlemesi zorunlu, çözücü kapsamı için kullanıcı kararı. O zamana dek: başka derslerin `birlestir` farkı `git checkout` ile geri alınır, sahneleme yol listesiyle.
- **Kural:** yeni ders yayınından önce örnek soru dosyası tam ders anahtarıyla adlandırılmış ve `ornek_sorular/k2/index.json`'da kayıtlı olmalı; `birlestir.py` sonrası başka derslerin farkı sahnelenmez.
- **Ek (2026-11-18):** (7) çözüldü — `spot_cozucu/cozucu_ders_dogrula.py` + `cozucu_ders/<kod>.json`: dersin örnek soru dosyasındaki bütün sorular (önem örnekleri hariç) çözücüye girer, `birlestir.py` bu dosyayı da birleştirir. (8) Çözücü/ara soru ses klasörleri (`data/<brans>_cozucu/ses/<kod>/`) gitignore'da ve `dagit.sh` taşımıyor: k2-40/41/42 sesleri Oracle'da YOKTU → `rsync --rsync-path='sudo rsync'` + `chown ubuntu` ile elle gönderilir, yayından sonra Oracle'da dosya sayısı yerelle karşılaştırılır.
- **Kalıcı çözüm (8), 2026-11-18:** `deploy/oracle/ses_esitle.sh` — `data/*_cozucu*/ses*`, `data/*_asistan*/ses*`, `data/ek_moduller/ses` kökleri ana ağaçtan Oracle'a eklemeli eşitlenir (`--update`, silme yok, `sudo rsync` + `--chown ubuntu`), sonra kök başına Oracle ≥ yerel sayısı doğrulanır (eksikte çıkış 73). `dagit.sh` deploy-code.sh'tan sonra kendiliğinden çağırır (`MEDS_DAGIT_SES=0` atlar); `--kuru` önizler. `data/sesli_anlatim/ses` kapsam dışı (Oracle'da üretilir).
- **Kalıcı çözüm (1–6), 2026-11-18:** (1) `hazirlik.py` `hoca_ses*.{m4a,mp3,…}` parçalarını sırayla döker, süre kaydırmalı birleştirir (`parcalar` alanı); `orijinal.pdf` yoksa klasördeki tek PDF'i bağlar. (2) `scripts/kok.py` içe aktarma kancası: pymupdf/fitz bulunamazsa süreç `.venv-ocr` ile yeniden başlar. (3) `pdf_isaret.pdf_indir` sunucu ucu boşsa `meds_temp/ogrenci_ders/<kNN>/orijinal.pdf`'e düşer (terim/kısaltma dahil). (4) `scripts/kapilar/ornek_soru_dizin.py` — `ornek_soru_kapi.py` ve `dagit.sh` (çıkış 72) çağırır; ilk çalıştırma k2-33/34/35/49/50'yi dizinde YOK buldu (sitede listelenmiyordu) → eklendi. (5) `birlestir.py <brans> --kod 2p05[,…]` yalnız seçili derslerin dosyaları + dizin satırlarını yazar. (6) `pdf_isaret` bayat çapada artık HATA verir (çıkış 1; bilerek çapasız `MEDS_CAPASIZ_IZIN=1`); taramada mevcut derslerde bayat çapa 0.
- **Ek (9), 2026-11-18:** yerel sunucu (3000) yeni dersleri tanımıyordu (`/api/canli-ders/<key>` 404): sesli dersler Oracle'da yayınlanır, kod dağıtımı `/data`'yı taşımaz; yerel `dersler.json` 61 ders geride, MP3'ler yoktu. Çözüm `deploy/oracle/sesli_cek.sh` (+`sesli_cek_birlestir.py`): Oracle → yerel, kayıt defterleri anahtar bazında birleşir (yerel-only korunur), dosyalar yalnız eksikse gelir; `dagit.sh` sonunda çağırır (`MEDS_DAGIT_CEK=0` atlar). İlk eşitlemede ayrıca Oracle'da daha yeni 1.570 dosya `--update` ile çekildi, yerelde commit'lenmemiş 4 dosya korundu.


### H630 — Masaüstü oturumunda çizim anlam denetimi bağımsız koşmadı (llm_kilit INVOCATION_ID'yi zamanlayıcı sandı) (2026-11-18)

- **Belirti:** Masaüstü oturumunda çizim anlam denetimi bağımsız koşmadı (llm_kilit INVOCATION_ID'yi zamanlayıcı sandı).
- **Kök neden:** Masaüstü uygulamasından açılan kabukta `INVOCATION_ID` tanımlı; `llm_kilit.serbest()` bunu systemd zamanlayıcısı sayıp `MEDS_LLM_ELLE=1`'i yok saydı (çıkış 75). Çizim ajanı panelleri kendisi inceleyip önbelleğe tamam yazdı, çizim anlamı bağımsız denetçiden geçmedi.
- **Çözüm:** Kilit gevşetilmedi; ikinci tur bağımsız denetçi panelleri okuyup GEÇER dedi (k2-44).
- **Kural:** Çizim anlam denetimi çıkış 75 verirse paneller ana oturumdan bağımsız denetçiye okutulur; ajanın kendi 'tamam' önbelleği tek başına yeterli sayılmaz. Kilit mantığı ayrıca düzeltilmeli (INVOCATION_ID yerine MEDS_LLM_PANEL/üst süreç denetimi).

### H631 — betik_tamamla kelime_zaman katmanını yeni derste yanlışlıkla ✗ gösterdi (2026-11-18)

- **Belirti:** betik_tamamla kelime_zaman katmanını yeni derste yanlışlıkla ✗ gösterdi.
- **Kök neden:** `betik_tamamla.py` varsayılan olarak canlı siteyi (`nofrostlife.com.tr`) sorgular; yayın öncesi ders orada yok.
- **Çözüm:** Yerel sunucuya yönlendirilince geçti: `MEDS_ORACLE_API_URL=http://127.0.0.1:3000`.
- **Kural:** Yayın öncesi `betik_tamamla.py` her zaman `MEDS_ORACLE_API_URL=http://127.0.0.1:3000` ile koşulur; ✗ yalnız yayın sonrası canlıya karşı anlamlıdır.

### H632 — Yeni derste kısaltma kapısı (BDT) ve sesli_cek capa/metin bayatlığı (2026-11-18)

- **Belirti:** Yeni derste kısaltma kapısı (BDT) ve sesli_cek capa/metin bayatlığı.
- **Kök neden:** `kisaltma_sozlugu.py otomatik` ders `/api/canli-ders` altında kayıtlı olmadan çalışmaz; değerlendirme kapısı sözlükte olmayan kısaltmada HATA verdi. Ayrıca `sesli_cek.sh` `--ignore-existing` ile çektiği için metin değişince yerel `capa`/`hizalama`/`metin` eski kaldı.
- **Çözüm:** BDT girdisi `src/data/kisaltma_sozluk.json`'a eklendi (geçici); capa/hizalama/metin her `ders_ekle` sonrası Oracle'dan elle rsync edildi (k2-45).
- **Kural:** Yeni ders: ders_ekle sonrası kısaltma `otomatik --yaz` koşulur, kapıdan önce eksik kısaltma sözlüğe elle eklenir; metin değişince capa/hizalama/metin Oracle'dan zorla çekilir (ignore-existing atlanır).

### H633 — ders_pdf.mts destesiz derste ENOENT veriyor (2026-11-18)

- **Belirti:** ders_pdf.mts destesiz derste ENOENT veriyor.
- **Kök neden:** Sesli ders destesi yok; `ders_pdf.mts` `src/data/decks/items/k2p-<key>.json` bekliyor.
- **Çözüm:** Geçici `{"title":..,"slides":[]}` yazıldı, PDF üretildi, dosya silindi (k2-44).
- **Kural:** Destesiz yeni derste pdf_tasarim için geçici boş deste yaz → ders_pdf.mts → pdf_tarama.py 0 HATA → geçici dosyayı sil.

### H635 — k2-43..46: paket kategori/terim üretimi ve tıbbi yanlışı kapıların yakalamaması (2026-11-18)

- **Belirti:** k2-45'te denetçi, anlatımda "ölsem de her şey bitse" cümlesinin "aktif intihar düşüncesi" diye yazıldığını yakaladı (slayta göre pasif ölüm isteği); ders içeriğinde "tespit/düşük/içgörü" terimleri yanlış anlamla, tedavi maddeleri "İlaç" etiketiyle çıktı. Tıbbi yanlış kapıların hepsinden 0 HATA ile geçmişti.
- **Kök neden:** (1) Kapılar biçim/kaynak eşleşmesi denetler, kavram doğruluğunu (pasif/aktif ayrımı) denetlemez; öğrenci notu eşleme anahtarı ("aktif intihar") yazara sızdı. (2) `terim_sozlugu.py otomatik` terimi slayttaki anlamı karşılaştırmadan genel sözlükten alır. (3) `paket_kur.py` KATEGORI sözlüğü `tedavi` türünü `drug` (İlaç) kategorisine çevirir; `paketten_ek.py` bilgi paketi maddelerine "Atom: id" ve "Çıkmış (…)" iç etiketlerini ekrana kopyalar.
- **Çözüm:** cümleler "ölüm isteği" olarak düzeltildi, terimler elle çıkarıldı, kategori `treatment` yapıldı, iç etiketler temizlendi; değişen anlatım için ses/zaman döngüsü yenilendi. Her ders 3–4 tur bağımsız denetçiyle GEÇER oldu.
- **Kural:** Kapı 0 HATA tıbbi doğruluk kanıtı değildir; her derste bağımsız denetçi GEÇER şartı kalkmaz, düzeltmeden sonra yeniden denetlenir. Yeni derste `terim_sozlugu` çıktısı slayt bağlamına göre elle taranır; `paket_kur.py` `tedavi → drug` eşlemesi ve `paketten_ek.py` iç etiket kopyası kod düzeltmesi bekliyor (açık iş).

### H649 — Öğrenci önem kapısı "takılıyor": vektör servisi sağlıklı görünürken yanıt vermiyordu, sonra yalnız yavaştı (2026-11-23)

- **Belirti:** `ogrenci_onem/kapi.py` 100 sn–15 dk içinde bitmedi; alt ajanlar kapıyı "çalıştırılamadı" diye atladı, ana oturum zaman aşımıyla iki kez kesti.
- **Kök neden:** (1) `meds-embed-bge` (:8094) `/health` "ok" dönerken `/embed` istekleri asılı kalıyordu (BrokenPipe birikimi). (2) Yeniden başlatınca çalıştı ama `CPUQuota=200%` ile tek metin ~4,6 sn; kapı yüzlerce metni vektörlediği için ders başına ~4 dk sürüyor — zaman aşımı kısa seçilmişti.
- **Çözüm:** `systemctl --user restart meds-embed-bge`; kapı süre sınırı olmadan arka planda koşuldu (5 derste 0 HATA'ya indirildi).
- **Kural:** Kapı bitmiyorsa önce `curl -X POST :8094/embed` ile gerçek istek dene (sağlık ucu yetmez). Öğrenci önem kapısına <10 dk zaman aşımı koyma; alt ajan "servis yok" diyorsa kapıyı ana oturum koşar.

### H650 — Branş birleştiricileri: tam birleştirme başka dersleri yeniden yazıyor; ara soru birleştirmesinde onay listesi yok (2026-11-23)

- **Belirti:** `spot_cozucu/birlestir.py k2farmakoloji` (kodsuz) 8 başka dersin çözücü dosyasını değiştirdi. `hoca_ara_soru/kur.py birlestir 2` denetlenmemiş ara soru setlerini (2a53, 2a54, 2a56) dizine aldı.
- **Kök neden:** Spot birleştirici kodsuz çağrıda bütün branşı yeniden üretir (H623 `--kod` seçeneği var ama varsayılan değil). Ara soru birleştiricisi çalışma alanındaki geçerli her `cozucu/<kod>.json`'u alır; spot hattaki `onayli.json` karşılığı yoktur.
- **Çözüm:** Değişen dosyalar `git checkout` ile geri alındı, yalnız `--kod <kod>` ile birleştirildi. Ara sorularda commit yalnız bütün setler denetçiden GEÇER aldıktan sonra yapıldı.
- **Kural:** Spot birleştirici HER ZAMAN `--kod`. Ara soru birleştirmesi sonrası `git status src/data/k<N>hocaara_cozucu/` ile yalnız onaylı kodların girdiği doğrulanır; denetlenmemiş set varken commit yapılmaz. Kalıcı çözüm (2026-11-24): `kur.py birlestir` artık `k<N>hocaara/onayli.json` listesindeki kodları birleştirir (yayındaki 59 setle başlatıldı); TALIMAT 8. adım güncellendi.

### H651 — Alt ajan çözücü kodunu defterden almadı, uydurdu (k2-56: 2s56 ≠ defter 2s19) (2026-11-23)

- **Belirti:** `betik_tamamla.py k2-56` "defter kodu 2s19 → sesli çözücü YOK"; çözücü 2s56 koduyla yayına alınıp seslendirilmişti.
- **Kök neden:** E2b brifi kodu vermedi; yazar dersin numarasından kod türetti. Diğer 7 derste yazar `src/data/dersler/k2.json`'dan doğru kodu aldı.
- **Çözüm:** Çalışma alanı, ders klasörü, `onayli.json`, `numara.json`, `src/data` dosyaları ve dizin kayıtları 2s19'a taşındı, eski ses silindi, yeniden birleştirilip seslendirildi.
- **Kural:** Brif çözücü/önem kodunu AÇIKÇA verir (defterden). Çözücü yayınından önce `betik_tamamla.py <ders>` `cozucu_bag` satırı ✓ olmalı.

### H696 — Betik anahtar/gönderim tuzakları: kısa anahtar 400, anonim Oracle 500, kelime zamanı gönderilmedi (2026-11-26)
- **Belirti:** `kisaltma_sozlugu/terim_sozlugu otomatik k2-61` → 400 (yerel) / 500 (Oracle); `ders_icerik_uret.py k2-61` fazladan `src/data/ders_icerik/k2-61.json` yazdı; `kelime_zaman.py --oracle` sessizce 0 çıktı ama Oracle'da varyant eksik kaldı.
- **Kök neden:** Betikler kısa anahtarı doğrudan URL/dosya adına koyuyor; Oracle `/api/canli-ders` panel anahtarsız isteğe 403 yerine 500 dönüyor (H688 açık işi); `kelime_zaman` yerel dosya güncelse "güncel" deyip `oracle_gonder()`i hiç çağırmıyor.
- **Çözüm:** Tam anahtarla, yerel API üzerinden koşuldu (sesli_cek sonrası); fazladan dosya silindi; `kelime_zaman.oracle_gonder()` doğrudan çağrıldı, `betik_tamamla --denetle` eksik varyant yok.
- **Ek (çıkmış çipi):** `cikmis_konum.py` yalnız `donem3-kurul1` çıkmışlarını tarar → Kurul 2'de hep "soru 0"; elle doğrulanmış çıkmışa p/c `cumle_sinirlari` + embed ile o sayfanın paragrafından bağlanır ve dosyaya `metinHash` (paragraf metinleri sha1) yazılır, yoksa canliDers çipi göstermez.
- **Kural:** Terim/kısaltma/ders_icerik betiklerine TAM anahtar verilir; `--oracle` sonrası kelime zamanı `betik_tamamla --denetle` ile doğrulanır. Açık iş: kelime_zaman güncel olsa da göndermeli.

### H711 — Yeni ders yalnız Oracle'a eklenince yerel betikler dersi bulamıyor; cümle zamanı sırası (2026-11-27, k2-63)
- **Belirti:** `sesli_yayinla` sonrasında `kelime_zaman`, `pdf_isaret`, `terim_sozlugu` ve `kisaltma_sozlugu` yerel 3000'de 404 verdi; Oracle'a anonim istek 500 döndü (H696). Ses bitmeden `canli-ders` "bu dersin sesi henüz yok" dedi. Canlı takip kapısı "cumle_zaman dosyası yok" HATA'sı verdi.
- **Kök neden:** `ders-ekle` yalnız Oracle'a yazıyor, yerel `dersler.json` güncellenmiyor. `cumle_zaman.py` hatta otomatik çağrılmıyor; `kelime_zaman` ve `pdf_isaret`ten önce elle koşulması gerekiyor. `isaret` ve `cumle_zaman` dosyalarını `dagit.sh` taşımıyor (H688).
- **Çözüm:** EMA bittikten sonra `bash deploy/oracle/sesli_cek.sh` (Oracle→yerel) koşuldu. Sonra sırayla `cumle_zaman.py`, `kelime_zaman.py` + `oracle_gonder()`, `pdf_isaret.py`, terim/kısaltma çalıştırıldı; `cumle_zaman` ve `isaret` scp ile Oracle'a kopyalandı.
- **Kural:** Yeni sesli derste sıra şudur: EMA biter → `sesli_cek.sh` → `cumle_zaman` → `kelime_zaman` (+`oracle_gonder`) → `pdf_isaret` → terim/kısaltma → `cumle_zaman` + `isaret` scp → `takip_kapisi --api 3310`.

### H772 — Arşiv (y25-) anahtarında tam hat iskeleti ve ders analizi yanlış ders kimliği/kurulu kullandı (2026-12-06, y25-k3-0x-v2)
- **Belirti:** `anlatim_kapi` "ders_id biçimi: 'y25-k3-03-…-v2'" HATA'sı; `ders_analizi/uret.py` "ders kayıt defterinde yok".
- **Kök neden:** `iskelet._did` deseni `^k\d-\d{2}` idi; `y25-` önekinde eşleşmeyip tam anahtarı kimlik öneki yaptı. `uret.kayit_bul` kurulu `key[1]`'den aldı (y25-k3 → "2") ve arşiv künyesini bu yılın defterinde aradı.
- **Çözüm:** `_did` `(?:y\d\d-)?k…` (arşiv hattı `k3_metin.py` ile aynı: ders_id `k3-03`, V1 ile aynı kimlikler); `uret._arsiv_kayit`: künye `meds_database_<yy>_<yy+1>/kurulN_eslesme.json`'dan, kod `y<N>cNN`.
- **Kural:** Anahtardan kurul/ders kimliği türeten her betik `y\d\d-` arşiv önekini tanır; arşiv künyesi yalnız arşiv eşleme defterinden okunur.

### H777 — Arşiv çizim/ara soru hattı Kurul 3'te üç yerden kırıldı (2026-12-06, y25-k3-0x-v2)
- **Belirti:** `arsiv_yayinla` her resme özgü çizimi "resim kimliği geçersiz (R0)" diye reddetti; `hoca_ara_soru/kur.py` `y25-` anahtarını tanımadı (--kok yok); `sekil_cizim.birlestir` Kurul 3 medspak'ına çizim yazmadan geçti.
- **Kök neden:** (1) sayfa görüntüsü resimleri R0'dan etiketler, doğrulayıcı R1'den sayar; +1 dönüşümü `cizim_uret.py`'de (2026-11-02) vardı, arşiv yolunda yoktu. (2) `kur.py` yalnız `k<N>-` anahtarı için yazılmıştı. (3) `birlestir` medspak yolunu `kurul2` sabitiyle kuruyor.
- **Çözüm:** (1) aynı +1 dönüşümü `arsiv_yayinla.py`'ye; (2) `kur.py` `y\d\d-` anahtarı, otomatik hizalama kökü, `--kok`, arşiv kod ailesi `3y<no>` (canlı `3a<no>` ile çakışmaz); (3) AÇIK — Kurul 3 medspak çizim tablosu `birlestir` SQL'iyle elle dolduruldu, betikteki `kurul2` sabiti düzeltilmeli.
- **Kural:** Bir dönüşüm/eşleme bir yolda düzeltildiğinde aynı veriyi işleyen kardeş yollar (`cizim_uret` ↔ `arsiv_yayinla`) aranır; kurul numarası yoldan sabit yazılmaz, anahtardan türetilir.

### H778 — Taranmış resim kutusu altındaki metni örtünce lazer görsel yerine sözcüğe düştü (2026-12-06, y25-k3-01-v2 s.47)
- **Belirti:** `cizim_kapisi` K1: şekil çapalı iki cümlede lazer görsel yerine sözcükleri gösterdi.
- **Kök neden:** s.47'deki taranmış görselin kutusu altındaki yazılı metni de kapsıyor; işaretçi kutuda ≥8 sözcük görünce onu resim saymıyor ve sözcüğe düşüyor.
- **Çözüm:** iki çapaya `sekil_capa_uygula.py` ile açık `resim: 0` (`el: true`), yalnız o iki işaret `pdf_isaret.sekil_isareti` ile yeniden hesaplandı; takip kapısı 0 HATA.
- **Kural:** K1'de önce resim kutusunun sözcük örtüşmesine bakılır; elle `resim` yalnız gerçek şekil cümlesine ve `el: true` işaretiyle verilir (kapsam şişirme yasağı, kural 17).

### H779 — Kurul 3 dersinde E0 çıkmış adayı Kurul 2 sorularıydı; tam hat anlatım kapısı 65 sayfalık derste 6000 kelime tavanı uyguladı (2026-12-06, k3-01)
- **Belirti:** y25-k3 arşiv turunda `cikmis_aday.json` 40 adayın hepsi Kurul 2 nöropsikiyatri sorusuydu; k3-01'de `anlatim_kapi` 6416 kelimelik metne "kelime > 6000" HATA verdi.
- **Kök neden:** (1) `hazirlik.py --kurul` varsayılanı sabit `2` idi ve `kosucu.py` runbook'u `--kurul` geçirmiyor → benzer-soru araması `committeeId=donem3-kurul2` ile süzüldü. (2) H618 sayfa ölçekli tavanı (`max(6000, sayfa×140)`) yalnız arşiv betiklerinde (`k3_metin`, `arsiv_yayinla`) `MEDS_METIN_MAX_W` ile veriliyordu; tam hat `anlatim_kapi.py` vermiyordu.
- **Çözüm:** `hazirlik.py` kurulu verilmezse anahtardan türetir (`(?:y\d\d-)?k(\d+)-`); `anlatim_kapi.py` ortamda değer yoksa `MD.MAX_W = max(MAX_W, sayfa×140)`. Geriye uyumlu (açık `--kurul`/ortam değeri önceliklidir).
- **Kural:** Kurul numarası hiçbir betikte sabit varsayılan olmaz, anahtardan türetilir; sayfa ölçekli eşik bir yolda uygulanıyorsa kardeş kapılar da aynı tek kaynaktan uygular (betik_tamamla/yayın kapısında metin_denetle koşulurken `MEDS_METIN_MAX_W=9100` verilmeli — 65 sayfa).

### H781 — Kurul 3 ilk yeni derste (k3-02) Kurul 2'ye sabitlenmiş yollar: önem paketi boş, yeni branş klasörü yok, kısaltma 0 (2026-12-06)
- **Belirti:** `ders_icerik_uret.py k3-02` önem listesini 0 getirdi (dogrula "boş" HATA); `birlestir.py k3ic --kod 3i02` `src/data/k3ic_onem/index.json` yok diye çöktü; `kisaltma_sozlugu.py otomatik` STEC/ETEC/HÜS geçen derste "0 kısaltma" dedi; `cikmis_konum.py` "soru 0" diyip çipleri bağlamadı.
- **Kök neden:** (1) `ders_icerik_uret.py` önem dizinini `src/data/k2*_onem` globuyla arıyordu (doğrulayıcı zaten `k[0-9]*`). (2) `birlestir.py --kod` yalnız var olan branşın index.json'ını günceller; yeni branş (k3ic) için iskelet index yazan adım yok. (3) Kısaltma otomatiği yalnız `BILINEN` + `kisaltma_elle/<key>.json` okur; `src/data/kisaltma_sozluk.json`'a eklenen açılımı görmez. (4) `cikmis_konum.py` yalnız `donem3-kurul1` çıkmışlarını tarar (bilinen açık iş).
- **Çözüm:** (1) glob `k[0-9]*_onem` (geriye uyumlu). (2) `k3ic_onem/index.json` ve `k3ic_cozucu/index.json` boş iskeletle elle kuruldu. (3) `data/sesli_anlatim/kisaltma_elle/k3-02-gastroenteritler.json` yazıldı → 30 kısaltma. (4) p/c, v2 cümlelerinin `cikmis` bağından canlı ders cümlelerine elle eşlendi, `metinHash` eklendi; 12 çip yerelde 200.
- **Kural:** Yeni kurulun ilk dersinde `grep -rn "k2\*\|'k2p-\|donem3-kurul1"` ile hat betikleri taranır; yeni branşta birleştirmeden önce iki index iskeleti kurulur; kısaltmalar ders başına `kisaltma_elle`'ye yazılır.

### H782 — Yerel ders-ekle Oracle'sız yapılamıyordu; yerel EMA işi işçiye ulaşmadı; kelime zamanı CPU'ya düştü (2026-12-06, k3-02)
- **Belirti:** `sesli_yayinla.py` her çağrıda Oracle'a scp/ssh yapıyordu (yayın izni olmayan oturumda kullanılamaz); yerel 3000'e eklenen dersin EMA işi beklemede kaldı; `kelime_zaman.py --gpu` "libcublas.so.12 bulunamadı, bu oturum CPU" deyip 12 dk CPU'da çalıştı.
- **Kök neden:** (1) betikte yerel kip yoktu. (2) `meds-ema` işçisi Oracle kuyruğunu (`MEDS_EMA_SUNUCU`) dinler ve tek örnek kilidi tutar; ikinci işçi "başka bir EMA işçisi çalışıyor" diye çıkar. (3) `.venv-hizala` CUDA 12 cuBLAS kitaplığını içermiyor (faster_whisper GPU yolu yüklenemiyor); betik sessizce CPU'ya düşüyor.
- **Çözüm:** (1) `sesli_yayinla.py --yerel` (Oracle kopyası atlanır; varsayılan davranış aynı). (2) H532 yordamı: `meds-ema` durduruldu, `MEDS_EMA_SUNUCU=http://127.0.0.1:3000` ile GPU başlatıcısından tek seferlik işçi koşuldu (EMA cuda'da), iş bitince durdurulup birim yeniden başlatıldı. (3) açık iş: `.venv-hizala`'ya `nvidia-cublas-cu12` eklenmesi ya da `LD_LIBRARY_PATH`; kelime zamanı sonucu doğru (takip 0 HATA), yalnız süre uzun.
- **Kural:** Yayın izni olmayan oturumda ders-ekle `--yerel --api http://127.0.0.1:3000`; yerel EMA işi için işçi yerel sunucuya yönlendirilir ve sonra `meds-ema` geri açılır.

### H791 — `birlestir.py --kod 3i03` paralel dersin (3i04) yarım çözücüsü yüzünden durdu; `baglam.py` uzun anahtarla paketi bulamadı (2026-12-08, k3-03)
- **Belirti:** `birlestir.py k3dahiliye --kod 3i03` "3i04: cozucu_dogrula HATA — birleştirilmez" ile çıktı; `baglam.py --ders k3-03-gis-motilite-bozukluklari` "değerlendirme paketi yok" dedi, `degerlendirme_dogrula.py` uzun anahtarı kabul etmedi.
- **Kök neden:** (1) `--kod` yalnız yazma adımını süzüyordu; doğrulama döngüsü branşın bütün `girdi/` kodlarını geziyor, herhangi birindeki HATA `sys.exit` ile seçili dersi de durduruyordu. (2) `ders_bilgi/` dizini kısa kimlikle (`k3-03`) kurulur; koşucu runbook'u bu iki betiğe uzun anahtarı basıyor.
- **Çözüm:** (1) `--kod` verilince `G` döngüden önce seçili kodlarla süzülür. (2) İki betik kısa kimlikle (`--ders k3-03`, `degerlendirme_dogrula.py k3-03`) koşuldu; runbook düzeltmesi AÇIK.
- **Kural:** Seçici bayrak hem doğrulamayı hem yazmayı süzer; paralel derslerin yarım dosyası başka dersi durdurmaz. `ders_bilgi`/baglam kısa kimlik alır.

### H792 — K3 yeni ders: kelime zamanı GPU'da cuBLAS yok, MODUL_ANAHTARLAR eksik, şekil cümlesi resme gitmiyordu (2026-12-08, k3-04)
- **Belirti:** `kelime_zaman.py --gpu` cuBLAS/imageio_ffmpeg yokluğuyla düştü (H782 açık parça); k3-02 yazımla yazılmış metne rağmen `MODUL_ANAHTARLAR`'da yoktu; k3-04 şekil cümleleri (s9/s12/s27) yazı altyazısına çapalandı, çizim yoktu; denetçi iki şekil cümlesinin görseli yanlış tarif ettiğini buldu.
- **Kök neden:** (1) sistem python'unda ffmpeg yok, `.venv-hizala` NVIDIA kitaplıklarını LD yolunda görmüyor. (2) H469 kuralı yeni kurul dersine uygulanmadı. (3) `pdf_isaret` şekil cümlesini sözcük örtüşmesiyle altyazı satırına bağlıyor; `anlatim_kapi` şekil tarifini denetlemiyor.
- **Çözüm:** `LD_LIBRARY_PATH=<meds-xtts venv>/nvidia/{cublas,cudnn,cuda_runtime,cuda_nvrtc}/lib .venv-hizala/bin/python kelime_zaman.py --gpu`; k3-02 ve k3-04 listeye eklendi; çapaya elle `resim`+`sekil`+`el:true`, `cizim_uret` hazır partiyle 10 kontur/eğri (bulanık lekelerde `boya`), `cizim_kapisi` 0 HATA; iki şekil cümlesi görsele göre yeniden yazıldı.
- **Kural:** Yeni K3+ dersinde `MODUL_ANAHTARLAR` ve kelime zamanı GPU LD yolu ilk adımda; şekil anlatan her cümle görsele bakılarak yazılır ve resim çapası+çizim alır. `ders_bilgi`/`baglam` kısa ders kimliği (`k3-04`) ile koşulur.


### H794 — K3 farmakoloji tam hattı (k3-05/06/31): ölçümle görülen tekrar eden hata ve ek turlar (2026-12-09)
- **Belirti:** 3 derste toplam ~4,5 M token, 1.612 ilk-koşu kapı hatası. En pahalı aşamalar örnek soru (~225k/ders, ilk koşu 174–307 HATA) ve çözücü (~230k, 51–215 HATA). Ek turlar: anlatım metinsiz şekil/tablo sayfalarını atladı (k3-06 s14–15, k3-31 s15–17; +~90k/ders); anlatım çıkmışı görmediği için H66 sesli uyarısı sonradan eklendi (ses + zaman 2. kez); `cikmis_konum.py` "soru 0 — atlandı"; bir çözücü ajanı örnek soruları önem listesine ekleyip onem kapısını kırdı (+19k); `birlestir.py --kod` yeni branşta index.json yokken çöktü; `sesli_yayinla --yerel` 3310'a gitti; `kelime_zaman --gpu` sessizce CPU'ya düştü (ders başı 10–21 dk).
- **Kök neden:** (1) `baglam.py` anlatım iş dosyasına yalnız `hoca` dilimini veriyordu: çıkmış ve görsel atomlar yoktu. (2) `sik_aciklama.cumleler` "S. aureus/E. coli" tür kısaltmasını cümle sonu sayıyordu → 2–3 cümle kuralı yapay olarak aşılıyordu. (3) `cikmis_konum.py` yalnız Kurul 1 örnek sorularını okuyordu; Kurul 2+ doğrulanmış listesi (değerlendirmenin yazdığı `q`) yok sayılıyordu; gömme benzerliği sınamada 6 çıkmıştan 2'sini yanlış paragrafa koydu. (4) Runbook'ta (`kosucu.py`) çözücünün iki dosyalı düzeni (H623), yerel ders ekleme api'si, EMA yerel GPU yordamı, çizim parti akışı yazılı değildi. (5) Değerlendirmede H648 (paket başlığı ↔ ilk madde) her derste 7–16 hata verdi.
- **Çözüm:** `baglam.py` anlatım dilimleri `hoca + cikmis + gorsel` (yeni `gorsel_dilimi`: görsel atomlar sayfa sayfa + H66 uyarı talimatı); `sik_aciklama.py` `_TUR_ADI` (tek büyük harf + nokta + küçük harfli tür adı cümle sonu değil; eşik aynı); `cikmis_konum.py` p/c'yi önce anlatım cümlesinin `cikmis` bağından alır, Kurul 2+'da mevcut `q` listesini yeniden konumlar, diğer alanları korur; `birlestir.py` index.json yoksa tam yazıma düşer; `kosucu.py` ders_ekle/ema_ses/zaman/çapa-çizim/örnek soru-çözücü satırları + ölçüm talimatı; yeni `scripts/hat/tam_hat/olcum.py` (aşama başına süre/token/hata/tur defteri `meds_temp/hat_olcum/asamalar.jsonl`).
- **Kural:** Her aşama `olcum.py basla/bitir` ile ölçülür; analiz `olcum.py rapor`. Anlatım görsel sayfayı atlamaz ve çıkmış uyarısını ilk yazımda koyar (ses ikinci kez üretilmez). Çözücü örnek soruları `cozucu_ders/`'e, önem listesine değil. Şık açıklaması ilk yazımda ≥20 kelime, geçiştirme kalıbı yok — en büyük token kalemi bu kapının onarım turlarıdır.

### H795 — Farmakoloji klinik modu: yazara mekanik iş verilince kapı hatası ve onarım turu (2026-12-09)
- **Belirti:** Klinik mod ilk koşuda (k3-05/06/31) kapı 20/26/34 HATA: genel "Bu bilgi çıkmış sınavda sorulmuştur." ve "Geçmiş yıllarda bu konudan şöyle bir soru soruldu." kalıpları birebir yinelendi; tablo satırlarında aynı kısa hüküm ("Bazen aminoglikozit de eklenir.") tekrarlandı; 12 doğrulanmış çıkmış işaretlenmedi; bir yazar `## B:` yazdı, başlık okunan metne karıştı; "Bu sayfadaki tablo…" adsız açılış.
- **Kök neden:** (1) Okunuş, kimlik, çapa ve çıkmış uyarısı gibi mekanik işler yazar modele bırakılınca her derste tekrar tekrar kapıdan kalıyordu (eski hattın en büyük onarım kalemi). (2) `hazirla` doğrulanmış çıkmışı bankada `status=verified` olmasına bağlıyordu; banka dışı/başka statülü kimlikler yazara hiç gitmedi. (3) Biçim ayrıştırıcı başlık düzeyine katıydı.
- **Çözüm:** `scripts/hat/klinik_mod/klinik.py birlestir` mekaniği betikle yapar: okunuş (rakam, yüzde, Yunan harfi, parantez), slayt çapası (satır örtüşmesi ≥%50, yoksa null), kimlik; genel çıkmış uyarısı V1'in denetimden geçmiş özgün uyarısıyla değişir, işaretlenmemiş doğrulanmış çıkmışın V1 uyarısı aynı sayfaya eklenir; yinelenen kısa hüküm önceki cümleyle birleşir; geçmiş soru giriş kalıbı çeşitlenir; `#+ B:/S:` toleransı. `hazirla` doğrulanmışları statüden bağımsız alır. Sonuç: kalan 4 cümle elle, 0 HATA.
- **Kural:** Klinik modda (docs/KLINIK_MOD.md) yazar yalnız içerik yazar; okunuş/çapa/kimlik/H66 uyarısı betiğin işidir. Paragraf "Bu sayfadaki tablo…" ile açılmaz, tablonun adıyla açılır. Mekanik kapı hatası çıkarsa yazar değil `birlestir` düzeltilir.

### H796 — Klinik modda 450–560 kelimelik paragraf klibi GPU belleğini aştı, NVIDIA sürücüsü çöktü (2026-12-09)
- **Belirti:** `klinik_mod/ses.sh` k3-05 (58 dk) ve k3-06 (51 dk) seslerini üretti; k3-31'de (95 dk) `CUDA error: unspecified launch failure`, çekirdekte `NVRM … Out of memory [NV_ERR_NO_MEMORY]` (04:39) ve ardından `rpcSendMessage failed` (04:49); `nvidia-smi` "No devices were found". Sistem belleği 14 GB'ın 13 GB'ı.
- **Kök neden:** EMA klip birimi paragraftır. Klinik mod tablo sayfalarını tek paragrafta satır satır anlatınca paragraf 456–562 kelimeye çıktı (eski hatta en çok ~200); tek kodlamalık dev klip GPU ve sabitlenmiş ana bellekte yer bulamadı, sürücü kurtarılamaz duruma düştü.
- **Çözüm:** `klinik.py birlestir` `_paragraf_bol`: 150 kelimeyi aşan paragraf cümle sınırından ardışık paragraflara bölünür (aynı sayfa/tür). k3-31: 92 → 115 paragraf, en uzun 150 kelime. GPU yalnız makine yeniden başlatılınca geri gelir; kural 10 gereği EMA CPU'ya düşürülmedi, k3-31 sesi GPU dönünce `ses.sh` ile üretilir. Kelime zamanı GPU yokken CPU'da koşar (yavaş, izinli).
- **Kural:** Sesli derste paragraf ≤150 kelime (klinik modda betik zorlar). Uzun dersin sesi tek koşuda üretilecekse önce `free -h` ve `nvidia-smi`; bellek doluysa ses başlatılmaz.


### H798 — Klinik mod dahiliye: kuyruk parçası, madde imi, uzun çıkmış uyarısı, kayıp çıkmış kimliği (2026-12-09)
- **Belirti:** k3-02/k3-04'te son parça yalnız kaynakça sayfasıydı; yazar "atla" dedi, son tekrar ve vaka çıkmadı. k3-09'da 17 "ses metninde işaretleme" HATA'sı. k3-03'te 25 kelimelik çıkmış uyarısı kapıdan geçmedi. k3-02/k3-04'te doğrulanmış çıkmış "işaretlenmedi".
- **Kök neden:** (1) `hazirla` parça bölmesi kelime sınırıyla kuyrukta <150 kelimelik artık parça bırakıyordu. (2) Yazar `- ` madde imi kullandı, `_cumleler` bunu ses metnine taşıdı. (3) V1 uyarısı ("Bu bilgi çıkmış sınavda sorulmuştur: …") bölünse de genel önek `_yineleme_coz` ile önceki cümleye yapıştı ve yine uzadı. (4) `_yineleme_coz` birebir yinelenen uyarıyı düşürürken `cikmis` kimliğini atıyordu. Ayrıca `Stx1` "Stxbir", `A/E` simge sayıldı.
- **Çözüm:** <150 kelimelik son parça öncekine katılır; `_cumleler` madde imi/numara/`**` temizler; uzun V1 uyarısında genel önek atılır, yalnız içerik cümlesi kalır (rozet çıkmışı gösterir); düşen yinelenen cümlenin `cikmis` kimlikleri öncekine taşınır; `normalle` harf+rakam arasına boşluk koyar, `x/y` → "x y". Yeni derste son tekrar bölümü yoksa ayrıca yazdırılır.
- **Önleme:** Parça dosyasına sonradan ekleme yaparken önce satır sonu koy (`printf '\n' >>`). Kapı çıktısı (`kapi2.txt`) denetçi düzeltmesinden sonra eskir: her zaman `birlestir` → `kapi` yeniden koş, eski dosyaya bakıp yayınlama.

### H799 — EMA 128 kbps'e geçti, sunucu klipli tam sesi 64 kbps varsayıp reddetti (2026-12-09)
- **Belirti:** k3-05/k3-31 klinik ses işi `422 Eşleşme denetimi geçmedi: zamanlama sonu 3473.1 sn ≠ ses 6946.2 sn`; süre tam iki kat, ses yayına alınmadı.
- **Kök neden:** `ema_isci.py` KBPS 64 → 128 yapıldı (e179de54), ama `sesliAnlatim.ts::klipKaydet` süreyi sabit `mp3Sure(mp3, 64)` (bayt·8/64000) ile ölçüyordu; iki kat bit hızı iki kat süre okundu. Kodlama hızı iki yerde ayrı sabitti.
- **Çözüm:** İşçi `x-tam-meta`ya `kbps` yazar; sunucu bu değeri (32/48/64/96/128 izinli, yoksa 64) kullanır.
- **Kural:** MP3 bit hızı tek yerde (işçi) belirlenir ve meta ile sunucuya taşınır; bit hızını değiştiren her iş sunucunun süre ölçümünü de sınar (bir klipli dersi uçtan uca yükleyerek).

### H800 — 128 kbps yeniden kodlama sonrası Kurul 3 metin takibi gecikti (2026-12-09)
- **Belirti:** Kurul 3 sesli derslerde metin takibi sesin gerisinde kalıyor; canlı `/api/canli-ders/<key>` tüm k3 varyantlarında `kelimeZaman: null`.
- **Kök neden:** `yuksek_yeniden_kodla.py` (H797) tam sesi 128 kbps ile yeniden yazdı, ama `kelime_zaman/<key>.json` (ve kısmen `cumle_zaman`) eski 64 kbps dosyanın `bayt`ıyla kaldı. `canliDers.ts` zamanları yalnız `stat.size === bayt` ise sunar; tutmayınca kelime zamanı düştü, istemci cümle/paragraf orantısına geçti → takip gecikti. Yeniden kodlama yaparken zaman dosyaları yenilenmedi ve T6 (`takip_kapisi --api`) koşulmadı.
- **Çözüm:** Tüm `ses/k3-*` varyantları için `cumle_zaman.py` + `kelime_zaman.py --gpu` yeniden koşuldu, takip kapısı 0 HATA, zaman dosyaları Oracle'a aktarıldı, canlıda `kelimeZaman` doğrulandı.
- **Kural:** Ses dosyasının baytını değiştiren her iş (yeniden kodlama, kırpma, birleştirme) aynı koşuda `cumle_zaman` + `kelime_zaman` + `takip_kapisi --api` çalıştırır; canlıda `kelimeZaman` boş olan ders "tamam" sayılmaz.

### H802 — Klinik derste çıkmış soru okunuyordu: "geçmiş yıllarda şöyle bir soru… soruda… bankada… doğru cevap" (2026-12-09, kullanıcı bildirdi)
- **Belirti:** Klinik sesli derste "Geçmiş yıllarda … bir soru soruldu. Soruda yanlış şık dışında … Aynı bankada …" gibi öğretmen/doktor diline benzemeyen, soru kökü ve şık okuyan anlatım.
- **Kök neden:** `KLINIK_MOD.md` §5 yazara çıkmışı "kök kısaca → doğru cevap → neden → tuzak" sırasıyla, yani okutarak anlatmasını söylüyordu; `klinik.py` `GECMIS_CESIT` "şöyle bir soru soruldu" giriş kalıplarını ekliyordu; parça girdisi "bankadan" başlığıyla geliyor, yazar bu iç terimi metne taşıdı. Kapı üslubu denetlemiyordu.
- **Çözüm:** §5 yeniden yazıldı (neyi yokladı → ne bilmek gerek → neden → karıştırılan; kök/şık okunmaz); `GECMIS_CESIT` öğretmen cümleleri; kapı `[cikmis_uslup]` (banka/şık/soruda/doğru cevap/soru kökü/şöyle bir soru) HATA. 11 klinik dersin çıkmış paragrafları yeniden yazıldı, ses yenilendi.
- **Kural:** Çıkmış soru derste öğretilir, okunmaz; iç iş terimi ("banka", "aday", "çıkmış id") ses metnine girmez.

### H804 — Çözücü sesi KeyError 'ıi' ile çöktü (2026-12-10)
- **Belirti:** `spot_cozucu/ses.py --brans k3dahiliye 3i07 3i09` ilk klipte `KeyError: 'ıi'` ile durdu; k3-11/k3-15 çözücüsü sessiz kaldı (`birlestir` "EMA klibi eksik").
- **Kök neden:** `ses_metin.kisa_kisaltma` harf dizisini `re.IGNORECASE` ile arıyor; Python bu kipte ı/I/i/İ'yi eş sayar, "ıı" deseni "ıi" gibi sözlükte olmayan diziyle eşleşir, `_KISA[...]` doğrudan dizinlendiği için anahtar yok hatası.
- **Çözüm:** Eşleşmedeki her parça `_KISA.get` ile aranır; biri yoksa eşleşme olduğu gibi bırakılır.
- **Kural:** IGNORECASE düzenli ifadeden gelen eşleşmeyi sözlükte ararken `get` + geri dönüş kullan; Türkçe ı/i büyük-küçük eşdeğerliği desen dışı diziler üretir.

### H806 — Alt ajan başına ~64k token sabit bağlam ve uzun turlu ajanlar harcamanın çoğunu yiyordu (2026-12-10)
- **Belirti:** 8–9 Aralık'ta 143 alt ajan ≈78M ağırlıklı token (yazım×1,25 + okuma×0,1 + çıktı×5). Klinik parça yazarı 4 turda 0,16M; bütün dersi tek ajana veren brif 92 turda 3,7M; değerlendirme 43 turda 1,3M.
- **Kök neden:** (1) Genel amaçlı alt ajan hiçbir dosya okumadan ~64k token taşır (bütün araç/MCP tanımları, skill listesi, proje talimatları); toplamın %34'ü, klinik yazarda %64'ü. (2) Ajan kapıyı kendi koşup onardıkça bağlam büyür ve her turda yeniden okunur. (3) Tur tavanı ve ajan türü kuralı yoktu.
- **Çözüm:** `.claude/agents/icerik-yazar.md` (Read/Write/Edit, tavan 12 tur) ve `icerik-denetci.md` (Read/Grep/Write, tavan 20); oturum kökünde `.claude/agents` bağlantısı. Aynı araç kısıtlı ajanla dolaylı ölçüm: açılış bağlamı 64k → 25k. `kosucu.py` runbook satırı, `TAM_HAT_HIZLI_AKIS.md` §0.0d, `KLINIK_MOD.md` §5/§8.
- **Kural:** İçerik yazımı/onarımı/denetimi yalnız ince ajan türleriyle. Ajan yazar, kapıyı ana oturum koşar; kalan hata `onarim_paketi.py` ile yeni kısa ajana gider. Bir dersin birden çok aşaması tek ajana verilmez. Yeni ajan türü oturum açılışında yüklenir (oturum içinde eklenen tür o oturumda çağrılamaz).

### H807 — Tam hatta mekanik kapı hataları yazar ajana onartılıyordu (2026-12-10)
- **Belirti:** 8–9 Aralık dökümlerinde değerlendirme aşamasında "kısaltma sözlükte yok" 67, "başlık ilk maddeyle örtüşmüyor (H648)" 39 hata satırı; çözücü/ara soruda 164 soruda "ipucu cevabı sızdırıyor". Her biri yazar ajanda ek tur (değerlendirme ortalama 43 tur, 1,3M ağırlık).
- **Kök neden:** (1) Kısaltma denetimi yalnız PDF + sözlüğe bakar ama paket yazıldıktan sonra koşuyordu; eksik kısaltma yazar gittikten sonra çıkıyordu. (2) H648'in bilinen çözümü (örtüşen maddeyi başa al) elle yapılıyordu. (3) Sızıntı denetimi, soru kökünde zaten yazan sözcüğü de sızıntı sayıyordu (ölçüm: 163 sorunun 14'ü tümüyle, 17'si kısmen böyle; kalanı gerçek).
- **Çözüm:** `degerlendirme_dogrula.py --kisaltma-on` (paketsiz ön tarama, E1'den önce ana oturum), `--duzelt` (başlıkla ≥2 ortak köklü ilk maddeyi başa alır, paketi yazar, her taşımayı basar; madde kümesi değişmez); `spot_cozucu/cozucu_dogrula.py` + `cozucu_ders_dogrula.py` kökte geçen sözcüğü sızıntı saymaz. `kosucu.py` değerlendirme satırı.
- **Sınama:** 4 derste eski/yeni kapı çıktısı birebir aynı; bozulmuş k3-05 kopyasında 21 H648 → `--duzelt` → 0; K3 çözücü dosyalarında eski/yeni 0 HATA.
- **Kural:** Yalnız PDF/sözlük gibi yazardan bağımsız girdiye bakan denetim yazımdan ÖNCE koşar. Çözümü belirli (deterministik) kapı hatası yazara değil kapının `--duzelt` kipine verilir. `--duzelt` şüpheli maddeyi tanımaz: bastığı taşımaları ana oturum `slayt_supheli.md` ile karşılaştırır.

### H810 — Sesli çözücü yazarı örnek sorudaki açıklamaları yeniden yazıyordu (2026-12-10)
- **Belirti:** Çözücü aşaması ders başına ~1,1M ağırlıklı token, ilk koşuda 51–215 kapı hatası; örnek soru aşamasıyla aynı büyüklükte. K3'te 607 `cozucu_ders` sorusunun %43'ünde şık açıklaması örnek soruyla birebir aynı, kalanında yeniden yazılmış.
- **Kök neden:** `cozucu_ders` kaydının kökü, şıkları, doğru harfi, zorluğu, sayfası, şık açıklaması ve çözümü örnek soru dosyasında zaten var; okunuş mekanik. Ama iki kapının metin kuralları farklıydı (çözücü: doğru şıkta "doğru" sözcüğü, çözüm 10–44 kelime, "şık/çeldirici/kaynak" yasağı, parantez), örnek soru kapısı bunları denetlemiyordu; metin örnek soruda geçip çözücüde kalıyor, yazar baştan yazıyordu.
- **Çözüm:** `spot_cozucu/cozucu_turet.py` kaydı örnek sorudan kurar (okunuş `ses_metin` uzun yol + işaret temizliği; `ipucu`/`kontrol` = `<DOLDUR>`; yeniden koşuda elle doldurulan korunur). `ornek_soru_kapi.py --cozucu <brans>:<kod>` çözücü kapısının metin/okunuş denetimini örnek soru aşamasına taşır. `kosucu.py` ve `TALIMAT_COZUCU.md` güncellendi.
- **Sınama:** k3-05/k3-06 yayındaki örnek sorulardan türetilen dosyada kapı hatası 292 → 47 ve 225 → 116 (yalnız okunuş dönüşümüyle); kalanlar örnek soru metninden (k3-06'da 60'ı "doğru" sözcüğü) — yeni derste `--cozucu` bunları örnek soru yazarına gösterir. Doldurulmamış ipucu kapıda HATA.
- **Kural:** Aynı metin iki aşamada yazılmaz: sonraki aşamanın metin kuralı, metnin ilk yazıldığı aşamanın kapısında denetlenir; taşıma betikle yapılır. `cozucu/<kod>.json` (önem örnekleri + çıkmış) henüz türetilmiyor.

### H812 — Soru yazımı toplu yapılıyor, aynı hata yüzlerce kez yazılıyordu; kural değişince bütün dersler yenileniyordu (2026-12-10)
- **Belirti:** k3-05/06/31 ilk kapı koşusunda 1.722 hata; çoğu aynı üç türün tekrarı ("doğru" sözcüğü yok, şık açıklaması kısa, çözüm kısa). H802'de üslup kuralı 11 klinik ders yazıldıktan sonra değişti, hepsinin metni ve sesi yenilendi.
- **Kök neden:** Yazar bütün soruları tek seferde yazıp kapıyı sonda görüyordu; hata türü ilk 5 soruda belliyken 60–90 soruya yayılıyordu. Yeni kural tek derste dinlenip onaylanmadan toplu üretime geçiliyordu.
- **Çözüm:** `ornek_soru_kapi.py --pilot` (yalnız sorusu yazılmış kazanımlar; dağılım, dizin, iskelet denetimi atlanır; `--cozucu` ile taslak dosyadan türetip çözücü kapısını da koşar — `cozucu_turet.py --ornek`). Koşucu örnek soru aşamasında pilotu zorunlu yazar. k3-06 sınaması: 7 soruluk pilot 7 hata, tam derste aynı türden 121.
- **Kural:** Soru yazan aşamada önce 5 soru + pilot kapı, hata türleri kalan yazımın brifine. Yeni kural/yeni ders türü önce TEK derste üretilir, kullanıcı onaylar, sonra toplu üretim.

### H814 — Yönetici oturum 11 dersi tek oturumda yürütüyordu; önem çözücüsü boş başlıyordu; "doğru" sözcüğü yazara onartılıyordu (2026-12-10)
- **Belirti:** 8–9 Aralık'ta 125 ajanı yöneten oturum 22,7M ağırlıklı token harcadı (797 tur, açılış 99k, ortalama bağlam 222k). k3-06 türetilmiş çözücüde 60 hata yalnız doğru şıkta "doğru" sözcüğü yokluğundandı. `cozucu/<kod>.json` her alanıyla elle yazılıyordu.
- **Kök neden:** Yönetici maliyeti bağlam × tur; masaüstü oturumu bağlayıcı ve skill listesiyle açılıyor, dersler arasında bağlam sıfırlanmıyordu. Kapının mekanik şartı (sözcük varlığı) ve kopyalanabilir alanlar (kök, şık, okunuş) yazar işi sayılıyordu.
- **Çözüm:** `scripts/hat/tam_hat/yalin_oturum.sh` (açılış ölçümü: masaüstü 99k, düz CLI 70k, yalın 36k); her ders yeni oturum. `cozucu_turet.py --onem` iskeleti (26 soruluk 3f02'de yayındakiyle 130 alanın 101'i birebir; yazar dosyası işlenince kapıda yalnız 6 okunuş hatası). Doğru şıka "Doğru cevap budur:" ön ifadesi betikten (k3-06: 121 → 61 hata). `anlatim_kapi.py --pilot`. Örnek soru şemasına çözücü sınırları.
- **Kural:** Her ders yeni yalın oturumda yönetilir. Kopyalanabilir ya da sözcük ekiyle sağlanan kapı şartı betiğe yazılır. Ölçülüp işe yaramayan kapı eklenmez: ara soruda sözcük tabanlı ileri sızıntı sezgisi 738 soruda gerçek sızıntı bulmadı (2 yanlış alarm), eklenmedi; beyan edilen dayanak sayfası denetimi `kur.py`'de zaten var.


### H824 — Klinik derste aynı çıkmış birden çok kez ard arda anlatılıyordu (2026-12-13, kullanıcı bildirdi)
- **Belirti:** Klinik sesli derste aynı çıkmış soru (ör. k3-01 kolera klinik tablosu) iki ayrı çıkmış paragrafında, farklı sözlerle yeniden anlatılıyor.
- **Kök neden:** `klinik.py::_ilgili_cikmis` bankadaki her kaydı ayrı soru sayıyordu; aynı soru bankada farklı kimlik/yıl/biçimde (birleştirme defterinde ya da hiç birleştirilmemiş kopya) duruyor. Kopyalar farklı parçalara düşünce her yazar kendi kopyasını anlattı. Çıkmış paragrafı hangi banka sorusunu anlattığını taşımadığından kapı neyin anlatıldığını/anlatılmadığını sayamıyordu; metin benzerliği (Jaccard 0,17) farklı sözlü tekrarı yakalamaz.
- **Çözüm:** `_cikmis_kumele` (birlestirmeler.json + kök+şık Jaccard ≥0,8 ya da ≥0,55 ve aynı doğru cevap) kopyaları tek temsilciye indirir; girdi "AYNI SORU n farklı yılda / bankada kopyası var — TEK KEZ anlat" der; plan `cikmis_kumeleri` + `cikmis_kume`. Yazar başlığa kimlik yazar (`## S: <s> cikmis id1,id2`, KLINIK_YAZAR.md). Kapı: `[cikmis_kimlik]` (kimliksiz/yabancı kimlik), `[cikmis_tekrar]` (bir küme >1 paragraf; paragraflar arası Jaccard ≥0,6) HATA, `[cikmis_kapsam]` anlatılmayan küme UYARI. Doğrulanmış kimlik zorunluluğu kümeyle sayılır.
- **İkinci kat (k3-01 yeniden üretiminde denetçi buldu):** farklı banka soruları aynı bilgiyi yoklayabilir (ishal süresi s10 ve s57'de, iki ayrı soru). Kapı: çıkmış paragrafları arası cümle Jaccard ≥0,75 (betiğin eklediği "bu bilgi … sorulmuştur" kuyruğu atılarak) `[cikmis_tekrar]` HATA; düzeltme sonrakinde kısa gönderme, doğrulanmış kimlik korunur.
- **Önleme:** Çıkmış seçen her betik banka kaydını değil kümeyi sayar; anlatım ↔ kaynak bağı metin benzerliğiyle değil kimlikle kurulur. Eski 11 klinik ders yeniden hazırlanmadıkça yeni kapılar onlara uygulanmaz (plan'da `cikmis_kumeleri` yok).

### H826 — Luna klinik taslağında kimliksiz çıkmış paragrafı ve geçersiz ders kimliği kapıda kaldı (2026-12-13)
- **Belirti:** İlk klinik kapı koşusunda `ders_id biçimi`, kimliksiz çıkmış paragrafı, çıkmışı okuyan anlatım ve ders içi tekrar hataları verdi.
- **Kök neden:** İzole Luna kopyasının çalışma klasörü adı (`k3-01-ag-luna`) klinik metin şemasının beklediği `k3-NN` kimliğiyle aynı kabul edildi. Ayrıca yazar, girdide kimliği verilmemiş konu özetlerini de `cikmis` başlığına koydu; bu başlık zorunlu banka kimliği istedi. Bir çıkmış giriş cümlesi öğretici bilgi yerine sınavı tarif etti; iki bölüm aynı toksin mekanizmasını yineledi. Bağımsız denetimde sayfa 5'in “nörotoksin / emetik” birleşik başlığı S. aureus enterotoksininin yanlış sınıflanmasına; başka bir paragrafta “sınav bilgisi doğrulanmış değildir” ibaresi ise iç doğrulama durumunun öğrenci anlatımına sızmasına yol açtı.
- **Çözüm:** Luna içeriği ayrı `k3-01-ag-luna/` klasöründe tutuldu; klinik JSON iç kimlikleri kanonik `k3-01` biçimine getirildi, sürüm etiketi ayrı `anahtar` alanında bırakıldı. Kimliği olmayan çıkmış paragrafları normal sayfa anlatımına çevrildi veya tekrar olduğu için çıkarıldı; sınavı tarif eden cümle klinik bilgiyle değiştirildi; iç doğrulama ibaresi kaldırıldı; yinelenen mekanizma cümlesi silindi. K5 bulgusu üzerine S. aureus enterotoksini önceden oluşan, kusma baskın emetik toksin olarak ayrıştırıldı; nörotoksin yalnız C. botulinum için bırakıldı. Klinik kapı son düzeltmeler sonrasında 0 HATA verdi.
- **Önleme:** Deneme/ajan kopyası klasör etiketi `ders_id` alanına taşınmaz; iç cümle kimlikleri kanonik ders anahtarını kullanır, varyant etiketi ayrı kalır. Yalnız girdide kimliği bulunan gerçek banka sorusu `cikmis` başlığı alır; diğer kaynak bilgileri normal sayfa paragrafında anlatılır. İç doğrulama/kanıt statüsü öğrenci metnine yazılmaz. Bir tablonun birleşik başlığındaki seçenekler her hücreye ayrı ayrı yüklenmez; kategori ve etken ilişkisi tıbbi anlamıyla kontrol edilir, belirsizlik bağımsız K5 denetimine bırakılır. Klinik kapı ve K5 bulguları kapanmadan sürüm tamamlanmış sayılmaz.

### H827 — Dış ajan (Luna) klinik sürümü yarım girdiyle yazıldı; etiketli kopya hattın dışında kalıyordu (2026-12-14)
- **Belirti:** Luna'nın k3-01 taslağı Klinik sürümden %35 kısa, daha az vakalı ve daha zor okunur çıktı; kimlik elle düzeltildi, token ölçümü 0 göründü, iç doğrulama notu öğrenci metnine sızdı.
- **Kök neden:** `klinik.py` etiketli sürümü tanımıyordu. Ders klasörü `k3-01-ag-luna` diye kopyalanınca `ders_bilgi/<k>` araması boş döndü: girdiye 176 görsel atom satırı ve 13 çıkmış tuzağı girmedi (8.731 kelime; taban 16.880), parça sayısı 14 yerine 8 oldu. `ders_id` klasör adını aldı, `yayinla` Claude'un `-klinik` anahtarına yazacaktı. Kapıda iç süreç dili denetimi yoktu; uyarılar yalnız konsoldaydı. `olcum.py` ölçülmeyen tokenı 0 yazıyordu. Ajanın okuyacağı belge 6.700 kelimelik tam hat talimatıydı ve askıdaki Öğren adımlarını istiyordu.
- **Çözüm:** `klinik.py` `<k>-ag-<etiket>` anahtarını çözer (`taban/etiket/kaynak`): kaynak, atom, çıkmış ve kimlik tabandan, çıktı ayrı klasöre, yayın anahtarı `<k>-ag-<etiket>` (`sesli_yayinla.py --ajan`). `yayinla` ön koşulu: kapı 0 HATA + `denetim_<etiket>.json` GEÇER + `ajan.json`. Kapı: `[ic_not]` HATA; kalıp açılış ve ajan sürümünde Ateşman < 70 UYARI; uyarılar `kapi_rapor.json`'da. `klinik.py istem` talimat + girdiyi tek dosyada verir. `olcum.py` `--model`, tokensiz kayıt "bilinmiyor". Tek sayfa `docs/DIS_AJAN_SESLI_DERS.md`; `KLINIK_YAZAR.md` tüm modellere ortak.
- **Önleme:** Ajan sürümü için klasör kopyalanmaz, kimlik elle yazılmaz; yeni sürüm türü önce betikte tanımlanır. İki model kıyaslanmadan önce girdilerinin eşit olduğu (`parca_*.girdi.md` kelime/atom sayısı) doğrulanır. Ölçülmeyen değer 0 yazılmaz.

### H829 — Alternatif PDF önce betik şablonu olarak yazıldı; kullanıcı "PDF'i Codex üretecek" dedi (2026-12-14)
- **Belirti:** "Codex/ChatGPT sesli dersten sonra alternatif modern PDF oluşturacak" isteği, ajanın kısa bir tasarım dosyası yazdığı ve PDF'i betiğin sabit şablonla çizdiği bir hat olarak kuruldu; kullanıcı "çok yanlış anladın" diye durdurdu. Aynı sınamada iki kod hatası çıktı: ölçüm verisi sayfayı genişletip baskıyı %67'ye küçülttü (kutular metinle tutmadı), tarayıcı ölçümü `async` bekleyişte boş döndü.
- **Kök neden:** "Token az olsun, hata olmasın" hedefi "ajan az yazsın, betik çizsin" diye yorumlandı; isteğin öznesi (PDF'i ÜRETEN ajan, kendi özgün çizimleriyle) göz ardı edildi. Üretimin kimde olduğu sorulmadan/istekle karşılaştırılmadan 500 satır şablon kodu yazıldı.
- **Çözüm:** `scripts/hat/klinik_mod/alt_pdf.py` yalnız girdi (`hazirla|istem`), isteğe bağlı baskı aracı (`bas`), denetim kapısı (`kapi`: metin katmanı, kaynak, eksiksizlik, takip, çıkmış, üslup + `onizleme.png`, `metin.md`) ve metin takibi (`isaret`: `pdf_isaret.py` eşleyicisiyle, ajan koordinat/harita yazmaz) yapar. Sunucu `pdfAlt` + `/api/canli-ders/<key>/alt-pdf`, oynatıcı "Orijinal / Modern" düğmesi. Kurallar `docs/ALT_PDF.md`, ajan kopyası `ALT_PDF_YAZAR.md`, karakter `data/alt_pdf_referans/KARAKTER.md`; AGENTS 33 tüm derslere genişledi.
- **Önleme:** "X oluşturacak" cümlesinde üretim öznenindir: betik yalnız ajanın yapamayacağını (ölçüm, kapı, eşleme, yayın) üstlenir, yaratıcı çıktının yerine şablon konmaz. Yeni ürün türünde koddan önce "kim üretir / betik neyi denetler" kullanıcıya yazılır. Başsız tarayıcı ölçümü görünür düğüme yazılmaz. Takip eşikleri ilk gerçek derste ayarlanır.

### H832 — Klinik kapı hatası cümle kimliğiyle ve ilk 8 kayıtla veriliyordu; onarım ajanı satırı arıyordu (2026-12-14)
- **Belirti:** Klinik derste kapı 20–34 HATA'yı 3 turda kapatıyordu (ölçüm defteri `klinik_K3_kapi` tur 3). Onarım ajanı `k3-05-c0396` gibi kimliği yazar dosyasında bulmak için parçaları ve `konusma_metni.md`'yi (60–100 KB) yeniden okuyordu.
- **Kök neden:** Kapı birleşik dersin (`konusma_v2.json`) kimliğiyle konuşur, yazar ise `parca_NN.md` satırı düzenler; ikisi arasında eşleme tutulmuyordu. Konsol her hata türünde yalnız ilk 8 kimliği bastığı için kalanlar sonraki turda ortaya çıkıyordu.
- **Çözüm:** `klinik.py birlestir` cümle → (parça, satır) eşlemesini `konusma_kaynak.json`'a yazar; `kapi` HATA varken `klinik/onarim.md` üretir (dosya, satır no, ham satır, hatalı cümle, etiket başına yapılacak iş; TÜM kimlikler; kimliksiz anlatım kapısı iletileri metinden eşlenir), 0 HATA'da siler. Geçici `k3-05-ag-sinama` kopyasında eklenen 2 hata + mevcut 2 üslup hatası doğru satıra bağlandı (2,5 KB brif), düzeltme sonrası 0 HATA ve dosya silindi.
- **Önleme:** Kapı çıktısı düzeltecek olanın düzenlediği dosyanın diliyle (yol + satır) verilir; kısaltılmış liste onarım girdisi olamaz. Onarım ajanına parça ya da birleşik metin okutulmaz.

### H838 — Klinik hat: Codex/Claude dersi denetimsiz yayımlanabiliyordu, kapsam sayfa düzeyindeydi, kurallar yazarı kısıtlıyordu (2026-12-14)
- **Belirti:** 12 klinik dersin hiçbirinde `denetim.json` yoktu; `yayinla` kapıyı ve denetimi yalnız dış ajan sürümünde arıyordu. `[kapsam]` sayfaya tek cümle yazılınca geçiyordu (k3-05 s12 "pürin biyosentezinde iki ardışık adım", k3-15 "MELD skoru" derste yok). Denetçi kimliksiz `konusma_metni.md` okuyor, bulgusu satıra bağlanamıyordu. Araçsız modele yazdırılan `EKSİK GÖRSEL:` satırı ders cümlesi olarak seslendiriliyordu. Eksik parça yalnız konsola yazılıp birleşiyordu. K5 denetçisi K5b'de üretilecek PDF'e "aynı turda" bakacaktı (sıra çelişkisi).
- **Kök neden:** "Kapı 0 HATA + bağımsız denetçi" belgede değişmezdi ama kodda yalnız H827 (dış ajan) yoluna bağlanmıştı; kapsam ölçüsü sayfa numarasına bakıyordu; kural 4 ("kaynak dışı bilgi yok") ile "temel bilgisi olmayana anlat" arasındaki sınır yazılmamıştı (terimi açıklayan cümle kurala göre yasak, §3.2'ye göre zorunlu); `[tekrar]` vaka ve "Kısacası" cümlesini de sayıyor, yazar kopyasındaki "ortalama 7–9 kelime" telgraf dili üretiyordu (ölçülen ortalama 6,6–7,9; bağlaç %11–13).
- **Çözüm:** `klinik.py`: `_yayin_on_kosul` tüm sürümlerde (kapı + denetim, ikisi de `metin` sürümüyle; eski yayındaki ders yalnız UYARI); `kapi` → `kapsam_satir` + `atla_buyuk` adayları, HER parçada vaka, `[son_tekrar]`, öğretim yinelemesi `[tekrar]` dışı, 0 HATA'da `denetim_girdi.md` (kimlikli metin, tek girdi); yeni `denetim` komutu (şema + sürüm + kapsam kararı doğrular, KALIR'ı `onarim.md`'ye döker); `birlestir` eksik parçada durur, `NOT:`/`EKSİK GÖRSEL:` satırı ve `parca_NN.not.md` denetçiye gider; `hazirla` tavana takılan hoca sözünü bildirir, metinsiz görsel sayfa 1024 px. `alt_pdf.py`: `alt_pdf/denetim_girdi.md` + `isaret` her sürümde `alt_pdf/denetim.json` (PDF sürümüyle) arar. `ses.sh`/`canli.py` modern PDF eksikse "ders TAMAMLANMADI" der. Belgeler: `KLINIK_MOD.md` §1b (öncelik: doğruluk > eksiksizlik > anlaşılırlık > biçim), §2b (sınanabilir bilgi ↔ açıklama malzemesi), §5 (K5 → K5b → K5c).
- **Önleme:** Belgedeki her "değişmez" bir betik ön koşuluna bağlanır; bir yola eklenen denetim öteki yola da eklenir. Ajana yazdırılan her işaret (`NOT:`) betikte karşılanır. Yeni biçim ölçüsü bilgi atmaya zorlamamalıdır. Açık: kapsam eşiği ve PDF denetimi ilk yeni derste, Ateşman patolojide ölçülecek.

### H840 (2026-12-14) — klinik birleştirme/kapı sessiz hataları
- **Belirti:** kapıda tüm paragraflar "sayfa N kaynakta yok"; aynı çıkmış bilgisi üç kez; "mEFV", "MEFV geni on altı.", "Iki bin".
- **Kök neden:** kaynak.md damgasız; `[ç:]` noktadan sonra ayrı cümle sayılıp düşüyordu; birleştirmede küçük harf; sıra sayısı noktası cümle sonu sanıldı; Python upper() Türkçe değil.
- **Çözüm:** kaynak.md damgalı yazılır; kimlik son dolu cümleye bağlanır; kısaltma küçültülmez; "rakam. küçük harf" bölünmez; ilk harf `_buyuk()` ile.
- **Kural:** Birleştirme sonrası sayfa damgası, çıkmış kimliği, sıra sayısı ve Türkçe harfleri doğrula.

### H842 · Yerel disk kapasitesi (2026-12-14)
- **Belirti:** Ana bölüm %87 doldu.
- **Kök neden:** Ham klipler, geçmiş çalışma dizinleri ve önbellekler aynı bölümde birikiyordu.
- **Çözüm:** Etkin olmayan dizinler içerik doğrulamasıyla veri bölümüne taşındı.
- **Kural:** Üretim öncesi bağlantı hedefini ve iki bölümün boş alanını kontrol et. PCM yeniden kodlamada okunur, silme. Yedeklere bağlantı hedeflerini dahil et.
