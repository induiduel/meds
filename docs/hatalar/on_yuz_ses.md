# Ön yüz — ses hataları

## H762 · Sesli derste ara/çıkmış soru iPad'de kendiliğinden açılmıyor (2026-12-03)
- **Belirti:** Slayt bitince açılması gereken "Hocanın sorabileceği soru"/çıkmış soru sayfası iPad'de ya hiç sesli çalışmıyor ya bir an görünüp kapanıyordu.
- **Kök neden:** `CdHocaAra.tsx::sesCal` her klip için (ilkinde ve yeniden denemede) `new Audio()` kuruyordu. iOS/iPadOS Safari bir ögenin dokunuşsuz `play()`'ine yalnız o öge daha önce bir dokunuş içinde çalınmışsa izin verir; ara soru ders sesinin zaman olayından (dokunuşsuz) açıldığı için `NotAllowedError` alıyor, kod bunu "klibi geç" sayıp oku→çöz→anlat adımlarını sessizce bitirip sayfayı kapatıyordu.
- **Çözüm:** Tek kalıcı ses ögesi (`sesOge`); ilk pointerdown/touchend/keydown'da sessiz WAV çalınarak kilidi açılır; yeniden denemede öge değişmez; hız src'den sonra ve loadedmetadata'da uygulanır; yine engellenirse soru atlanmaz, duraklatılmış görünür ve oynat düğmesi aynı ögeyi sürdürür.
- **Kural:** Dokunuşsuz (zamanlayıcı/olay) çalınacak her ses için yeni `Audio` kurma; dokunuşla kilidi açılmış tek ögeyi yeniden kullan, `NotAllowedError`'ı "geç" değil "kullanıcıyı bekle" diye işle.
- **Devam (2026-12-03):** Düzeltmeden sonra iPad'de soru açıldı ama ses gelmedi. Kod yolunda sessize alma/AudioContext yok, sunucu klip isteklerini günlüğe yazmıyor; kanıt için iOS'a özel geçici tanı eklendi (`tani()`, kaynak `hoca-ara-ses`, `/api/admin/console-logs`). Kök neden günlükten belirlenip tanı kaldırılacak.
