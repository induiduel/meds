# Dış ajanla sesli ders (ChatGPT, Luna…) — tek sayfa

Dış modellerin (ChatGPT, Luna…) sesli ders yazarken okuyacağı TEK belge budur (2026-12-14, H827). Codex ve Claude dış ajan
değildir; onların sayfası `docs/SESLI_DERS_CALISANI.md`. Uzun `DIS_AJAN_YOL_HARITASI.md` ve
`TALIMAT_DIS_AJAN.md` yalnız çizim/örnek soru/çözücü içeren **tam hat** içindir; sesli ders için okunmaz.
Bağlayıcı kurallar: AGENTS 4 (kaynak dışı bilgi yok), 20 (iş yalnız kullanıcı komutuyla), 24 (etiketli, karantinalı), 33 (klinik mod: TÜM dersler).
**Okuma listesi (başka dosya açma — token):** bu sayfa → `parca_NN.istem.md` (içinde yazar talimatı var) → alternatif PDF için `docs/ALT_PDF_YAZAR.md`.
`klinik.py`, `alt_pdf.py`, `KLINIK_MOD.md`, `ALT_PDF.md`, AGENTS'in tamamı, eski ders metinleri OKUNMAZ; komutlar aşağıda yazdığı gibi koşulur.

## 1. Kim ne yapar
| iş | kim | not |
|---|---|---|
| Hazırlık, birleştirme, kapı, okunuş, kimlik, çapa, ses, yayın | **betik** (`klinik.py`) | model bunları YAZMAZ |
| Alternatif (modern) PDF: tasarım, şema, tablo, özgün çizim, `alt_pdf/modern.pdf` | **yazar model** | betik çizmez; yalnız denetler + metin takibini bağlar (§9) |
| Parça metni (`parca_NN.md`) | **yazar model** | yalnız `docs/KLINIK_YAZAR.md` + kendi girdisi |
| Kapı hatasını onarma | yazar model | yalnız listelenen cümle; geçerli metin yeniden yazılmaz |
| Bağımsız denetim (K5) | **yazarı OLMAYAN** model | Claude ya da Codex |
| Onay, görünürlük, dağıtım | **kullanıcı** | ajan kendi dersini açamaz |

Modeller birbirini çağırmaz, mesaj atmaz (kural 11). Eşgüdüm dosya üzerindendir: herkes aynı klasördeki aynı adlı dosyayı okur/yazar.

## 2. Akış (D = taban ders, E = etiket; örn. `D=k3-01 E=luna`)
```bash
cd /home/indu/medsor/meds
python3 scripts/hat/klinik_mod/klinik.py hazirla  $D-ag-$E     # girdi: parca_NN.girdi.md, plan.json, gorsel/
python3 scripts/hat/klinik_mod/klinik.py istem    $D-ag-$E     # parca_NN.istem.md = talimat + dizin + girdi (tek dosya)
#   → yazar her parça için parca_NN.md yazar (§3)
python3 scripts/hat/klinik_mod/klinik.py birlestir $D-ag-$E
python3 scripts/hat/klinik_mod/klinik.py kapi      $D-ag-$E    # 0 HATA olana dek: klinik/onarim.md'deki satırları düzelt → birlestir → kapi
#   → denetçi klinik/denetim_girdi.md'yi okur, denetim_$E.json yazar (§4)
python3 scripts/hat/klinik_mod/klinik.py denetim   $D-ag-$E    # GEÇER değilse bulgular onarim.md'ye dökülür → düzelt → birlestir → kapi → denetçi
python3 scripts/hat/klinik_mod/alt_pdf.py hazirla  $D-ag-$E    # §9: modern PDF girdisi (denetimden geçmiş metin) → ajan alt_pdf/modern.pdf üretir
python3 scripts/hat/klinik_mod/alt_pdf.py kapi     $D-ag-$E    # 0 HATA → denetçi alt_pdf/denetim_girdi.md'yi okur, alt_pdf/denetim.json yazar
python3 scripts/hat/klinik_mod/klinik.py yayinla   $D-ag-$E --yerel   # YALNIZ kullanıcı komutuyla; ön koşul eksikse betik durur
bash scripts/hat/klinik_mod/ses.sh $D-ag-$E                    # ses (GPU) + iki PDF'in metin takibi; YALNIZ kullanıcı komutuyla
```
- Çalışma klasörü: `meds_temp/ogrenci_ders/$D-ag-$E/klinik/`. Taban dersin klasörünü **kopyalama**; kaynak, görsel bilgisi ve
  çıkmışlar betikle tabandan okunur (kopyada bunlar bulunamaz, girdi yarıya iner — H827).
- Yazabileceğin tek yer bu klasördür. `src/`, `data/`, `docs/`, başka dersin klasörü, `guncelleme_notu.json`: dokunma.
- İş başında bir kez: `klinik/ajan.json` → `{"ajan": "luna", "model": "<tam model adı>", "tarih": "2026-12-14"}`.
- Ölçüm: `python3 scripts/hat/tam_hat/olcum.py basla|bitir $D-ag-$E klinik_yazim --model "<ad>" [--token N] --tur N`.
  Token ölçülemediyse `--token` verme (defter "bilinmiyor" yazar; 0 yazma).

## 3. Yazar
- **Dosya okuyabilen ajan:** parça başına `parca_NN.istem.md`'yi oku, içindeki PNG yollarını aç, `parca_NN.md`'yi yaz.
  Parçalar bağımsızdır; sırayla ya da paralel yazılabilir. Başka belge, kod, eski ders metni okuma.
- **ChatGPT (sohbet, araçsız):** kullanıcı `parca_NN.istem.md`'yi yapıştırır, o parçanın `gorsel/sNN.png` dosyalarını yükler;
  yanıtın tamamı `parca_NN.md` olarak kaydedilir. Görsel yüklenmediyse tahmin etme: son satıra `EKSİK GÖRSEL: <sayfa>` yaz.
- Her sayfayı değerlendir. ders_baglami.md içindeki hoca önceliklerini ve öğrenci işaretlerini koru. Uzunluk hedefi yok. Mekanizmayı açıkla. Yalnız doğrulanmış vakalı çıkmışta hasta bulgularını öğret.

- Kapı çıktısını tahmin etme, "geçti" deme; kapıyı oturum sahibi koşar. Emin olamadığın tıbbi noktayı ya da okuyamadığın
  görseli `parca_NN.not.md`'ye (dosya yazamıyorsan çıktının sonuna `NOT: s<sayfa> …` satırı olarak) yaz: betik seslendirmez,
  denetçiye taşır. Anlatım cümlesine "doğrulanmadı / kaynakta yok" yazmak kapıda HATA'dır.

## 4. Denetçi (K5)
- Okur: `klinik/denetim_girdi.md` (görev, çıktı şeması, kapsam adayları, yazar notları, kimlikli metin) + `klinik/kaynak.md` + görseller. Metni düzeltmez.
- Sıra: eksiksizlik (temel kazanımlar ve ders genelinde belirlenen öncelikler; her kapsam adayına karar) → tıbbi doğruluk ve kaynak sadakati → anlaşılırlık → vaka → en kötü ≤5 öğreticilik yeri.
- Kaynak sınırı: sınanabilir bilgi (sayı, doz, ilaç, endikasyon, yan etki, sınıflama, mekanizma, tanı/tedavi) yalnız kaynaktan; terimin gündelik anlamı,
  kısa temel ön bilgi, benzetme serbesttir ve yalnız yanlışsa/çelişiyorsa bulgudur.
- Özellikle bak (Luna'da çıkan hatalar): birleşik tablo başlığının her satıra yüklenmesi ("nörotoksin / emetik"), kaynakta
  olmayan tedavi/klinik çıkarım, çıkmış paragrafının soruyu tarif edip bilgiyi öğretmemesi.
- Çıktı: `klinik/denetim_$E.json`, şeması `denetim_girdi.md`'nin başında (`karar`, `metin` sürümü, `kapsam` kararları, `bulgular`). `metin` değeri
  girdideki sürümdür: metin sonradan değişirse denetim kendiliğinden geçersizleşir ve yinelenir. Her bulgu kanıtlı: cümle kimliği + sorunlu söz + kaynaktaki karşılığı.
- Modern PDF denetimi AYRI kısa turdur (PDF, denetimden geçmiş metinden kurulur): girdi `alt_pdf/denetim_girdi.md`, çıktı `alt_pdf/denetim.json`
  (`karar`, `pdf` sürümü, `bulgular`); tablo hücresi doğru satırda mı, şema oku doğru yönde mi, çizim doğru organı/tarafı gösteriyor mu, eksik/kaynak dışı bilgi var mı.

## 5. Kapı ne der, ne yapılır
| çıktı | anlamı | yapılacak |
|---|---|---|
| `[kapsam] sNN` | sayfa anlatılmadı | anlat ya da `## S: NN atla: <neden>` |
| `[vaka]`, `[son_tekrar]` | bağımsız vaka var / dersin sonunda `# B: Son tekrar` yok | kurguyu kaldır, gerçek vakayı yalnız doğrulanmış cikmis içinde öğret / son parçaya son tekrar bölümü yaz |
| `[kapsam_satir] UYARI` | kaynak satırının sözcükleri derste geçmiyor | HATA değil; denetçi her birine karar yazar, eksikse denetim KALIR |
| `[cikmis_kimlik]` | çıkmış paragrafında banka kimliği yok/yabancı | girdide kimliği olmayan bilgi `cikmis` başlığı almaz → düz `## S:` paragrafı |
| `[cikmis]` | doğrulanmış çıkmış işaretlenmedi | bilgi cümlesinin sonuna `[ç:<id>]` |
| `[cikmis_tekrar]` | aynı soru/bilgi iki çıkmış paragrafında | sonrakini sil ya da tek cümlelik göndermeye indir |
| `[cikmis_uslup]`, `[uslup]` | soru/şık/banka ya da slayt/PDF anıldı | bilgiyi anlat, kaynağı ve soruyu anma |
| `[ic_not]` | "doğrulanmamış", "kaynakta yok", "girdide" gibi iç durum | cümleyi sil; bilgi ya anlatılır ya atlanır |
| `[tekrar]` | bilgi derste daha önce söylendi | sil ya da bir cümleyle bağla |
| `[okunus]`, `[zorluk]` | cümle > 22 kelime / Ateşman düşük | cümleyi böl, terimi gündelik sözle aç; bilgiyi ATMA |
| `[akis] UYARI` | harita, toparlama, bağlaç, soru, kalıp açılış, Ateşman hedefi | HATA değil; ilk yazımda tutturulur, `kapi_rapor.json` `uyari` alanında |

Aynı HATA üçüncü kez çıkarsa dur, kullanıcıya hatayı ve denediklerini yaz. Kapıyı, eşiği, kimliği elle değiştirme.

## 6. Yayın ve onay
`yayinla` şu üçü olmadan çalışmaz: kapı 0 HATA ve `denetim_$E.json` GEÇER (ikisi de şimdiki metin sürümü için), `ajan.json`.
Ders `$D-ag-$E` anahtarıyla, başlığında `[<etiket> taslağı]` ile ve `yalniz-yonetici` görünürlüğünde doğar; aynı anahtar
varsa sunucu 409 verir (üstüne yazılmaz — yeni deneme için kullanıcıdan yeni etiket istenir). Ses: `ses.sh $D-ag-$E` (EMA, GPU,
kural 10). Öğrenciye açmak yalnız yöneticinin işidir; rapora "yönetici onayı bekliyor" yazılır.

## 7. Dosya haritası (neyi nerede bulursun; ajan yalnız ✍ işaretlileri yazar)
`T` = taban ders (`k3-01`), `A` = yayın anahtarı (`k3-01-ag-luna` ya da `<tam ad>-klinik`). Yollar `/home/indu/medsor/` köküne göre.

| ne | yol | kim üretir |
|---|---|---|
| Okul PDF'i, sayfa metni | `meds_temp/ogrenci_ders/T/orijinal.pdf`, `sayfalar.json` | taban hazırlık |
| Görselden okunan bilgi, çıkmış tuzakları | `meds_database_v2/ders_bilgi/T/degerlendirme/paket.json`, `cikmis_analiz.json` | taban değerlendirme |
| Hoca sesi dökümü, öğrenci notu | `…/T/klinik/hoca.json`, `…/T/klinik/ogrenci_not/not_sNN.png` | betik (GPU dökümü) |
| Yazar girdisi (kaynak + görsel yolu + hoca + çıkmış) | `meds_temp/ogrenci_ders/A*/klinik/parca_NN.girdi.md`, `parca_NN.istem.md`, `gorsel/sNN.png`, `icindekiler.md`, `plan.json` | `klinik.py hazirla / istem` |
| ✍ Yazar çıktısı | `…/klinik/parca_NN.md` | yazar model |
| ✍ Ajan kimliği, denetim | `…/klinik/ajan.json`, `denetim_<etiket>.json` | yazar / denetçi model |
| Birleşik ders (kimlik, okunuş, çapa) | `…/klinik/konusma_v2.json`, okunur kopya `konusma_metni.md`, `atlanan.json` | `klinik.py birlestir` |
| Kapı sonucu | `…/klinik/kapi_rapor.json` (`hata`, `uyari`, `cikmis_anlatilmayan`), onarım brifi `onarim.md` | `klinik.py kapi` |
| ✍ Yazar kuşkuları (denetçiye gider) | `…/klinik/parca_NN.not.md` | yazar model |
| Denetçi girdisi | `…/klinik/denetim_girdi.md`, `…/klinik/alt_pdf/denetim_girdi.md` | `klinik.py kapi`, `alt_pdf.py kapi` (0 HATA'da) |
| ✍ Modern PDF ve çizimleri | `…/klinik/alt_pdf/modern.pdf`, `alt_pdf/cizim/`; denetimi ✍ `alt_pdf/denetim.json` | yazar / denetçi model (girdi ve kapı `alt_pdf.py`) |
| Yayın: metin, ses, zamanlar, PDF işareti | `meds/data/sesli_anlatim/{v2,metin,cumle_zaman,kelime_zaman,klip_zaman,isaret,capa,alt_pdf}/A.json`, `ses/A/<ses kimliği>.mp3`, `dersler.json`, `kayit.json` | `klinik.py yayinla`, `ses.sh` |

`A*`: Claude sürümünde çalışma klasörü taban dersin kendisidir (`…/T/klinik/`), dış ajan sürümünde `…/T-ag-<etiket>/klinik/`.
Yayın klasörüne (`meds/data/…`) elle dosya yazılmaz, oradan dosya okunmaz: orası betiğin çıktısıdır ve ders başına ~1 MB JSON + ses taşır.

## 8. Bağlamı küçük tutmak (ölçülmüş)
- Bir parçanın yazımı için gereken tek girdi `parca_NN.istem.md`'dir (≈ 20–30 KB: 6,5 KB talimat + 7 KB sayfa dizini + parça). Depoyu
  gezmek, `klinik.py`'yi okumak, `KLINIK_MOD.md`'yi açmak, yayın JSON'una bakmak yazıma bilgi katmaz; her biri 10–100 KB bağlam yer.
- Kök `AGENTS.md` (23 KB) proje kurallarıdır; sesli ders yazarını bağlayan maddeler 4, 20, 24, 33'tür ve hepsi bu sayfada özetlidir.
- Rakam, birim, yüzde, kesir, sıra sayısı, Yunan harfi kaynakta nasıl yazıyorsa öyle yazılabilir ("130/85 mmHg", "15 mg/kg/gün",
  "3. kuşak", "Ty21a"): okunuşu betik ortak ses katmanıyla üretir (H828). Okunuşu elle yazmaya çalışma.
- Görsel yalnız girdide yolu verilen sayfalar için açılır (512 px); tüm PDF'i görüntü olarak açma.
- Onarımın tek girdisi `klinik/onarim.md`'dir (kapı her HATA'lı koşuda yazar, 0 HATA'da siler): her hatalı cümlenin yazar dosyası,
  satır numarası, ham satırı ve yapılacak iş hazırdır; TÜM hatalar listelenir (konsol yalnız ilk 8 kimliği basar). Parça dosyası,
  `konusma_metni.md`, `konusma_v2.json` onarım için okunmaz; satır doğrudan değiştirilir.

## 9. Alternatif (modern) PDF — sesli dersten sonra, her derste
Konuşma metni kapıdan 0 HATA ve denetimden GEÇER alınca aynı ajan (metin bağlamındayken; en ucuz yol) dersin **ikinci PDF'ini kendisi tasarlar**:
ASTRA yatay tablet sayfalarını onaylı anlatıma göre düzenle. Olgu, karar, risk, tablo ve özgün görsel arasından konuya uyanı seç.
Tek talimat `docs/ALT_PDF_YAZAR.md`. İnsan çiziyorsan `data/alt_pdf_referans/KARAKTER.md` ve referans görsellerine uy.
- Girdi `alt_pdf/girdi_NN.md`, çıktı `alt_pdf/modern.pdf`. HTML yazdıysan `alt_pdf.py bas $D-ag-$E <dosya.html>` basar.
- **Metin takibi için senin yapacağın tek şey:** bilgiyi gerçek metin olarak ve konuşmadaki sözcüklerle, konuşma sırasıyla yazmak.
  Koordinat, cümle–sayfa haritası, kimlik YAZMA; `ses.sh` iki PDF'in takibini de (`pdf_isaret.py`, `alt_pdf.py isaret`) kendisi kurar.
- Kapı çıktıları ve karşılıkları: `docs/ALT_PDF_YAZAR.md` içinde köşeli etiketlerle; rapor `alt_pdf/kapi_rapor.json`.
- ChatGPT (araçsız): kullanıcı `alt_pdf.py istem` çıktısını ve referans görselleri verir, ürettiğin PDF `alt_pdf/modern.pdf` olarak kaydedilir.
