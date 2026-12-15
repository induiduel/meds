/**
 * Ekran/dışa aktarım yazım kapısı (H753–H754, kullanıcı kararı 2026-11-29) — Kurul 2+ bütün dersler.
 * İki katman:
 *  1) Sabit örnekler: okunuş → beklenen yazım (α1, M1, deri altı, 17p13.3, 5-HT3, "üçüncüsü"…). Biri bozulursa HATA.
 *  2) Korpus taraması: src/data/zengin_transkript/k*.json içindeki her metin ekranYazimi'ndan geçirilir; çıktıda yasak
 *     kalıp (okunuş artığı ya da yanlış dönüşüm) kalırsa HATA (ders + bağlam satırı).
 *   npx tsx scripts/kapilar/ekran_yazim_kapisi.ts [k2-09 ...]   → 0 HATA = çıkış 0
 * Yeni hata türü bulununca hem ORNEK'e hem YASAK'a eklenir; kalıp gevşetilmez (kapilar/CLAUDE.md).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ekranYazimi } from '../../src/services/ekranYazim';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const ORNEK: [string, string][] = [
  ["PCSK dokuzu", "PCSK9'u"], ["Apo B-yüz", "Apo B-100"], ["NPC bir L1", "NPC1L1"],
  ["PaO iki altmış milimetre cıva", "PaO2 60 mmHg"], ["PaO iki altmış iki milimetre cıva", "PaO2 62 mmHg"],
  ['α bir reseptörü', 'α1 reseptörü'], ['β iki agonist', 'β2 agonist'], ['alfa iki agonist', 'α2 agonist'],
  ['M bir ve M üç', 'M1 ve M3'], ['α iki δ bir alt birimi', 'α2δ-1 alt birimi'],
  ['δ dokuz tetrahidrokannabinol', 'Δ9-tetrahidrokannabinol'], ['ApoE dört aleli', 'ApoE4 aleli'],
  ['deri altı yağ dokusu', 'deri altı yağ dokusu'], ['çoğu deri altı, kas içi', 'çoğu deri altı, kas içi'],
  ['koltuk altı', 'koltuk altı'], ['Tedavi altı ay sürer.', 'Tedavi 6 ay sürer.'], ['on altı hasta', '16 hasta'],
  ['ikincisi hidrosefalidir', 'ikincisi hidrosefalidir'], ['On birincisi, erkek', 'On birincisi, erkek'],
  ['üçüncü kraniyal sinir', '3. kraniyal sinir'], ['on dördüncü haftada', '14. haftada'],
  ['on yedi pe on üç nokta üç bölgesi', '17p13.3 bölgesi'], ['yirmi iki ku on bir delesyon', '22q11 delesyon'],
  ['bir p otuz altı delesyonu', '1p36 delesyonu'], ['Nav bir nokta sekiz', 'Nav1.8'],
  ['Te bir ağırlıklı görüntü', 'T1 ağırlıklı görüntü'], ['beş HT iki B reseptörü', '5-HT2B reseptörü'],
  ['beş HT üç antagonisti', '5-HT3 antagonisti'], ['DRD dört', 'DRD4'], ['park sekiz', 'PARK8'],
];

const YASAK: [RegExp, string][] = [
  [/[αβγδεκμ] (?:\d|bir|iki|üç|dört|beş)(?![\p{L}\d])/u, 'Yunan harfi ile alt tip ayrık (α1, β2 bitişik)'],
  [/(?<![\p{L}])(?:alfa|beta|gama|gamma) (?:\d|bir|iki|üç)(?![\p{L}\d])/iu, 'okunuşla Yunan harfi kalmış'],
  [/(?<![\p{L}\d])[A-NP-Z] (?:bir|iki|üç|dört|beş)(?= reseptör)/u, 'harf + okunuş sayı (M1)'],
  [/(?<![\p{L}])(?:deri|cilt|koltuk|kas|mukoza|dura|yer|su) 6(?![\d,])/iu, '"altı" (yer) sayıya dönmüş'],
  [/\d\.'(?:s?[ıiuü]|n[ıiuü]n|nd[ae])/u, 'ekli sıra sayısı rakamla ("3.\'sü") — yazıyla kalmalı'],
  [/(?<![\p{L}\d])10 (?:birinci|ikinci|üçüncü|dördüncü|beşinci|altıncı|yedinci|sekizinci|dokuzuncu)/u, 'bileşik sıra sayısı bölünmüş'],
  [/\d nokta \d/u, '"nokta" okunuşu kalmış (13.3)'],
  [/(?<![\p{L}\d])\d{1,2} (?:pe|ku) \d/u, 'sitogenetik konum ayrık (17p13)'],
  [/(?<![\p{L}\d-])5 HT/u, 'serotonin 5-HT ayrık'],
  [/(?<![\p{L}])Te (?:bir|iki|1|2) ağırlık/u, 'MR T1/T2 okunuşu kalmış'],
];

let hata = 0;
for (const [g, b] of ORNEK) {
  const y = ekranYazimi(g);
  if (y !== b) { hata++; console.log(`HATA örnek: "${g}" → "${y}" (beklenen "${b}")`); }
}

// --dizin <yol>: başka bir dizindeki modeli tara (not ajanı kapısı taslağı buradan geçirir)
const argv = process.argv.slice(2);
const di = argv.indexOf('--dizin');
const dizin = di >= 0 ? path.resolve(argv[di + 1]) : path.join(KOK, 'src/data/zengin_transkript');
const iste = argv.filter((_, i) => di < 0 || (i !== di && i !== di + 1));
let tarandi = 0;
for (const f of fs.readdirSync(dizin).filter((x) => /^k\d+-/.test(x) && x.endsWith('.json'))) {
  if (iste.length && !iste.some((k) => f.startsWith(k))) continue;
  tarandi++;
  const metinler: string[] = [];
  const gez = (o: unknown) => {
    if (typeof o === 'string') metinler.push(o);
    else if (o && typeof o === 'object') Object.values(o).forEach(gez);
  };
  gez(JSON.parse(fs.readFileSync(path.join(dizin, f), 'utf8')));
  for (const t of metinler) {
    const y = ekranYazimi(t);
    for (const [re, ad] of YASAK) {
      const m = y.match(re);
      if (m) {
        hata++;
        const i = m.index ?? 0;
        console.log(`HATA ${f.replace('.json', '')}: ${ad} — …${y.slice(Math.max(0, i - 30), i + 30)}…`);
      }
    }
  }
}
console.log(`${tarandi} ders, ${ORNEK.length} örnek — ${hata} HATA`);
process.exit(hata ? 1 : 0);
