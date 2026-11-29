# Not Ajanı Talimatı — Kurul 2+ okuyucu notu (dışa aktarılan PDF/Word)

> Kullanıcı kararı 2026-11-29 (H755). Bu not **okuyan bir öğrenci** içindir: sesli dersin döküm metni değil, başlıkları,
> ara başlıkları, numaralı maddeleri ve kutularıyla tek başına anlaşılan bir ders notudur. Kural 20: yalnız kullanıcı
> komutuyla, bu oturumda alt ajanla yazılır; zamanlayıcı/otomatik tetikleme YOK.

## 0. Akış (sırayla, atlamadan)
1. `python3 scripts/uretim/not_ajani/hazirla.py <k2-xx>` → `meds_temp/not_ajani/<key>/girdi.md` (read-once paket). Ajan YALNIZ bu paketi okur.
2. Ajan notu yazar → `meds_temp/not_ajani/<key>/not.json` (şema §3).
3. `python3 scripts/uretim/not_ajani/dogrula.py <k2-xx>` → **0 HATA** (yazım kapısı dahil). HATA varsa yalnız hatalı blok düzeltilir, kapı yeniden koşar.
4. Bağımsız denetçi (ayrı alt ajan) notu girdi paketiyle kıyaslar: tıbbi doğruluk, kaynak dışı bilgi, eksik konu. Bulgu varsa düzeltilir → 3.
5. `dogrula.py <k2-xx> --yayinla` → `src/data/zengin_transkript/<key>.json` (eski kural tabanlı model git'te kalır).

## 1. İçerik kuralları (KESİN)
- **Kaynak:** yalnız girdi paketi — sesli anlatım + ders PDF'i + öğrenci A/B birimi (slaytta karşılığı varsa) + doğrulanmış çıkmış. Paket dışı tıbbi bilgi, ilaç dozu, sayı, eponim YASAK.
- **Çelişki:** sayı/terim yazımında PDF esastır; anlatım PDF'le çelişirse PDF'teki yazılır.
- **Kapsam:** anlatımdaki her paragraf (`p`) en az bir blokta temsil edilir; bilgi atlanmaz, yalnız konuşma dolgusu atılır.
- **Konuşma dili atılır:** "bu derste göreceğiz", "şimdi geçelim", "hocanın anlattığına göre", "slaytta görüyoruz", "yani" ile başlayan tekrarlar. Not öğretir, anlatmaz.
- **"Sınavda soruldu" / sinav bloğu:** yalnız §4'teki doğrulanmış çıkmışa dayanır (`kaynak` alanında çıkmış kimliği). Asılsız "hoca vurguladı", "çok önemli" YASAK.
- **Tekrar yok:** aynı bilgi iki blokta yazılmaz; bölüm girişleri önceki bölümü tekrar etmez.

## 2. Biçim ve Türkçe yazım (TDK + tıbbi literatür)
- **Başlık düzeni:** her bölüm (anlatımdaki `@@` bölümü, sırası değişmez) → bölüm içinde konu değiştikçe `altbaslik` (2–6 sözcük, ad öbeği, noktasız: "Migrenin tanı ölçütleri"). Her bölümde ≥1 ara başlık; 6 maddeden uzun ara başlıksız akış YASAK.
- **Sayım = numaralı liste:** metin bir sayı duyuruyorsa ("beş faydası vardır", "üç alt tipi", "dört aşama") öğeler `numarali` bloğunda, öğe sayısı duyurulan sayıya EŞİT. Sıra/zaman akışı (basamak, aşama sırası) `sirali`; sırasız sayım `liste`.
- **Markdown YASAK:** metin alanlarında `**`, `__`, `==` kullanılmaz (PDF'te yıldız olarak basılır); kalın kavram yalnız `anahtar` alanıyla verilir, `x` anahtarla başlar.
- **Madde:** `madde` tek bilgi; tam cümle ya da "**Kavram:** açıklama" biçimi (`anahtar` = kavram). Bir madde ≤ 2 cümle, ≤ 45 sözcük.
- **Rakam:** ölçü, oran, doz, yaş, süre rakamla: %40, 2,5 mg, 4-72 saat, 3. kraniyal sinir. Ondalık virgülle (2,5). Ek kesmeyle: %40'ında, 1983'te.
  Ekli sıra sayısı yazıyla: "üçüncüsü", "ikincisi" ("3.'sü" YASAK). Cümle başında rakam yerine sözcük kullan ya da cümleyi değiştir.
- **Reseptör/alt tip/kod bitişik:** α1, α2, β1, β2, γ2, α2δ-1, M1–M5, D2, H1, 5-HT1B/1D, 5-HT3, GABA-A, NMDA, Nav1.8, ApoE4, T1/T2 ağırlıklı, 17p13.3, 22q11.
  "alfa bir", "M bir", "beta iki", "beş HT" gibi okunuş artığı YASAK.
- **Ayrı/bitişik yazım (TDK):** "deri altı", "koltuk altı", "kas içi", "damar içi" ayrı; "başağrısı" değil **"baş ağrısı"** (TDK ayrı; PDF farklıysa yine TDK), "bilinçaltı" bitişik. "deri 6" gibi okunuş-sayı karışması YASAK.
- **Kısaltma:** ilk geçişte açılım + parantez: "Uluslararası Baş Ağrısı Sınıflaması (ICHD-3)"; sonra yalnız kısaltma. Kısaltmaya ek kesmeyle ve okunuşa göre: ICHD-3'e, MR'da, BT'de.
- **Noktalama:** madde sonunda nokta (tam cümleyse); numaralı/liste öğesi ad öbeğiyse noktasız. "de/da" ve "ki" bağlacı ayrı; soru eki "mi" ayrı.
- **Üslup:** düz, öğretici, edilgen/geniş zaman ("Migren tek taraflı ve zonklayıcıdır."). Çeviri mecaz, iç etiket (H123, p4, s.3) metne YAZILMAZ.

## 3. Çıktı şeması (`not.json`)
```json
{"surum": 2, "uretici": "not_ajani", "key": "<key>", "baslik": "<ders adı>",
 "bolumler": [{"baslik": "<@@ başlığı, TDK yazımıyla>", "bloklar": [
   {"t": "giris", "x": "Bölümün 1-2 cümlelik çerçevesi.", "p": 0},
   {"t": "altbaslik", "x": "Primer ve sekonder ayrımı", "p": 0},
   {"t": "madde", "x": "Primer baş ağrısı: altta yatan bir neden yoktur.", "anahtar": "Primer baş ağrısı", "sv": 1, "p": 0, "kaynak": "ses"},
   {"t": "madde", "x": "…", "sv": 2, "p": 0},
   {"t": "numarali", "bas": "Primer baş ağrıları dört gruptur:", "ogeler": ["Migren", "Gerilim tipi baş ağrısı", "…"], "p": 1, "kaynak": "pdf:s.3"},
   {"t": "sirali", "bas": "…", "ogeler": ["…"], "p": 2},
   {"t": "liste", "bas": "…", "ogeler": ["…"], "p": 2},
   {"t": "tablo", "bas": "…", "basliklar": ["…"], "satirlar": [["…"]], "p": 3},
   {"t": "aciklama", "x": "Önceki maddeyi açan cümle.", "p": 3},
   {"t": "ornek", "x": "Örneğin …", "p": 3},
   {"t": "sinav", "x": "Çıkmışta tanısı yalnız öyküye dayanan baş ağrısı soruldu: migren.", "p": 4, "kaynak": "cikmis:d3-k2-nor-001"},
   {"t": "terim", "ad": "ICHD-3", "tanim": "…", "p": 1}
 ]}]}
```
- `p` = girdi paketindeki `[pN]`; bloklar p sırasına göre (geri gitmez). `kaynak`: `ses` (varsayılan), `pdf:s.N`, `not:<birim id>`, `cikmis:<id>`.
- Bölüm sayısı ve sırası anlatımla aynı (ara resim ve bölüm seçimi buna bağlı).
- `sv`: 1 ana madde, 2 alt madde. `tablo` yalnız ≥2 satır ve ≥2 sütun karşılaştırmada.

## 4. Kapı (`dogrula.py`) — gevşetilmez
Şema/tür, bölüm sayısı = anlatım, her p kapsandı, p artan, her bölümde altbaslik, numarali öğe sayısı = duyurulan sayı, madde ≤45 sözcük,
sinav yalnız doğrulanmış çıkmış kimliğiyle, konuşma dolgusu ve okunuş artığı yok, ekran yazım kapısı yasak kalıpları (α 1, deri 6, 3.'sü,
5 HT, 17 pe…) yok, `pdf:s.N` sayfası var. Yeni hata türü bulunursa önce kapıya kural eklenir (KURUL2_YAPILMAYACAK_HATALAR).
