# KLİNİK MOD (farmakoloji + dahiliye) — sesli ders kuralları ve hattı (kullanıcı kararı 2026-12-09)

Tek kaynak. Farmakoloji derslerinin `<tam anahtar>-klinik` sürümü bu belgeyle üretilir; tam içerik işçisinin süre, kelime,
çapa ve ara soru kuralları burada GEÇERLİ DEĞİLDİR. Giriş betiği: `scripts/hat/klinik_mod/klinik.py`.

## 1. Amaç
Farmakoloji sınavı zordur: çıkmış sorular kadar **klinik soru** sorulur. Klinik soru, hastayı ve hastalığı anlatıp uygun ilacı
seçtirir ya da eletir; yan etkiden endikasyona kadar kliniği ilgilendiren her bilgi sorulabilir. Klinik mod dersi:
- PDF'teki her metni, tabloyu ve görseli **eksiksiz** anlatır (konuyu ilgilendirdiği sürece hiçbir satır atlanmaz),
- **ilkokul çocuğuna anlatır gibi** basit anlatır: açık nokta kalmaz, her yeni terim ilk geçtiği yerde tanımlanır,
- her ilacı **klinik eksenlerle** pekiştirir, her parçayı **klinik vaka** ve **ilgili çıkmış soru** ile bitirir.
Süre ve kelime sınırı YOKTUR (10 dk da olabilir 80 dk da; 20 bin kelime de olabilir). Dolgu da yoktur: her cümle yeni bilgi.

## 2. Yasak olan / gerekmeyen (token ve hata kaynağı)
Çizim, çapa, lazer, ara soru sayfası, örnek soru dosyası, çözücü, önem listesi, Öğren destesi, ayrı değerlendirme turu YOK.
Yazar JSON, kimlik, slayt çapası, okunuş yazmaz — bunları betik yapar (`klinik.py birlestir`). Ajan girdisi tek dosyadır
(`klinik/parca_NN.girdi.md` + kısa yazar kopyası `docs/KLINIK_YAZAR.md`; bu belge yazara verilmez, §2–§4/§8 değişince yazar kopyası da güncellenir); ham PDF, V1 anlatımı, başka belge okunmaz. Kaynak dışı tıbbi bilgi YOK (kural 4):
her bilgi slayttan, görselden, öğrenci notundan/hoca sesinden ya da verilen çıkmış sorudan gelir. Klinik eksende kaynakta
yazmayan çıkarım yapılmaz; kaynaktaki bilgi klinik dile çevrilir ("kıkırdak hasarı yapar" → "bu yüzden çocukta ve gebede
seçilmez").

## 3. Anlatım kuralları (yazar)
1. **Sıra:** sayfa sırasıyla, her sayfa kendi `## S: <no>` başlığıyla. Her sayfanın her satırı anlatılır; tablonun her hücresi
   (eksen eksen, §3.12), görsel (PNG verilmişse Read ile bak) içindeki bilgiyle. İçeriksiz sayfa (kapak, alıntı, kaynakça) `## S: <no> atla: <neden>`.
2. **Basitlik (zorluk kolay–orta):** cümle en çok 18 kelime (betik 22'de keser); bir cümlede bir bilgi. Terimi önce gündelik
   sözle söyle, sonra adını ver ("bakterinin çoğalmasını durduran, yani bakteriyostatik"). Mekanizmayı adım adım, neden–sonuç
   zinciriyle anlat. Benzetme yalnız doğruysa ve kısa ise. Ölçüt: Ateşman okunabilirliği ≥ 50 (kapı ölçer).
3. **Klinik eksenler (her ilaç/grup için kaynak izin verdiği kadar):** en çok kullanıldığı klinik tablo; en etkili olduğu klinik;
   kullanılamayacağı/kontrendike olduğu durum; en zararlı olduğu klinik (risk grubu: çocuk, gebe, yaşlı, böbrek/karaciğer
   yetmezliği, G6PD, etkileşim); ne zaman ve neden seçilir; benzerlerinden farkı ve ayırt edici özelliği; dikkat edilecek nokta
   (izlem, doz ayarı, etkileşim). Bunlar ayrı başlık listesi değil, anlatımın içinde "bu yüzden klinikte…" diye bağlanır.
4. **Vaka paragrafı (her parçada ≥1, `## S: <en ilgili sayfa> vaka`):** kısa hasta öyküsü (yaş, cinsiyet, yakınma, ek durum)
   → soru ("hangi ilacı seçersin / hangisini vermezsin?") → cevap → neden (ve en çok karıştırılan seçenek neden yanlış).
   Vaka bilgisi kaynaktaki endikasyon/kontrendikasyon/yan etkiden kurulur.
5. **Çıkmış paragrafı (`## S: <sayfa> cikmis`):** parça girdisindeki ilgili çıkmışlardan konuyu en iyi öğretenler sesli
   anlatılır, **okunmaz** (H802, kullanıcı kararı 2026-12-09): soru kökü ve şıklar söylenmez; öğretmen/doktor gibi
   **sınavın neyi yokladığı → çözmek için ne bilmek gerektiği → nedeni (mekanizma) → en çok karıştırılan nokta** anlatılır
   ("Sınavda sülfonamidin yenidoğanda neden verilmediği soruldu. Bunu çözmek için bilmen gereken: …, çünkü …").
   "banka", "soruda", "şık", "doğru cevap", "soru kökü" sözcükleri ve "şöyle bir soru soruldu" kalıbı YASAK (kapı `[cikmis_uslup]`).
   Aynı bilgiyi yoklayan çıkmışlar tek paragrafta toplanır. `dogrulanmis=evet` olan çıkmışın bilgisi anlatılan cümlenin sonuna
   `[ç:<id>]` konur ve hemen ardından özgün bir uyarı cümlesi gelir ("… çıkmış sınavda sorulmuştur."); doğrulanmamış
   çıkmışta `[ç:]` konmaz (H96).
6. **Giriş/son tekrar:** ilk parça 3–6 cümlelik yol haritası (dersin ilaç grupları ve klinik önemi); son parça `# B: Son tekrar`
   bölümünde en kritik 8–15 klinik bilgiyi kısa cümlelerle toplar (yeni bilgi yok).
7. **Dil ve imla:** sade, saygılı öğretmen dili, "sen" hitabı. Türkçe imla (TDK), ilaç adı Türkçe yazımla (siprofloksasin,
   sülfametoksazol). Rakam, yüzde, Yunan harfi, parantez yazılabilir — betik okunuşa çevirir; ama kesir/oran ("5:1"), birim
   ("mg/kg"), aralık sözle yazılır ("beşe bir oranında", "kilogram başına miligram"). Kısaltma ilk geçtiğinde açık adıyla;
   sesli metinde mümkünse açık ad. Kısaltma hep standart yazımıyla yazılır (UDP, ALT); okunuşunu yazar yazmaz, betik
   genel kullanımda söylendiği gibi okur (UDP → "Udepe", HIV → "hiv"; H803), tireli kısaltmada tirede kısa durak verir (B-UGT → "Be, Ugete"; H809). Yasak: markdown, madde imi, "slaytta/PDF'te", "hoca vurguladı" (kanıtsız), çeviri mecaz
   (imza, motor, fren, anahtar oyuncu), "bu ilaç/bu durumda" diye adsız paragraf açılışı, papağan tekrar.

7b. **Slaytın sözcükleri (kullanıcı kararı 2026-12-10, H805):** PDF takibi sesteki cümleyi slayttaki satıra SÖZCÜKLE bağlar.
   Slayttaki her madde, anlatıldığı cümlede **slaytta yazan adıyla** anılır; sade anlatım o adın yanına gelir, yerine
   geçmez ("Benign rekürren intrahepatik kolestaz, yani iyi huylu ve tekrarlayan tür"; yalnız "iyi huylu tekrarlayan
   kolestaz" değil). Listeyi tek sözcükle özetleme ("sızıcı hastalıklar"): granülomatöz hastalıklar, karsinom, lenfoma,
   amiloidoz adlarıyla sayılır. Slaytta kısaltma varsa (TPN) cümlede kısaltma da geçer. Seste adıyla geçmeyen madde PDF'te
   işaretlenemez; takip kapısı T8 bunu sayar (>%25 UYARI).

8. **Dahiliye (iç hastalıkları, kullanıcı kararı 2026-12-09):** klinik eksenler hastalık için: hastayı nasıl tanırsın (en tipik
   tablo, alarm bulgusu); en çok neyle karışır ve nasıl ayırırsın; hangi test ne zaman, neden (ilk test / kesin tanı); tedavide
   ilk seçim, ne zaman neyi vermezsin; komplikasyon ve acil durum; sınavda tuzak. Vaka: hasta öyküsü → "tanın ne / ilk ne
   yaparsın / hangi tetkik?" → cevap → neden. Sınırlama yok, ama her bilgi dersin içinde **bir kez** anlatılır.
9. **Kendi içinde tekrar YOK (kullanıcı kararı 2026-12-09):** önceki parçada anlatılan bilgi yeniden anlatılmaz, yalnız bir
   cümleyle bağlanır ("az önce gördüğümüz portal hipertansiyon burada da…"). Sayfa dizini (`icindekiler.md`) hangi bilginin
   hangi parçada olduğunu gösterir. Kapı ≥%80 ortak köklü cümleyi `[tekrar]` HATA sayar ("Son tekrar" bölümü hariç).
10. **Hoca sesi ve öğrenci notu:** girdide "Hocanın bu sayfalarda söyledikleri" dökümü ve "ÖĞRENCİ NOTU" görseli (slayta
   derste elle yazılan ekler) varsa ikisi de anlatıma işlenir: hocanın örneği, açıklaması, "sınavda sorarım" uyarısı;
   notun eklediği bilgi. Döküm konuşma dilidir — bilgiyi al, sözü kopyalama; anlaşılmayan yeri yazma. "Hoca vurguladı" yalnız
   dökümde açıkça söylendiyse. Kaynak dışı bilgi yine YASAK (kural 4: kaynak = slayt + hoca sesi + öğrenci notu).

11. **Öğreten akış (kullanıcı kararı 2026-12-11; ek bölüm/tur YOK, aynı yazımda):** madde okur gibi değil öğretmen gibi.
   Parça ilk cümlede neyi çözeceğini söyler ("Bu bölümde … neden … ayıracağız."). Yeni konu/ilaç çoğu kez soruyla açılır
   ("Peki bu ilaç böbreğe neden zarar verir?"). Cümleler bağlaçla zincirlenir (çünkü, bu yüzden, oysa, peki); kısa ve orta
   cümle dönüşümlü. İlaçta zincir: mekanizma → etki → yan etki → kimde verilmez (kaynak izin verdiği kadar). Benzer ilaç/
   hastalık bitince tek "ikisini nasıl ayırırsın" paragrafı. Vakada cevaptan önce tek ipucu cümlesi ("İpucu: yaşına bak.").
   Sık karışan nokta "Tuzak:" ile açılan tek cümle. Uzaktaki bilgiye dönüş "Hatırla:" ile açılan tek cümle (tekrar sayılmaz).
   Soru/bağlaç akışı kaynağı anmaya döndürülmez: "Slayttaki…/Slayt söylüyor" YASAK (kapı `[uslup]` HATA, H815); slayttaki ad kullanılır (§7b).

12. **Yön verme, mekanizma bağı, eksenli tablo (kullanıcı kararı 2026-12-12; ek tur YOK):** her bölüm ilk 3 cümlede harita
   ("… göreceğiz"), son 2 cümlede "Kısacası:" toparlaması (son tekrar hariç); sayılı iskelet ("İki nedeni var. Birincisi…").
   Yan etki/kontrendikasyon mümkünse mekanizmaya "çünkü/bu yüzden" ile bağlanır (kaynakta yoksa uydurulmaz). Karşılaştırma
   tablosu ilaç ilaç değil eksen eksen anlatılır (her hücre yine anlatılır). Betik ölçüsü `kapi_rapor.json` `yon`
   (harita, toparlama ≥%80 bölüm; mekanizma bağı ≥%50) yalnız UYARI. Taban (2026-12-12, eski dersler): harita/toparlama
   ≈0, bağ %14–43. Önce TEK derste dinletilir (§8).

## 4. Yazar çıktı biçimi (`klinik/parca_NN.md`)
```
# B: Sülfonamidlerin etki mekanizması
## S: 6
Bakteriler çoğalmak için folik asit adlı bir vitamini kendileri üretmek zorundadır.
Sülfonamidler bu üretimin ilk basamağını durdurur. [ç:be2d8c6f55c3]
Bu bilgi çıkmış sınavda sorulmuştur.
## S: 9 vaka
Yirmi beş yaşında, gebeliğinin son ayındaki bir kadın idrar yolu enfeksiyonuyla geliyor. …
## S: 1 atla: kapak alıntısı
```
Satır başına bir ya da birkaç cümle; boş satır serbest. Başka işaret, JSON, kimlik YOK.

## 4b. V1'i olmayan ders (yalnız klinik sürüm) ve kaynak hazırlığı
- `meds_temp/ogrenci_ders/<k>/orijinal.pdf` + `sayfalar.json` (pdftotext sayfa başına) + `klinik/meta.json`
  (`key` tam anahtar EKSİZ, `no`, `baslik`, `deckId` = `k3p-<key>`, `dosya` {path, name, pages, fileId}); sanal deste
  `src/services/lecturePdfLocator.ts` `SANAL_DESTELER` ve PDF `meds_downloads/drive_root/<path>` (yerel + Oracle).
- Hoca sesi: `scripts/uretim/ogrenci_drive/hoca_dokum_gpu.sh <ses> klinik/hoca.json` (GPU, ders başına ~2 dk); `hazirla`
  dökümü 120 kelimelik pencerelerle slayt köklerine göre parçalara dağıtır (parça başına ≤1400 kelime).
- Öğrenci notu (slayt çıktısına pembe kalemle yazılmış PDF): `klinik/ogrenci_not/not_sNN.png` yalnız mürekkepli sayfalar
  (renk sayımı; tam not PDF'i yazara okutulmaz — token).

## 4c. Dış ajan sürümü (Codex, ChatGPT, Luna… — AGENTS 24, H826/H827)
Ders yerine `<k>-ag-<etiket>` yazılır (`klinik.py hazirla k3-01-ag-luna`). Kaynak, görsel atomları, çıkmış ve cümle kimlikleri
tabandan (`k3-01`) gelir; çıktı `meds_temp/ogrenci_ders/<k>-ag-<etiket>/klinik/`, yayın anahtarı `<k>-ag-<etiket>`
(`-klinik` sürümüne yazılmaz, `yalniz-yonetici` doğar). Taban klasörü kopyalanmaz. `klinik.py istem` talimat + girdiyi tek
dosyada verir. `yayinla` ön koşulu: kapı 0 HATA + `denetim_<etiket>.json` GEÇER (yazar olmayan denetçi) + `ajan.json` (model adı).
Ajan sürümünde ek UYARI: Ateşman < 70. Ajanın okuduğu tek belge: `docs/DIS_AJAN_SESLI_DERS.md`.

## 5. Aşamalar (sıra; ölçüm her aşamada `scripts/hat/tam_hat/olcum.py basla|bitir <ders> klinik_<aşama>`)
| # | aşama | kim | komut / çıktı | kapı |
|---|---|---|---|---|
| K0 | hazırlık | betik | `klinik.py hazirla <k>` → `klinik/parca_NN.girdi.md`, `plan.json`, `gorsel/` | — |
| K1 | yazım | parça başına 1 `icerik-yazar` ajanı (paralel, Sonnet; tur tavanı 12) | `parca_NN.md` | — |
| K2 | birleştirme | betik | `klinik.py birlestir <k>` → `konusma_v2.json` (okunuş, çapa, kimlik) | — |
| K3 | kapı | betik | `klinik.py kapi <k>` | 0 HATA |
| K4 | onarım | yalnız hatalı cümleler, YENİ kısa `icerik-yazar` (kapıyı ana oturum koşar) | `parca_NN.md` düzelt → K2–K3 | 0 HATA |
| K5 | denetçi | ders başına 1 `icerik-denetci` ajanı (tur tavanı 20; `konusma_metni.md` okur, JSON değil) | tıbbi doğruluk + kaynak + vaka mantığı + öğreticilik (§3.11: kopuk madde dizisi, eksik ilaç zinciri/ayırt paragrafı; yalnız en kötü ≤5 yer); bulgu → K4 | GEÇER |
| K6 | yayın + ses | betik | `klinik.py yayinla <k> [--yerel]` → EMA GPU (§6) → cümle/kelime zamanı → `pdf_isaret --zorla` → `takip_kapisi` | 0 HATA |
| K7 | canlı | betik | commit (`--only`) + `dagit.sh --sessiz` + Oracle `dersler.json` kaydı + `cumle_zaman isaret kelime_zaman klip_zaman v2 ses/<key>` rsync + Oracle `kayit.json`a ses kaydı (yoksa "sesi henüz yok", dagit taşımaz, H790) | 200 |

Kapı (`klinik.py kapi`): anlatım kapısı sınırsız kipte (`MEDS_METIN_MAX_W` yüksek, `MEDS_CAPA_BOS_TAVAN=1.0`; imla, okunuş,
üslup, yineleme aynen) + kapsam (her sayfa anlatıldı ya da gerekçeyle atlandı) + doğrulanmış çıkmışların hepsi işaretli +
yalnız doğrulanmış `[ç:]` + parça başına ≥1 vaka + cümle ≤ 22 kelime + Ateşman ≥ 50 (bölüm < 40 HATA) + `[ic_not]` (iç
süreç/doğrulama dili öğrenci metninde, H826). Rapor `klinik/kapi_rapor.json` (`uyari`, `cikmis_anlatilmayan` alanlarıyla; ajan
konsolu değil bunu okur). Kalıp açılış (aynı üç sözcükle ≥5 cümle) UYARI. Akış ölçüsü (§3.11, betik, token yok, yalnız UYARI): soru/bağlaç/ipucu oranı + cümle uzunluğu
sapması → `kapi_rapor.json` `akis`; UYARI K4'ü tetiklemez (yeniden yazım turu açılmaz), yalnız sonraki dersin kural ayarına girer.

## 6. Ses (EMA, GPU — kural 10 istisnası, klinik modda tam yetki)
Tek komut: `bash scripts/hat/klinik_mod/ses.sh <tam anahtar>-klinik …` (aşağıdaki yordamın hepsini yapar).
EMA her zaman GPU'da: `meds-ema` durdurulur, yerel işçi `MEDS_EMA_SUNUCU=http://127.0.0.1:3000 bash
scripts/uretim/patoloji_cozucu/cozucu_ses_gpu.sh <abs>/scripts/uretim/sesli_anlatim/ema_isci.py bekle` ile koşar, bitince PID ile
durdurulup `meds-ema` geri açılır (`pkill -f` kendi kabuğunu öldürür). Kelime zamanı GPU'da `.venv-hizala` + `LD_LIBRARY_PATH`
(H792). Uzun ders kuyrukta beklemez: ses işi yalnız bu dersin anahtarı için koşar. Koruyucu kapalıysa açılır; CPU'ya düşülmez.

## 7. Arayüz
`-klinik` eki ders sürümüdür (`CD_SURUM_RE`): ana dersin altında "KLİNİK" adıyla seçilir, varsayılan (güncel) sürüm olmaz,
ayrı ders sayılmaz. Başlık `<ders> · Klinik mod`.

## 8. Tek seferde doğru (yeniden çalışmayı önleyen kurallar — H795)
- Mekanik kapı hataları (rakam, simge, parantez, Yunan, çapa, kimlik, çok cümle) yazara bırakılmaz; betik çevirir/atar.
- Yazar yalnız kendi parçasını yazar; parçalar paralel, girdi ≤ 8 sayfa / ≈1.600 slayt kelimesi (eksiksiz yazılabilir boy).
- Kapı hatası olan parça yeniden yazılmaz, yalnız hatalı cümle düzeltilir.
- Zorluk hedefi yazımın kuralıdır (cümle ≤ 18 kelime, terim önce tanım) — sonradan sadeleştirme turu gerekmez.
- Paragraf "Bu sayfadaki tablo…" diye açılmaz; tablonun adıyla açılır ("Sülfonamidlerin kullanım tablosu …", H434).
- Çıkmış uyarısını yazar genel kalıpla yazarsa ya da hiç yazmazsa betik V1'in özgün uyarısını koyar; yazar kalıp çeşitlemekle uğraşmaz.
- Tablo satırlarında aynı kısa hüküm tekrar ederse betik önceki cümleyle birleştirir (bilgi kaybı yok).
- Paragraf (= EMA klibi) en çok 150 kelime; uzun tablo anlatımını betik cümle sınırından böler (H796, GPU belleği).
- İnce ajan (H806): yazar/denetçi `.claude/agents/icerik-yazar|icerik-denetci` türüyle başlatılır (genel ajan ~64k token sabit
  bağlam taşır; klinik yazarda harcamanın %64'üydü). Ajan kapı koşmaz; kapı → hatalı cümle listesi → yeni kısa ajan.
- Yeni kural ya da yeni branş önce TEK derste: ses üretilir, kullanıcı dinler, onaydan sonra toplu üretim (H802: onaysız 11 dersin metni ve sesi yenilendi).
- Görsel süzgeci (2026-12-12): yazı şeridi (en/boy > 4 ya da boy < 130 px), smask ve şablon görseli yazara gitmez; PNG 512 px.
  k3-05 30 → 16, k3-06 26 → 6 görsel sayfa. Slayttaki renkli vurgu pdftotext'te kaybolur (bilinen sınır).
- Tur ölçümü: K1/K4 bitince her ajanın tur sayısı `olcum.py bitir … --tur <en çok> --not "turlar: 2,3,…"`; >3 turlu parça
  brif/girdi sorunu sayılır, nedeni sonraki derse işlenir.
- Bilinmeyen kısaltma kapıda HATA verirse `src/data/kisaltma_sozluk.json`'a okunuşu eklenir (yazar değil, ana oturum).

## 8b. İlk koşu ölçümü (2026-12-09, k3-05/06/31)
| ders | sayfa | parça | kelime | ≈dk | Ateşman | vaka | yazım token | ilk kapı HATA → elle |
|---|---|---|---|---|---|---|---|---|
| k3-05 | 37 | 6 | 7.842 | 65 | 66,0 | 21 | 621k | 20 → 1 |
| k3-06 | 40 | 6 | 6.777 | 56 | 67,2 | 13 | 610k | 26 → 1 |
| k3-31 | 58 | 8 | 11.462 | 95 | 65,4 | 24 | 812k | 34 → 2 |
Yazım duvar saati ~2,5 dk (paralel). Eski tam hatla karşılaştırma: ders başına ~1,5M token ve 330–700 ilk kapı hatası.

## 9. Yol haritası
- Kurul 3 farmakoloji (k3-05, k3-06, k3-31) ilk klinik sürüm 2026-12-09.
- Sonraki: Kurul 2 farmakoloji dersleri (yalnız kullanıcı isterse); öğrenci notu / hoca sesi geldiğinde parça girdisine eklenir.
- Ölçüm defteri (`meds_temp/hat_olcum/asamalar.jsonl`) her derste K1/K4/K5 token ve hata sayısıyla doldurulur; K4 turu
  0'a inene dek kurallar §3/§8'e işlenir.
