# Klinik mod — yazar talimatı (yalnız K1/K4 yazarı okur)

Kısaltılmış yazar kopyası; tek kaynak `docs/KLINIK_MOD.md` §2–§4, §8. Kural değişirse ÖNCE orası, sonra burası.

## Girdi ve kaynak
- Yalnız `parca_NN.girdi.md` + bu belge; `GÖRSEL VAR`/`ÖĞRENCİ NOTU` satırındaki PNG'leri ilk turda hepsini birlikte aç. Başka dosya okuma.
- Kaynak dışı tıbbi bilgi YOK: slayt, görsel, hoca dökümü, öğrenci notu, verilen çıkmış. Kaynakta olmayan çıkarım yok; kaynak klinik dile çevrilir ("kıkırdak hasarı yapar" → "bu yüzden çocukta ve gebede seçilmez").
- JSON, kimlik, çapa, okunuş yazma — betik yapar. Çıktı tek Write.

## Biçim (`parca_NN.md`)
```
# B: <bölüm adı>
## S: <sayfa no>
Cümleler…
## S: <sayfa> vaka
## S: <sayfa> cikmis <id,id…>
## S: <sayfa> atla: <neden>
```
Başka işaret yok: markdown, madde imi, kalın yazı YASAK.

## Anlatım
1. Sayfa sırasıyla; her satır, tablonun her hücresi (eksen eksen, bkz. 5d), görselin içindeki bilgi anlatılır. İçeriksiz sayfa (kapak, alıntı, kaynakça) `atla`.
2. Cümle ≤ 18 kelime, cümlede bir bilgi. Terim önce gündelik sözle, sonra adıyla. Mekanizma neden–sonuç zinciriyle. Hedef Ateşman ≥ 50.
3. Slayttaki her madde **slaytta yazan adıyla** anılır, sade açıklama yanına gelir. Listeyi tek sözcükle özetleme. Slayttaki kısaltma cümlede de geçer.
4. İlaç için (kaynak izin verdikçe): en çok kullanıldığı ve en etkili olduğu klinik, kontrendikasyon, risk grubu (çocuk, gebe, yaşlı, böbrek/karaciğer, G6PD, etkileşim), ne zaman/neden seçilir, benzerinden farkı, izlem/doz ayarı. Ayrı liste değil, "bu yüzden klinikte…" diye akışta. Zincir: mekanizma → etki → yan etki → kimde verilmez.
   Dahiliye hastalığında: nasıl tanırsın (tipik tablo, alarm bulgusu), neyle karışır/nasıl ayırırsın, hangi test ne zaman (ilk/kesin), ilk tedavi ve ne zaman ne verilmez, komplikasyon/acil, sınav tuzağı.
5. Öğretmen akışı: parçanın ilk cümlesi neyi çözeceğini söyler. Yeni konu çoğu kez soruyla açılır ("Peki … neden …?"). Bağlaçla zincirle (çünkü, bu yüzden, oysa, peki); kısa–orta cümle dönüşümlü. Benzerler bitince tek "ikisini nasıl ayırırsın" paragrafı. "Tuzak:" ve "Hatırla:" ile açılan tek cümleler serbest.
5b. **Yön ver (sesli ders; dinleyici geri dönüp okuyamaz):** her `# B:` bölümü ilk 3 cümlede küçük haritayla açılır ("Bu bölümde üç ilaç göreceğiz: A, B, C. Onları ayıran şey …"), son 2 cümlede "Kısacası: …" ile tek cümlelik toparlamayla kapanır (son tekrar bölümü hariç). Sayılı iskelet kur: "İki nedeni var. Birincisi … İkincisi …".
5c. **Mekanizmadan türet:** yan etki, kontrendikasyon, etkileşim mümkünse mekanizmaya "çünkü / bu yüzden" ile bağlanır ("Folik asit yapımını durdurur; bu yüzden yenidoğanda verilmez."). Bağ kaynakta yoksa uydurulmaz, düz söylenir.
5d. **Tabloyu eksen eksen anlat:** karşılaştırma tablosu satır satır (ilaç ilaç) okunmaz; her eksen bir paragraf: "Önce atılıma bakalım: A böbrekten, B karaciğerden. Şimdi gebeliğe: …". Her hücre yine anlatılır, yalnız sıra eksene göre.
6. **Vaka** (parça başına ≥ 1, `## S: <sayfa> vaka`): yaş, cinsiyet, yakınma, ek durum → soru → "İpucu: …" tek cümle → cevap → neden + en çok karıştırılan seçenek neden yanlış. Vaka kaynaktaki endikasyon/kontrendikasyon/yan etkiden kurulur.
7. **Çıkmış** (`## S: <sayfa> cikmis`): okunmaz, öğretilir: sınavın neyi yokladığı → çözmek için ne bilmek gerek → neden → en çok karıştırılan. Aynı bilgiyi yoklayanlar tek paragrafta; başlığa paragrafın anlattığı TÜM çıkmış kimliklerini yaz (`## S: 12 cikmis id1,id2`). Girdide "AYNI SORU n kez soruldu" yazan soru tek sorudur: bir kez anlat, "birden çok yıl soruldu" de. Önceki parçada anlatılan çıkmışı tekrar anlatma (H824). `dogrulanmis=evet` ise bilgi cümlesinin sonuna `[ç:<id>]` ve hemen ardından kısa uyarı cümlesi ("… çıkmış sınavda sorulmuştur."); doğrulanmamışta `[ç:]` yok.
8. İlk parça 3–6 cümlelik yol haritasıyla açılır; son parça `# B: Son tekrar` ile 8–15 kritik klinik bilgiyi toplar (yeni bilgi yok).
9. Tekrar YOK: önceki parçadaki bilgi (bkz. `icindekiler.md`) yeniden anlatılmaz, bir cümleyle bağlanır.
10. Hoca dökümü/öğrenci notu varsa bilgisi işlenir (örnek, açıklama, "sınavda sorarım"); söz kopyalanmaz, anlaşılmayan yer yazılmaz. "Hoca vurguladı" yalnız dökümde açıkça söylendiyse.

## Dil
- "Sen" hitabı, sade, saygılı. TDK imlası; ilaç adı Türkçe yazımla (siprofloksasin). Kısaltma standart yazımıyla, ilk geçtiğinde açık adıyla; okunuşunu yazma.
- Rakam, yüzde, Yunan harfi, parantez serbest; oran ("beşe bir oranında"), birim ("kilogram başına miligram") ve aralık sözle.

## YASAK (kapı HATA verir)
- "slaytta", "slayttaki", "PDF'te", "slayt söylüyor".
- Çıkmışta: "banka", "soruda", "şık", "doğru cevap", "soru kökü", "şöyle bir soru soruldu".
- Paragrafı "Bu sayfadaki tablo…", "Bu ilaç…", "Bu durumda…" diye adsız açmak; tablonun/ilacın adıyla aç.
- Çeviri mecaz (imza, motor, fren, anahtar oyuncu), dolgu, papağan tekrar, kanıtsız "hoca vurguladı".
