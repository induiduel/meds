# Sesli soru çözücü — 2. adım: soru denetimi + açıklama + ses metni (yazar ajan talimatı)

> ⚠️ **Şık açıklama standardı (ZORUNLU, 2026-10-18):** her şık açıklaması kavramın ne olduğunu, ne işe yaradığını ve bu soruyla
> bağını anlatır; "bu sorunun cevabı değil / … olarak geçmez" gibi geçiştirme HATA'dır. Ayrıntı ve kaynak sırası: `meds/docs/SIK_ACIKLAMA_STANDARDI.md`.
> ⚠️ **Türkçe üslup standardı (ZORUNLU, 2026-10-18):** metin doğal, eksiksiz ve anlaşılır Türkçe olur; çeviri mecaz ("imzası",
> "motoru", "freni") ve iç etiket ("Ayrım cümlesi:", "Akılda tut:", "Mantığı şudur:") YASAK. Ayrıntı: `meds/docs/TURKCE_USLUP_STANDARDI.md`.

> ⚠️ **Öğretici standart v2 (ZORUNLU, kullanıcı kararı 2026-12-12):** şık açıklaması 3–5 cümle / 35–95 kelime (ne → ne yapar ve
> neden → soruyla bağı → en çok karıştırılan kavramla fark ya da "peki neden?" sorusunun yanıtı); çözüm 3–6 cümle / 35–120 kelime
> (ana bilgi → mekanizma → ayırt edici ölçüt → akla gelecek soru). Dolgu YASAK (H793). Ayrıntı: `SIK_ACIKLAMA_STANDARDI.md` §v2.
> Aşağıdaki eski sayılar (siklar 6–36, cozum 10–42) yalnız 2026-12-12 öncesi derslere dokunurken geçerlidir.

> ⚠️ **`cozucu_ders/<kod>.json` türetilmiş gelir (H810, 2026-12-10):** `cozucu_turet.py` kökü, şıkları, şık açıklamalarını, çözümü ve
> okunuşları örnek soru dosyasından kurar. O dosyada YALNIZ `ipucu` (metin + ses) ve `kontrol` alanını doldur, `<DOLDUR>` kalmasın;
> başka alanı ancak ana oturumun verdiği kapı hatası o alanı gösteriyorsa değiştir. `cozucu/<kod>.json` (önem örnekleri + çıkmış) aşağıdaki gibi baştan yazılır.

Çalışma klasörü: `/home/indu/medsor/meds_temp/spot_cozucu/<brans>/`. 1. adımın çıktısı `onem/<kod>.json` hazır (maddeler, maddelerdeki
`ornek` soruları, maddelerin `cikmis` listeleri, `elenen_cikmis`). Çıkmış soruların tam metni `cikmis/<kod>.json`'da (temsilciler).
Ders PDF metni `pdf_metin/<kod>.md` — **tek kaynak**, baştan sona oku.

Öğrenci tam ekran bir "soru çözücü" ile dersin sorularını çözer (örnek + çıkmış karışık, 20–40 soruluk setler). Anlatım YOK, yalnız soru.
Asistan (EMA, Türkçe kadın sesi; metin harfi harfine okunur) soruyu ve şıkları okur. Öğrenci şık seçer ya da yardım düğmelerine basar:
- **İpucu** → `ipucu` okunur (cevabı söylemeden düşündürür).
- **Bir yanlışı ele** → rastgele bir yanlış şık vurgulanır, `siklar[harf]` okunur, şık elenir.
- **Çözümü dinle** → şıklar A'dan E'ye tek tek vurgulanıp `siklar[harf]` okunur, sonra "Doğru cevap X, <şık>." + `cozum` okunur.
- Yanlış şık seçerse "Yanlış." + o şıkkın `siklar` açıklaması; doğruyu seçerse "Doğru!" + `cozum`.
Bu yüzden her `siklar` açıklaması **tek başına** anlaşılır olmalı (önce/sonra ne çalınacağını varsaymaz).

## Hangi sorular
- `onem/<kod>.json` → her maddenin her `ornek` sorusu: `ref` = `"o:<madde_id>:<sıra>"` (sıra 1'den; ör. `o:e07-03:1`), `tur: "ornek"`,
  `onem_id`, `zorluk` örnekteki gibi.
- Maddelerin `cikmis` listelerindeki her çıkmış temsilci (bir kez): `ref` = `"c:<id>"`, `tur: "cikmis"`, `onem_id` = bağlandığı ilk madde,
  `sinav` = temsilcinin `sinav` alanı. `soru` = temsilcinin `kok`u; `soru`, `secenekler`, `dogru` **BİREBİR** kopyalanır (yazım hatası bile
  düzeltilmez; yalnız baş/son boşluk).
- `elenen_cikmis`teki sorular ALINMAZ.
  ⚠️ **Kurul 2+ (H765, kullanıcı kararı 2026-12-03):** çıkmış ELENMEZ. Ders dışıysa başka K2 dersi / ders notu / yerleşik bilgiyle
  çözülür (`kaynak_notu: {tur: bu_ders|baska_ders|ders_notu|genel, ders, sayfa}`); anahtar ders anlatımıyla çelişirse `dogru` düzeltilir,
  `anahtar_orijinal` yazılır, çözümde fark söylenir. `elenen_cikmis`e yalnız `tekrar:<id>`, çözülemeyecek kadar bozuk kök, iki doğru şık girer.

## Kesin kurallar
1. **Tek kaynak ders PDF'i.** Açıklamalardaki her tıbbi bilgi PDF metninde geçmeli (aynı ya da açıkça eşdeğer ifade). Kitap/genel bilgi
   ekleme, sayı uydurma. Bir çeldirici kavram PDF'te hiç yoksa bilgi UYDURMA; aynı kurulun diğer dersleri/ders notlarından kavramın ne olduğunu ver (`meds/docs/SIK_ACIKLAMA_STANDARDI.md`), ayrıca PDF'teki
   doğru bilgiyi öğret (sorunun sorduğu özelliğin gerçekte neye ait olduğunu söyle).
2. **Önce soruyu denetle (hatasızlık).** PDF'e göre doğru cevap tartışmasız tek doğru mu? Başka şık da doğru sayılabilir mi? Kök belirsiz mi?
   - Örnek soruda sorun varsa en küçük düzeltmeyi yap ve AYNI düzeltmeyi `onem/<kod>.json`'daki örneğe de yaz (iki dosya aynı kalmalı);
     `kontrol: {"durum": "duzeltildi", "not": "neyi neden değiştirdin, PDF s. n"}`. Sorun yoksa `kontrol: {"durum": "tamam"}`.
   - Çıkmış soruyu DEĞİŞTİRME. Anahtar PDF'le çelişiyorsa ya da PDF kapsamı dışındaysa soruyu alma: `onem/<kod>.json`'da maddelerin
     `cikmis` listesinden çıkar, `elenen_cikmis`e `{id, neden, not}` ekle; örnek sayısı alt sınırın altına düşerse yeni örnek soru ekle
     (TALIMAT_ONEM.md kurallarıyla) ve `onem_dogrula.py`'yi yeniden geçir.
3. **Öğrenciye dönük dil:** "PDF", "kaynak", "slayt", "ders notu", "talimat", "ipucu", "çeldirici", "şık" (hiç kullanma; asistan harfleri
   kendisi söyler), "A şıkkı" gibi harf anma YASAK. Soru numarası okunmaz. "Hoca", "sınavda şu yıl" yok. Kısa, net, öğretici; dolgu sözcüğü yok.
4. **Öğretici (v2):** `siklar` 3–5 cümle (35–95 kelime), `cozum` 3–6 cümle (35–120 kelime); eski derste 2–3 cümle (20–55 kelime): şıktaki kavram ne, ne işe yarar, bu soruda neden doğru/yanlış — `meds/docs/SIK_ACIKLAMA_STANDARDI.md`; `ipucu` kısa kalır.

## Alanlar (soru başına)
- `ref`, `tur`, `onem_id`, (`zorluk` | `sinav`), `kontrol`, `soru`, `secenekler` {A..E}, `dogru`.
- `kok_ses`: kökün ses biçimi (anlam birebir aynı; şıkları içermez). Öncüllü sorularda öncüller de köke dahildir ("Bir, … İki, …").
- `secenek_ses`: {A..E} her şıkkın ses biçimi (yalnız şık metni; harf yok). "I ve III" → "bir ve üç"; "Yalnız II" → "yalnız iki".
- `ipucu`: {metin, ses} — TEK cümle, 6–24 kelime. Cevabı söylemez; doğru şık metnindeki 4+ harfli hiçbir sözcüğün ilk 5 harfi ipucunda
  geçmez; cevabın sayısı geçmez; eşanlamlı ya da tanımla da sızdırmaz. Hangi mekanizmayı/ayırt edici özelliği hatırlamalı, hangi kavram
  çiftini ayırmalı — onu söyler.
- `siklar`: {A..E} her şık için {metin, ses} — 1–2 cümle, 6–36 kelime:
  - Yanlış şık: şıktaki kavramla başla, PDF'teki gerçek özelliğini söyle, neden bu sorunun cevabı olmadığını göster.
  - Doğru şık: şıktaki kavramla başla, "doğru" sözcüğünü içersin, neden doğru olduğunu söylesin.
  - "Hangisi yanlıştır/değildir" sorularında doğru şıkkın açıklaması: ifadenin neden yanlış olduğu + "bu yüzden doğru cevaptır"; diğer
    şıklarda ifadenin neden doğru olduğu (yani cevap olmadığı).
  - Öncüllü sorularda şık açıklaması hangi öncülün doğru/yanlış olduğunu söyler.
  - Her açıklama o şıkka özgü; beş açıklama birbirini tekrar etmez. Sayılar PDF'teki gibi.
- `cozum`: {metin, ses} — 1–2 cümle, 10–42 kelime: sorunun öğrettiği ana bilgi + ayırt edici nokta. "Doğru cevap …" diye BAŞLAMA.
- `sayfa`: sorunun bilgilerinin geçtiği PDF sayfaları (`[26, 33]`), en az 1.

## Çift biçim: `metin` (ekranda) ve `ses` (EMA okur)
İkisi aynı içerik, yalnız yazım farklı.
- `metin`: normal Türkçe yazım; kısaltma, sayı, simge serbest (`ÜSE`, `%30`, `≥10⁵`). `**kalın**` ile en kritik 1 terim. Parantez kullanma.
- `ses` (ve `kok_ses`, `secenek_ses`):
  - **Sayılar ve simgeler yazıyla:** "%10" → "yüzde on", "1–2" → "bir ile iki", "≥10⁵ CFU/ml" → "mililitrede on üzeri beş ya da daha fazla
    koloni", "2 g" → "iki gram", "x2" → "günde iki kez" (PDF'te öyleyse), "~700" → "yaklaşık yedi yüz", "≥" → "eşit ya da büyük".
    Rakam (0–9), %, /, →, ±, ≈, ~, <, >, =, +, ⁺, parantez, köşeli parantez, `*`, `#`, `:`, `;`, tırnak, `|` (durak hariç) YASAK.
    `:` ve `;` yerine virgül ya da nokta. Roma rakamı sayıyla ("tip iki", "öncül üç").
  - **Kısaltmalar harf harf, Türkçe harf adlarıyla, boşlukla ayrık:** A a, B be, C ce, Ç çe, D de, E e, F fe, G ge, H ha, I ı, İ i, J je,
    K ka, L le, M me, N ne, O o, Ö ö, P pe, R re, S se, Ş şe, T te, U u, Ü ü, V ve, Y ye, Z ze, Q ku, W çift ve, X iks.
    Örnekler: HIV → "ha i ve", HPV → "ha pe ve", HSV → "ha se ve", CMV → "ce me ve", ÜSE → "ü se e", CYBE → "ce ye be e", PID → "pe i de",
    VUR → "ve u re", PCR → "pe ce re", ELISA → "e le i se a" (yerleşik okunuş "elayza" de olur), MRSA → "me re se a", VRE → "ve re e",
    ESBL → "e se be le", CRP → "ce re pe", BT → "be te", USG → "u se ge", IVP → "i ve pe", ESWL → "e se çift ve le", PNL → "pe ne le",
    DMSA → "de me se a", ADH → "a de ha", DDAVP → "de de a ve pe", IM → "i me", IV → "i ve", PO → "pe o".
  - Yalnız şu yerleşik okunuşlar kelime gibi kalır: AIDS → "eyds", TORCH → "torç", COVID-19 → "kovid on dokuz", SARS-CoV-2 → "sars ko ve
    iki"; VDRL → "ve de re le", RPR → "re pe re" harf harf.
    Bunların dışında kısaltmayı birleştirme, kelime gibi okutma ("hıv", "üse", "denea" YASAK).
  - Türkçe açılımı yerleşik ve kısaysa açılımı kullanabilirsin (ÜSE → "üriner sistem enfeksiyonu", CYBE → "cinsel yolla bulaşan
    enfeksiyon"), ama cevabı ele verecekse kullanma.
  - **Latince/İngilizce adlar Türkçe okunuşla:** "Treponema pallidum" → "Treponema pallidum", "Chlamydia trachomatis" → "Klamidya
    trakomatis", "Neisseria gonorrhoeae" → "Nayseriya gonore", "Escherichia coli" → "Eşerişya koli", "Proteus mirabilis" → "Proteus
    mirabilis", "Klebsiella" → "Klebsiella", "Staphylococcus saprophyticus" → "Stafilokokus saprofitikus", "Trichomonas vaginalis" →
    "Trikomonas vajinalis", "Candida" → "Kandida", "Gardnerella" → "Gardnerella", "Mycoplasma" → "Mikoplazma", "Ureaplasma" →
    "Üreaplazma", "Pseudomonas" → "Psödomonas", "Enterococcus" → "Enterokok", "ceftriaxone" → "seftriakson", "Jarisch-Herxheimer" →
    "Yariş Herksaymır". Yerleşik Türkçe tıp yazımı ("siprofloksasin", "nitrofurantoin", "fosfomisin").
  - **Yunan harfleri:** α alfa, β beta, γ gama. "β-laktam" → "beta laktam".
  - **Duraklar:** cümle sonu nokta. Vurgudan önce kısa durak ` | ` — cümle başına en çok bir; çoğu cümlede hiç gerekmez.
  - 25 kelimeden uzun ses cümlesini ikiye böl. Büyük harfli kısaltma, `**` ya da karışık harf (IgG, mRNA) seste YASAK.

## Çıktı — `cozucu/<kod>.json`
```json
{"kod": "e07", "sorular": [
 {"ref": "o:e07-03:1", "tur": "ornek", "onem_id": "e07-03", "zorluk": "orta", "kontrol": {"durum": "tamam"},
  "soru": "…", "secenekler": {"A": "…", "B": "…", "C": "…", "D": "…", "E": "…"}, "dogru": "C",
  "kok_ses": "…", "secenek_ses": {"A": "…", …}, "ipucu": {"metin": "…", "ses": "…"},
  "siklar": {"A": {"metin": "…", "ses": "…"}, …}, "cozum": {"metin": "…", "ses": "…"}, "sayfa": [3]},
 {"ref": "c:c1b740ecd59e", "tur": "cikmis", "onem_id": "e07-01", "sinav": "2020-2021 Kurul 1", "kontrol": {"durum": "tamam"}, …}
]}
```
Sıra serbest (birleştirici ders akışına göre dizer).

## Bitiş
`python3 /home/indu/medsor/meds/scripts/uretim/spot_cozucu/cozucu_dogrula.py cozucu/<kod>.json` → **0 HATA** (ve 1. adım değiştiyse
`onem_dogrula.py onem/<kod>.json` → 0 HATA). UYARI'ları tek tek kontrol et (PDF'te olmayan sayı = büyük olasılıkla hata). Kısaltma okunuşu
denetimi: `python3 /home/indu/medsor/meds/scripts/uretim/patoloji_cozucu/okunus_denet.py cozucu/<kod>.json` (Türkçe açılımla okunanlar burada da
görünür; onlar doğru). JSON'u Python ile yaz (`ensure_ascii=False`, `indent=1`). Yerel GPU/LLM yok. Yalnız kendi derslerinin dosyalarını
yaz; geçici dosyalar `/tmp/claude-1000/spot_<kod>/`.

## Türetilmiş iskelet (H814, 2026-12-10)

`cozucu/<kod>.json` da boş başlamaz: `python3 scripts/uretim/spot_cozucu/cozucu_turet.py <brans> <kod> --onem` kök, şıklar, anahtar,
okunuş ve (örneklerde) çözümü türetir. Yazar `<kod>.ipucu_girdi` okur, tek dosya yazar:
`{"<ref>": {"ipucu": "…", "kontrol": "tamam", "siklar": {"A": "…", … "E": "…"}, "sayfa": [..], "cozum": "<yalnız çıkmışta>",
"kok_ses": "<yalnız kapı okunuş hatası verdiyse>", "secenek_ses": {"D": "…"}}}` → `--onem --ipucu <dosya>` ile işlenir. Doğru şıkta
"doğru" sözcüğü yoksa betik "Doğru cevap budur:" ön ifadesini ekler.

