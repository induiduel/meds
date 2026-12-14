import type { CdDetay } from './canliDersStore';

export const sade = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replaceAll('ı', 'i')
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
export type Satir = {
  i: number;
  c: number;
  metin: string;
  baslik: string;
  sayfa?: number;
  ara: string;
  bosluk: number;
  bas: number;
};
export const id = (s: Satir) => s.i + '.' + s.c;

export function dizin(
  d: CdDetay,
  sinir: (i: number, t: string) => number[],
): Satir[] {
  return d.bolumler.flatMap((b) =>
    b.paragraflar.flatMap((p) => {
      const sonlar = p.sinir?.length ? p.sinir : sinir(p.i, p.metin);
      return sonlar
        .map((son, c) => {
          const raw = p.metin.slice(c ? sonlar[c - 1] : 0, son);
          const metin = raw.trim();
          return {
            i: p.i,
            c,
            metin,
            baslik: b.baslik,
            sayfa: d.pdf?.paragraflar[p.i]?.sayfa,
            ara: sade(metin),
            bas: (c ? sonlar[c - 1] : 0) + raw.length - raw.trimStart().length,
            bosluk: raw.length - raw.trimStart().length,
          };
        })
        .filter((s) => s.metin);
    }),
  );
}

// Sadece denetlenmiş anlatımın kendi cümleleri gösterilir. Eksenler, ilgili
// bölüme götüren bağlantılardır. Bir terim yoksa bağlantı kurulmaz.
export function baglam(s: Satir, rows: Satir[]) {
  const konu = rows.filter((x) => x.i === s.i && x.baslik === s.baslik);
  const terimler = new Set(
    s.ara.match(/[a-z]{6,}/g)?.map((k) => k.slice(0, 6)),
  );
  const puan = (x: Satir) => {
    const ortak = [...terimler].filter((t) => x.ara.includes(t)).length;
    if (!ortak || x.metin.endsWith('?')) return 0;
    const kelime = x.ara.split(/\s+/);
    if (kelime.filter((t) => s.ara.includes(t)).length >= kelime.length * 0.8)
      return 0;
    return (
      ortak * 4 +
      Number(/yani|demek|cunku|bu yuzden|kisacasi|denir/.test(x.ara)) * 3 +
      Number(x.i === s.i)
    );
  };
  const destek = konu
    .map((x) => ({ x, p: puan(x) }))
    .filter((v) => v.p > 0)
    .sort((a, b) => b.p - a.p)[0]?.x;
  const once = konu.find((x) => x.c === s.c - 1);
  return { destek, once };
}

type Rehber = [RegExp, string, string, string[]];
const etiket: Record<string, string> = {
  sentetaz: 'Sentetaz',
  reduktaz: 'Redüktaz',
  tetrahidrofolat: 'Tetrahidrofolat',
  kinolon: 'Kinolon',
  'giraz|jiraz': 'DNA giraz',
  replikasyon: 'DNA kopyalanması',
  oral: 'Ağızdan alım',
  'emil|absor': 'Emilim',
  biyoyararlan: 'Biyoyararlanım',
  bobrek: 'Böbrek',
  karaciger: 'Karaciğer',
  doz: 'Doz',
  'antiasit|antasit': 'Antiasit',
  sukralfat: 'Sükralfat',
  teofilin: 'Teofilin',
  direnc: 'Direnç',
  mutasyon: 'Mutasyon',
  kusak: 'Kuşak',
  spektrum: 'Spektrum',
};
const ilac: Rehber[] = [
  [
    /yari(lanma)? om|yari omru/,
    'Süre mi, miktar mı?',
    'Yarılanma ömrü bir süredir. İlaç düzeyinin yarıya inmesinin ne kadar sürdüğünü anlatır. Süreyi ilgili ilaç ve hasta grubuyla birlikte oku.',
    [],
  ],
  [
    /profilaksi|korunma/,
    'Kullanım amacı ne?',
    'Profilaksi korunma anlamına gelir. Aynı ilacın adını iki kez duyarsan hangi kullanımın korunmaya, hangisinin tedaviye ait olduğunu karşılaştır.',
    [],
  ],
  [
    /tendinit|ruptur/,
    'İki terim arasındaki fark',
    'Tendinit iltihabı, rüptür ise kopmayı anlatır. Aşil tendonu ikisinde de aynı yapıdır.',
    [],
  ],
  [
    /bakteriyostatik|bakterisid/,
    'Bakteriye ne oluyor?',
    'Bakteriyostatik etki çoğalmayı durdurur. Bakterisid etki ise bakteriyi öldürür. Hangi ilaç veya birliktelik anlatılıyor?',
    [],
  ],

  [
    /dihidro|folat|paba|sentetaz|reduktaz|purin/,
    'İki ilaç neden birlikte anlatılıyor?',
    'Bakterinin folat üretiminde art arda iki durak düşün. Sülfametoksazol ilkinde sentetazı, trimetoprim sonrakinde redüktazı engeller. Böylece tetrahidrofolat üretimi aksar.',
    ['sentetaz', 'reduktaz', 'tetrahidrofolat'],
  ],
  [
    /giraz|jiraz|topoizomeraz|replikasyon/,
    'Hedef ile sonucu ayır',
    'DNA giraz enzimin adıdır. Replikasyon ise DNA’nın kopyalanmasıdır. Kinolon enzimi baskıladığında kopyalama aksar.',
    ['kinolon', 'giraz|jiraz', 'replikasyon'],
  ],
  [
    /emilim|absor|biyoyararlan/,
    'İki ayrı soru sor',
    'Emilim, ilacın alındığı yerden geçişini anlatır. Biyoyararlanım ise verilen dozun ne kadarının dolaşıma değişmeden ulaştığını söyler. Yüzdeyi ilacın adıyla birlikte düşün.',
    ['oral', 'emil|absor', 'biyoyararlan'],
  ],
  [
    /atilim|bobrek|klerens|eliminasyon|karaciger/,
    'İlacın yolunu izle',
    'Önce ilacı, sonra atıldığı yolu bul. Dozla ilgili bir koşul anlatılıyorsa sadece o ilaçla eşleştir.',
    ['bobrek', 'karaciger', 'doz'],
  ],
  [
    /etkilesim|antiasit|antasit|sukralfat|teofilin/,
    'Birlikte kullanılan ilacı bul',
    'Etkileşimde iki taraf var. Önce birlikte alınan ilaçları bul. Ardından hangisinin emilimi ya da kan düzeyi değişiyor, ona bak.',
    ['antiasit|antasit', 'sukralfat', 'teofilin'],
  ],
  [
    /direnc|mutasyon/,
    'Neyin değiştiğini bul',
    'Direnç, bakterinin ilaca daha az duyarlı hâle gelmesidir. Hedef değiştiğinde ilacın o hedefe etkisi de değişebilir.',
    ['direnc', 'mutasyon'],
  ],
  [
    /kusak|spektrum|etki alani/,
    'Sınıflamayı nasıl okuyabilirsin?',
    'Kuşak, ilacın sınıflamadaki yerini gösterir. Spektrum, hangi etkenlere karşı etkili olduğunu anlatır. Bir örneğin özelliğini tüm gruba taşıma.',
    ['kusak', 'spektrum'],
  ],
];
// K3-05'in her bölümünde terim eşleşmese bile öğrenciye ikinci bir anlatım sun.
const bolumler: [RegExp, string, string][] = [
  [
    /iki ilac bir/,
    'İki durak, iki ayrı hedef',
    'Bakterinin çoğalmak için ihtiyaç duyduğu ürünlere giden yolu düşün. İki ilaç, bu yolun farklı basamaklarını engeller.',
  ],
  [
    /etki suresi/,
    'Sayıları ayır',
    'Etki süresi zamanla, ilaç oranı ise iki miktarla ilgilidir. Ko-trimoksazolde önce sülfametoksazolü, sonra trimetoprimi oku.',
  ],
  [
    /bolgesel/,
    'Etkiyi nerede arıyorsun?',
    'Bölgesel kullanımda ilacın nereye uygulandığına odaklan. İlacın kana geçmesi ve dokulara ulaşması ayrı sorulardır.',
  ],
  [
    /kullanim alanlari ve risk/,
    'Eşleşmeyi değiştir',
    'Aynı ilaç farklı amaçlarla başka ilaçlarla eşleşebilir. Önce hastalığı, sonra birlikte verilen iki ilacı hatırla.',
  ],
  [
    /neden birlikte/,
    'İki bileşeni ayrı izle',
    'Bir tablette iki etkin madde bulunur. Adları, miktarları ve etkiledikleri enzimler farklıdır. Birinin miktarını diğerine aktarma.',
  ],
  [
    /duyarliligi/,
    'Etki alanı ne anlatır?',
    'Bir bakterinin etki alanında yer alması, her örneğin ilaca duyarlı olduğu anlamına gelmez. Direnç bilgisini ayrıca düşün.',
  ],
  [
    /dokulara dagilim|kandan dokulara/,
    'İki yeri karşılaştır',
    'Kandaki düzeyi bir referans çizgisi gibi düşün. Anlatılan dokudaki miktar bu çizginin üstünde mi, altında mı, yoksa yakınında mı?',
  ],
  [
    /vucuttaki yolu/,
    'Hangi maddeyi izliyorsun?',
    'İlacın kendisiyle vücutta değişime uğrayınca oluşan ürünü ayrı düşün. Atılım ve yarılanma ömrü verisinde önce maddenin adını bul.',
  ],
  [
    /hedefi ve kusak/,
    'Hedef ile sınıfı ayır',
    'DNA giraz bir enzimdir. Kuşak ise ilacın sınıflamadaki yeridir. Önce etki mekanizmasını, ardından ilaç örneklerini eşleştir.',
  ],
  [
    /yeni kinolon/,
    'İlaç mı, etken mi?',
    'Etki alanı hangi bakterilerin etkilendiğini anlatır. İlaç adıyla karşılaştığında onu hangi bakteri grubuyla eşleştirdiğini düşün.',
  ],
  [
    /kullanim alani ve emilim/,
    'İlacın izlediği yol',
    'Ağızdan alınan ilacın önce emilmesi gerekir. Kana geçen miktar ile enfeksiyonun olduğu yerdeki düzeyi ayrı değerlendir.',
  ],
  [
    /alti kinolon/,
    'Tabloyu bir özellikten oku',
    'Bir kerede altı ismi ezberlemek yerine tek özellik seç. O özelliği ilaçlar arasında karşılaştır, sonra ikinci özelliğe geç.',
  ],
  [
    /atilim yolu/,
    'Atılımı nasıl karşılaştırırsın?',
    'İlk soru ilacın hangi yolla uzaklaştığıdır. İkincisi, o ilaca özgü doz ayarı koşuludur. Her eşik aynı ilaca ait değildir.',
  ],
  [
    /yan etkiler/,
    'Bulgudan başlayalım',
    'Önce yakınmanın ait olduğu organı belirle. Ardından yan etkinin adını ve özellikle hangi ilaçla birlikte anıldığını eşleştir.',
  ],
  [
    /birlikte kullanilan/,
    'İki tarafı ayır',
    'Bir tarafta kinolon, diğer tarafta birlikte alınan ilaç var. Hangi maddenin düzeyi değişiyor? İzlenen bulguyu bu maddeyle eşleştir.',
  ],
  [
    /son tekrar/,
    'Kararı değiştiren ayrım',
    'İlacın adını kapatıp özelliğini söyle. Ardından en çok karıştırdığın ikinci ilacı düşün. İkisi arasındaki tek farkı tarif etmeyi dene.',
  ],
];
export function rehber(key: string, s: Satir, rows: Satir[]) {
  const pilot = /^k3-05-sulfonamidler-trimetoprim-ve-kinolonlar-astra(?:-v[23])?$/.test(key);
  const r = pilot && ilac.find(([re]) => re.test(s.ara));
  if (r) {
    const adimlar = r[3].flatMap((k) => {
      const re = new RegExp(k);
      const x =
        rows.find((x) => x.baslik === s.baslik && re.test(x.ara)) ||
        rows.find((x) => re.test(x.ara));
      return x ? [{ hedef: x, ad: etiket[k], aktif: re.test(s.ara) }] : [];
    });
    return { soru: r[1], aciklama: r[2], adimlar };
  }
  const konu = pilot && bolumler.find(([re]) => re.test(sade(s.baslik)));
  if (konu) return { soru: konu[1], aciklama: konu[2], adimlar: [] };
  return {
    soru: 'Burada neyi ayırt etmelisin?',
    aciklama: s.metin.endsWith('?')
      ? 'Sorudaki ayırt edici ipucunu bul. Yanıtı dinlemeden önce gerekçeni kendi sözlerinle söyle.'
      : 'Cümlenin öznesini bul. Hangi özellik ona ait? Bir koşul veya istisna varsa onu da kendi sözlerinle ekle.',
    adimlar: [],
  };
}
