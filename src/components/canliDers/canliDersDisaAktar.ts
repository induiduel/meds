/**
 * Sesli ders metnini dışa aktarma belgesine çevirir (motor: services/metinDisaAktar).
 * Metin birebir korunur, yalnız okunaklı dizilir: her bölüm başlık; kısa, noktasız paragraf alt başlık;
 * paragrafın ilk cümlesi ana madde, sonraki cümleler iç içe alt madde, "Yani/Örneğin…" açıklamaları bir düzey daha içte.
 * Konuşma üslubu dışa aktarımda ders notu üslubuna redakte edilir (services/konusmaRedakte); PDF'de başlık + maddeleri bölünmez.
 * Önemli cümleler ==…==, terimler **…**; okunuş için yazıya dökülmüş sayılar ("iki virgül bir") rakama döner.
 * İçerik seçenekleri (CdAktarSecenek): kapsam (tüm metin / yalnız önemli yerler), üslup (ders notu / konuşma metni), işaretler,
 * slayt başlıkları, resimler, bölüm seçimi ve ekler (terimler ve kısaltmalar, doğrulanmış çıkmış sorular). Seçimler cihazda hatırlanır.
 */
import { resimSatiri, soruKokParcala, soruSatirlari, zenginSatiri, type AktarBelge, type ZenginBlok } from '../../services/metinDisaAktar';
import { araResimBitis, araResimleri, araResimYolu, type AraResim } from './araResimVeri';
import { ekranYazimi } from '../../services/ekranYazim';
import { cumleler, paragrafMd } from '../../services/maddeDuzen';
import { konusmaRedakte } from '../../services/konusmaRedakte';
import type { CdDetay } from './canliDersStore';
import type { SlaytBasliklari } from './cdSlaytBasliklari';

function vurgula(metin: string, v?: [number, number, 'c' | 't', number][]): string {
  if (!v?.length) return metin;
  // [konum, işaret, sıra]: aynı konumda eklenen sonra eklenen öne geçer; istenen dizilim "**==" kapanış, "==**" açılış
  const ek: [number, string, number][] = [];
  let son = 0;
  for (const [s, e, tur] of v) {
    if (tur === 'c' && s >= son) { ek.push([s, '==', 1], [e, '==', 2]); son = e; }
  }
  for (const [s, e, tur] of v) if (tur === 't') ek.push([s, '**', 0], [e, '**', 3]);
  ek.sort((x, y) => y[0] - x[0] || x[2] - y[2]);
  let t = metin;
  for (const [k, m] of ek) t = t.slice(0, k) + m + t.slice(k);
  return t;
}

/** Paragraf içindeki satır sonları tek boşluk olur: aksi hâlde her satır ayrı blok sayılır ve paragraf sayfa arasında bölünür. */
const tekSatir = (t: string) => t.replace(/[ \t]*\r?\n+[ \t]*/g, ' ').trim();

const katla = (t: string) => t.toLocaleLowerCase('tr').replace(/^\s*\d+[.)-]?\s*/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Dışa aktarılan belgenin içeriği (biçim ve sayfa görünümü ayrı: AktarBicim, PdfDuzen) */
export interface CdAktarSecenek {
  /** tam: bütün anlatım · onemli: yalnız önemli diye işaretlenmiş cümleler (kısa tekrar notu) */
  kapsam: 'tam' | 'onemli';
  /** not: ders notu üslubu, iç içe maddeler · konusma: seslendirilen metin olduğu gibi, paragraf paragraf ·
   *  zengin: betikle modellenmiş transkript (giriş/madde/açıklama/liste/sıralama/tablo/sınav notu/örnek/terim; scripts/uretim/sesli_anlatim/zengin_transkript.py).
   *  Zengin modeli olmayan derste ya da "yalnız önemli yerler" kapsamında "not" gibi davranır. */
  uslup: 'not' | 'konusma' | 'zengin';
  /** önemli cümleler işaretli (==…==) */
  vurgu: boolean;
  /** anahtar terimler kalın */
  terim: boolean;
  /** slayt başlıkları alt başlık olur (PDF açılır; daha yavaş) */
  basliklar: boolean;
  /** ara resimler */
  resimler: boolean;
  /** ek: terimler ve kısaltmalar */
  sozluk: boolean;
  /** ek: bu dersten çıkmış sorular (yalnız doğrulanmış eşlemeler) */
  cikmis: boolean;
}
export const CD_AKTAR_VARSAYILAN: CdAktarSecenek = { kapsam: 'tam', uslup: 'not', vurgu: true, terim: true, basliklar: true, resimler: true, sozluk: false, cikmis: false };
const SECENEK_ANAHTAR = 'medsoru_cd_aktar_secenek_v1';
export function cdAktarSecenekOku(): CdAktarSecenek {
  try { return { ...CD_AKTAR_VARSAYILAN, ...JSON.parse(localStorage.getItem(SECENEK_ANAHTAR) || '{}') }; } catch { return { ...CD_AKTAR_VARSAYILAN }; }
}
export function cdAktarSecenekYaz(s: CdAktarSecenek) {
  try { localStorage.setItem(SECENEK_ANAHTAR, JSON.stringify(s)); } catch { /* yok */ }
}

/** Derste hangi seçeneklerin karşılığı var (olmayan seçenek pencerede kapalı görünür) */
export function cdAktarVar(detay: CdDetay) {
  return {
    vurgu: !!detay.vurgu && Object.values(detay.vurgu).some((v) => v.some((x) => x[2] === 'c')),
    terim: !!detay.vurgu && Object.values(detay.vurgu).some((v) => v.some((x) => x[2] === 't')),
    basliklar: !!detay.pdf,
    resimler: araResimleri(detay.key).length > 0,
    sozluk: sozlukMd(detay).length > 0,
    cikmis: (detay.cikmisKonum || []).some((c) => c.dogrulandi),
  };
}

const trSirala = (a: string, b: string) => a.localeCompare(b, 'tr');

/** Ek: slaytlardaki terimler ve kısaltmalar (PDF terim yardımcısının verisi), abc sırasıyla, yinelenenler tek */
function sozlukMd(detay: CdDetay): string {
  const terim = new Map<string, string>(), kis = new Map<string, string>();
  for (const katman of [detay.terim, detay.kisaltma]) {
    for (const dosya of Object.values(katman || {})) for (const sayfa of Object.values(dosya || {})) for (const t of sayfa?.t || []) {
      const ad = (t.t || '').trim(), a = (t.a || '').trim();
      if (!ad || !a) continue;
      const anahtar = ad.toLocaleLowerCase('tr');
      if (t.k === 'kisaltma') { if (!kis.has(anahtar)) kis.set(anahtar, `- **${ad}**${t.acilim ? ` (${t.acilim.trim()})` : ''}: ${a}`); }
      else if (!terim.has(anahtar)) terim.set(anahtar, `- **${ad}:** ${a}${t.k === 'karisan' && t.f ? ` *${t.f.trim()} ile karıştırılır.*` : ''}`);
    }
  }
  const sat = (m: Map<string, string>) => [...m.entries()].sort((x, y) => trSirala(x[0], y[0])).map((x) => x[1]);
  const out: string[] = [];
  if (terim.size) out.push('### Terimler', ...sat(terim));
  if (kis.size) out.push('### Kısaltmalar', ...sat(kis));
  return out.join('\n');
}

/** Ek: doğrulanmış çıkmış sorular (anlatım sırasıyla) — soru kartı bloğu: numara, yıl, kök, önermeler, cevap şeridi */
function cikmisMd(detay: CdDetay): string {
  const gorulen = new Set<string>();
  const liste = (detay.cikmisKonum || [])
    .filter((c) => c.dogrulandi && c.kok?.trim() && !gorulen.has(c.id) && gorulen.add(c.id))
    .sort((a, b) => a.p - b.p || a.c - b.c);
  if (!liste.length) return '';
  const yillar = [...new Set(liste.map((c) => String(c.yil || '').trim()).filter(Boolean))].sort();
  const giris = `Bu derse ait doğrulanmış ${liste.length} çıkmış soru, anlatım sırasıyla.${yillar.length ? ` Yıllar: ${yillar.join(', ')}.` : ''} Cevaplar her sorunun altındaki şeritte.`;
  return [giris, '', ...liste.map((c, i) => {
    const p = soruKokParcala(c.kok);
    return soruSatirlari({ no: i + 1, yil: c.yil ? String(c.yil) : '', etiket: p.etiket, kok: p.kok, onerme: p.onerme, ek: p.ek, cevap: c.cevap ? tekSatir(c.cevap) : '' }) + '\n';
  })].join('\n');
}

/** basliklar verilirse her paragrafın eşlendiği slaytın başlığı, değiştiği yerde alt başlık (###) olarak girer. */
/** Ara resimler (araResimVeri) bağlı oldukları paragraf aralığının sonuna (bitis paragrafından sonra) resim bloğu olarak girer;
 *  bitis paragrafı boşsa ya da yoksa aralıktan sonraki ilk paragraftan önce, en geç belge sonunda.
 *  secenek: eski çağrılar için boolean (önemli yer işaretleri açık/kapalı) da kabul edilir. bolumSecim: yalnız bu bölüm dizinleri. */
export function cdAktarBelgesi(detay: CdDetay, etiket: string, secenek: boolean | Partial<CdAktarSecenek> = true, basliklar?: SlaytBasliklari, bolumSecim?: ReadonlySet<number>): AktarBelge {
  const S0: CdAktarSecenek = { ...CD_AKTAR_VARSAYILAN, ...(typeof secenek === 'boolean' ? { vurgu: secenek } : secenek) };
  // Zengin üslup ayrı yoldan kurulur (cdZenginBelge); buraya düştüyse (model yok / eşzamanlı çağıran) ders notu üslubu
  const S: CdAktarSecenek = S0.uslup === 'zengin' ? { ...S0, uslup: 'not' } : S0;
  const ozet = S.kapsam === 'onemli';
  const kalan: AraResim[] = S.resimler && !ozet ? [...araResimleri(detay.key)].sort((a, b) => araResimBitis(a) - araResimBitis(b)) : [];
  const resimMd = (r: AraResim) => resimSatiri(r.baslik, araResimYolu(r), r.aciklama || '');
  /** i'ye kadar (dahil) aralığı biten resimler */
  const al = (i: number) => {
    const out: string[] = [];
    while (kalan.length && araResimBitis(kalan[0]) <= i) out.push(resimMd(kalan.shift()!));
    return out;
  };
  /** Paragrafın işaretli hâli: özet için önemli cümle işareti her zaman konur (süzmek için), istenmiyorsa sonra silinir */
  const isaretli = (p: { i: number; metin: string }) => {
    const v = (detay.vurgu?.[p.i] || []).filter((x) => (x[2] === 'c' ? S.vurgu || ozet : S.terim));
    return ekranYazimi(tekSatir(vurgula(p.metin, v)));
  };
  const govdeYaz = (p: { i: number; metin: string }): string => {
    const t = isaretli(p);
    if (ozet) {
      const sec = cumleler(t).filter((c) => c.includes('=='));
      const sat = sec.map((c) => `- ${S.vurgu ? c : c.replace(/==/g, '')}`).join('\n');
      return S.uslup === 'not' ? konusmaRedakte(sat) : sat;
    }
    return S.uslup === 'not' ? konusmaRedakte(paragrafMd(t)) : t;
  };
  const secili = detay.bolumler.map((b, bi) => ({ b, bi })).filter(({ bi }) => !bolumSecim || bolumSecim.has(bi));
  const bolumler = secili.map(({ b }, sira) => {
    let onceki = katla(b.baslik);
    const satirlar = b.paragraflar.filter((p) => p.metin.trim())
      .map((p) => {
        const once = al(p.i - 1);
        const govde = govdeYaz(p);
        const e = basliklar && detay.pdf?.paragraflar?.[p.i];
        const sb = e ? basliklar!.get(`${e.dosya}:${e.sayfa}`) : undefined;
        const sonra = al(p.i);
        if (!govde.trim()) return [...once, ...sonra].join('\n');
        const ek = (g: string) => [...once, g, ...sonra].join('\n');
        if (!sb || katla(sb) === onceki) return ek(govde);
        onceki = katla(sb);
        return ek(`### ${sb}\n${govde}`);
      }).filter(Boolean);
    // bölüm seçimi yokken artan resimler belge sonuna; seçim varken seçilmeyen bölümlerin resimleri girmez
    if (!bolumSecim && sira === secili.length - 1) satirlar.push(...al(Infinity));
    return { baslik: b.baslik.trim(), md: satirlar.join(S.uslup === 'konusma' && !ozet ? '\n\n' : '\n') };
  }).filter((b) => b.md.trim());
  if (S.sozluk) { const m = sozlukMd(detay); if (m) bolumler.push({ baslik: 'Terimler ve kısaltmalar', md: m }); }
  if (S.cikmis) { const m = cikmisMd(detay); if (m) bolumler.push({ baslik: 'Bu dersten çıkmış sorular', md: m }); }
  const isaretNotu = S.vurgu && detay.vurgu ? ' · işaretli yerler çıkmış, örnek soru ve spotlarla eşleşen önemli bilgiler' : '';
  return {
    baslik: detay.baslik,
    dersDuzeni: true,
    alt: `${etiket} · ${ozet ? 'Sesli ders · önemli yerler özeti' : S.uslup === 'konusma' ? 'Sesli ders konuşma metni' : 'Sesli ders metni'}${isaretNotu}`,
    bolumler,
  };
}


/* ---------------- zengin transkript (v1) ---------------- */
const SAYI_DUYURU = /(?<![\p{L}\d])(?:\d+|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on)\s+(?:\p{L}+\s+){0,2}?(?:tane|tip|alt tip|tür|çeşit|grup|sınıf|aşama|evre|basamak|adım|özellik|neden|bulgu|ölçüt|kriter|madde|ana|temel|bileşen|yol|mekanizma|etki|fayda|kural|bölüm|parça|alt birim)/iu;
export type ZBlok = { t: string; p: number; x?: string; sv?: number; anahtar?: string; bas?: string; ogeler?: string[]; basliklar?: string[]; satirlar?: string[][]; ad?: string; tanim?: string };
export interface ZModel { surum: number; key: string; bolumler: { baslik: string; bloklar: ZBlok[] }[] }
const ZENGIN = import.meta.glob('../../data/zengin_transkript/*.json', { import: 'default' }) as Record<string, () => Promise<ZModel>>;
const zYol = (key: string) => `../../data/zengin_transkript/${key}.json`;
/** Derste zengin transkript modeli var mı (eşzamanlı; seçenek penceresi için) */
export const cdZenginVar = (key: string) => zYol(key) in ZENGIN;
/** Modeli yükler (yoksa ya da sürüm uyumsuzsa null) */
export async function cdZenginYukle(key: string): Promise<ZModel | null> {
  const f = ZENGIN[zYol(key)];
  if (!f) return null;
  const m = await f();
  return (m?.surum === 1 || m?.surum === 2) && m.bolumler?.length ? m : null;
}

/** Zengin üslup belgesi. Model yoksa ya da kapsam "önemli yerler" ise eski yol (cdAktarBelgesi, ders notu) — iki yol karışmaz. */
export async function cdZenginBelge(detay: CdDetay, etiket: string, secenek: CdAktarSecenek, basliklar?: SlaytBasliklari, bolumSecim?: ReadonlySet<number>): Promise<AktarBelge> {
  const yukle = ZENGIN[zYol(detay.key)];
  const eski = () => cdAktarBelgesi(detay, etiket, { ...secenek, uslup: 'not' }, basliklar, bolumSecim);
  if (!yukle || secenek.kapsam === 'onemli') return eski();
  let m: ZModel;
  try { m = await yukle(); } catch { return eski(); }
  if ((m?.surum !== 1 && m?.surum !== 2) || !m.bolumler?.length) return eski();
  const yaz = (t?: string) => ekranYazimi(tekSatir(t || '')).replace(/\|/g, '/');
  // p (metindeki boş olmayan paragraf sırası) → derste paragraf kimliği: ara resimleri doğru yere koymak için
  const pi = detay.bolumler.flatMap((b) => b.paragraflar.filter((p) => p.metin.trim()).map((p) => p.i));
  const kalan: AraResim[] = secenek.resimler ? [...araResimleri(detay.key)].sort((a, b) => araResimBitis(a) - araResimBitis(b)) : [];
  const al = (i: number) => { const o: string[] = []; while (kalan.length && araResimBitis(kalan[0]) <= i) { const r = kalan.shift()!; o.push(resimSatiri(r.baslik, araResimYolu(r), r.aciklama || '')); } return o; };
  // Bölüm seçimi yalnız bölüm sayıları tutuyorsa uygulanır (model ile ders aynı metinden; tutmuyorsa hepsi)
  const secimGecerli = bolumSecim && m.bolumler.length === detay.bolumler.length;
  const secili = m.bolumler.map((b, bi) => ({ b, bi })).filter(({ bi }) => !secimGecerli || bolumSecim!.has(bi));
  const bolumler = secili.map(({ b }, sira) => {
    const L: string[] = [];
    let sonP = -1;
    for (const k of b.bloklar) {
      if (k.p !== sonP) { if (sonP >= 0 && pi[sonP] != null) L.push(...al(pi[sonP])); sonP = k.p; }
      // Her blok motorun zengin türüyle (::z) yazılır: PDF/Word'de türüne özgü tasarım (metinDisaAktar.zYerles / zDocx)
      // Sayı duyuran sayım ("Opioid reseptörlerinin üç alt tipi vardır", "5 temel özellik") numaralı listeye döner (kullanıcı, 2026-11-29)
      const d: ZenginBlok = { t: k.t === 'liste' && SAYI_DUYURU.test(k.bas || '') ? 'numarali' : k.t };
      // ara başlık: okuyucu notu için bölüm içi başlık (not ajanı üretir) → motorun başlık satırı
      if (k.t === 'altbaslik') { L.push(`### ${yaz(k.x)}`); continue; }
      if (k.x) d.x = yaz(k.x);
      if (k.sv) d.sv = k.sv;
      if (k.anahtar) d.anahtar = yaz(k.anahtar);
      if (k.bas) d.bas = yaz(k.bas);
      if (k.ogeler) d.ogeler = k.ogeler.map(yaz);
      if (k.basliklar) d.basliklar = k.basliklar.map(yaz);
      if (k.satirlar) d.satirlar = k.satirlar.map((r) => r.map(yaz));
      if (k.ad) d.ad = yaz(k.ad);
      if (k.tanim) d.tanim = yaz(k.tanim);
      // ekran yazımı anahtarı değiştirmiş olabilir: madde metni anahtarla başlamıyorsa anahtar düşer
      if (d.anahtar && !(d.x || '').startsWith(d.anahtar)) delete d.anahtar;
      L.push(zenginSatiri(d));
    }
    if (sonP >= 0 && pi[sonP] != null) L.push(...al(pi[sonP]));
    if (!secimGecerli && sira === secili.length - 1) L.push(...al(Infinity));
    return { baslik: `${sira + 1}. ${yaz(b.baslik)}`, md: L.join('\n') };
  }).filter((b) => b.md.trim());
  if (secenek.sozluk) { const x = sozlukMd(detay); if (x) bolumler.push({ baslik: 'Terimler ve kısaltmalar', md: x }); }
  if (secenek.cikmis) { const x = cikmisMd(detay); if (x) bolumler.push({ baslik: 'Bu dersten çıkmış sorular', md: x }); }
  return { baslik: detay.baslik, dersDuzeni: true, alt: `${etiket} · Sesli ders metni · zengin görünüm`, bolumler };
}
