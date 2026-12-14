# Alternatif (modern) ders PDF'i — kurallar ve hat (kullanıcı kararı 2026-12-14)

Tek kaynak. Klinik mod sesli dersi biten her ders için, konuşma metnine ve dersin orijinal PDF'ine dayanan **ikinci bir PDF**
üretilir. Öğrenci oynatıcıda "Orijinal / Modern" arasında geçer; metin takibi ikisinde de çalışır; ikisi de indirilebilir.
Ajanın okuduğu kısa kopya: `docs/ALT_PDF_YAZAR.md` (§2–§4 değişirse ÖNCE burası, sonra o). Betik: `scripts/hat/klinik_mod/alt_pdf.py`.

## 1. Kim ne yapar
| iş | kim |
|---|---|
| PDF'in tasarımı, düzeni, maddeleri, tabloları, şemaları, özgün çizimleri, `modern.pdf` dosyası | **yazar ajan** (Codex / ChatGPT / Claude) |
| Girdi hazırlığı, HTML→PDF baskısı (isteğe bağlı araç), denetim kapısı, önizleme, metin takibi, yayına kopya | **betik** (`alt_pdf.py`) |
| Tıbbi doğruluk + kaynak + çizim doğruluğu denetimi | **yazarı olmayan** denetçi (K5c: ayrı kısa tur, girdi `alt_pdf/denetim_girdi.md`) |
| Onay, dağıtım | **kullanıcı** |
Betik PDF **çizmez**, şablon dayatmaz (ilk taslakta betik şablonu yazılmıştı; kullanıcı düzeltti — H829). Ajan koordinat, kimlik,
cümle–sayfa haritası **yazmaz**: takip orijinal PDF'teki eşleyiciyle (`pdf_isaret.py`: sözcük kökü + sıra) kendiliğinden kurulur.

## 2. İçerik kuralları
1. **Kaynak** = konuşma metni (`konusma_v2.json`) + dersin orijinal PDF'i. Dışına çıkılmaz (AGENTS 4). Yeni sayı/doz/ilaç/sınıflama yok.
2. **Kapsam** — onaylı anlatımdaki her paragrafın ana bilgisini koru. Elenen ayrıntıları orijinalden geri taşıma.
3. **Konuşmanın sözcükleri:** terim, ad ve sayı konuşmadaki yazımıyla (takip sözcükle bağlanır; eş anlamlı işaretlenemez).
4. **Sıra:** konuşma sırası izlenir. Dersin sonunda tek özet/karşılaştırma sayfası serbest.
5. **Gerçek metin katmanı:** bilgi görsele gömülmez; şema/tablo yazısı seçilebilir metindir.
6. **Çıkmış bilgi** yerinde, bir kez, küçük "Sınavda soruldu" işaretiyle; soru/şık/yıl dökümü yok (H802 ile aynı ilke).
7. **Klinik:** vaka kutuları (öykü → soru → ipucu → cevap → neden), tuzak/hatırla/klinikte kutuları konuşmadaki karşılıklarından.

## 3. Biçim kuralları
- **Tablet yatay.** Sayfa genişliği yükseklikten büyük olmalı. Öneri 4:3, `@page{size:1024px 768px;margin:0}`. Her sayfada bir öğretim sorusu, merkezde yanıtı gösteren bir düzen, sonda kısa çıkarım. Metin sıkışıyorsa sayfayı böl.
- Çizime alan aç. Mekanizmayı adım adım akışla, iki seçeneği yan yana görsel karşılaştırmayla, klinik bulguyu odaklı çizimle göster. İlişkiyi çizimin yanında kısa etiketle açıkla. Renk tek başına anlam taşımasın. Gereksiz kimyasal formül, atom numarası ve istatistik dökümü kullanma.
- Sıcak açık zemin, koyu yazı, sakin turkuaz ve seçici mercan vurgusu kullanabilirsin. Tek tip kart duvarı, süs ikonları, uzun listeler ve metin küçültme yok. İsteğe bağlı temel stil `scripts/hat/klinik_mod/tablet.css`. Sayfa düzenini anlatıma göre kendin tasarla.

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
#   → ajan PDF'i tasarlar: alt_pdf/modern.pdf  (HTML yazdıysa: alt_pdf.py bas $D <dosya.html>)
python3 scripts/hat/klinik_mod/alt_pdf.py kapi    $D        # 0 HATA olana dek: yalnız rapordaki yer düzeltilir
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
| `[cikmis]` | sınavda sorulmuş bilgi yazılı değil | bilgiyi yerine yaz, işaretini koy |
| `[uslup]` | slayt/PDF/şık/soru kökü anıldı | bilgiyi yaz, kaynağı/soruyu anma |
| `[yogun]` | 110 sözcük üzerinde uyarı, kesin sınır yok | okunurluğu denetle |
| `[yatay]` | dikey veya kare sayfa | sayfayı yatay yeniden tasarla |
| `[bos_sayfa]`, `[boyut]`, `[pdf]` | boş sayfa, > 40 MB, şifreli | düzelt |
| `UYARI` | takip < %85, küçük yazı, hiç görsel yok, kaynak dışı %6–12 | HATA değil; denetçi bakar |
Rapor `alt_pdf/kapi_rapor.json`; `onizleme.png` tüm sayfalar tek görsel; `metin.md` sayfa sayfa düz metin.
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
Ajan yalnız `girdi_NN.md` + insan çiziyorsa `KARAKTER.md` + seçtiği görselleri okur (ham PDF, eski ders metni, kod, başka belge okunmaz).
Düzen denetimi tek görselle (`onizleme.png`), metin denetimi `metin.md` ile. Kapı hatasında PDF baştan kurulmaz. Konuşma
metnini yazan ajan aynı oturumda PDF'i de üretirse girdiyi yeniden okumaz (metin bağlamındadır) — en ucuz yol budur.
