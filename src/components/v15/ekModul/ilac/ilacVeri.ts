import { useSyncExternalStore } from 'react';
/**
 * Farmakoloji ilaç atlası (ek modül `farmakoloji-ilaclari`): Kurul 2 farmakoloji ders notlarından derlenen ilaç kayıtları.
 * Kaynak: src/data/ek_moduller/farmakoloji-ilaclari/ilaclar.json (scripts/uretim/ek_modul/ilac_atlasi.py birleştirir ve doğrular).
 * İlaç adları yalnız ders notlarından; ders notunda olmayan madde `[DIŞ] ` önekiyle işaretlidir ve ekranda "dış kaynak" rozetini alır.
 */
export interface IlacCikmis { id: string; yil: string; ozet: string; cevap: string; ders: string }
export interface Ilac {
  id: string; ad: string; diger_adlar: string[]; aile: string; alt_grup: string; dersler: string[];
  hedef: string; etki_tipi: string; mekanizma: string;
  etkiler: string[]; endikasyonlar: string[]; kontrendikasyonlar: string[]; yan_etkiler: string[]; etkilesimler: string[];
  farmakokinetik: string[]; agonistler: string[]; antagonistler: string[];
  ayirt_edici: string[]; dikkat: string[]; hastaliklar: string[]; belirtiler: string[];
  ezber?: string; cikmis: IlacCikmis[]; onem: 1 | 2 | 3; bolumler: string[];
  /* zenginleştirme (ZENGIN.md): sınav odaklı alanlar; eski kayıtlarda boş olabilir */
  tek_cumle?: string; kullanim?: string[]; tehlikeler?: string[]; ozel_gruplar?: string[]; sinav_puf?: string[];
  klinik_senaryo?: string[]; cikmis_kalip?: string[];
  sure?: { baslangic?: string; etki_suresi?: string; yari_omur?: string; not?: string };
  zehirlenme?: { bulgular?: string[]; tedavi?: string[] };
  karistirilan?: { id: string; ad: string; fark: string }[];
}
/** Çapraz bağlantı (iliski.json, LLM'siz): başka Kurul 2 derslerinde ilacın geçtiği cümleler + adını içeren çıkmış sorular */
export interface IliskiSoru { d: string; s: string; k: string; o: Record<string, string>; c: string; a: Record<string, string>; z: string }
export interface IlacIliski {
  ilac: Record<string, { gecis?: { d: string; b: string; c: string }[]; soru?: string[] }>;
  soru: Record<string, IliskiSoru>;
  dersler: Record<string, string>;
}
let iliskiBellek: Promise<IlacIliski> | null = null;
export const iliskiYukle = () =>
  (iliskiBellek ||= import('../../../../data/ek_moduller/farmakoloji-ilaclari/iliski.json').then((m) => m.default as unknown as IlacIliski));
export interface IlacAile { id: string; ad: string; ust: string; ozet: string; dersler: string[] }
export interface IlacTablo { id: string; baslik: string; ders: string; sutunlar: string[]; satirlar: string[][] }
export interface IlacAnlatim { id: string; baslik: string; ders: string; ilaclar: string[]; ekran: string; ses: string[] }
export interface Kavram { id: string; ad: string; tur: 'hastalik' | 'belirti'; ilaclar: string[] }
export interface IlacAtlasVeri {
  dersler: { key: string; ad: string }[];
  aileler: IlacAile[]; ilaclar: Ilac[]; tablolar: IlacTablo[]; anlatimlar: IlacAnlatim[]; kavramlar: Kavram[];
}

let bellek: Promise<IlacAtlasVeri> | null = null;
export const atlasYukle = () =>
  (bellek ||= import('../../../../data/ek_moduller/farmakoloji-ilaclari/ilaclar.json').then((m) => m.default as unknown as IlacAtlasVeri));

export const DIS = '[DIŞ] ';
export const disMi = (s: string) => s.startsWith(DIS);
export const temiz = (s: string) => (disMi(s) ? s.slice(DIS.length) : s);

/** Türkçe katlama: arama büyük/küçük harf ve aksan duyarsız */
export const katla = (s: string) =>
  s.toLocaleLowerCase('tr').replace(/[âà]/g, 'a').replace(/[îı]/g, 'i').replace(/[ûü]/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/é/g, 'e');

export type Alan = keyof Pick<Ilac, 'hedef' | 'etki_tipi' | 'mekanizma' | 'etkiler' | 'endikasyonlar' | 'kontrendikasyonlar' | 'yan_etkiler' |
  'etkilesimler' | 'farmakokinetik' | 'agonistler' | 'antagonistler' | 'ayirt_edici' | 'dikkat' | 'hastaliklar' | 'belirtiler' | 'alt_grup' |
  'tek_cumle' | 'kullanim' | 'tehlikeler' | 'ozel_gruplar' | 'sinav_puf' | 'klinik_senaryo'>;
export const ALANLAR: { k: Alan; ad: string }[] = [
  { k: 'sinav_puf', ad: 'Sınav püf noktası' },
  { k: 'ayirt_edici', ad: 'Ayırt edici (sınav)' },
  { k: 'tek_cumle', ad: 'Tek cümlede' },
  { k: 'mekanizma', ad: 'Etki mekanizması' },
  { k: 'hedef', ad: 'Hedef' },
  { k: 'etki_tipi', ad: 'Etki tipi' },
  { k: 'alt_grup', ad: 'Alt grup' },
  { k: 'endikasyonlar', ad: 'Endikasyon' },
  { k: 'kontrendikasyonlar', ad: 'Kontrendikasyon' },
  { k: 'yan_etkiler', ad: 'Yan etki' },
  { k: 'etkiler', ad: 'Farmakolojik etkiler' },
  { k: 'farmakokinetik', ad: 'Farmakokinetik' },
  { k: 'etkilesimler', ad: 'Etkileşim' },
  { k: 'agonistler', ad: 'Agonist / aynı yönde' },
  { k: 'antagonistler', ad: 'Antagonist / antidot' },
  { k: 'dikkat', ad: 'Dikkat' },
  { k: 'kullanim', ad: 'Kullanım şekli / yol' },
  { k: 'tehlikeler', ad: 'Tehlike / ciddi risk' },
  { k: 'ozel_gruplar', ad: 'Özel gruplar' },
  { k: 'klinik_senaryo', ad: 'Klinik senaryo' },
  { k: 'hastaliklar', ad: 'Hastalık / durum' },
  { k: 'belirtiler', ad: 'Belirti / bulgu' },
];
export const alanDeger = (i: Ilac, k: Alan): string[] => {
  const v = i[k] as string | string[] | undefined;
  return Array.isArray(v) ? v : v ? [v] : [];
};
export const aramaMetni = (i: Ilac, aile?: IlacAile) =>
  katla([i.ad, ...i.diger_adlar, aile?.ad || '', aile?.ust || '', ...ALANLAR.flatMap((a) => alanDeger(i, a.k))].join(' | '));

/* ——— çalışma durumu (cihazda): öğrenilen ilaçlar + "Hangi ilaç?" sonuçları ——— */
const KEY = 'medsoru_ilac_atlasi_v1';
export interface AtlasDurum { bildim: Record<string, 1>; tekrar: Record<string, 1>; quiz: Record<string, [number, number]>; fav: Record<string, 1>; son: string[] }
export function durumOku(): AtlasDurum {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { bildim: d.bildim || {}, tekrar: d.tekrar || {}, quiz: d.quiz || {}, fav: d.fav || {}, son: Array.isArray(d.son) ? d.son : [] };
  } catch { return { bildim: {}, tekrar: {}, quiz: {}, fav: {}, son: [] }; }
}
/** Son bakılan ilaçlar (en çok 12) */
export function sonaEkle(id: string) { const d = durumOku(); durumYaz({ ...d, son: [id, ...d.son.filter((x) => x !== id)].slice(0, 12) }); }
export function durumYaz(d: AtlasDurum) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* kota / gizli pencere */ } }

/** Cümledeki ilaç adını (ve eş adlarını) gizler: "Hangi ilaç?" sorusunda cevap sızmasın */
export function adGizle(s: string, i: Ilac): string {
  let t = temiz(s);
  for (const ad of [i.ad, ...i.diger_adlar].filter((x) => x.length > 2).sort((a, b) => b.length - a.length)) {
    t = t.replace(new RegExp(ad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), 'Bu ilaç');
  }
  return t;
}

/* ——— 3. tur: çıkmış analizi (ilac_analiz.py), klinik sorular ve reseptörler (ilac_atlasi.py birleştirir) ——— */
export interface AnalizSoru { id: string; d: string; s: string; tip: string[]; sorulan: string[]; il: string[]; kok_il: string[]; dogru_il: string[]; cel: string[]; kv: string[]; k: string; farma: boolean; cevap?: string }
export interface IlacAnaliz {
  ozet: { toplam: number; farma: number; klinik: number; tip: Record<string, number>; sorulan: Record<string, number>; ders: Record<string, number>; yil: Record<string, number>; aile: Record<string, number> };
  sorular: AnalizSoru[];
  ilac: Record<string, { n: number; dogru: number; cel: number; kok: number; klinik: number; sorulan: Record<string, number>; sorular: string[] }>;
}
export interface KlinikSoru { id: string; klip: string; vaka: string; kok: string; secenekler: Record<string, string>; dogru: string; cozum: string; siklar: Record<string, string>; ses_cozum: string }
export interface KlinikIlac { klip: string; sema: { verilen: string[]; sorulan: string[]; bilinmeli: string[] }; giris_ses: string[]; sorular: KlinikSoru[] }
export interface KlinikVeri { giris: Record<string, { baslik: string; ekran: string; ses: string[]; klip: string }>; ilac: Record<string, KlinikIlac> }
export interface IlacRef { id: string; ad: string; rol?: string }
export interface Reseptor {
  id: string; ad: string; kategori: string; alt?: string; yer: string[]; ikinci_haberci: string; uyarilinca: string[]; bloke_edilince: string[];
  endojen: string[]; agonistler: IlacRef[]; antagonistler: IlacRef[]; diger_ilaclar: IlacRef[]; sinav: string[]; karsilastir: string; ekran: string; ses: string[]; klip: string;
}
export interface Mekanizma { id: string; baslik: string; ilaclar: IlacRef[]; adimlar: string[]; sinav: string[]; ekran: string; ses: string[]; klip: string }
export interface ReseptorVeri { kategoriler: { id: string; ad: string; ozet: string; alt?: { id: string; ad: string; ozet: string }[] }[]; reseptorler: Reseptor[]; mekanizmalar: Mekanizma[] }
const tembel = <T,>(f: () => Promise<{ default: unknown }>) => { let p: Promise<T> | null = null; return () => (p ||= f().then((m) => m.default as T)); };
export const analizYukle = tembel<IlacAnaliz>(() => import('../../../../data/ek_moduller/farmakoloji-ilaclari/analiz.json'));
export const klinikYukle = tembel<KlinikVeri>(() => import('../../../../data/ek_moduller/farmakoloji-ilaclari/klinik.json'));
export const reseptorYukle = tembel<ReseptorVeri>(() => import('../../../../data/ek_moduller/farmakoloji-ilaclari/reseptorler.json'));

/* ——— baskı kipi: yazdırırken katlı listeler ve çözümler tam açılır (yazdir.ts) ——— */
let baski = false;
const baskiAbone = new Set<() => void>();
export const useBaskiModu = () => useSyncExternalStore((f) => { baskiAbone.add(f); return () => baskiAbone.delete(f); }, () => baski, () => false);
export function baskiModu(v: boolean) { if (baski === v) return; baski = v; baskiAbone.forEach((f) => f()); }
