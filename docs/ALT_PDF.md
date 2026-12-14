# Alternatif (modern) ders PDF'i — kurallar ve hat (kullanıcı kararı 2026-12-14)

Tek kaynak. Klinik mod sesli dersi biten her ders için, konuşma metnine ve dersin orijinal PDF'ine dayanan **ikinci bir PDF**
üretilir. Öğrenci oynatıcıda "Orijinal / Modern" arasında geçer; metin takibi ikisinde de çalışır; ikisi de indirilebilir.
Ajanın okuduğu kısa kopya: `docs/ALT_PDF_YAZAR.md` (§2–§4 değişirse ÖNCE burası, sonra o). Betik: `scripts/hat/klinik_mod/alt_pdf.py`.

## 1. Kim ne yapar
| iş | kim |
|---|---|
| PDF'in tasarımı, düzeni, maddeleri, tabloları, şemaları, özgün çizimleri, `modern.pdf` dosyası | **yazar ajan** (Codex / ChatGPT / Claude) |
| Girdi hazırlığı, HTML→PDF baskısı (yeni üretim), denetim kapısı, önizleme, metin takibi, yayına kopya | **betik** (`alt_pdf.py`) |
| Tıbbi doğruluk + kaynak + çizim doğruluğu denetimi | **yazarı olmayan** denetçi (K5c: ayrı kısa tur, girdi `alt_pdf/denetim_girdi.md`) |
| Onay, dağıtım | **kullanıcı** |
Betik PDF **çizmez**, şablon dayatmaz (ilk taslakta betik şablonu yazılmıştı; kullanıcı düzeltti — H829). Ajan yalnız cümle aralığını verir. Baskıda kartların gerçek koordinatları PDF içine kaydedilir. Sözcük eşlemesi yalnız o kartta yapılır. Eski işaretsiz baskılar için paragraf sayfası kullanılır.

## Anlatım sırası ve baskı

- Kaynağın konu sırasını izle. Her bağımsız alt konuya ayrı kart ayır. Gerekirse sayfayı böl. Yukarıdan aşağı, aynı hizada soldan sağa ilerle. Karar gerekçesini sonraki konunun altına taşıma.
- HTML'de anlatımı karşılayan blokta `data-iz="3"` üçüncü paragrafın tamamıdır. Bölmek için `data-iz="3.1-2"` ve `data-iz="3.3-5"` kullan. Her cümleyi tam bir kez kapsa. Sıra numaraları 1'den başlar. İç içe bağ kurma. Etiketi konumlu bir blokta kullan, tablo için dış kapsayıcı seç.
- “En iyi”, “en sık”, “ilk tercih” gibi doğrulanmış ayrımlar için ayrı `<aside class="bilgi" data-iz="3.3" data-bilgi>` kartı hazırla. Üstünlüğü aynı sözcüklerle yaz. Kime, neye göre ve hangi koşulda geçerli olduğunu göster. İstisnayı saklama. ★ yalnız çıkmış kanıtıdır.
- Ders boyunca kadın ve erkek karakteri en az birer kez, konuyla ilgili bir eylemde çiz. `referans/ikili-2.jpeg` ve gerektiğinde 3–4 numaralı paftaları görsel üretimine referans ver. Paftayı sayfaya kopyalama. Karakterli kart üzerinde `data-karakter="kadin"`, `"erkek"` veya `"kadin erkek"` kullan. Kartın içinde açıklamalı SVG (`aria-label`) veya img (`alt`) bulunur. Diğer kartlarda karakter gerekmez.
- Detay öğrenme amacını izlesin. Mekanizmada ilgili yapıyı, etki noktasını, yönü ve sonucu seçilebilir etiketlerle göster. Olguda ilgili bulgu veya kararı eylem, nesne ve yakın planla ilişkilendir. Yalnız kaynağın desteklediği ayrıntıları çiz. Doğruluk ve karakter benzerliğine denetçi karar verir.


## 2. İçerik kuralları
1. **Kaynak** = konuşma metni (`konusma_v2.json`) + dersin orijinal PDF'i. Dışına çıkılmaz (AGENTS 4). Yeni sayı/doz/ilaç/sınıflama yok.
2. **Kapsam** — onaylı anlatımdaki her paragrafın ana bilgisini koru. Elenen ayrıntıları orijinalden geri taşıma.
3. **Konuşmanın sözcükleri:** terim, ad ve sayı konuşmadaki yazımıyla (takip sözcükle bağlanır; eş anlamlı işaretlenemez).
4. **Sıra:** konuşma sırası izlenir. Dersin sonunda tek özet/karşılaştırma sayfası serbest.
5. **Gerçek metin katmanı:** bilgi görsele gömülmez; şema/tablo yazısı seçilebilir metindir.
6. **Çıkmış bilgi** yerinde, bir kez, küçük "Sınavda soruldu" işaretiyle; banka kökü/şık/yıl dökümü yok (H802 ile aynı ilke).
7. **Klinik:** vaka kutuları (öykü → soru → ipucu → cevap → neden), tuzak/hatırla/klinikte kutuları konuşmadaki karşılıklarından.

## 3. ASTRA tablet düzeni

Yatay 1194 × 834 px, gerekirse 1280 × 800 px. Saf beyaz zemin, 32 px yan pay, 16 px aralık, gölgesiz yüzey. Başlık Outfit 34–44 px, gövde Source Sans 3 20 px, tablo 18 px, sayılar JetBrains Mono 18 px. Üstte konu rozeti, ana soru, branş ve modern sayfa numarası. Altta tek klinik çıkarım. İçerik sığmıyorsa böl. Şema harfleri ve iç kaynak numaraları öğrenciye gösterilmez.

Parçalı baskıda `kart_NN.html` yalnız bölüm bloklarıdır. Tek dosyalı HTML için `alt_pdf/` içinde `<link rel="stylesheet" href="astra-stil/tablet.css">` kullan. Her sayfa ayrı `<section class="sayfa">`. Sıra `header` (içinde `.ust`, `h1`), içerik, `footer.sonuc`. `.izgara` çocuklarına `.s3`–`.s9` ile 12 sütunu paylaştır. `.dizi` dikey, `.akis` yatay oklu, `.karsilastir` eşit ikili. `.kart` veya `.serit` ile aşağıdaki anlam sınıfını birleştir. Başlık `h2`, etiket `.etiket`, değer `.sayi`. Gerekmedikçe ek CSS yazma.

**Yerleşim seçimi.** İçeriğe uyanı seç veya birleştir. Kısa açıklama tek başına yeterliyse kart ekleme.
- A · Yolak çizimi ve hedef tablosu. 7/5 veya üstte yolak, altta kısa karşılaştırma.
- B · Tam genişlikte tablo, altında farkı gösteren yatay grafik ve istisna. `.cubuk` için `--pay` aynı ölçeğin yüzdesi. Birim, payda ve gerçek değer görünür. Veri yoksa grafik yok.
- C · Olgu bandı, uygulama yeri görseli, iki seçimin ayrımı ve gerekçeli karar.
- D/E · Sıralı değişimler, organlara göre yan etkiler veya etkileşimde tetikleyici → sonuç → kaynakta varsa izlem.
- F · Etkileşim akışı ve hemen altındaki grafik veya karşılaştırma. Aynı sayıyı iki kez göstermeyi gerekçelendir.
- G/I · Akıcı metin ve kısa kenar notu (7/5) veya tek sütun ara başlıklı anlatım. Uzun paragraf yok.
- H · Olgu, gerekli bulgular, soru, ipucu, karşılaştırma, sonra karar. Cevabı başlıkta verme.
- J/K · Ana görsel için 6/6, tek bulgu için 8/4 veya 9/3. Çizimin yanına neyi ayırt ettirdiğini yaz.

**Bilgi türü ve renk.** Her anlamı yazıyla da belirt. Kobalt `.mekanizma` ve `.olgu`, turkuaz `.ayrim` ve `.bilgi` (“Ne bilmen gerek?”), zümrüt `.karar` ve `.koruma`. Kehribar `.ipucu`, `.dikkat`, `.tuzak`, `.sinav`. Kızıl `.yan-etki`, `.risk` ve yalnız açık kontrendikasyonda `.verilmez`. İzlem gerektiren durumun başlığı “İzlem” olur. Yalnız kaynakta bulunan sonuç, istisna ve koşulu kullan.

**Eşleşme.** Orijinal sayfa → onaylı paragraf → modern içerik. Ana terimler, yön, birim ve koşul aynı kalır. Yan yana panelleri ses sırasına göre diz. Birbirini tamamlayan komşu paragraflar birleşebilir. Olgu ve yanıtı bölme. “Sınavda soruldu” yalnız ★ ile doğrulanmış bilgi yanında bir kez. Kısa özgün soru → belirleyici ipucu → gerekçeli yanıt. Banka kökü, seçenek, yıl ve kimlik kopyalama. Yıldızsız ayrım “İpucu” veya “Tuzak” olabilir.

## 4. Anlatımdan özgün tasarıma
Önce orijinal PDF üzerinden dersi anlat. Anlatım onaylanınca akışı tek geçişte öğretim sorularına ayır. Modern sayfayı boş zeminde kur. Konuşmayı dışa aktarma, slayt yapıştırma. Doğrulanmış bilgileri koru, kavramları yeni bir düzende ilişkilendir.
Her derste anlaşılması zor ilişkiyi anlatıldığı yerde özgün çizimle açıkla. Her sayfaya görsel gerekmez. Proteinde bağlanma yerini, ilaçta uygulama yolunu veya klinik bulguda ayırt edici görünümü göster. Yalnız öğrenme hedefi için gereken ayrıntıyı çiz. Temsili şekli gerçek yapı gibi sunma.
Etiketler seçilebilir olsun. Çizimi kaldırınca hangi ilişkinin kaybolduğunu söyleyemiyorsan yeniden tasarla. Son baskıda yönü, bağlantıyı, etiketi ve anlatımla eşleşmeyi kontrol et. İnsan çiziyorsan karakter referansını kullan.
Çizimleri `alt_pdf/cizim/` altında sakla. Vektör adayı sayfalar otomatik tahmindir. İlgiyi ve doğruluğu bağımsız denetçi değerlendirir.

## 5. Akış (D = ders, örn. `k3-05` ya da `k3-05-ag-luna`)
```bash
cd /home/indu/medsor/meds
python3 scripts/hat/klinik_mod/alt_pdf.py hazirla $D        # alt_pdf/girdi_NN.md (konuşma metni numaralı, ★ çıkmış, görsel listesi)
python3 scripts/hat/klinik_mod/alt_pdf.py istem   $D        # yalnız araçsız model için: talimat + girdi tek dosyada
#   → ajan alt_pdf/kart_NN.html parçalarını tasarlar
python3 scripts/hat/klinik_mod/adim.py baski      $D        # 0 HATA olana dek: yalnız rapordaki yer düzeltilir
#   → denetçi: alt_pdf/denetim_girdi.md (kapı yazar) → alt_pdf/denetim.json {"karar", "pdf": <sürüm>, "bulgular"} (§6)
bash scripts/hat/klinik_mod/ses.sh <yayın anahtarı>          # ses adımının sonunda `alt_pdf.py isaret` kendiliğinden koşar
```
Ön koşul: konuşma metni kapısı 0 HATA + metin denetimi GEÇER (PDF bitmiş ve doğrulanmış metinden kurulur; yanlış metni çoğaltmaz). Ses önce üretilmiş, PDF sonra bitmişse yalnız
`alt_pdf.py isaret $D` koşulur (3000 açık). Çıktı: `data/sesli_anlatim/alt_pdf/<anahtar>.pdf` + `.json` (işaretler + `metinHash`).
ChatGPT (araçsız): kullanıcı `istem_NN.md`'yi ve referans görselleri verir; ChatGPT PDF dosyasını üretir, kullanıcı
`alt_pdf/modern.pdf` olarak kaydeder; kapıyı oturum sahibi koşar. Çok parçalı derste parçalar tek PDF'te birleştirilir.

## 6. Kapı (`alt_pdf.py kapi`) ve denetim
| çıktı | anlamı | yapılacak |
|---|---|---|
| `[metin_katmani]` | yazı görsele gömülü / PDF resim | yazıyı gerçek metin olarak diz |
| `[kaynak_sayi]` | konuşmada ve orijinalde olmayan sayı | sayıyı kaynaktaki gibi yaz (sayfa no yalnız alt şeritte) |
| `[kaynak]` | sözcüklerin > %12'si kaynakta yok | kaynak dışı eklemeyi sil, konuşmanın terimini kullan |
| `[eksiksiz]` | paragrafın bilgisi PDF'te yok | o paragrafı madde/tablo/şema olarak ekle |
| `[takip]` | bilgi cümlelerinin < %70'i işaretlenebiliyor | listelenen cümlelerin bilgisini konuşmadaki sözcüklerle yaz |
| `[sinav_etiketi]` | ★ ile etiket uyuşmuyor | kanıtsız etiketi kaldır, eksik etiketi doğrulanan ayrımın yanına koy |
| `[cikmis]` | sınavda sorulmuş bilgi yazılı değil | bilgiyi yerine yaz, işaretini koy |
| `[uslup]` | slayt/PDF/şık/soru kökü anıldı | bilgiyi yaz, kaynağı/soruyu anma |
| `[yogun]` | 110 sözcük üzerinde uyarı, kesin sınır yok | okunurluğu denetle |
| `[yatay]` | dikey veya kare sayfa | sayfayı yatay yeniden tasarla |
| `[bos_sayfa]`, `[boyut]`, `[pdf]` | boş sayfa, > 40 MB, şifreli | düzelt |
| `UYARI` | takip < %85, küçük yazı, hiç görsel yok, kaynak dışı %6–12 | HATA değil; denetçi bakar |
Rapor `alt_pdf/kapi_rapor.json` dosyasındadır. Ayrı `alt_pdf/sayfa_haritasi.json` her paragrafın orijinal ve modern sayfalarını gösterir. Rozet sayfası uyuşmazlığı uyarıdır, denetçi ilgili cümlenin gerçekten aynı ayrımı öğrettiğini doğrular. `onizleme.png` tüm sayfalar tek görsel; `metin.md` sayfa sayfa düz metin.
Kapı ölçemez, **denetçi bakar** (yazarı olmayan; metin denetiminden SONRA ayrı kısa tur — PDF doğrulanmış metinden kurulduğu için
metin denetimiyle aynı turda olamaz): eksik/kaynak dışı bilgi, tablo hücresinin doğru satıra/sütuna yazılması, şema ok yönü, çizimin
doğru organı/tarafı göstermesi, karakterlerin referansa uyması, okunurluk. Karar `alt_pdf/denetim.json`'a PDF sürümüyle yazılır
(`"karar": "GEÇER", "pdf": "<sürüm>"`); bu olmadan ya da PDF sonradan değişmişse `isaret` HİÇBİR sürümde çalışmaz (H838).
Eşikler ilk gerçek derste ölçülüp ayarlanır (KLINIK_MOD §8 "önce TEK derste" kuralı): ilk modern PDF kullanıcıya gösterilir,
onaydan sonra öteki derslere geçilir.

## 7. Oynatıcı ve dağıtım
- Sunucu: `GET /api/canli-ders/<key>` yanıtında `pdfAlt` (yalnız `metinHash` tutarsa), dosya `GET /api/canli-ders/<key>/alt-pdf`.
- Ön yüz: PDF araç çubuğunda "Orijinal / Modern" düğmesi (`CdPdfBolme`); seçim cihazda saklanır; "PDF'i indir" görünen PDF'i indirir.
  Modern PDF'te öğrenci notu, terim katmanı ve canlı çizim yoktur (orijinale özgü katmanlar).
- PDF dosyası git'e girmez (`.gitignore`); K7'de `alt_pdf/` klasörü ses dosyaları gibi Oracle'a rsync edilir.
- Konuşma metni değişirse `metinHash` tutmaz, modern PDF kendiliğinden gizlenir: `kapi` + `isaret` yeniden koşulur.

## 8. Token
Ajan yalnız `girdi_NN.md` + karakterli sahnede `referans/KARAKTER.md` ve ilgili pafta + seçtiği görselleri okur (ham PDF, eski ders metni, kod, başka belge okunmaz).
Düzen denetimi tek görselle (`onizleme.png`), metin denetimi `metin.md` ile. Kapı hatasında PDF baştan kurulmaz. Konuşma
metnini yazan ajan aynı oturumda PDF'i de üretirse girdiyi yeniden okumaz (metin bağlamındadır) — en ucuz yol budur.
