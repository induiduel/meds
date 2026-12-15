# Sesli ders çalışanı (ChatGPT) — klinik mod, tek sayfa

- **Modern PDF görsel öğretimi** · K1’de görünmesi gereken yapıyı, değişimi ve sonucu seç. K5b’de gerçek Türkçe etiketleri yapıya bağla, yönü ve karşılaştırmayı göster. Ayrıntı için gerektiğinde yakın plan kullan. Etiket sınırı yok. Adsız nokta, şerit ve oklar tek başına kabul edilmez. K5c’de paragrafı kapatıp baskıdan anlamı oku ve kaynağı doğrula. Belirsiz görseli yeniden çiz. ALT_PDF_YAZAR.md bölümünde ölçütler var.


## Yeni dersler · 15 Aralık 2026

K0’da `ders_baglami.md` içine öğretici klinik görüntülerin gerçek kaynak sayfalarını ayrı satırda `Görüntüleme: 4, 7` biçiminde yaz. Görüntü yoksa `Görüntüleme: yok` yaz. Küçük kesitleri de kontrol et. K3 kapısı listedeki her sayfanın görüntüleme paragrafını arar.

1. Yeni derslerde Stitch 16:9 kullan. Eski planı yeni üretimde sürdürme, K0’ı yenile. K5c raporunda 01/01b kapak ve 00 İçindekiler ile her 13 şeridini ve 20/21 bağımsız ara başlığını sayfa numarasıyla doğrula. Ana konu değişimini normal içerik kartıyla geçme. K0'da `ders_baglami.md` içine görsel öğretim kararlarını ekle. K1’de KLINIK_YAZAR.md içindeki sayfa kodlarını, K5b’de girdiye eklenen `scripts/hat/klinik_mod/stitch/kilavuz.md` tariflerini uygula. Kaynak ZIP’i her derste yeniden açma. K5c’de yer imlerini, sesli geçişleri, görüntülerin kaynağını ve küçük metinleri gerçek baskıda denetle.
2. K1 ve K5’te ders adını, planı ve bölüm geçişlerini başlıklara bakmadan izle. Öğretici klinik görüntülerin her birini kaynak sayfası, `goruntuleme` paragrafı ve görünür bulguyla karşılaştır. Eksikte kaynağa dön.
3. K5b ve K5c’de kapak, İçindekiler, ara başlıklar ve gerçek kesitlerin sesle eşleşmesini doğrula. Kimliksiz kaynak kesitlerini `kaynak/` altında tut. Onaylı çizim ve karakter adaylarını önce incele. İki karakterin stilini her kullanımda sabit paftayla karşılaştır. Grafik değerlerini ve toplu sayfalarda her sorunun eksiksiz metnini, ayrı çözüm ve ses sırasını denetle.


## Anlamadım paneli (H867)

Her anlatım cümlesi için `astraCumle.ts` içinde sürüm, paragraf ve tam ifadeye bağlı bir soru, sade anlam ve gerekçe yaz. Zamirlerin karşılığını açıkla. Aynı paragrafta iki ayrı yargının kendi açıklamasını aldığını doğrula. Konu özeti ve terim eşleşmelerini ayrı tut. Eksik cümle sayısını bildir (H868).

Her yeni sesli ders için `astraKlinik.ts` içinde tam sürüm ve bölüm başlığıyla açıklama hazırla. Seçili cümlede öğrencinin takılacağı noktayı soru olarak adlandır. Temel kavramı, ara basamağı ve sonucu kaynakla açıkla. Bir bölümde farklı konular varsa cümleye özgü terimler ve kısa devamlar için paragraf odağı ekle. Komşu cümleyi açıklama, hasta sözcüğünü vaka kanıtı sayma. Denetçi eşleşmeleri, kaynak koşullarını ve öğreticiliği inceler. Ekran yazımından sonra her bölümün açıklamasını ve `npx tsx --test scripts/kapilar/astra.test.mts` sonucunu kontrol et.

## Sesli derste etkileşim kontrolü (H866)

K5’te mekanizmaları tam sürüm anahtarıyla `klinikDuraklar.ts` içinde tekil ifadeye ve 2–4 kısa adıma bağla. Yeni dersin çıkmış kimliğini çözümün ilk paragrafında bir kez kullan (H876). Soru, öğrenci çözümü duymadan açılır. Doğrulanmış soru yoksa üretme. Bankadaki kök, seçenekler ve yanıt ile PDF ve sesin uyumunu doğrula. Denetçi kaynak, sıra ve konumu inceler. K7 öncesinde `npx tsx scripts/kapilar/klinik_etkilesim.ts` çalıştır. Derste bekleme, geçme, sarma ve dönüş davranışlarını gerçek sesle ve PDF bölmesi kapalıyken de sına.

Eski kaydın kimliği değişmişse yalnız onaylı grubun yayındaki üyesini doğrula (H877). Birleştirilen aynı soruyu tekrar gösterme. V2 planı olmayan eski dersin sesli sorularını tam anahtardan al (H878). Derste sayaçla çözüme geçme. Öğrenci seçimini yapana veya açıkça geçene kadar ders sesi durur. Dersi güncellerken önce klinik yayını tamamla, sonra genel dağıtımı yap ve varsayılan sesi canlı API’de doğrula (H879).

## 15 Aralık 2026 · Ders genelinde bağlam ve klinik sınırlar

K0’da ana çalışan tam PDF’yi, varsa tüm ses dökümünü ve öğrenci notunun işaretlerini birlikte değerlendirir. Parça dağıtımından önce klinik çalışma dizininde `ders_baglami.md` hazırlar ve ardından `hazirla` çalıştırır. Kısa notta genel vurgular, dışlananlar, yerel istisnalar, sayfa ve zaman kanıtları, işaret türleri, ilaçların tercih koşulları ve doğrulanmış vakalı soru kimlikleri yer alır. Eksik kaynağı açıkça belirt. Dökümde olumsuzluk kuşkuluysa sesi kontrol et. K1 öncesi varsa dokum_kalan.md ile karşılaştır. Değişiklikte tüm parça girdilerini yenile. K5’te denetçi notu tüm parçalarla ve çıkmış kökleriyle karşılaştırır.

- Profesyonel ve sade anlat. Ayrıntıyı öğrencinin eksik kalan basamağını açıklamak için ekle. Uzunluk katsayısı yok. Mekanizmada hedef → değişim → sonuç, süreçte başlangıç → gelişme → bulgu sırasını kullan. Kaynağın kurmadığı nedenleri türetme. Karşılaştırma yalnız gerçek bir ayrımı çözerse yer alır. Zoraki soru, tersinden çıkarım, tekrar ve kalıp geçiş ekleme.
- Her sayfayı değerlendir, temel kazanımları koru. Hocanın genel önem ve eleme ifadelerini girişten son tekrara kadar uygula. Yerel istisnayı kendi konusu ile sınırla. “Gramları, sayıları bilmeyin” denmişse dozları, oranları ve sayısal listeleri anlatma. Yalnız açık istisna, vazgeçilmez güvenlik koşulu veya doğrulanmış sorunun gerektirdiği en kısa bilgiyi gerekçesiyle ayır. Çelişkiyi tahminle çözme.
- Öğrenci notunda altı çizili, yıldızlı veya vurgulu yer ses kaydında okunmasa da önceliklidir. Üstü çizilen ya da okunmayan ve başka önem kanıtı olmayan ayrıntıyı açma. Sesin susması dışlama kanıtı sayılmaz. Belirsiz işareti asıl görüntüden doğrula. Kritik kazanımı sessizce atlama.
- Vaka yalnız doğrulanmış, ilgili ve gerçekten hasta öyküsü içeren çıkmışta işlenir. Sorudaki belirleyici bulgu, koşul ve gerekçeyi öğret. Hasta, değer, senaryo veya tedavi seçimi uydurma. Böyle soru yoksa vakasız anlat. Klinik önemi mekanizma, bulgu, risk ve karar koşullarıyla açıkla. Endikasyondan ilk tercih çıkarma. Tüm dersin alternatif, toksisite, hasta grubu ve istisna bilgilerini birlikte kontrol et. Eski sınav yanıtını güncel tedavi önerisine dönüştürme.

## 14 Aralık 2026 · Öncelik

K0 öncesi oturumun modelini doğrula. Yazar, tasarımcı ve bağımsız denetçi aynı seçili modeli kullanır. Başka modele iş verme. K1’de KLINIK_YAZAR.md girişindeki açıklayıcılığı ve sayfa kapsamını, K5b’de ALT_PDF_YAZAR.md girişindeki elle tasarımı uygula. K5c’de her sayfada öğretici çizim ve ders başına 2–10 karakterli sahne doğrulanır. H864 taşmasında ölçülen genişliği kontrol et. Düzeltme öncesinde aynı baskıyı tekrarlama.


Klinik işçi yalnız ChatGPT ajanlarıyla çalışır. Codex içindeki işçi dersi doğrudan `<tam anahtar>-klinik` sürümü olarak üretir.
Değişmeyen üç şey: kaynak dışı tıbbi bilgi yok (AGENTS 4) · iş kullanıcı komutuyla başlar (20) · kapı 0 HATA + bağımsız denetçi.

## 1. Akış (K = ders kısa anahtarı, örn. `k3-05`; hepsi `/home/indu/medsor/meds` içinde)
| # | komut | sonuç |
|---|---|---|
| Ön kontrol | kaynak hazır mı: `ls ../meds_temp/ogrenci_ders/$K/{orijinal.pdf,sayfalar.json}` | yoksa `docs/KLINIK_MOD.md` §4b |
| Drive | K0 öncesi `../meds_temp/ogrenci_ders/DRIVE_KAYNAK.md` bağlantısında not ve sesi ayrı kontrol et (§4b, `KLINIK_MOD.md`). | Dersle eşleşen kesitleri hazırla, K0 sonrası girdide doğrula. |
| K0 | `python3 scripts/hat/klinik_mod/adim.py hazirla $K` | `klinik/parca_NN.girdi.md`, `kaynak.md`, `plan.json`, `gorsel/` |
| K1 | parça başına bir `icerik-yazar` alt ajanı (paralel): girdi = `docs/KLINIK_YAZAR.md` + `parca_NN.girdi.md` | `klinik/parca_NN.md` |
| K2–K3 | `adim.py anlatim $K` (ayrıntı `birlesim_kapi.log`) | 0 HATA |
| K4 | hata varsa: TEK kısa `icerik-yazar`, tek girdisi `klinik/onarim.md` (kapı yazar; dosya + satır + iş hazır), K2–K3 yinelenir | parça yeniden yazılmaz, yeniden okunmaz |
| K5 | bir `icerik-denetci` alt ajanı (yazar olmayan): tek girdi `klinik/denetim_girdi.md` (kapı 0 HATA'da yazar; içinde `denetim_kaynak.md` yolu) → sonucu K5b başında doğrula | `DENETİM … GEÇER`; KALIR → betik bulguları `onarim.md`'ye döker → K4 → K2–K3 → K5 |
| K5b | `adim.py tasarim $K` → `docs/ALT_PDF_YAZAR.md` + kendi girdisi → `alt_pdf/kart_NN.html` → `adim.py baski $K` | 0 HATA |
| K5c | bir kısa `icerik-denetci`: tek girdi `klinik/alt_pdf/denetim_girdi.md` | `alt_pdf/denetim.json` GEÇER; KALIR → PDF'te yalnız bulgu düzelir → K5b kapı → K5c |
| K5 son | `adim.py kontrol $K` | İki güncel kapı ve iki bağımsız onay doğrulanmadan K6 yok. |
| K6 | `klinik.py yayinla $K --yerel` (kapı + denetim bu metin için değilse DURUR) → `bash scripts/hat/klinik_mod/ses.sh <tam anahtar>-klinik` | son satır `ses.sh: TAMAM` = tamam; `SES TAMAM — modern PDF bağlı değil` = ders tamamlanmadı |
| K7 | `python3 scripts/hat/klinik_mod/canli.py $K` (kuru) → sorun yoksa `--uygula` | Oracle'a dosya + kayıt, doğrulama |
| Kapanış | kayıt: `../DEGISIKLIK_KAYDI.md` (≤5 satır) + her aşamanın başında ve sonunda ölçüm `scripts/hat/tam_hat/olcum.py basla\|bitir $K klinik_<aşama> --model "<ad>"` | — |

Kullanıcı kararı (14.12.2026) gereği istenen dersin üretimi tamamlanıp kontroller geçince K7 için yeniden onay bekleme. Sürümün açılması için gereken kodu ayrı commit edip push et, yalnız `dagit.sh --sessiz` ile dağıt. Yalnız taslak veya tek adım istendiyse o kapsamda kal.

Yeni ASTRA v2 paleti `--palet mor`. Ses yazarının isteğe bağlı gösterim ipuçları K5b girdisine otomatik aktarılır. Şablonu ana yazar inceler. Parçaya yalnız ilgili tarifleri aktar. Renk seçilirse K5b baskısına `--palet mor-beyaz-pembe` veya yerel palet JSON yolunu ekle. Varsayılan `astra`. Yalnız renk kopyası için `adim.py palet $K --palet mor-beyaz-pembe` çalıştır. Ajan, ses, yayın ve yeni ders üretimi gerekmez.

## 2. Kalite
K0 uyarısı varsa K1 öncesi `dokum_kalan.md` içindeki ilgili kesitleri sayfayla doğrula. K5 ve K5c brifleri geçiş, spot ve güvenliği kapsar. K5b’de onaylı sırayı etkin şablonun bileşenlerine aktar. `hazirla` yerel baskı stilini ve fontları `alt_pdf/astra-stil/` içine koyar. Tasarım arşivi ve örneklerdeki tıbbi metin üretim girdisi değildir.
Yazım kurallarının kısa kopyası `docs/KLINIK_YAZAR.md`'dedir; onu alt ajan okur, ana oturum okumaz. Kapının `[akis] UYARI` satırı HATA
değildir: rapora yazılır, onun için ek yazım turu açılmaz.
Yeni kural ya da yeni branş önce TEK derste: ses üretilir, kullanıcı dinler, onaydan sonra toplu üretim.

## 3. Bağlam bütçesi (minimum token)
- Drive'da önce yalnız ilgili kurul ve branşın dosya adlarını ve tarihlerini tara. Eşleşen dosyanın kimliği ve sürümü değişmemişse doğrulanmış yerel çıktıyı kullan. Tam PDF, ham ses ve tüm dökümü modele gönderme. K0’da önce yerel eşleme, yalnız belirsiz kesitte gerekirse güçlü bir ChatGPT ajanı. Açık eşleşmede ek ajan çağırma.
- Kaynak yorumu, yazım, tasarım, onarım ve denetimde yalnız oturumun seçili modelini kullan. Yazar ve bağımsız denetçiye aynı kalite standardını uygula. Ucuz modele düşme, başka sağlayıcıya veya CLI geçidine devretme. Uygun ajan yoksa dur ve bildir. Maliyeti kısa bağlam, yerel işlem ve tekrarları önleyerek düşür.
- K0–K5c için `python3 scripts/hat/klinik_mod/adim.py <aşama> $K` çıktısıyla ilerle. Tasarım adımı denetimi doğrular. Baskı adımı baskı ve kapıyı birlikte yürütür. Başarılı işi tekil komutlarla tekrarlama. Hatalı adımda ilgili günlük ve onarım satırını aç. Yayın, ses ve denetim onayları ayrı kalır.
- Ana oturum yalnız eşgüdüm, kullanıcı kararları ve sonuçlarla ilgilenir. Aynı aşamanın bağımsız görevlerini tek turda başlat, tamamlanma bildirimini bekle. Yardımcı yalnız dosya, karar ve engel döndürür. Uzun konuşmada PDF hazırlığını ders çalışanına dar kapsamla ver. Model çağrısı başına önbellek ve çağrı sayısını birlikte izle.
- Bağımsız işleri kısa bağlamlarda yürüt. Yazar ve denetçiye yalnız dosya yolu ver. Geçmişi taşımayı kapatabilen araçta `fork_turns="none"` kullan. Aynı yazarın elindeki metni tekrar okutma.
- İlgili küçük kontrolleri tek çağrıda birleştir. Ham JSON, büyük diff, tam günlük ve görsel dizisi dökme. Uzun komutta tamamlanmayı bekle, çıktıdan yalnız sonuç ve ilk tanıyı göster.
- Codex ölçümü için `python3 scripts/hat/klinik_mod/tur_olcumu.py <oturum.jsonl> --tur N [--asama K5 <ayrı-işçi.jsonl>] --json`. Her yardımcı için --asama tekrarlanır. Üretimde `yeni_ve_cikti` ile `asamalar` ölçülerini karşılaştır. `adim.py ozet $K` son hazırlıktan itibaren tur ve uyarıları verir, onay yerine geçmez. Önbellek isabetini yeni girdiyle karıştırma.
- Ana oturum bu sayfayı okur. Komutların çıkış kodunu, son durum satırını ve uyarı özetini kontrol eder. Başarısız adımda yalnız ilgili tanıyı açar. Hata/bulgu listesini, denetim dosyasını, metni okumaz: `onarim.md` yolunu onarım ajanına verir.
- Yazar brifi: `docs/KLINIK_YAZAR.md` + `parca_NN.girdi.md` yolu. Denetçiye `denetim_girdi.md` yolunu ver. KALIR sonrası adım bildirirse yalnız önceki tam incelemeyi bağlamında tutan aynı denetçiye `yeniden_incele.md` ver. Kuşkuda tam incele. Brife kural, özet, beklenti EKLEME (kurallar dosyada; brifteki ek cümle yazarı kısıtlar).
- Alt ajan yalnız brifte ve kendi girdisinde belirtilen dosyaları açar.
- OKUNMAZ: `klinik.py`, `alt_pdf.py`, `KLINIK_MOD.md` (yalnız §4b gerektiğinde), `ALT_PDF.md`, yayın JSON'ları (`data/sesli_anlatim/…`),
  eski ders metinleri, `DEGISIKLIK_KAYDI.md`'nin tamamı (yalnız ilk bölüm). Betik `--help` belgeden kısadır.
- Aynı HATA üçüncü kez çıkarsa dur, kullanıcıya hatayı ve denediklerini yaz; kapıyı, eşiği, kimliği, denetim dosyasını elle değiştirme.
- Kapı ölçüsü bilgiyi atmaya ya da yanlış sadeleştirmeye zorluyorsa (öncelik: doğruluk > temel kazanımlar > anlaşılırlık > biçim) içeriği bozma: dur, ölçüyü ve cümleyi kullanıcıya yaz.

- Kısa oturumda başla. Ana oturuma tam dizin, döküm, görsel veya günlük taşıma. Geçiş için yalnız komşu konu bağlamı yeter. Dağıtım kontrollerini tek sonuçta topla. K3-05 v2→v3 karşılaştırmasında yeni girdi + çıktı 380.769→484.683 (ek geliştirme dahil). Sonraki karşılaştırmada eş kapsamlı üretim için aşama başına yeni girdi, çıktı, önbellek isabeti, çağrı ve onarım turunu ayrı kaydet. Geliştirmeyi ayır.

## 4. Yetki ve ortam
- Yazma: `meds_temp/ogrenci_ders/$K/klinik/`, hattın betik ve belgeleri (kök nedenli düzeltme + `docs/hatalar/` kaydı ile).
- Anahtarlar yalnız `meds/.env` içindedir; değeri ekrana, günlüğe, commit'e yazma (depo PUBLIC).
- GPU yalnız kural 10 kapsamında, ders sesi `ses.sh`, hoca dökümü §4b yoluyla. Oracle: `ssh medsor-oracle`.
- Aynı dosyayı başka oturum düzenliyorsa (`git status`, dosya saati) dokunma, bildir.

### H876 · Sesle eşzamanlı çıkmış soru

K5'te doğrulanmış çıkmış kimliklerini çözümün ilk paragrafına yerleştir. Önceki paragrafta cevabı verme. Aynı çözüme ait farklı sorular sırayla açılır. Kimliği başka bir bölümde tekrarlama. Yeni derste soru bağlantısı için tek kaynak v2 içindeki cümle kimlikleridir. Yukarıdaki elle soru bağlama adımı yalnız kimliksiz eski sürümler içindir. Mekanizma adımlarını kaynakla doğrulayıp klinikDuraklar.ts içine ekle. K7 öncesi plan sayısını ve tek tek şıkları doğrula. Çözme açıkken tüm soruların yanıt veya açık geçme tercihine kadar sesi durdurduğunu, kapalıyken anlatımın sürdüğünü ve çözümün başından dinlenebildiğini tarayıcıda sına.

## Ders sonu soruları (H888)

Konu ve son tekrar kesintisiz tamamlanır. Ardından **Ders bitti** uyarısı gösterilir. Öğrenci **Dersi bitir** veya **Sorulara geç** seçer. Yalnız doğrulanmış çıkmışlar kullanılır. Soru bölümü dışında öğrenciye çözüm okunmaz. Soru yoksa bölüm ekleme.

- Her çözümü ayrı bir paragrafta tut. Konu bilgisini ve sonraki konuya geçişi bu paragrafa koyma. Soru kimliğini çözümün ilk cümlesine bağla. Yeni derslerde çözümleri son tekrardan sonra sırala. Eski kayıtlarda oynatıcı ilgili ses aralıklarını sona alır.
- Modern PDF’de tekli veya toplu tam soru sayfası ve her sorunun ayrı çözümü sırayla ders sonuna taşınır. Çözüm kartında yalnız o sorunun ses bağı bulunur. Baskıdan sonra metin takibini yeniden eşleştir. Daha önceki bölüm içi soru talimatları yerine bu sıra geçerlidir.
- K6 sırasında soru kökü ve bütün seçenekler ayrı EMA kaydına okunur. Yanıt bu kayda girmez. Öğrenci seçim yapana veya geçene kadar çözüm başlamaz. Aynı paragraftaki eski sorularda sonraki sorunun ilk cümlesi önceki çözümün bitişidir.
- Denetimde tekli veya toplu sayfalardaki soru ve ayrı çözüm sayılarını, sırasını, ses sınırlarını, bitirme, geçme ve dinleme seçeneklerini sınayın. Kapanışta gerçek medya süresini kullanın.

## K3 · Sorulardan önce spot bilgiler (H889)

Mevcut ve yeni Kurul 3 modern PDF’lerinde anlatım ve son tekrar bittiğinde **Spot bilgiler** bölümü başlar. Sonraki sayfa ilk çıkmış sorudur. Soru yoksa belge bu özetle tamamlanır. Kısa tekrar kartlarını tüm dersten seç. Anlatımın ortasındaki vurgular ve sesli son tekrar bu ayrı bölümün yerini tutmaz.

- K5b’de ana yazar bütün parçaları birlikte değerlendirerek aynı dizinde ayrı `spot.html` yazar. Soru veya çözüm metnini çoğaltma. Kaynağın izin verdiği ölçüde tanıyı ayıran bulgu, mekanizma, kritik karar, koşul ve istisnaları birbirine bağla. Hocanın önemli saydığı bilgileri ve doğrulanmış sınav ayrımlarını öncele. Önemsiz denilen sayıları, yeni vaka veya kaynak dışı bilgi ekleme.
- Konuları ayrı tablet sayfalarında grupla. Her sayfa `<section class="sayfa atlas spot-ozet">` ile başlar. Başlığa “Spot bilgiler” ve konuyu yaz. Her `article` üzerinde `data-spot="12 13"` gibi, bilgiyi dayandırdığın gerçek paragraf numaralarını boşlukla ayır. Tek kaynak da olabilir. Tekrarı ikinci bir ses cümlesine bağlama, `data-iz` ve tekrar eden sınav alt çizgisi ekleme.
- Kırmızı kritik karar, sarı dikkat ve turkuaz hoca vurgusu anlamlarını korur. Her sayfaya konuyu öğreten ayrı açıklamalı görsel koy. Şemada etkeni ve sonucunu açıkça eşleştir. K5c denetçisi `karsilastir.md` içindeki spot kaynaklarını basılı kartlarla karşılaştırır. Sayfa taşması, eksik vurgu, yanlış ilişki veya koşul kaybında düzeltme gerekir.
