# Değişiklik kaydı — TAŞINDI

> **Bu dosya artık kullanılmıyor (2026-11-16 konsolidasyonu).** Ayrı evrilmiş bir paralel günlüktü; tüm içeriği kök
> `../DEGISIKLIK_KAYDI.md` (güncel) ve `../DEGISIKLIK_ARSIV.md` (geçmiş) dosyalarına taşındı.
>
> **Yeni değişiklik kaydını kök `../DEGISIKLIK_KAYDI.md`'e yaz.** İki paralel günlük bir daha oluşmasın.

## [2026-12-12] Sesli soru çözücü: öğretici açıklama standardı v2 (H817)
- Şık açıklaması 3–5 cümle / 35–95 kelime, çözüm 3–6 cümle / 35–120 kelime; ne → neden → soruyla bağı → karıştırılan kavramla fark ya da "peki neden?" yanıtı. Belge `docs/SIK_ACIKLAMA_STANDARDI.md` §v2, `TALIMAT_COZUCU.md` başlık uyarısı.
- Kapı: `sik_aciklama.ogretici_denetle` → `ornek_soru_kapi.py` varsayılanı (eski ders `--eski-standart`); `cozucu_dogrula2.py` ve `onarim_uygula.py` yalnız üst sınır gevşedi. Sınama: k3-15 eski eşikte 0 HATA, v2'de 255/255 HATA (beklenen); 3i05–07 çözücü 0 HATA kaldı.
- Yayındaki derslere dokunulmadı, commit yok. Yeni ders üretiminde geçerli.

## [2026-12-04] Oyunlar (Taş Masası) merkezi teması geri getirildi (commit edilmedi)
- Belirti: /sorular/oyunlar koyu temada siyah zemin, kart başlıkları/metinleri koyu kart üstünde okunmuyor.
- Kök neden: `src/styles/v15/klinik.css` H679 bloğu `.mk.mk-merkez` zeminini kaldırıp kartlara `--color-white` (koyu temada koyu) veriyordu; kart yazısı `.mk` kökündeki sabit `--mk-murekkep` (koyu) kaldı.
- Çözüm: blok kaldırıldı; lobi `styles/masa/kabuk.css` keçe-ahşap temasına döndü. Kural: `.mk` kökü renk devralmaz — site teması değişkenleri `.mk` içine yalnız tüm renk çiftiyle (zemin+yazı) birlikte, iki temada sınanarak yazılır.
