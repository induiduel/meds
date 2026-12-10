# Site, Sunucu, Çizim ve Skill Kuralları — İşletim Ayrıntısı (AGENTS.md'den taşındı, 2026-12-10)

> Bu kurallar **bağlayıcıdır**. AGENTS.md'de her kuralın bağlayıcı çekirdeği + işaretçisi kalır; ayrıntı burada **kelimesi
> kelimesine** durur, numaralar korunur. Amaç: her oturuma ve her alt ajana yüklenen AGENTS.md'yi inceltmek (içerik yazarı
> site haritası, sunucu ve skill eşlemesini kullanmaz).

## Skill eşlemesi

> **Skilleri sormadan kullan (kullanıcı kararı 2026-11-25):** iş türüne göre ilgili skill kendiliğinden çağrılır, kullanıcı adını anmaz:
> hata/çökme/yavaşlık → `systematic-debugging` (kök neden önce); "bitti/düzeldi" demeden → `verification-before-completion`
> (kapılar 0 HATA + derleme kanıtı); her kod değişikliği → `karpathy-guidelines`, küçük düzeltme → `surgical-patch`;
> ekran/CSS/bileşen → `ui-ux-pro-max` + `vercel-react-best-practices` (+ yeniden tasarımda `impeccable`); çok adımlı yeni özellik →
> `brainstorming` → `writing-plans`; yeniden düzenleme → `safe-refactor`; inceleme isteği → `mp-code-review` + `differential-review`; güvenlik → `sharp-edges`; bağımlılık ekleme → `supply-chain-risk-auditor`; grafik → `d3-viz`; favicon/simge → `web-asset-generator`; PDF/docx/xlsx → ilgili skill.
> Skill süreci kural 11/20/22'yi aşamaz; `using-superpowers`'ın "her yanıttan önce skill" zorlaması uygulanmaz, Vercel/caveman bulut
> skilleri kullanılmaz. Git kancası `.claude/hooks/block-dangerous-git.sh`: zorla push, reset --hard, clean -f, branch -D,
> checkout/restore ., `git add -A/.` engelli (düz push serbest). Eşleme kancayla zorlanır: `.claude/hooks/skill-hatirlat.py` (UserPromptSubmit; eşleme değişirse ikisi birlikte güncellenir).

## Kural 12

12. **Yerel Sunucu (3000, `meds-web`) Elle Yeniden Başlatılır (KESİN):**
   - `meds-web` 2026-10-12'den beri `tsx watch` DEĞİL, `tsx server.ts` ile çalışır (`~/.config/systemd/user/meds-web.service.d/10-performans.conf`). Dosya kaydedince kendiliğinden yeniden başlamaz.
   - `server.ts` ya da başka sunucu kodu (`src/services/*` sunucu tarafı, `src/serverLectureNotes.ts`, `.env`) değişince: `systemctl --user restart meds-web` (açılış ~20-30 sn; `curl localhost:3000/api/health` 200 olunca hazır).
   - Yalnız ön yüz (ekranlar, `src/components`, CSS) değiştiyse sunucuyu yeniden başlatma; `npx vite build` yeterli (3000 derlenmiş `dist/`'i sunar).
   - Servise `MemoryMax` koyma: Node yığını cgroup tavanına göre küçülüp açılışta çöker. `npm run dev`/`tsx watch`'ı servise geri getirme (başka oturumların her kaydında yeniden başlayıp makineyi donduruyordu).

## Kural 16

16. **Site Haritası ve Adres Şeması (ZORUNLU, kullanıcı kararı 2026-10-21):**
   - Site "ne yapmak istiyorum" sorusuyla dört kategoriye ayrılır: **Ders çalış** (`/dersler`), **Soru çöz** (`/sorular`),
     **Sınava hazırlan** (`/kamplar`, Check Up ayrı sekme), **Başvuru** (`/kaynaklar`). Adres iç içedir:
     `/<kategori>/<araç>/kurul<N>/<branş>/<öğe>`; kamplarda kurul önce gelir: `/kamplar/kurul1/checkup/tbg/v1/soru-coz`.
   - Tek kaynak `meds/src/siteHaritasi.ts` (iki yönlü çeviri) + `meds/src/components/merkez/merkezModel.ts`; kurallar ve
     yeni sayfa ekleme sırası `meds/docs/SITE_HARITASI_KURALLARI.md`. Yeni sayfa/kamp/check-up bu şemaya göre eklenir,
     kampın her bölümü ayrı adres ve ayrı görünümdür, eski adresler kırılmaz (yeni adrese yönlenir).
   - Öğrenciye kapalı: Sınav çalışması, Alternatif çözücü, Ders notları (`KAPALI_SAYFALAR`); bağlantı verilmez.

## Kural 17

17. **Canlı çizim ve lazer kapısı (ZORUNLU, kullanıcı kararı 2026-10-25, H59):**
   - Sesli derste PDF üstüne çizim/işaret üreten her iş (ders zinciri `cizim`, arşiv, elle düzeltme, başka ajanlar —
     Antigravity dahil) yayından önce `scripts/uretim/cizim/cizim_kapisi.py <key> --kok <veri kökü>` ile **0 HATA** vermelidir.
   - Şekil anlatan cümlede lazer görsele gider ve görselin üstünde anlatılan parça (lezyon, yapı, bölge, tablo satırı)
     kontur/okla gösterilir; bütün resim çevrelenmez, resimde panel kurulmaz, çizim lazerin sayfasında olur.
   - Kapsamı şişirmek için çapa uydurmak (her cümleye madde/M0/`resim: 0` basmak), kapı eşiğini gevşetmek, kapıyı atlamak
     YASAK. Kurallar `meds/docs/CIZIM_KURALLARI.md` §10, model talimatı `meds/scripts/uretim/cizim/TALIMAT_CIZIM.md` 21–26.

## Kural 18

18. **Canlı Çizim Zamanlaması, Tekillik ve Katı İzolasyon (ZORUNLU, kullanıcı kararı 2026-10-26, H60/H61):**
   - Sesli derste çizim katmanı (`marks.cizim`) KESİNLİKLE VE YALNIZCA o an konuşulan aktif cümlenin çizimini (`(isr as any).z`) alır.
   - Slayttaki tüm çizimleri birleştirmek (`sayfaCizimleri`), henüz sırası gelmemiş çizimleri erken göstermek veya önceki cümlenin çizimini sonraki cümlelere yaymak KESİNLİKLE YASAKTIR.
   - Aynı anda birden fazla konumun işaretlenmesi, iki çizginin/konturun iç içe geçmesi veya animasyonun her yeni cümlede baştan oynaması KESİNLİKLE HATADIR. Bir çizim `t >= 1` olduğunda o cümle bitene kadar sabit kalır, re-render veya ufak zaman dalgalanmalarında baştan oynamaz.

## Kural 20

> Yasağın kendisi (hiçbir LLM işi kendiliğinden başlamaz; yalnız kullanıcı komutu) AGENTS.md kural 20'dedir; burada yalnız oradan taşınan ayrıntı durur.

   - **Belirti:** 26.10 gecesi kullanıcıdan habersiz ~266 `claude -p` çağrısı (arşiv şekil/çizim onarımı) + Oracle `meds-ders-isci`
     (Claude anahtarlı, `duraklat:false`, günde 8 ders) aboneliğin limitini tüketti. Yerel manuel moda geçiş Oracle'ı kapsamıyordu.
   - Kilit: `meds/otomasyon/llm_kilit.py` — LLM çağıran her betik `MEDS_LLM_ELLE=1` olmadan çıkış 75 verir; systemd altında
     (INVOCATION_ID) panel bayrağı `MEDS_LLM_PANEL=1` yoksa yine reddeder. `yonlendir._claude/_ajan` "kilit" döner. Yeni LLM betiği
     yazan ajan bu kilidi eklemek ZORUNDADIR.
   - Sunucu: Faz14 kullanıcı kuyruğu yalnız `POST /api/admin/faz14-kuyruk/baslat` ile; Gemini onarım işçisi duraklatılmış başlar
     (panelden açılır). Eski davranış yalnız `MEDS_LLM_OTOMATIK=1` ile — bu değişken kullanıcı izni olmadan konmaz.
   - Oracle `.env` içindeki `CLAUDE_CODE_OAUTH_TOKEN` devre dışıdır (`#KAPALI_2026-10-27`); kullanıcı istemeden geri açılmaz.
   - Bir ajan bu kilidi gevşetemez, zamanlayıcı kuramaz, maskeyi kaldıramaz.
