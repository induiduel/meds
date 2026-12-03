# Ön yüz — ses hataları

## H762 · Sesli derste ara/çıkmış soru iPad'de kendiliğinden açılmıyor (2026-12-03)
- **Belirti:** Slayt bitince açılması gereken "Hocanın sorabileceği soru"/çıkmış soru sayfası iPad'de ya hiç sesli çalışmıyor ya bir an görünüp kapanıyordu.
- **Kök neden:** `CdHocaAra.tsx::sesCal` her klip için (ilkinde ve yeniden denemede) `new Audio()` kuruyordu. iOS/iPadOS Safari bir ögenin dokunuşsuz `play()`'ine yalnız o öge daha önce bir dokunuş içinde çalınmışsa izin verir; ara soru ders sesinin zaman olayından (dokunuşsuz) açıldığı için `NotAllowedError` alıyor, kod bunu "klibi geç" sayıp oku→çöz→anlat adımlarını sessizce bitirip sayfayı kapatıyordu.
- **Çözüm:** Tek kalıcı ses ögesi (`sesOge`); ilk pointerdown/touchend/keydown'da sessiz WAV çalınarak kilidi açılır; yeniden denemede öge değişmez; hız src'den sonra ve loadedmetadata'da uygulanır; yine engellenirse soru atlanmaz, duraklatılmış görünür ve oynat düğmesi aynı ögeyi sürdürür.
- **Kural:** Dokunuşsuz (zamanlayıcı/olay) çalınacak her ses için yeni `Audio` kurma; dokunuşla kilidi açılmış tek ögeyi yeniden kullan, `NotAllowedError`'ı "geç" değil "kullanıcıyı bekle" diye işle.
- **Devam (2026-12-03):** Düzeltmeden sonra iPad'de soru açıldı ama ses gelmedi. Kod yolunda sessize alma/AudioContext yok, sunucu klip isteklerini günlüğe yazmıyor; kanıt için iOS'a özel geçici tanı eklendi (`tani()`, kaynak `hoca-ara-ses`, `/api/admin/console-logs`). Kök neden günlükten belirlenip tanı kaldırılacak.

## H767 · Ek modül ses metninde gen/enzim adı rakamla yazılınca EMA kapısı düştü (2026-12-03)
- **Belirti:** Yeni ek modülün (`tibbi-genetik-tam-puan`) içerik kapısı onlarca `ses metninde yasak karakter/kısaltma «2»`, `«1»`, `«9»` hatası verdi; her düzeltmeden sonra başka bir bölümde tekrar çıktı.
- **Kök neden:** `dogrula.py` ses alanlarında rakamı ve büyük harfli kısaltmayı yasaklar; `ses.py::oku` ise bunları kendiliğinden çevirmez (yalnız 2-5 harfli TAMAMI büyük sözcükleri harfe açar, `LRRK2` / `COMT Val158Met` / `SMN1` / `G380R` gibi harf+rakam karışımlarını olduğu gibi bırakır). Yazma aşamasında ekran metnindeki gen adı ses alanına kopyalandı, kapı haklı olarak düştü.
- **Çözüm:** Ses metnine gen/enzim adları okunuşuyla yazıldı (`LRRK2` → "el er er ka iki", `COMT` → "komt", `Met158` → "met yüz elli sekiz", `C9ORF72` → "ce dokuz o er ef yetmiş iki", `G380R` → "ge üç yüz seksen er"). Doğru adlar `src/data/ek_moduller/tibbi-genetik-k2-sinav/b2.json` ve `b4.json` içindeki mevcut okunuşlardan alındı.
- **Kural:** `ses` alanı ekran metninin kopyası değildir; her gen, enzim, varyant ve pozisyon adı okunuşuyla yazılır. Kapı düştüğünde gen adını sessizce silmek değil, okunuşunu yazmak gerekir.
- **Ek gotcha:** `scripts/uretim/patoloji_cozucu/cozucu_ses_gpu.sh` çalışma dizinini `/home/indu/medsor`'a çevirir; ona verilen betik yolu MUTLAK olmalı (`/home/indu/medsor/meds/scripts/uretim/ek_modul/ses.py`). Göreli yol `FileNotFoundError` verir.
