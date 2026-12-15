/**
 * Sesli ders ekran yazımı (kullanıcı, 2026-10-22): konuşma metni okunuşla yazılır ("on dördüncü hafta", "beta ha ce ge",
 * "doku plazminojen aktivatörü"); ekranda slayttaki gibi gösterilir: "14. hafta", "β-hCG", "doku plazminojen aktivatörü
 * (t-PA)", "12+6 hafta", "20-24. hafta", "δ". Saklanan metin, ses ve cümle zamanı değişmez; konumlar eşlemeyle taşınır.
 * Sözlük: scripts/uretim/sesli_anlatim/yazim_sozlugu.py → src/data/sesli_anlatim/yazim_sozlugu.json.
 * Ses tarafının tersi: scripts/uretim/sesli_anlatim/okunus.py SAYI_TTS (ekrandaki rakam → okunuş).
 */
import sozluk from '../data/sesli_anlatim/yazim_sozlugu.json';
import { sayilariYazEslemeli } from './sayiYazim';

type Konum = (k: number, bitis?: boolean) => number;
type Fn = (...a: any[]) => string;

/** Bir regex geçişi + eski→yeni konum eşlemesi (dönüşen parçanın içine düşen konum başına/sonuna yapışır). */
function gecis(t: string, re: RegExp, fn: Fn): { yeni: string; f: Konum } {
  const d: [number, number, number, number][] = [];
  let kay = 0;
  const yeni = t.replace(re, (...a: any[]) => {
    const m = a[0] as string;
    const i = a.find((x, j) => j > 0 && typeof x === 'number') as number;
    const r = fn(...a);
    if (r !== m) {
      d.push([i, i + m.length, i + kay, i + kay + r.length]);
      kay += r.length - m.length;
    }
    return r;
  });
  const f: Konum = (k, bitis = false) => {
    let off = 0;
    for (const [os, oe, ns, ne] of d) {
      if (k < os || (k === os && !bitis)) break;
      if (k < oe || (k === oe && bitis && k === os)) return bitis ? ne : ns;
      off = ne - oe;
    }
    return k + off;
  };
  return { yeni, f };
}

const tr = (s: string) => s.toLocaleLowerCase('tr');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const L = '\\p{L}';
const ON = `(?<![${L}\\d])`;
const SON = `(?![${L}\\d])`;

/* ---------- sayılar ---------- */
const DEGER: Record<string, number> = {
  sıfır: 0, bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9,
  on: 10, yirmi: 20, otuz: 30, kırk: 40, elli: 50, altmış: 60, yetmiş: 70, seksen: 80, doksan: 90,
  yüz: 100, bin: 1000, milyon: 1e6,
};
const SIRA: Record<string, number> = {
  birinci: 1, ikinci: 2, üçüncü: 3, dördüncü: 4, beşinci: 5, altıncı: 6, yedinci: 7, sekizinci: 8, dokuzuncu: 9,
  onuncu: 10, yirminci: 20, otuzuncu: 30, kırkıncı: 40, ellinci: 50, altmışıncı: 60, yetmişinci: 70, sekseninci: 80,
  doksanıncı: 90, yüzüncü: 100, bininci: 1000,
};
const buyukte = (ks: string[]) => ks.flatMap((k) => [k, k[0].toLocaleUpperCase('tr') + k.slice(1)]).sort((a, b) => b.length - a.length).join('|');
const KOK = buyukte(Object.keys(DEGER));
const SKOK = buyukte(Object.keys(SIRA));
const EK = "(?:[dt][ae]ki|y?[dt][ıiuü]r|y?[aeıiuü]|n?[dt][ae]n?|n?[ıiuü]n|s?[ıiuü](?:n[ae]|nd[ae]n?|n[ıiuü]n)?|y?l[ae]|l[ae]r[ıi]?|y?[ıiuü]n[ae]|l[ıiuü]k)?";
const DIZI = `(?:${KOK})(?:\\s+(?:${KOK}))*`;
const SDIZI = `(?:(?:${KOK})\\s+)*(?:${SKOK})`;

function deger(sozler: string[]): number {
  let toplam = 0, cur = 0;
  for (const w of sozler) {
    const v = DEGER[w] ?? SIRA[w];
    if (v === 100) cur = (cur || 1) * 100;
    else if (v >= 1000) { toplam += (cur || 1) * v; cur = 0; }
    else cur += v;
  }
  return toplam + cur;
}
const say = (s: string) => deger(tr(s).trim().split(/\s+/));
const ekli = (n: string, ek: string) => (ek ? `${n}'${ek}` : n);
// "bir" tek başına çoğunlukla belirsizlik sözcüğü ("bir kadın"); yalnız bu sözcüklerden sonra sayıdır
const YER_ALTI = /(?:^|[^\p{L}])(?:deri|cilt|kas|mukoza|dil|göz|koltuk|diz|tırnak|kaburga|diyafram|kafa|kulak|burun|çene|meme|yer|su|eşik|sınır|bel|kemer|kubbe|kafatası|tentoryum|tabaka|zar|kapsül|fasya|epidermis|dermis|periost|araknoid|dura)\s*$/iu;
const BIR_ONU = /(?:trizomi|tip|evre|faktör|derece|grade|sınıf|kromozom|madde|hafta|gün|ay|yıl|kategori)\s*$/i;

const R_SIRA_ARALIK = new RegExp(`${ON}(${SDIZI})\\s+ile\\s+(${SDIZI})(${EK})${SON}`, 'gu');
const R_HAFTA_GUN = new RegExp(`${ON}(${DIZI})\\s+hafta\\s+artı\\s+(${DIZI})\\s+gün(${EK})${SON}`, 'gu');
const R_ARTI = new RegExp(`${ON}(${DIZI})\\s+artı\\s+(${DIZI})(${EK})${SON}`, 'gu');
const R_ARALIK = new RegExp(`${ON}(${DIZI})\\s+ile\\s+(${DIZI})(${EK})${SON}`, 'gu');
const R_SIRA = new RegExp(`${ON}(${SDIZI})(${EK})${SON}`, 'gu');
const R_SAYI = new RegExp(`${ON}(${DIZI})(${EK})${SON}(?!\\s+(?:${SKOK}))`, 'gu');
const R_YUZDE_ILE = new RegExp(`%(\\d+(?:,\\d+)?)\\s+ile\\s+(${DIZI})(${EK})${SON}`, 'gu');
const BIRIM: Record<string, string> = {
  'mili ünite': 'mIU', 'ünite': 'U', 'miligram': 'mg', 'mikrogram': 'µg', 'nanogram': 'ng', 'gram': 'g', 'kilogram': 'kg',
  'mililitre': 'mL', 'desilitre': 'dL', 'litre': 'L', 'milimetre cıva': 'mmHg', 'milimetre': 'mm', 'santimetre': 'cm',
  'mikrometre': 'µm', 'milimol': 'mmol', 'miliosmol': 'mOsm', 'mikromol': 'µmol', 'nanomol': 'nmol', 'pikogram': 'pg',
};
const BIRIM_RE = Object.keys(BIRIM).sort((a, b) => b.length - a.length).map((k) => k.replace(' ', '\\s+')).join('|');
const birim = (s: string) => BIRIM[tr(s).replace(/\s+/g, ' ')] ?? s;
const R_TIRE = new RegExp(`(\\d+)\\s+tire\\s+(\\d+)${SON}`, 'gu');
const R_KARYO = new RegExp(`(?<![\\d,])(4[5-9]|69|92)\\s+([XY]{1,4})${SON}`, 'gu');
const R_KARYO_ARTI = new RegExp(`(\\d,[XY]{1,4})\\s+artı\\s+(\\d+)${SON}`, 'gu');
const R_ISARET = new RegExp(`${ON}(eksi|artı)\\s+(\\d+(?:,\\d+)?)${SON}`, 'giu');
// "mili ünite bölü mililitre" → "mIU/mL"; "miligram" yalnız rakamdan sonra → "200 mg" (düz "gram" sözcüğü rakamla bile yazıda kalır)
const R_BOLU = new RegExp(`${ON}(${BIRIM_RE})\\s+bölü\\s+(${BIRIM_RE})(${EK})${SON}`, 'giu');
const R_BIRIM = new RegExp(`(\\d)\\s+(${BIRIM_RE.replace('|gram|', '|')})(${EK})${SON}`, 'giu');
const GUN_HAFTA: Record<string, string> = { e: 'ya', de: 'da', den: 'dan', dür: 'dır', lük: 'lık', ün: 'ın', ü: 'ı' };

const tekSozluk = (dizi: string) => !/\s/.test(dizi.trim());
function sayiGec(dizi: string, ek: string, onu: string): string | null {
  const w = tr(dizi.trim());
  const ws = w.split(/\s+/);
  if (ws.some((x, i) => i && x === ws[i - 1])) return null; // "yüz yüze", "bir bir"
  if (tekSozluk(dizi)) {
    if (dizi[0] !== w[0] && w === 'bir') return null; // cümle başı "Bir"
    if (w === 'bir' && !BIR_ONU.test(onu)) return null;
    if (w === 'yüz' || w === 'bin') return null; // "yüz" = yüz (surat), "bin" fiil olabilir
    if (ek) return null; // "onu", "altında", "ikisi" — zamir/yer bildirebilir
    if (w === 'altı' && /(?:[ıiuü]n|n[ıiuü]n)\s*$/i.test(onu)) return null; // "miligramın altı"
    // yer bildiren "altı" (TDK: "deri altı", "koltuk altı" ayrı yazılır; "deri 6" YANLIŞ)
    if (w === 'altı' && YER_ALTI.test(onu)) return null;
  }
  return ekli(String(say(dizi)), ek);
}

/* ---------- sözlük geçişleri ---------- */
const KIS = (sozluk.kisaltma as [string, string][]);
const R_KIS = KIS.length
  // kesme işaretinden sonra ek gelir, kısaltma değil ("S5'te ne duyu" → "te ne" Tn sayılmaz)
  ? new RegExp(`(?<![\\p{L}\\d'’-])(${KIS.map(([o]) => o.split(' ').map(esc).join('\\s+')).join('|')})(${EK})${SON}`, 'giu')
  : null;
const KIS_HARITA = new Map(KIS.map(([o, y]) => [o, y]));
const ACI = (sozluk.acilim as [string, string][]);
// açılımın son sözcüğüne çekim eki gelebilir ("faktörüne"); kısaltma sözcüğün ardına parantezle eklenir
const R_ACI = ACI.length
  ? new RegExp(`${ON}(${ACI.map(([a]) => a.split(' ').map(esc).join('\\s+')).join('|')})(\\p{L}*)(?!\\s*\\()`, 'giu')
  : null;
const ACI_HARITA = new Map(ACI.map(([a, k]) => [a, k]));
const YUNAN = sozluk.yunan as Record<string, string>;
// Rakamla bitişik kısaltmalar (TP53, HER2, C3, Ki-67): sözlük harf kısmını, sayı geçişi rakamı verir → "TP 53" birleşir.
// Harf adıyla okunan kısa biçim de ("ce üç" → "ce 3") kaynakta bitişik geçiyorsa birleşir ("C3"); "se" C yerine de okunur.
const BITISIK = new Set((sozluk as { bitisik?: string[] }).bitisik ?? []);
const HARF = (sozluk as { harf?: Record<string, string> }).harf ?? {};
const HARF_ADI = Object.keys(HARF).sort((a, b) => b.length - a.length).map(esc).join('|');
const R_BITISIK = new RegExp(`${ON}([A-Za-z]{1,6}) (\\d{1,3}[a-z]?)${SON}`, 'gu');
const R_HARF_SAYI = HARF_ADI ? new RegExp(`${ON}((?:(?:${HARF_ADI})\\s+){0,3}(?:${HARF_ADI})) (\\d{1,3})${SON}`, 'giu') : null;
const R_BIR = new RegExp(`${ON}([A-Z]{2,6}) bir${SON}`, 'gu');
// Tek büyük harf + sayı = özel ad/kod (M1 reseptörü, H2, D2, T4, B12): olduğu gibi bitişik yazılır. "O" zamir olabilir, hariç.
// "bir" de burada 1'dir ("M bir, M üç"); harf sözcük içinde değil, tek başına büyük olmalı.
// Sıra sayısı ("hepatit A on sekizinci doz" → önceki geçişte "A 18.") birleşmez; X/Y + "bir" belgisizdir ("Frajil X bir mutasyon").
const R_TEK_HARF = new RegExp(`${ON}([A-NP-Z]) (\\d{1,3}|${DIZI})(${EK})${SON}(?!\\.\\s*\\p{Ll})`, 'gu');
// anahtar: büyük harf, tiresiz ("BCL2") → kaynaktaki en sık biçim ("BCL-2")
const BITISIK_K = new Map([...BITISIK].map((b) => [b.replace('-', '').toUpperCase(), b]));
const BAGLAC_HARF = new Set(['ve', 'de', 'a', 'e', 'o', 'en', 'el', 'ne']);
/** Kaynakta bitişik geçen biçim: harf adlarından gelende büyük/küçük harf duyarsız ("TH"+"2" → "Th2"), yazılı kısaltmada
 *  harf kısmı birebir ("Her 2" birleşmez). */
function bitistir(harf: string, n: string, duyarsiz = true): string | null {
  for (const h of [harf, harf.replace(/^S/, 'C')]) {
    const b = BITISIK_K.get(`${h}${n}`.toUpperCase());
    if (b && (duyarsiz || b.startsWith(h))) return b;
  }
  return null;
}
const R_YUNAN = new RegExp(`${ON}(${Object.keys(YUNAN).join('|')})${SON}`, 'giu');
// Yunan harfi + alt tip numarası bitişik yazılır (tıbbi yazım: α1, β2, M1, γ2, ε4): "α bir" / "β 2" → "α1" / "β2".
// "bir" yalnız sonraki sözcük bir sözcük başı değilse (belgisiz "bir" sonrası ad gelir: "β bir reseptörü" yine α1 tipi).
const R_YUNAN_SAYI = new RegExp(`([αβγδεκμσ]) (\\d{1,2}|bir|iki|üç|dört|beş)(?![\\p{L}\\d])`, 'gu');
const YS: Record<string, string> = { bir: '1', iki: '2', üç: '3', dört: '4', beş: '5' };

function zincir(metin: string, adimlar: [RegExp | null, Fn][]): { metin: string; konum: Konum } {
  let t = metin;
  const fs: Konum[] = [];
  for (const [re, fn] of adimlar) {
    if (!re) continue;
    const g = gecis(t, re, fn);
    if (g.yeni !== t) { fs.push(g.f); t = g.yeni; }
  }
  return { metin: t, konum: (k, b) => fs.reduce((x, f) => f(x, b), k) };
}

function adimlar(): [RegExp | null, Fn][] {
  const goruldu = new Set<string>();
  const onu = (s: string, i: number) => s.slice(Math.max(0, i - 24), i);
  return [
    [R_KIS, (m: string, o: string, ek: string) => {
      const y = KIS_HARITA.get(tr(o).replace(/\s+/g, ' '));
      return y ? ekli(y, ek) : m;
    }],
    [R_ACI, (m: string, a: string, kuyruk: string) => {
      const k = ACI_HARITA.get(tr(a).replace(/\s+/g, ' '));
      if (!k || goruldu.has(k)) return m; // paragrafta ilk geçişte bir kez
      goruldu.add(k);
      return `${m} (${k})`;
    }],
    [R_YUNAN, (m: string, a: string) => YUNAN[tr(a)] ?? m],
    [R_SIRA_ARALIK, (_m: string, a: string, b: string, ek: string) => ekli(`${say(a)}-${say(b)}.`, ek)],
    [R_HAFTA_GUN, (_m: string, a: string, b: string, ek: string) => `${say(a)}+${say(b)} hafta${GUN_HAFTA[ek] ?? ek}`],
    [R_ARTI, (_m: string, a: string, b: string, ek: string) => ekli(`${say(a)}+${say(b)}`, ek)],
    [R_ARALIK, (m: string, a: string, b: string, ek: string, i: number, s: string) =>
      sayiGec(a, '', onu(s, i)) === null ? m : ekli(`${say(a)}-${say(b)}`, ek)],
    // çekim/iyelik ekli sıra sayısı yazıyla kalır ("üçüncüsü", "on birincisi"; "3.'sü" YANLIŞ — H754)
    [R_SIRA, (m: string, a: string, ek: string) => (ek ? m : `${say(a)}.`)],
    [R_YUZDE_ILE, (_m: string, n: string, b: string, ek: string) => ekli(`%${n}-${say(b)}`, ek)],
    [R_SAYI, (m: string, a: string, ek: string, i: number, s: string) => sayiGec(a, ek, onu(s, i)) ?? m],
    // rakamlar yerleştikten sonra işaretler ve birimler (okunuş değil yazım: "2-5", "47,XY,+18", "-3", "mIU/mL", "25 mm")
    [R_TIRE, (_m: string, a: string, b: string) => `${a}-${b}`],
    [R_KARYO, (_m: string, n: string, k: string) => `${n},${k}`],
    [R_KARYO_ARTI, (_m: string, k: string, n: string) => `${k},+${n}`],
    [R_ISARET, (_m: string, isaret: string, n: string) => `${tr(isaret) === 'eksi' ? '-' : '+'}${n}`],
    [R_BOLU, (_m: string, a: string, b: string, ek: string) => ekli(`${birim(a)}/${birim(b)}`, ek)],
    [R_BIRIM, (_m: string, n: string, b: string, ek: string) => ekli(`${n} ${birim(b)}`, ek)],
  ];
}

/** Ekran yazımı + eski konumu yeni metne çeviren işlev. Önce ondalık/yüzde (sayiYazim), sonra yukarıdaki geçişler. */
export function ekranYazimiEslemeli(metin: string): { metin: string; konum: Konum } {
  // Gaz adındaki iki, ardından gelen basınç değerine eklenmemeli.
  const gaz = gecis(metin, /\b(PaO|PaCO|SaO|SpO|FiO|CO)\s+iki(?![\p{L}\d])/gu, (_, ad: string) => ad + '2');
  const a = sayilariYazEslemeli(gaz.yeni);
  const b = zincir(a.metin, adimlar());
  // "%15 ile 20" → "%15-20"
  const c = gecis(b.metin, /(%\d+(?:,\d+)?) ile (\d+(?:,\d+)?)(?![\d,])/gu, (_m: string, x: string, y: string) => `${x}-${y}`);
  const d = zincir(c.yeni, [
    // Paragrafta ses için virgülle okunan kısa adı ekranda bir kez göster.
    [/\((NAAT)\), \1,/gu, () => '(NAAT)'],
    [/\bSGLT bir(?=[’']dir\b)/gu, () => 'SGLT1'],
    // kod/kanal/gen adları + numara bitişik: "Nav bir" → "Nav1", "DRD 4" → "DRD4", "park 8" → "PARK8", "Te bir ağırlıklı" → "T1 ağırlıklı"
    [/(?<![\p{L}\d])(Nav|Kv|Cav|Kir|TRPV|TRPA|TRPM|SCN|DRD|HTR|PARK|park|ApoE|APOE) ?(bir|iki|üç|dört|beş|\d{1,2})(?![\p{L}\d])/gu,
      (_m: string, h: string, n: string) => `${h === 'park' ? 'PARK' : h}${YS[n] ?? n}`],
    [/(?<![\p{L}\d])Te (bir|iki|1|2)(?= ağırlık)/gu, (_m: string, n: string) => `T${YS[n] ?? n}`],
    // açıkça "nokta" diye okunan ayırıcı (kromozom bandı, tablo/şekil no, Nav1.8): "13 nokta 3" → "13.3"
    [/(\d) nokta (\d)/gu, (_m: string, a: string, b: string) => `${a}.${b}`],
    // sitogenetik konum: "17 pe 13.3" → "17p13.3", "22 ku 11" → "22q11", "1 p 36" → "1p36"
    [/(?<![\p{L}\d])(\d{1,2}|X|Y|bir) (pe|p|ku|q) (\d{1,2}(?:\.\d{1,2})?)(?![\p{L}\d])/gu,
      (_m: string, k: string, kol: string, b: string) => `${k === 'bir' ? '1' : k}${/^p/.test(kol) ? 'p' : 'q'}${b}`],
    // serotonin reseptörü: "5 HT 2 B" → "5-HT2B", "5 HT3" → "5-HT3", "5 HT" → "5-HT"
    [/(?<![\p{L}\d])5 HT ?(\d)?(?: ([A-F])(?![\p{L}]))?/gu, (_m: string, n?: string, alt?: string) => `5-HT${n ?? ''}${n && alt ? alt : ''}${!n && alt ? ' ' + alt : ''}`],
    [R_YUNAN_SAYI, (_m: string, h: string, n: string) => `${h}${YS[n] ?? n}`],
    // ardışık alt birim: "α2 δ1" → "α2δ-1"; kannabinoid "δ9 tetrahidro…" → "Δ9-tetrahidro…"; "ApoE 4" → "ApoE4"
    [/([αβγ]\d) δ(\d)(?![\p{L}\d])/gu, (_m: string, a: string, n: string) => `${a}δ-${n}`],
    [/δ ?9[- ]tetrahidro/giu, () => 'Δ9-tetrahidro'],
    [/ApoE (\d)(?!\d)/gu, (_m: string, n: string) => `ApoE${n}`],
    [R_BITISIK, (m: string, h: string, n: string) => (h.length >= 2 ? bitistir(h, n, false) : null) ?? m],
    // "BRCA bir": "bir" sayı geçişinde tek başına rakama dönmez (belgisiz sıfat); kısaltmadan sonra bitişik biçim varsa 1
    [R_BIR, (m: string, h: string) => bitistir(h, '1', false) ?? m],
    [R_TEK_HARF, (m: string, h: string, n: string, ek: string) => (tr(n) === 'on' && ek) || (/^[XY]$/.test(h) && tr(n) === 'bir') ? m : ekli(`${h}${/^\d/.test(n) ? n : say(n)}`, ek)],
    [R_HARF_SAYI, (m: string, adlar: string, n: string) => {
      // baştaki bağlaçlar ("ve ce 3") kısaltmaya katılmaz; tek harf adı yalnız C (kompleman: "ce üç", "se dört")
      const adl = adlar.split(/\s+/);
      let i = 0;
      while (i < adl.length - 1 && BAGLAC_HARF.has(tr(adl[i]))) i++;
      const govde = adl.slice(i);
      const h = govde.map((x) => HARF[tr(x)] ?? '?').join('');
      if (h.includes('?')) return m;
      const on = adl.slice(0, i).map((x) => x + ' ').join('');
      if (govde.length === 1) return /^(ce|se)$/.test(tr(govde[0])) && bitistir('C', n) ? `${on}C${n}` : m;
      // kaynakta bitişik biçim yoksa da ≥2 harf adı + sayı kısaltmadır ("ce de 138" → "CD138")
      return on + (bitistir(h, n) ?? `${h}${n}`);
    }],
    [/\(NO\), NO,/gu, () => "(NO)"],
    [/\(PNH\), PNH,/gu, () => "(PNH)"],
    [/\bOATP bir B([13])\b/gu, (_, n: string) => "OATP1B" + n],
    [/\bUGT bir A1\b/gu, () => "UGT1A1"],
    [/\bB-yüz(ün)?(?!\p{L})/gu, (_, ek: string) => ek ? "B-100'ün" : "B-100"],
    [/\bABCA bir\b/gu, () => "ABCA1"],
    [/\b(Prebeta|SCARB)-bir\b/gu, (_, ad: string) => ad + "-1"],
    [/\bNPC bir L1\b/gu, () => "NPC1L1"],
    [/\bPCSK (?:9|dokuz([au])?)(?!\p{L})/gu, (_, ek: string) => "PCSK9" + (ek ? "'" + ek : "")],
    [/\bCYP 3 A dörd([eü])(?!\p{L})/gu, (_, ek: string) => "CYP3A4'" + ek],
    [/\bCYP (3 A4|2 C9)\b/gu, (_, kod: string) => "CYP" + kod.replace(" ", "")],
    [/\bPPAR α\s*(?=,)/gu, () => "PPAR-α"],
    [/GLP-bir(?![\p{L}\d])/gu, () => "GLP-1"],
    [/\bB30,2\b/gu, () => "B30.2"],
    [/(P450 sisteminin )bir A2\b/gu, (_m: string, prefix: string) => prefix + "1A2"],
    [/\bPKN (bir|1|2)\b/gu, (_, n: string) => n === "2" ? "PKN2" : "PKN1"],
    [/\bTNFRSF (?:bir|1) A\b/gu, () => "TNFRSF1A"],
    [/\bIL-bir(?![\p{L}\d])/gu, () => "IL-1"],
  ]);
  return { metin: d.metin, konum: (k, bitis) => d.konum(c.f(b.konum(a.konum(gaz.f(k, bitis), bitis), bitis), bitis), bitis) };
}
export const ekranYazimi = (metin: string) => ekranYazimiEslemeli(metin).metin;
