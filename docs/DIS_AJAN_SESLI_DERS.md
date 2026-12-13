# Dış ajanla sesli ders (Codex, ChatGPT, Luna…) — tek sayfa

Claude dışı her modelin sesli ders yazarken okuyacağı TEK belge budur (2026-12-14, H827). Uzun `DIS_AJAN_YOL_HARITASI.md` ve
`TALIMAT_DIS_AJAN.md` yalnız çizim/örnek soru/çözücü içeren **tam hat** içindir; sesli ders için okunmaz.
Bağlayıcı kurallar: AGENTS 4 (kaynak dışı bilgi yok), 20 (iş yalnız kullanıcı komutuyla), 24 (etiketli, karantinalı), 33.

## 1. Kim ne yapar
| iş | kim | not |
|---|---|---|
| Hazırlık, birleştirme, kapı, okunuş, kimlik, çapa, ses, yayın | **betik** (`klinik.py`) | model bunları YAZMAZ |
| Parça metni (`parca_NN.md`) | **yazar model** (Codex / ChatGPT / Luna / Claude alt ajanı) | yalnız `docs/KLINIK_YAZAR.md` + kendi girdisi |
| Kapı hatasını onarma | yazar model | yalnız listelenen cümle; geçerli metin yeniden yazılmaz |
| Bağımsız denetim (K5) | **yazarı OLMAYAN** model | Codex yazdıysa Claude denetler, Claude yazdıysa Codex |
| Onay, görünürlük, dağıtım | **kullanıcı** | ajan kendi dersini açamaz |

Modeller birbirini çağırmaz, mesaj atmaz (kural 11). Eşgüdüm dosya üzerindendir: herkes aynı klasördeki aynı adlı dosyayı okur/yazar.

## 2. Akış (D = taban ders, E = etiket; örn. `D=k3-01 E=luna`)
```bash
cd /home/indu/medsor/meds
python3 scripts/hat/klinik_mod/klinik.py hazirla  $D-ag-$E     # girdi: parca_NN.girdi.md, plan.json, gorsel/
python3 scripts/hat/klinik_mod/klinik.py istem    $D-ag-$E     # parca_NN.istem.md = talimat + dizin + girdi (tek dosya)
#   → yazar her parça için parca_NN.md yazar (§3)
python3 scripts/hat/klinik_mod/klinik.py birlestir $D-ag-$E
python3 scripts/hat/klinik_mod/klinik.py kapi      $D-ag-$E    # 0 HATA olana dek: yalnız hatalı cümleyi düzelt → birlestir → kapi
#   → denetçi denetim_$E.json yazar (§4); KALIR ise bulgular düzelir, kapı ve denetim yinelenir
python3 scripts/hat/klinik_mod/klinik.py yayinla   $D-ag-$E --yerel   # YALNIZ kullanıcı komutuyla; ön koşul eksikse betik durur
```
- Çalışma klasörü: `meds_temp/ogrenci_ders/$D-ag-$E/klinik/`. Taban dersin klasörünü **kopyalama**; kaynak, görsel bilgisi ve
  çıkmışlar betikle tabandan okunur (kopyada bunlar bulunamaz, girdi yarıya iner — H827).
- Yazabileceğin tek yer bu klasördür. `src/`, `data/`, `docs/`, başka dersin klasörü, `guncelleme_notu.json`: dokunma.
- İş başında bir kez: `klinik/ajan.json` → `{"ajan": "luna", "model": "<tam model adı>", "tarih": "2026-12-14"}`.
- Ölçüm: `python3 scripts/hat/tam_hat/olcum.py basla|bitir $D-ag-$E klinik_yazim --model "<ad>" [--token N] --tur N`.
  Token ölçülemediyse `--token` verme (defter "bilinmiyor" yazar; 0 yazma).

## 3. Yazar
- **Codex / dosya okuyabilen ajan:** parça başına `parca_NN.istem.md`'yi oku, içindeki PNG yollarını aç, `parca_NN.md`'yi yaz.
  Parçalar bağımsızdır; sırayla ya da paralel yazılabilir. Başka belge, kod, eski ders metni okuma.
- **ChatGPT (sohbet, araçsız):** kullanıcı `parca_NN.istem.md`'yi yapıştırır, o parçanın `gorsel/sNN.png` dosyalarını yükler;
  yanıtın tamamı `parca_NN.md` olarak kaydedilir. Görsel yüklenmediyse tahmin etme: son satıra `EKSİK GÖRSEL: <sayfa>` yaz.
- Kısa yazmak hedef DEĞİL. Parça, süre, kelime tavanı yok; ölçüt girdideki her satırın, tablo hücresinin, "Görsel içerik"
  maddesinin anlatılmış olması. Uzunluk dolguyla değil açıklama, örnek ve vakayla gelir.
- Kapı çıktısını tahmin etme, "geçti" deme; kapıyı oturum sahibi koşar. Emin olamadığın tıbbi noktayı metne değil son
  mesajına yaz (metne "doğrulanmadı / kaynakta yok" yazmak kapıda HATA'dır).

## 4. Denetçi (K5)
- Okur: `klinik/konusma_metni.md` + `klinik/kaynak.md` (yoksa `parca_NN.girdi.md`) + görseller. Metni düzeltmez.
- Sıra: tıbbi doğruluk ve kaynak sadakati → anlaşılırlık (tanımsız terim) → vaka mantığı → dolgu/yineleme → en kötü ≤5 öğreticilik yeri.
- Özellikle bak (Luna'da çıkan hatalar): birleşik tablo başlığının her satıra yüklenmesi ("nörotoksin / emetik"), kaynakta
  olmayan tedavi/klinik çıkarım, çıkmış paragrafının soruyu tarif edip bilgiyi öğretmemesi.
- Çıktı: `klinik/denetim_$E.json` → `{"karar": "GEÇER|KALIR", "bulgular": [{"katman", "kimlik", "sorun", "oneri"}]}`.
  Her bulgu kanıtlı: cümle kimliği + sorunlu söz + kaynaktaki karşılığı.

## 5. Kapı ne der, ne yapılır
| çıktı | anlamı | yapılacak |
|---|---|---|
| `[kapsam] sNN` | sayfa anlatılmadı | anlat ya da `## S: NN atla: <neden>` |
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
`yayinla` şu üçü olmadan çalışmaz: kapı 0 HATA (metinden yeni), `denetim_$E.json` GEÇER (metinden yeni), `ajan.json`.
Ders `$D-ag-$E` anahtarıyla, başlığında `[<etiket> taslağı]` ile ve `yalniz-yonetici` görünürlüğünde doğar; aynı anahtar
varsa sunucu 409 verir (üstüne yazılmaz — yeni deneme için kullanıcıdan yeni etiket istenir). Ses: `ses.sh $D-ag-$E` (EMA, GPU,
kural 10). Öğrenciye açmak yalnız yöneticinin işidir; rapora "yönetici onayı bekliyor" yazılır.
