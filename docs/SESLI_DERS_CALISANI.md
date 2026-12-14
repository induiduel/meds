# Sesli ders çalışanı (Codex ve Claude) — klinik mod, tek sayfa

Codex ve Claude sesli ders hattının çalışanıdır; dersi doğrudan `<tam anahtar>-klinik` sürümü olarak üretir.
Değişmeyen üç şey: kaynak dışı tıbbi bilgi yok (AGENTS 4) · iş kullanıcı komutuyla başlar (20) · kapı 0 HATA + bağımsız denetçi.

## 1. Akış (K = ders kısa anahtarı, örn. `k3-05`; hepsi `/home/indu/medsor/meds` içinde)
| # | komut | sonuç |
|---|---|---|
| Ön kontrol | kaynak hazır mı: `ls ../meds_temp/ogrenci_ders/$K/{orijinal.pdf,sayfalar.json}` | yoksa `docs/KLINIK_MOD.md` §4b |
| K0 | `python3 scripts/hat/klinik_mod/klinik.py hazirla $K` | `klinik/parca_NN.girdi.md`, `kaynak.md`, `plan.json`, `gorsel/` |
| K1 | parça başına bir `icerik-yazar` alt ajanı (paralel): girdi = `docs/KLINIK_YAZAR.md` + `parca_NN.girdi.md` | `klinik/parca_NN.md` |
| K2–K3 | `klinik.py birlestir_kapi $K` (ayrıntı `birlesim_kapi.log`) | 0 HATA |
| K4 | hata varsa: TEK kısa `icerik-yazar`, tek girdisi `klinik/onarim.md` (kapı yazar; dosya + satır + iş hazır), K2–K3 yinelenir | parça yeniden yazılmaz, yeniden okunmaz |
| K5 | bir `icerik-denetci` alt ajanı (yazar olmayan): tek girdi `klinik/denetim_girdi.md` (kapı 0 HATA'da yazar; içinde `kaynak.md` yolu) → `klinik.py denetim $K` | `DENETİM … GEÇER`; KALIR → betik bulguları `onarim.md`'ye döker → K4 → K2–K3 → K5 |
| K5b | `alt_pdf.py hazirla $K` → `docs/ALT_PDF_YAZAR.md` → `alt_pdf.py kapi $K` | 0 HATA |
| K5c | bir kısa `icerik-denetci`: tek girdi `klinik/alt_pdf/denetim_girdi.md` | `alt_pdf/denetim.json` GEÇER; KALIR → PDF'te yalnız bulgu düzelir → K5b kapı → K5c |
| K6 | `klinik.py yayinla $K --yerel` (kapı + denetim bu metin için değilse DURUR) → `bash scripts/hat/klinik_mod/ses.sh <tam anahtar>-klinik` | son satır `ses.sh: TAMAM` = tamam; `SES TAMAM — modern PDF bağlı değil` = ders tamamlanmadı |
| K7 | `python3 scripts/hat/klinik_mod/canli.py $K` (kuru) → sorun yoksa `--uygula` | Oracle'a dosya + kayıt, doğrulama |
| Kapanış | kayıt: `../DEGISIKLIK_KAYDI.md` (≤5 satır) + her aşamanın başında ve sonunda ölçüm `scripts/hat/tam_hat/olcum.py basla\|bitir $K klinik_<aşama> --model "<ad>"` | — |

Tam hat komutu (AGENTS 22) K7'yi de kapsar; yalnız tek adım istendiyse canlıya çıkış ayrıca sorulur. Commit ve kod dağıtımı
(`dagit.sh --sessiz`) kullanıcı söylemeden yapılmaz.

## 2. Kalite
K1’de her paragrafı bir klinik ilişki etrafında kur. K5b’de onaylı sırayı ASTRA bileşenlerine aktar. `hazirla` yerel baskı stilini ve fontları `alt_pdf/astra-stil/` içine koyar. Tasarım arşivi ve örneklerdeki tıbbi metin üretim girdisi değildir.
Yazım kurallarının kısa kopyası `docs/KLINIK_YAZAR.md`'dedir; onu alt ajan okur, ana oturum okumaz. Kapının `[akis] UYARI` satırı HATA
değildir: rapora yazılır, onun için ek yazım turu açılmaz.
Yeni kural ya da yeni branş önce TEK derste: ses üretilir, kullanıcı dinler, onaydan sonra toplu üretim.

## 3. Bağlam bütçesi (minimum token)
- Bağımsız işleri kısa bağlamlarda yürüt. Yazar ve denetçiye yalnız dosya yolu ver. Geçmişi taşımayı kapatabilen araçta `fork_turns="none"` kullan. Aynı yazarın elindeki metni tekrar okutma.
- İlgili küçük kontrolleri tek çağrıda birleştir. Ham JSON, büyük diff, tam günlük ve görsel dizisi dökme. Uzun komutta tamamlanmayı bekle, çıktıdan yalnız sonuç ve ilk tanıyı göster.
- Codex ölçümü için `python3 scripts/hat/klinik_mod/tur_olcumu.py <oturum.jsonl> --tur N`. Ana ve yardımcı toplamlarını ayrı tut. Önbellek isabetini yeni girdiyle karıştırma.
- Ana oturum bu sayfayı okur. Komutların çıkış kodunu, son durum satırını ve uyarı özetini kontrol eder. Başarısız adımda yalnız ilgili tanıyı açar. Hata/bulgu listesini, denetim dosyasını, metni okumaz: `onarim.md` yolunu onarım ajanına verir.
- Yazar brifi: `docs/KLINIK_YAZAR.md` + `parca_NN.girdi.md` yolu. Denetçi brifi: yalnız `denetim_girdi.md` yolu. Brife kural, özet, beklenti EKLEME (kurallar dosyada; brifteki ek cümle yazarı kısıtlar).
- Alt ajan okur: yalnız brifteki dosyalar (+ girdide yolu verilen PNG'ler).
- OKUNMAZ: `klinik.py`, `alt_pdf.py`, `KLINIK_MOD.md` (yalnız §4b gerektiğinde), `ALT_PDF.md`, yayın JSON'ları (`data/sesli_anlatim/…`),
  eski ders metinleri, `DEGISIKLIK_KAYDI.md`'nin tamamı (yalnız ilk bölüm). Betik `--help` belgeden kısadır.
- Aynı HATA üçüncü kez çıkarsa dur, kullanıcıya hatayı ve denediklerini yaz; kapıyı, eşiği, kimliği, denetim dosyasını elle değiştirme.
- Kapı ölçüsü bilgiyi atmaya ya da yanlış sadeleştirmeye zorluyorsa (öncelik: doğruluk > temel kazanımlar > anlaşılırlık > biçim) içeriği bozma: dur, ölçüyü ve cümleyi kullanıcıya yaz.

## 4. Yetki ve ortam
- Yazma: `meds_temp/ogrenci_ders/$K/klinik/`, hattın betik ve belgeleri (kök nedenli düzeltme + `docs/hatalar/` kaydı ile).
- Anahtarlar yalnız `meds/.env` içindedir; değeri ekrana, günlüğe, commit'e yazma (depo PUBLIC).
- GPU yalnız `ses.sh` yoluyla. Oracle: `ssh medsor-oracle`.
- Aynı dosyayı başka oturum düzenliyorsa (`git status`, dosya saati) dokunma, bildir.
