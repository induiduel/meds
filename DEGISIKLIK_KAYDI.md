# Değişiklik kaydı — TAŞINDI

> **Bu dosya artık kullanılmıyor (2026-11-16 konsolidasyonu).** Ayrı evrilmiş bir paralel günlüktü; tüm içeriği kök
> `../DEGISIKLIK_KAYDI.md` (güncel) ve `../DEGISIKLIK_ARSIV.md` (geçmiş) dosyalarına taşındı.
>
> **Yeni değişiklik kaydını kök `../DEGISIKLIK_KAYDI.md`'e yaz.** İki paralel günlük bir daha oluşmasın.

## [2026-12-04] Oyunlar (Taş Masası) merkezi teması geri getirildi (commit edilmedi)
- Belirti: /sorular/oyunlar koyu temada siyah zemin, kart başlıkları/metinleri koyu kart üstünde okunmuyor.
- Kök neden: `src/styles/v15/klinik.css` H679 bloğu `.mk.mk-merkez` zeminini kaldırıp kartlara `--color-white` (koyu temada koyu) veriyordu; kart yazısı `.mk` kökündeki sabit `--mk-murekkep` (koyu) kaldı.
- Çözüm: blok kaldırıldı; lobi `styles/masa/kabuk.css` keçe-ahşap temasına döndü. Kural: `.mk` kökü renk devralmaz — site teması değişkenleri `.mk` içine yalnız tüm renk çiftiyle (zemin+yazı) birlikte, iki temada sınanarak yazılır.
