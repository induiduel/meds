import {sonSorular,soruPlani} from './klinikAkis';
/**
 * Canlı ders · ses deposu. Uygulamada TEK bir HTMLAudioElement vardır (modül düzeyi): sayfa/rota değişse de çalma
 * sürer, alt oynatıcı (CanliDersDock) ve ders ekranı aynı durumu okur. Media Session ile kilit ekranı / arka sekme
 * denetimleri bağlanır. Ders verisi sözleşmesi: `GET /api/canli-ders`, `GET /api/canli-ders/:key`,
 * ses `GET /api/canli-ders/ses/:key/:vid.mp3` (Range; `?indir=1` indirme).
 *
 * Durum `useCd(seçici)` ile okunur; seçici ilkel değer döndürmeli (her çağrıda yeni nesne → sonsuz çizim).
 * Zaman (t) çalarken her karede güncellenir; paragraf/cümle dizini yalnız değişince değişir (metin listesi yeniden çizilmez).
 */
import { ekranUyanik } from '../../services/ekranUyanik';
import { ekranYazimiEslemeli } from '../../services/ekranYazim';
import { useSyncExternalStore } from 'react';
import { getCustomApiUrl, safeJsonFetch } from '../../services/api';
import { cdCevrimdisiKayitlari, cdCevrimdisiVid } from './canliDersCevrimdisiKayit';
import { araResimYukle } from './araResimVeri';
import { resolveDeckPdf } from '../../services/deckPdfService';
import { cdAstraMi, cdDersEtiketi, cdNumaraAbone, cdNumaraKaydet, cdNumaraSurum } from './canliDersKategori';
import { bitir as konuBitir, sureEkle } from '../../services/calismaTakip';

/** Bir PDF sayfasındaki öğrenci notu işaretleri (sayfa oranı 0–1) */
export interface PdfNot { l: number[][]; y?: number[]; b?: number[][] }

export interface CdVaryant {
  id: string;
  etiket: string;
  saglayici: string;
  ses: string;
  sureSn: number;
  bayt: number;
  zamanlama?: [number, number][] | null;
  /** Paragraf → 2., 3., … cümlenin seste başladığı saniye (sesteki duraklamalardan ölçülü; yoksa karakter oranı) */
  cumleZaman?: Record<string, number[]> | null;
  /** cümle başına sesteki konuşma parçaları [a1, b1, a2, b2, …] sn (cumle_zaman.py surum 2) */
  cumleKonusma?: Record<string, number[][]> | null;
  /** Paragraf → her kelimenin (/\S+/g) seste başladığı saniye (kelime_zaman.py: konuşma tanıma + harf hizalama) */
  kelimeZaman?: Record<string, number[]> | null;
  /** Metin sürümü adı (v1, v2…; sunucu kayit.json `surumAd`) — aynı sesin eski/yeni metin seslendirmesini ayırır */
  surumAd?: string;
  /** H709: sunucuda bu sesin düşük bit hızlı (32 kbps) kopyası var */
  dusuk?: boolean;
}
export interface CdListeDers {
  key: string;
  /** V1 satırında: aynı dersin sonraki sürümleri (…-v2, …-v3); listede ayrı satır olmaz, satırdaki seçiciden açılır */
  surumlar?: string[];
  donem?: '2025-2026' | '2026-2027';
  arsiv?: boolean;
  /** Sınama (test) verisi: güncel derslerle aynı listede gösterilmez (data/sinama.json) */
  sinama?: boolean;
  sinamaEtiket?: string;
  desteId?: string;
  gunlukVar?: boolean;
  medspakVar?: boolean;
  medspakBayt?: number;
  medspakSurum?: string;
  /** Branş içi numara (Tıbbi Patoloji 16); eski sunucu/çevrimdışı kayıtta kurul sırası olabilir */
  no: string | number;
  /** Ders (branş) adı: "Tıbbi Patoloji"; kurulNo: kurul genelindeki sıra */
  brans?: string;
  hoca?: string;
  /** Aynı PDF iki derste anlatıldıysa 1/2 ("Part 1") */
  parca?: number;
  /** Listede sıralama numarası no'dan farklıysa (no çözücü numarasıdır; Meme Kanseri 35 ama listede 34,5) */
  listeNo?: number;
  kurul?: number;
  kurulNo?: number;
  baslik: string;
  sira: number;
  /** Siteye eklenme anı (ms) — liste "Eklenme tarihi" sıralaması */
  eklendi?: number;
  varsayilan: CdVaryant;
  varyantlar: CdVaryant[];
  pdf: boolean;
}
export interface CdGunlukKayit {
  surum: number;
  tarih: string;
  neden: string;
  hatali_bilgiler: string[];
  degisiklikler: string[];
  metrikler?: {
    sureSn?: number;
    sureDk?: number;
    sayfaSayisi?: number;
    atlananSayfa?: number;
    bolumSayisi?: number;
    paragrafSayisi?: number;
    cumleSayisi?: number;
    slaytAdimSayisi?: number;
    cizimSayisi?: number;
    cikmisEslesme?: number;
  };
}
export interface CdGunluk {
  key: string;
  donem: string;
  kurul: number;
  brans: string;
  baslik: string;
  kayitlar: CdGunlukKayit[];
}
export interface CdParagraf { i: number; metin: string; /** ekran yazımından önceki (ses) metnin cümle sonları, yeni metne taşınmış */ sinir?: number[] }
export interface CdBolum { baslik: string; paragraflar: CdParagraf[] }
export interface CdPdfDosya { path: string; name: string; fileId?: string; pages?: number }
export interface CdPdfEsleme { dosya: number; sayfa: number; guven?: number; sayfalar?: number[]; dosyalar?: number[] }
export interface CdPdf {
  deckId: string; dosyalar: CdPdfDosya[]; paragraflar: (CdPdfEsleme | null)[];
  /** Özet (kırpılmış) PDF'te sayfa (i+1) → asıl ders ve slayt (Son Prova) */
  sayfaKaynak?: { kod: string; no: string; ad: string; s: number }[];
}
export interface CdDetay {
  key: string;
  donem?: '2025-2026' | '2026-2027';
  arsiv?: boolean;
  sinama?: boolean;
  sinamaEtiket?: string;
  desteId?: string;
  gunlukVar?: boolean;
  medspakVar?: boolean;
  medspakBayt?: number;
  medspakSurum?: string;
  no: string | number;
  brans?: string;
  hoca?: string;
  parca?: number;
  kurul?: number;
  kurulNo?: number;
  sira?: number;
  baslik: string;
  bolumler: CdBolum[];
  varyantlar: CdVaryant[];
  pdf: CdPdf | null;
  /** önemli cümle (c) ve anahtar terim (t) aralıkları, paragraf dizinine göre: [baş, son, tür, önem 1–3] */
  vurgu?: Record<string, [number, number, "c" | "t", number][]> | null;
  /** alternatif (modern) ders PDF'i ve kendi metin takibi (alt_pdf.py); adres: /api/canli-ders/<key>/alt-pdf */
  pdfAlt?: { ad: string; sayfa: number; boyut: number; paragraflar: (CdPdfEsleme | null)[]; isaret: Record<string, (CdIsaret | null)[]> } | null;
  /** okunan cümlenin slayttaki karşılığı, paragraf dizini → cümle başına (pdf_isaret.py) */
  isaret?: Record<string, (CdIsaret | null)[]> | null;
  /** öğrenci notunda işaretli yerler: dosya dizini → sayfa → kırmızı marker kutuları + yıldız */
  ogrenciNot?: Record<string, Record<string, PdfNot>> | null;
  /** çıkmış sorular ve dayandıkları cümle (paragraf p, cümle c); PDF yeri isaret[p][c]'den */
  cikmisKonum?: CdCikmisKonum[] | null;
  /** Kurul 2+ sesli metin v2: paragraf dizini → cümle başına ekran maddesi (e), düzey (d), vurgu [metin, tür] (v),
   *  çıkmış kimlikleri (c), Öğren destesinde slayt adımı (a); deste = Öğren deste kimliği */
  v2?: { deste: string; p: Record<string, CdV2Cumle[]> } | null;
  /** PDF terim yardımcısı: dosya dizini → sayfa → { alt boş oran, terimler } (terim_sozlugu.py) */
  terim?: Record<string, Record<string, CdTerimSayfa>> | null;
  /** PDF kısaltma yardımcısı (ayrı katman): dosya dizini → sayfa → { alt boş oran, kısaltmalar } (kisaltma_sozlugu.py) */
  kisaltma?: Record<string, Record<string, CdTerimSayfa>> | null;
}
/** k: terim | latince | karisan | kisaltma; f: karıştırılan terim; acilim: kısaltmanın açılımı; b: slayttaki kutular */
export interface CdTerim { t: string; a: string; k: 'terim' | 'latince' | 'karisan' | 'kisaltma'; f?: string; acilim?: string; b: number[][] }
export interface CdTerimSayfa { bos: number; t: CdTerim[] }
/** o: geçmiş yıl öğrenci notunda önem (A: çıkmış kanıtlı, B: vurgulu + el notlu) */
export interface CdV2Cumle { e: string; d: number; v: [string, string][]; c: string[]; a: number | null; s?: unknown; o?: 'A' | 'B' | null;
  /** hocanın ders kaydında bu bilgi için söylediği vurgu: [kategori, söz] (scripts/uretim/hoca_vurgu, hocaVurgu.ts) */
  h?: [string, string] | null }
/** s/d: elle doğrulanmış slayt (PDF sayfası) ve dosya; dogrulandi olanlar slaytta yanıp sönen chip olarak gösterilir.
 *  seviye: dogrudan (slayttaki bilgi doğrudan soruldu) | ilgili; kanit: slayttan birebir dayanak */
export interface CdCikmisKonum { id: string; kok: string; cevap: string; yil?: number | string | null; p: number; c: number; skor: number;
  s?: number; d?: number; seviye?: 'dogrudan' | 'ilgili'; kanit?: string; dogrulandi?: boolean;
  /** Ham sınav belgesindeki yeri (doğrulama kanıtı; pencerede gösterilir) */
  kaynak?: string }
/** Kutular sayfa oranıdır (0–1). l: ≥%80'i okunan madde satırları (ya da resim); w: [kelimenin cümle içi baş, son, x0, y0, x1, y1] */
/** y: hareketli imleç yolu [[cümle içi karakter, x, y]] — ses o karaktere gelince imleç (x, y)'ye kayar */
export interface CdIsaret { d: number; s: number; t: 'metin' | 'tablo' | 'kelime' | 'resim' | 'sayfa' | 'ek'; l: number[][]; w: number[][]; y?: number[][] }
/** Çalmaya başlamak için en az bu kadarı yeter (liste satırından hızlı oynatma) */
export interface CdOzet { key: string; no: string | number; brans?: string; parca?: number; baslik: string; varyantlar: CdVaryant[] }

export const CD_HIZLAR = [
  0.75, 0.875, 1, 1.125, 1.25, 1.375, 1.5, 1.625, 1.75, 1.875, 2, 2.125, 2.25, 2.375, 2.5, 2.625, 2.75, 2.875, 3,
] as const;
const HIZ_KEY = 'medsoru_canli_ders_hiz';
const KONUM_KEY = 'medsoru_canli_ders_konum_v1';

/* ---------------- adresler ---------------- */
const yol = (key: string, vid: string) => `/api/canli-ders/ses/${encodeURIComponent(key)}/${encodeURIComponent(vid)}.mp3`;
/** Ses dosyası sürümü (bayt): dosya yenilenirse (onarım vb.) adres değişir, tarayıcı/oynatıcı eskisini kullanmaz. */
const surumler = new Map<string, number>();
const surumKaydet = (key: string, vs: { id: string; bayt?: number; surum?: number }[] | undefined) =>
  (vs || []).forEach((v) => (v?.surum || v?.bayt) && surumler.set(`${key}/${v.id}`, v.surum || v.bayt!));
export const cdSesUrl = (key: string, vid: string, indir = false, dusuk = false) => {
  const p = yol(key, vid);
  const qs = new URLSearchParams();
  const v = surumler.get(`${key}/${vid}`);
  if (v) qs.set('v', String(v));
  if (indir) qs.set('indir', '1');
  else if (dusuk) qs.set('k', 'dusuk');
  const q = qs.toString();
  return `${(getCustomApiUrl(p) || '').replace(/\/$/, '')}${p}${q ? `?${q}` : ''}`;
};
export const cdDosyaAdi = (no: string | number, baslik: string, etiket?: string) =>
  `${String(no).padStart(2, '0')} ${baslik}${etiket ? ` - ${etiket}` : ''}.mp3`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();

export const fmtSure = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sn = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sn).padStart(2, '0')}` : `${m}:${String(sn).padStart(2, '0')}`;
};
/** Kısa ses adı: "Emel · Edge", "Aoede · Gemini" (tam etiket title'da kalır) */
export const cdSesKisa = (v: (Pick<CdVaryant, 'etiket' | 'ses' | 'saglayici' | 'id'> & { surumAd?: string }) | null | undefined) => {
  if (!v) return '';
  const p = v.saglayici || '';
  const kaynak = /edge/i.test(p) ? 'Edge' : /gemini/i.test(p) ? 'Gemini' : /ema/i.test(p) ? 'EMA Lightning' : /xtts/i.test(p) ? 'XTTS' : '';
  const ad = v.ses || (v.etiket || '').split('·').pop()?.trim() || v.id;
  const temel = kaynak ? `${ad} · ${kaynak}` : ad;
  return v.surumAd ? `${temel} · ${v.surumAd}` : temel;
};
export const fmtMb = (b: number) => (b > 0 ? `${(b / 1048576).toFixed(b < 10485760 ? 1 : 0)} MB` : '');

/* ---------------- veri ---------------- */
const listeCache = new Map<string, Promise<CdListeDers[]>>();
export function cdListeGetir(yenile = false, donem: '2026-2027' | '2025-2026' | 'sinama' = '2026-2027'): Promise<CdListeDers[]> {
  if (!listeCache.has(donem) || yenile) {
    const url = donem === '2025-2026' ? '/api/canli-ders?donem=2025-2026' : donem === 'sinama' ? '/api/canli-ders?donem=sinama' : '/api/canli-ders';
    const getir = (taze: boolean) => safeJsonFetch<{ dersler: CdListeDers[] }>(url, taze ? ({ cache: 'no-store' } as RequestInit) : undefined);
    const p = getir(yenile).then((r) => (r.ok && Array.isArray(r.data?.dersler) && !r.data!.dersler.length ? getir(true) : r)).then((r) => {
      if (r.ok && Array.isArray(r.data?.dersler) && !r.data!.dersler.length) listeCache.delete(donem);
      if (!r.ok || !Array.isArray(r.data?.dersler)) {
        listeCache.delete(donem);
        // İnternet yok: cihaza indirilmiş dersler (canliDersCevrimdisi)
        if (donem === '2026-2027' && Object.keys(cdCevrimdisiKayitlari()).length) {
          return import('./canliDersCevrimdisi').then((m) => m.cdYerelListe()).then((ds) => {
            if (!ds.length) throw new Error(r.error || `Liste alınamadı (${r.status})`);
            return ds.sort((a, b) => (a.sira ?? 0) - (b.sira ?? 0));
          });
        }
        throw new Error(r.error || `Liste alınamadı (${r.status})`);
      }
      r.data!.dersler.forEach((d) => surumKaydet(d.key, d.varyantlar as any));
      return r.data!.dersler.slice().sort((a, b) => (a.kurul || 1) - (b.kurul || 1) || (a.sira ?? 0) - (b.sira ?? 0));
    }).then((ds) => { cdNumaraKaydet(ds); return ds; });
    listeCache.set(donem, p);
  }
  return listeCache.get(donem)!;
}

export async function cdGunlukGetir(key: string): Promise<CdGunluk> {
  const r = await safeJsonFetch<CdGunluk>(`/api/canli-ders/${encodeURIComponent(key)}/gunluk`, { cache: 'no-store' } as RequestInit);
  if (!r.ok || !r.data) throw new Error(r.error || 'Güncelleme günlüğü alınamadı.');
  return r.data;
}

export const cdMedspakUrl = (key: string) => {
  const p = `/api/canli-ders/${encodeURIComponent(key)}/medspak`;
  return `${(getCustomApiUrl(p) || '').replace(/\/$/, '')}${p}`;
};
// Ders ayrıntısı (metin + zamanlama + PDF eşlemesi) 3 dk önbellekte: ses yeniden üretilir/onarılırsa zamanlama da tazelenir
const DETAY_OMUR_MS = 3 * 60 * 1000;
/** Okunuşla yazılmış sayı, sıra sayısı, kısaltma ve açılımları ekranda yazılı biçimiyle gösterir (ekranYazim.ts); önemli cümle /
 *  terim aralıkları yeni metne taşınır. Cümle sınırları değişmez (dönüşüm nokta eklemez/silmez), ses senkronu korunur. */
function sayilariDuzelt(d: CdDetay): CdDetay {
  for (const b of d.bolumler) {
    for (const p of b.paragraflar) {
      const r = ekranYazimiEslemeli(p.metin);
      if (r.metin === p.metin) continue;
      // H655 (2026-11-25): cümle sınırı SES metninden alınır ve yeni metne taşınır. Ekran yazımı noktadan sonraki büyük harfi
      // küçük harfe çevirebilir ("Alfa-" → "α-"); bölücü bunu cümle devamı sayıp cümleleri birleştiriyor, cümle numarası
      // kayıyor ve PDF başka cümlenin işaretini gösteriyordu (k2-41: feokromositoma cümlesinde Hemikolinyum kutusu).
      const sinir0 = cumleSinirlari({ i: p.i, len: p.metin.length, bolum: 0, metin: p.metin });
      p.sinir = sinir0.map((e, q) => (q === sinir0.length - 1 ? r.metin.length : r.konum(e)));
      // PDF işaretinin kelime konumları cümle başına göredir: eski metindeki mutlak konum üzerinden yeni metne taşınır
      const is = d.isaret?.[String(p.i)];
      if (is) {
        const sinir = cumleSinirlari({ i: p.i, len: p.metin.length, bolum: 0, metin: p.metin });
        is.forEach((x, ci) => {
          if (!x) return;
          const b0 = ci ? sinir[ci - 1] : 0;
          const y0 = r.konum(b0);
          x.w = x.w.map(([b, e, ...k]) => [r.konum(b0 + b) - y0, r.konum(b0 + e, true) - y0, ...k]);
          // hareketli imleç yolu da cümle içi karakter konumuyla: yeni metne taşınır
          if (x.y) x.y = x.y.map(([c, ...k]) => [r.konum(b0 + c) - y0, ...k]);
        });
      }
      // Ölçülü kelime zamanı eski metnin kelimelerine göredir ("yirmi dört" iki kelime, "24" bir): yeni metnin her
      // kelimesine, içine düşen ilk eski kelimenin başlangıcı verilir. Taşınmazsa sayılı paragrafta takip tahmine düşer.
      const eski = [...p.metin.matchAll(/\S+/g)].map((m) => r.konum(m.index!));
      const yeni = [...r.metin.matchAll(/\S+/g)].map((m) => m.index!);
      for (const va of d.varyantlar || []) {
        const kz = va.kelimeZaman?.[String(p.i)];
        if (!Array.isArray(kz) || kz.length !== eski.length) continue;
        const out: number[] = [];
        let w = 0;
        for (let j = 0; j < yeni.length; j++) {
          const son = j + 1 < yeni.length ? yeni[j + 1] : Infinity;
          while (w < eski.length && eski[w] < yeni[j]) w++;
          out.push(w < eski.length && eski[w] < son ? kz[w] : out.length ? out[out.length - 1] : kz[0]);
        }
        va.kelimeZaman![String(p.i)] = out;
      }
      p.metin = r.metin;
      const v = d.vurgu?.[p.i];
      if (v) d.vurgu![p.i] = v.map(([bas, son, tur, onem]) => [r.konum(bas), r.konum(son, true), tur, onem]);
    }
  }
  return d;
}

const detayCache = new Map<string, { p: Promise<CdDetay>; at: number }>();
export function cdDetayGetir(key: string, yenile = false): Promise<CdDetay> {
  const hit = detayCache.get(key);
  if (hit && !yenile && Date.now() - hit.at < DETAY_OMUR_MS) return hit.p;
  // Ara resim verisi ayrıntıyla PARALEL iner (yalnız verisi olan derste, birkaç KB); ayrıntı çözüldüğünde hazırdır
  const resimP = araResimYukle(key);
  const p = safeJsonFetch<CdDetay>(`/api/canli-ders/${encodeURIComponent(key)}`, { cache: 'no-store' } as RequestInit).then((r) => {
    if (!r.ok || !r.data || !Array.isArray(r.data.bolumler)) {
      detayCache.delete(key);
      // 403 = yönetici içeriği kapattı (icerikKapali): cihazdaki kopyaya düşülmez
      if (r.status !== 404 && r.status !== 403 && cdCevrimdisiKayitlari()[key]) {
        return import('./canliDersCevrimdisi').then((m) => m.cdYerelDetay(key)).then((d) => {
          if (!d) throw new Error(r.error || `Ders alınamadı (${r.status})`);
          surumKaydet(key, d.varyantlar as any);
          return sayilariDuzelt(d);
        });
      }
      throw new Error(r.status === 404 ? 'Bu ders bulunamadı.' : r.error || `Ders alınamadı (${r.status})`);
    }
    surumKaydet(key, r.data.varyantlar as any);
    // Ders cihazda indirilmişse kopyası tazelenir, yeni eklenen katmanların dosyaları arka planda iner
    if (cdCevrimdisiKayitlari()[key]) import('./canliDersCevrimdisi').then((m) => m.cdYerelDetayTazele(key, r.data!)).catch(() => {});
    // Slayt PDF'inin deste bilgisi ders ekranı çizilmeden istenir (eskiden PDF bölmesi bağlanınca: metin çizimi kadar gecikiyordu)
    const deckId = r.data.pdf?.deckId;
    if (deckId) void resolveDeckPdf(deckId).catch(() => {});
    return sayilariDuzelt(r.data);
  }).then((d) => Promise.all([resimP, araResimYukle(d.key)]).then(() => d));
  detayCache.set(key, { p, at: Date.now() });
  return p;
}

/* ---------------- durum ---------------- */
export interface CdState {
  sonBolum?: SonBolum|null;
  key: string | null;
  no: string;
  baslik: string;
  detay: CdDetay | null;
  varyantlar: CdVaryant[];
  vid: string | null;
  playing: boolean;
  t: number;
  dur: number;
  rate: number;
  bekliyor: boolean;
  hata: string | null;
  /** Etkin paragrafın global dizini (i); yoksa -1 */
  aktif: number;
  /** Etkin paragraf içindeki tahmini cümle sırası */
  cumle: number;
  /** Etkin bölüm sırası */
  bolum: number;
  /** Aynı cümleye bile atlanmış olsa elle gezilen PDF ve metin yeniden sesi izler. */
  atlama: number;
  /** Zamanlama sürümü: süre/varyant değişince artar (bölüm işaretleri yeniden hesaplanır) */
  zs: number;
  /** H709: çalan sesin kalitesi (yavaş bağlantıda düşük bit hızlı kopya) */
  kalite: 'yuksek' | 'dusuk';
  /** H796: bağlantı yavaş/ses takılıyor → kullanıcıya "veri tasarrufuna geçilsin mi?" sorusu (ders başına bir kez) */
  kaliteSor: boolean;
}

const okuHiz = () => {
  try {
    const v = Number(localStorage.getItem(HIZ_KEY));
    return (CD_HIZLAR as readonly number[]).includes(v) ? v : 1;
  } catch {
    return 1;
  }
};

let st: CdState = {
  key: null, no: '', baslik: '', detay: null, varyantlar: [], vid: null,
  playing: false, t: 0, dur: 0, rate: 1, bekliyor: false, hata: null, aktif: -1, cumle: -1, bolum: -1, atlama: 0, zs: 0, kalite: 'yuksek', kaliteSor: false,
};
const subs = new Set<() => void>();
const set = (p: Partial<CdState>) => {
  let ch = false;
  for (const k in p) if ((p as any)[k] !== (st as any)[k]) { ch = true; break; }
  if (!ch) return;
  st = { ...st, ...p };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
export const cdDurum = () => st;
export const cdAbone = subscribe;
export function useCd<T>(sel: (s: CdState) => T): T {
  return useSyncExternalStore(subscribe, () => sel(st), () => sel(st));
}

/* ---------------- zamanlama ---------------- */
interface ParaBilgi { i: number; len: number; bolum: number; metin: string; cumleler?: number[] }
let paras: ParaBilgi[] = [];
let posByI = new Map<number, number>();
let starts: number[] = [];
let ends: number[] = [];
let bolumBas: number[] = []; // her bölümün ilk paragrafının konumu (paras dizini)
let cumleBas: (number[] | null)[] = []; // paras dizini → ölçülü cümle başlangıçları
let konusma: (number[][] | null)[] = []; // paras dizini → cümle başına konuşma parçaları
let kelimeT: (number[] | null)[] = []; // paras dizini → ölçülü kelime başlangıçları (saniye)
let kelimeC: (number[] | null)[] = []; // paras dizini → kelimelerin paragraf içi karakter başlangıçları

function parasKur(d: CdDetay | null) {
  paras = [];
  bolumBas = [];
  if (d) {
    d.bolumler.forEach((b, bi) => {
      bolumBas.push(paras.length);
      for (const p of b.paragraflar) paras.push({ i: p.i, len: Math.max(1, p.metin.length), bolum: bi, metin: p.metin, ...(p.sinir ? { cumleler: p.sinir } : {}) });
    });
  }
  posByI = new Map(paras.map((p, k) => [p.i, k]));
}

function zamanlamaKur() {
  starts = [];
  ends = [];
  cumleBas = [];
  konusma = [];
  kelimeT = [];
  kelimeC = [];
  const v = st.varyantlar.find((x) => x.id === st.vid);
  const z = v?.zamanlama;
  if (paras.length && z && z.length) {
    let ok = true;
    for (const p of paras) {
      const r = z[p.i];
      if (!r || !Number.isFinite(r[0])) { ok = false; break; }
      starts.push(r[0]);
      ends.push(Number.isFinite(r[1]) ? r[1] : r[0]);
    }
    if (ok) {
      const cz = v?.cumleZaman;
      cumleBas = paras.map((p) => {
        const t = cz?.[String(p.i)];
        // Cümle sayısı istemcideki bölmeyle tutmuyorsa (metin değişti) tahmine dön
        return Array.isArray(t) && t.length === cumleSinirlari(p).length - 1 ? t : null;
      });
      const ck = v?.cumleKonusma;
      konusma = paras.map((p, k) => {
        const x = ck?.[String(p.i)];
        return cumleBas[k] && Array.isArray(x) && x.length === cumleSinirlari(p).length ? x : null;
      });
      // Ölçülü kelime zamanı: kelime sayısı istemcideki bölmeyle tutuyorsa kullanılır; cümle başları da ondan türer
      // (cümlenin ilk kelimesinin sesteki başı) — metin, slayt işareti ve cümle geçişi tek ölçümden yürür.
      const kz = v?.kelimeZaman;
      paras.forEach((p, k) => {
        const t = kz?.[String(p.i)];
        const c = [...p.metin.matchAll(/\S+/g)].map((m) => m.index!);
        if (!Array.isArray(t) || t.length !== c.length || !c.length) { kelimeT.push(null); kelimeC.push(null); return; }
        kelimeT.push(t);
        kelimeC.push(c);
        const sinir = cumleSinirlari(p);
        const cb: number[] = [];
        let w = 0;
        for (let q = 0; q + 1 < sinir.length; q++) {
          while (w < c.length && c[w] < sinir[q]) w++;
          if (w >= c.length) break;
          cb.push(t[w]);
        }
        if (cb.length === sinir.length - 1) { cumleBas[k] = cb; konusma[k] = null; }
      });
      return void set({ zs: st.zs + 1 });
    }
    starts = [];
    ends = [];
  }
  const dur = st.dur || v?.sureSn || 0;
  if (paras.length && dur > 0) {
    const total = paras.reduce((a, p) => a + p.len, 0);
    let acc = 0;
    for (const p of paras) {
      starts.push((acc / total) * dur);
      acc += p.len;
      ends.push((acc / total) * dur);
    }
  }
  set({ zs: st.zs + 1 });
}

/** Paragrafı cümlelere böler: her cümlenin bitiş karakter konumu.
 *  scripts/uretim/sesli_anlatim/pdf_hizala.py::cumle_sinirlari ile BİREBİR aynı kural (hizalamanın cümle dizini buna dayanır):
 *  [.!?…]+ (+ kapanan tırnak/parantez) ardından boşluk ya da metin sonu; sonraki karakter küçük harfse sınır değil
 *  ("2. basamak", "1.'si" bölünmez). */
function cumleSinirlari(p: ParaBilgi): number[] {
  if (p.cumleler) return p.cumleler;
  const out: number[] = [];
  const re = /[.!?…]+["'”’)\]]*(?:\s+|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(p.metin))) {
    if (!m[0]) { re.lastIndex++; continue; }
    const e = m.index + m[0].length;
    const sonraki = p.metin.charAt(e);
    if (sonraki && sonraki !== sonraki.toLocaleUpperCase('tr') && sonraki === sonraki.toLocaleLowerCase('tr')) continue;
    if (e > (out[out.length - 1] || 0)) out.push(e);
    if (re.lastIndex >= p.metin.length) break;
  }
  if (!out.length || out[out.length - 1] < p.metin.length) out.push(p.metin.length);
  p.cumleler = out;
  return out;
}
/** Türkçe hece ≈ ünlü sayısı: kelimenin okunma süresi hecesiyle orantılıdır (harf sayısından çok daha yakın) */
const heceSay = (w: string) => Math.max(1, (w.match(/[aeıioöuüâîû]/gi) || []).length + (/\d/.test(w) ? w.replace(/\D/g, '').length * 1.5 : 0));
const heceOnbellek = new Map<string, { bas: number[]; birikim: number[] }>();
/** Cümledeki kelimeler: başlangıç karakteri ve o kelimeye kadarki hece birikimi */
function heceler(c: string) {
  let h = heceOnbellek.get(c);
  if (!h) {
    const bas: number[] = [], birikim: number[] = [];
    let top = 0;
    for (const m of c.matchAll(/\S+/g)) { bas.push(m.index!); birikim.push(top); top += heceSay(m[0]); }
    birikim.push(top);
    h = { bas, birikim };
    if (heceOnbellek.size > 400) heceOnbellek.clear();
    heceOnbellek.set(c, h);
  }
  return h;
}
/** Ses öne alma (sn): çizim + göz algısı gecikmesini karşılar, işaret kelimeyle aynı anda yanar */
const ONDE = 0.08;
/** Sesin o an okuduğu konum: etkin cümle içindeki karakter (cümle başına göre) ve cümlenin paragraf içi başlangıcı.
 *  Ölçülü konuşma parçaları varsa duraklamalar atlanır ve kelimeler hece sayısıyla paylaştırılır. */
export function cdKonusulanKarakter(): { cumleBas: number; c: number } | null {
  const k = posByI.get(st.aktif);
  const r = cdCumleAraligi(st.aktif, st.cumle);
  if (k == null || !r) return null;
  const p = paras[k];
  const t = st.t + ONDE * (st.rate || 1);
  const kt = kelimeT[k], kc = kelimeC[k];
  if (kt && kc) {
    // Ölçülü: sesin geçtiği son kelime; cümle dışına taşmasın
    let lo = 0, hi = kt.length - 1, w = 0;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (kt[m] <= t) { w = m; lo = m + 1; } else hi = m - 1; }
    const c = Math.min(Math.max(kc[w], r[0]), r[1] - 1);
    return { cumleBas: r[0], c: c - r[0] };
  }
  const metin = p.metin.slice(r[0], r[1]);
  const h = heceler(metin);
  const parca = konusma[k]?.[st.cumle];
  let oran: number;
  if (parca && parca.length >= 2) {
    let top = 0, gecen = 0;
    for (let q = 0; q + 1 < parca.length; q += 2) {
      const d = parca[q + 1] - parca[q];
      top += d;
      gecen += Math.min(d, Math.max(0, t - parca[q]));
    }
    oran = top > 0 ? gecen / top : 0;
  } else {
    const s = cumleSinirlari(p);
    const cb = cumleBas[k];
    let t0: number, t1: number;
    if (cb) {
      t0 = st.cumle ? cb[st.cumle - 1] : starts[k];
      t1 = st.cumle < cb.length ? cb[st.cumle] : ends[k];
    } else {
      const span = ends[k] - starts[k];
      t0 = starts[k] + ((st.cumle ? s[st.cumle - 1] : 0) / p.len) * span;
      t1 = starts[k] + (s[st.cumle] / p.len) * span;
    }
    oran = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 0;
  }
  // hece birikimine göre kelime
  const hedef = oran * h.birikim[h.birikim.length - 1];
  let w = 0;
  while (w + 1 < h.bas.length && h.birikim[w + 1] <= hedef) w++;
  return { cumleBas: r[0], c: h.bas[w] ?? 0 };
}
/** Okunan kelimenin paragraf içi başlangıcı (yalnız kelime değişince değişir: seçici olarak kullanılır) */
export function cdKelimeBas(): number {
  const k = cdKonusulanKarakter();
  const pi = posByI.get(st.aktif);
  if (!k || pi == null) return -1;
  return k.cumleBas + k.c;
}
/** Etkin cümlenin [başlangıç, bitiş) karakter aralığı */
/** Görüntü için cümle sınırları: yüklü dersin (ses hizalı) sınırları, yoksa aynı kural metinden. */
export function cdParagrafSinirlari(i: number, metin: string): number[] {
  const k = posByI.get(i);
  if (k != null && paras[k]?.metin === metin) return cumleSinirlari(paras[k]);
  return cumleSinirlari({ metin } as ParaBilgi);
}

export function cdCumleAraligi(i: number, cumle: number): [number, number] | null {
  const k = posByI.get(i);
  if (k == null || cumle < 0) return null;
  const s = cumleSinirlari(paras[k]);
  if (cumle >= s.length) return null;
  return [cumle ? s[cumle - 1] : 0, s[cumle]];
}

function konumBul(t: number) {
  if (!starts.length) return { aktif: -1, cumle: -1, bolum: -1 };
  let lo = 0;
  let hi = starts.length - 1;
  let k = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= t + 0.05) { k = mid; lo = mid + 1; } else hi = mid - 1;
  }
  const p = paras[k];
  const s = cumleSinirlari(p);
  const cb = cumleBas[k];
  if (cb) {
    let c = 0;
    while (c < cb.length && cb[c] <= t + 0.05) c++;
    return { aktif: p.i, cumle: c, bolum: p.bolum };
  }
  const span = Math.max(0.001, ends[k] - starts[k]);
  const frac = Math.min(1, Math.max(0, (t - starts[k]) / span));
  const pos = frac * p.len;
  let c = s.findIndex((e) => pos < e);
  if (c < 0) c = s.length - 1;
  return { aktif: p.i, cumle: c, bolum: p.bolum };
}

/** Paragrafın seste başlangıç/bitiş saniyesi */
export const cdAralik = (i: number): [number, number] | null => {
  const k = posByI.get(i);
  return k == null || k >= starts.length ? null : [starts[k], ends[k]];
};
/** Zamanlar ilk cümleden sonraki geçişleri tutar. Başka dersin saatini kullanma. */
export function cdCumleyeGit(key: string, i: number, c: number): boolean {
  const k = posByI.get(i);
  if (st.key !== key || k == null || !audio || !Number.isFinite(starts[k])) return false;
  const t = c > 0 ? cumleBas[k]?.[c - 1] : starts[k];
  if (t == null || !Number.isFinite(t)) return false;
  cdAtla(t);
  if (audio.paused) cdToggle();
  return true;
}
/** Bölüm başlangıç saniyeleri (zs değişince yeniden okunmalı) */
export const cdBolumBaslari = (): number[] => bolumBas.map((k) => (k < starts.length ? starts[k] : NaN)).filter((x) => Number.isFinite(x));

/* ---------------- ses öğesi ---------------- */
/** Ders bitince çağrılır (oynatma listesi / tekrar: canliDersListe.ts kaydeder) */
let bitinceFn: (() => void) | null = null;
export const cdBitinceKaydet = (f: (() => void) | null) => { bitinceFn = f; };
let audio: HTMLAudioElement | null = null;
/** Çalma noktasının önünde arabellekte kalan saniye (bağlantı koptu kartı, tasarım S17) */
export function cdTampon(): number {
  const a = audio; if (!a) return 0;
  const t = a.currentTime;
  for (let i = 0; i < a.buffered.length; i += 1) if (a.buffered.start(i) <= t + 0.5 && a.buffered.end(i) >= t) return Math.max(0, a.buffered.end(i) - t);
  return 0;
}
/** Bağlantı gelince sesi kaldığı yerden yeniden yükleyip çalar */
export function cdYenidenDene() {
  const a = audio; const src = a?.getAttribute('src'); if (!a || !src) return;
  const t = st.t || a.currentTime || 0;
  a.src = src;
  a.addEventListener('loadedmetadata', () => { try { a.currentTime = t; } catch { /* yok */ } a.play().catch(() => {}); }, { once: true });
  a.load();
}
let raf = 0;
let sonKayit = 0;

type SonBolum = {asama:'bitti'|'soru'|'cozum'|'tamam'; no:number};
export function cdSonBolum(asama:SonBolum['asama']|null,no=0){
  const d=st.detay;
  if(!d || !audio) return;
  const sorular=sonSorular(d);
  if(!sorular.length) return;
  if(!asama || no>=sorular.length || asama==='tamam'){
    audio.pause();
    const t=Math.min(st.dur || Infinity,audio.duration)-.15;
    set({sonBolum:asama?{asama:'tamam',no}:null});
    if(Number.isFinite(t)) cdAtla(t);
    konumKaydet(true);
    return;
  }
  if(asama==='cozum'){
    const {i,ilk}=sorular[no], k=posByI.get(i);
    if(k==null) return;
    const bas=ilk>0?cumleBas[k]?.[ilk-1]:starts[k];
    if(bas==null) return;
    set({sonBolum:{asama,no}});
    cdAtla(bas);
    if(audio.paused) cdToggle();
  }else{
    audio.pause();
    set({sonBolum:{asama,no}});
  }
}

function soruSaati(t:number){
  const d=st.detay;
  if(!audio || !d || !soruPlani(d).size || audio.paused) return false;
  const son=st.sonBolum;
  if(son){
    if(son.asama!=='cozum'){audio.pause();return true;}
    const q=sonSorular(d)[son.no], k=posByI.get(q.i);
    if(k==null) return false;
    const bit=q.son!=null ? cumleBas[k]?.[q.son-1] : starts[k+1] ?? ends[k];
    if(t>=(bit??ends[k]) || t<starts[k]-.1){
      cdSonBolum('soru',son.no+1);
      return true;
    }
    return false;
  }
  // Arka planda da ana kayıt çözüm paragraflarını atlar.
  const i=konumBul(t).aktif;
  if(!soruPlani(d).has(i)) return false;
  let k=posByI.get(i);
  if(k==null) return false;
  while(k<paras.length && soruPlani(d).has(paras[k].i)) k++;
  if(k<starts.length) cdAtla(starts[k]);
  // Sona sarma sürerken aynı zamanı yeniden atamak Chromium’da ended olayını engeller.
  else if(!audio.seeking && t < audio.duration) audio.currentTime=audio.duration;
  return true;
}

let sonTik = 0;
function tick() {
  sonTik = performance.now();
  if (!audio) return;
  const t = audio.currentTime || 0;
  if(soruSaati(t)) return;
  set({ t, ...konumBul(t) });
  if (Date.now() - sonKayit > 5000) konumKaydet();
}
function loop() {
  raf = 0;
  tick();
  if (st.playing && document.visibilityState === 'visible') raf = requestAnimationFrame(loop);
}
const loopBaslat = () => { if (!raf && st.playing) raf = requestAnimationFrame(loop); };
// Yedek saat: kare döngüsü kısılırsa (gömülü pencere, güç tasarrufu, düşük kare hızı) timeupdate ~250 ms–1 sn'de bir gelir;
// kelime kelime işaret sesten geri kalmasın diye çalarken 70 ms'den eski konum 50 ms'de bir tazelenir.
// Yalnız çalarken kurulur: eskiden modül yüklenince her öğrencide (ders açılmasa da) saniyede 20 kez uyanıyordu.
let yedekSaat = 0;
function yedekSaatBaslat() {
  if (yedekSaat || typeof window === 'undefined') return;
  yedekSaat = window.setInterval(() => {
    if (!st.playing) { yedekSaatDurdur(); return; }
    if (performance.now() - sonTik > 70) tick();
  }, 50);
}
function yedekSaatDurdur() {
  if (yedekSaat) { window.clearInterval(yedekSaat); yedekSaat = 0; }
}

function pitch(a: HTMLAudioElement) {
  const x = a as HTMLAudioElement & { mozPreservesPitch?: boolean; webkitPreservesPitch?: boolean };
  x.preservesPitch = true;
  x.mozPreservesPitch = true;
  x.webkitPreservesPitch = true;
}

let sonYenidenBag = 0;
/** Son duraklatma kullanıcıdan mı (düğme / bildirim)? Ağ kopmasında yalnız kullanıcı durdurmadıysa sürdürülür. */
let kullaniciDurdurdu = true;
function ses(): HTMLAudioElement {
  if (audio) return audio;
  const a = new Audio();
  a.preload = 'metadata';
  // Arka planda (ekran kapalı / başka uygulama) çalmayı sürdürmesi için öğe belgeye bağlı olmalı:
  // bağsız Audio nesnesini mobil tarayıcılar (özellikle iOS PWA) gizlenince askıya alabiliyor.
  a.setAttribute('playsinline', '');
  a.setAttribute('aria-hidden', 'true');
  a.style.display = 'none';
  document.body.appendChild(a);
  pitch(a);
  a.addEventListener('play', () => {
    kullaniciDurdurdu = false;
    set({ playing: true, hata: null }); loopBaslat(); yedekSaatBaslat(); ekranUyanik(true);
    // Medya oturumunu müzik çalardan geri al (yoksa arka planda bildirim/kulaklık "oynat" müziği başlatır)
    (window as any).__medsorMsSahip = 'canli';
    window.dispatchEvent(new Event('medsor:canli-ders-oynuyor'));
    msKur(); msMeta(); msDurum();
  });
  a.addEventListener('pause', () => { yedekSaatDurdur(); ekranUyanik(false); set({ playing: false }); tick(); konumKaydet(); msDurum(); });
  // Bitirdiklerim: dersin sonuna kadar dinlenince konu "bitti" olur
  a.addEventListener('ended', () => { yedekSaatDurdur(); ekranUyanik(false); if (st.key) konuBitir('sesli', st.key); set({ playing: false }); konumKaydet(true); msDurum();
    if(st.detay && soruPlani(st.detay).size){
      if(st.sonBolum?.asama==='cozum') cdSonBolum('soru',st.sonBolum.no+1);
      else cdSonBolum('bitti');
      return;
    }
    bitinceFn?.(); try { window.dispatchEvent(new CustomEvent('cd:bitti', { detail: { key: st.key } })); } catch { /* yok */ } });
  // Bitirdiklerim: ses çalarken (sekme arka planda da) konunun dinleme süresi
  window.setInterval(() => { if (st.playing && st.key && !st.bekliyor) sureEkle('sesli', st.key, 5); }, 5000);
  a.addEventListener('timeupdate', () => { if (!raf) tick(); });
  a.addEventListener('seeked', () => { tick(); msKonum(); });
  a.addEventListener('seeking', () => { sonSarma = Date.now(); });
  a.addEventListener('waiting', () => { set({ bekliyor: true }); beklemeBas = Date.now(); });
  a.addEventListener('playing', () => { set({ bekliyor: false }); takilmaKaydet(); });
  a.addEventListener('canplay', () => set({ bekliyor: false }));
  a.addEventListener('ratechange', () => msKonum());
  const sureAl = () => {
    const d = a.duration;
    if (Number.isFinite(d) && d > 0 && Math.abs(d - st.dur) > (st.key?.endsWith("-klinik") ? .001 : .5)) {
      set({ dur: d });
      zamanlamaKur();
      tick();
      msKonum();
    }
    // Ses dosyası zamanlamadaki süreden belirgin farklıysa (ses yeniden üretildi/onarıldı) ayrıntıyı tazele
    const z = st.detay?.varyantlar.find((v) => v.id === st.vid)?.zamanlama;
    const zSon = z && z.length ? z[z.length - 1][1] : 0;
    if (st.key && Number.isFinite(d) && zSon > 0 && Math.abs(d - zSon) > 3) {
      const key = st.key;
      cdDetayGetir(key, true).then((yeni) => { if (st.key === key) cdDetayBagla(yeni); }).catch(() => {});
    }
  };
  a.addEventListener('loadedmetadata', sureAl);
  a.addEventListener('durationchange', sureAl);
  a.addEventListener('error', () => {
    if (!a.getAttribute('src')) return;
    // Arka planda uzun akışta ağ kopması: kaldığı yerden bir kez yeniden bağlan
    if (a.error?.code === MediaError.MEDIA_ERR_NETWORK && !kullaniciDurdurdu && Date.now() - sonYenidenBag > 15000) {
      sonYenidenBag = Date.now();
      const t = st.t || 0;
      const src = a.getAttribute('src')!;
      a.src = src;
      a.addEventListener('loadedmetadata', () => { try { a.currentTime = t; } catch { /* yok */ } a.play().catch(() => {}); }, { once: true });
      a.load();
      return;
    }
    set({ hata: 'Ses dosyası açılamadı.', playing: false, bekliyor: false });
  });
  // Arka plana geçerken konum yazılır: mobil tarayıcı arka plandaki sekmeyi pagehide olmadan da kapatabilir
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') loopBaslat(); else konumKaydet(); });
  window.addEventListener('pagehide', () => konumKaydet());
  // Müzik başlarsa ders duraklar (iki ses üst üste binmesin, medya tuşları karışmasın)
  window.addEventListener('medsor:muzik-oynuyor', () => { if (!a.paused) cdDuraklat(); });
  audio = a;
  msKur();
  return a;
}

/* ---------------- kaldığın yer ---------------- */
type Konumlar = Record<string, { vid: string; t: number; at: number }>;
const konumlar = (): Konumlar => {
  try {
    return JSON.parse(localStorage.getItem(KONUM_KEY) || '{}') || {};
  } catch {
    return {};
  }
};
function konumKaydet(bitti = false) {
  sonKayit = Date.now();
  if (!st.key || !st.vid || !audio) return;
  try {
    const all = konumlar();
    const t = audio.currentTime || 0;
    if (bitti || st.sonBolum || t < 5) delete all[st.key];
    else all[st.key] = { vid: st.vid, t, at: Date.now() };
    const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(0, 40);
    localStorage.setItem(KONUM_KEY, JSON.stringify(Object.fromEntries(keys.map((k) => [k, all[k]]))));
  } catch {
    /* depolama kapalı */
  }
}
export const cdKayitliKonum = (key: string) => konumlar()[key] || null;
/** Kaldığın yer kayıtları değişince (silme/temizleme) yayılan olay; liste ekranı haritasını yeniler */
export const CD_KONUM_OLAY = 'cd:konum';
const konumOlayi = () => { try { window.dispatchEvent(new Event(CD_KONUM_OLAY)); } catch { /* yok */ } };
/** Bir dersin "kaldığın yer" kaydını siler; ders o an yüklüyse ses başa alınır ve durur (yeniden kaydedilmesin). */
export function cdKonumSil(key: string) {
  try {
    const all = konumlar();
    if (key in all) { delete all[key]; localStorage.setItem(KONUM_KEY, JSON.stringify(all)); }
  } catch { /* depolama kapalı */ }
  if (audio && st.key === key) { audio.pause(); try { audio.currentTime = 0; } catch { /* yok */ } sonKayit = Date.now(); }
  konumOlayi();
}
/** Tüm (ya da verilen derslerin) "kaldığın yer" kayıtlarını siler; silinen sayıyı döndürür. */
export function cdKonumlariTemizle(keys?: string[]): number {
  let n = 0;
  try {
    const all = konumlar();
    const sil = keys ? keys.filter((k) => k in all) : Object.keys(all);
    n = sil.length;
    sil.forEach((k) => delete all[k]);
    localStorage.setItem(KONUM_KEY, JSON.stringify(all));
    if (audio && st.key && sil.includes(st.key)) { audio.pause(); try { audio.currentTime = 0; } catch { /* yok */ } sonKayit = Date.now(); }
  } catch { /* depolama kapalı */ }
  konumOlayi();
  return n;
}

/** Tüm kaldığın yer kayıtları (en yeni önce) */
export const cdKonumListesi = () =>
  Object.entries(konumlar())
    .map(([key, k]) => ({ key, ...k }))
    .sort((a, b) => b.at - a.at);
const tercihVaryant = (vs: CdVaryant[]) => cdTercihVaryant(vs)?.id ?? null;

/* ---------------- ders sürümü (V1/V2/V3): ders düzeyi (…-v2) + ses düzeyi (kayit.json surumAd) ---------------- */
const SURUM_KEY = 'medsoru_canli_ders_ses_surum_v1';
const surumAbone = new Set<() => void>();
const surumlarOku = (): Record<string, string> => {
  try { return JSON.parse(localStorage.getItem(SURUM_KEY) || '{}') || {}; } catch { return {}; }
};
/** Bu ders için öğrencinin seçtiği ses (eski/yeni metin seslendirmesi); yoksa null → varsayılan ses */
export const cdDersSesSurumu = (key: string): string | null => surumlarOku()[key] || null;
export function cdDersSesSurumuAyarla(key: string, vid: string | null) {
  try {
    const m = surumlarOku();
    if (vid) m[key] = vid; else delete m[key];
    localStorage.setItem(SURUM_KEY, JSON.stringify(m));
  } catch { /* depolama kapalı */ }
  surumAbone.forEach((f) => f());
}
export const useCdDersSesSurumu = (key: string) => useSyncExternalStore(
  (f) => { surumAbone.add(f); return () => { surumAbone.delete(f); }; },
  () => cdDersSesSurumu(key),
  () => null,
);
export interface CdSurum { ad: string; key: string; vid?: string; sureSn?: number; yeni?: boolean; ozet?: boolean; klinik?: boolean; luna?: boolean; deney?: boolean; astra?: boolean }
/** Dersin sürümleri sırayla: ders sürümleri (V1 = ana ders, V2 = …-v2) ve sesi adlandırılmış (surumAd) derslerde her ses ayrı
 *  sürüm (eski metin v1, yeni metin v2 …). En yüksek numara en yeni sürümdür. Tek sürüm varsa boş dizi. */
export function cdSurumler(dersler: { key: string; varyantlar?: CdVaryant[] }[]): CdSurum[] {
  const out: CdSurum[] = [];
  dersler.forEach((d, i) => {
    const adli = (d.varyantlar || []).filter((v) => v.surumAd);
    // Sınav özeti (…-oz) numaralı sürüm değildir: "ÖZET" adıyla en başta durur, "güncel" (varsayılan) olmaz
    if (/-oz$/.test(d.key)) out.push({ ad: 'ÖZET', key: d.key, sureSn: d.varyantlar?.[0]?.sureSn, ozet: true });
    // Klinik mod (…-klinik): numaralı sürüm değildir; "KLİNİK" adıyla en sonda durur ve varsa VARSAYILAN sürümdür (kullanıcı kararı 2026-12-10)
    else if (/-klinik$/.test(d.key)) out.push({ ad: 'KLİNİK', key: d.key, sureSn: d.varyantlar?.[0]?.sureSn, klinik: true });
    // Deneysel klinik hat (…-deney, 2026-12-14): KLİNİK yanında ayrı sürüm, varsayılanı değiştirmez
    else if (cdAstraMi(d.key)) out.push({ ad: d.key.endsWith('-astra-v3') ? 'ASTRA v3' : d.key.endsWith('-astra-v2') ? 'ASTRA v2' : 'ASTRA', key: d.key, sureSn: d.varyantlar?.[0]?.sureSn, astra: true });
    else if (/-deney$/.test(d.key)) out.push({ ad: 'DENEYSEL', key: d.key, sureSn: d.varyantlar?.[0]?.sureSn, deney: true });
    // Luna ayrı sürümdür; V1 ve KLİNİK yanında görünür, varsayılanı değiştirmez.
    else if (/-ag-luna$/.test(d.key)) out.push({ ad: 'LUNA', key: d.key, sureSn: d.varyantlar?.[0]?.sureSn, luna: true });
    else if (adli.length) adli.forEach((v) => out.push({ ad: v.surumAd!.toUpperCase(), key: d.key, vid: v.id, sureSn: v.sureSn }));
    else out.push({ ad: `V${i + 1 - (dersler.slice(0, i).filter((x) => /-(oz|klinik|deney|astra(?:-v[23])?)$/.test(x.key)).length)}`, key: d.key, sureSn: d.varyantlar?.[0]?.sureSn });
  });
  const n = (s: CdSurum) => (s.ozet ? -1 : s.klinik ? 999 : s.astra ? (s.key.endsWith('-astra-v3') ? 1004 : s.key.endsWith('-astra-v2') ? 1003 : 1002) : s.deney ? 1001 : s.luna ? 1000 : Number(s.ad.replace(/\D/g, '')) || 0);
  out.sort((a, b) => n(a) - n(b));
  const son = out.find((s) => s.klinik) || [...out].reverse().find((s) => !s.ozet && !s.klinik && !s.deney && !s.astra);
  if (son) son.yeni = true;
  return out.length > 1 ? out : [];
}

/* ---------------- varsayılan ses (kullanıcı tercihi; yoksa EMA) ---------------- */
const VARSAYILAN_SES_KEY = 'medsoru_canli_ders_varsayilan_ses_v1';
/** Sesin dersler arası kimliği: sağlayıcı + ses adı ("ema-yerel|Ema") */
export const cdSesKimlik = (v: Pick<CdVaryant, 'saglayici' | 'ses' | 'id'>) => `${v.saglayici || ''}|${v.ses || v.id}`;
const varsayilanAbone = new Set<() => void>();
export const cdVarsayilanSes = (): string | null => { try { return localStorage.getItem(VARSAYILAN_SES_KEY); } catch { return null; } };
export function cdVarsayilanSesAyarla(kimlik: string | null) {
  try { kimlik ? localStorage.setItem(VARSAYILAN_SES_KEY, kimlik) : localStorage.removeItem(VARSAYILAN_SES_KEY); } catch { /* yok */ }
  varsayilanAbone.forEach((f) => f());
}
/** Bileşenlerde: tercih değişince yeniden çizilir */
export const useCdVarsayilanSes = () => useSyncExternalStore(
  (f) => { varsayilanAbone.add(f); window.addEventListener('storage', f); return () => { varsayilanAbone.delete(f); window.removeEventListener('storage', f); }; },
  cdVarsayilanSes, () => null,
);
/** Dersin çalınacak sesi: kullanıcının varsayılanı → aynı sağlayıcı → EMA → ilk ses */
export function cdTercihVaryant(vs: CdVaryant[]): CdVaryant | undefined {
  const k = cdVarsayilanSes();
  if (k) {
    const v = vs.find((x) => cdSesKimlik(x) === k) || vs.find((x) => x.saglayici && x.saglayici === k.split('|')[0]);
    if (v) return v;
  }
  return vs.find((x) => /ema/i.test(x.saglayici || '')) || vs[0];
}

/* ---------------- ses kalitesi (H709 → H796): düşük bit hızlı kopya YALNIZ kullanıcı isterse ----------------
 * H796: kendiliğinden düşüğe geçiş kaldırıldı (öğrenci "Yüksek"te de bozuk ses duyuyordu: otomatik kip takılma/bağlantı
 * bilgisiyle sessizce 32 kbps kopyaya geçip ders boyunca orada kalıyordu). Artık varsayılan yüksek; yavaşlık sezilince
 * ders başına bir kez sorulur, kopya yalnız "evet" ya da ayardan "Veri tasarrufu" seçilince çalar. */
export type CdKaliteTercih = 'yuksek' | 'dusuk';
const KALITE_KEY = 'medsoru_canli_ders_kalite';
export const cdKaliteTercih = (): CdKaliteTercih => {
  try { return localStorage.getItem(KALITE_KEY) === 'dusuk' ? 'dusuk' : 'yuksek'; } catch { return 'yuksek'; }
};
type Baglanti = { saveData?: boolean; effectiveType?: string; downlink?: number };
const baglanti = (): Baglanti | undefined => (typeof navigator !== 'undefined' ? (navigator as any).connection : undefined);
/** Tarayıcının bildirdiği bağlantı yavaş mı (veri tasarrufu, 2G/3G ya da < 1 Mbps). Bilgi yoksa (Safari/Firefox) hayır. */
function yavasBaglanti(): boolean {
  const c = baglanti();
  if (!c) return false;
  if (kesinYavas()) return true;
  if (/3g/.test(c.effectiveType || '')) return true;
  return typeof c.downlink === 'number' && c.downlink > 0 && c.downlink < 1;
}
/** Kesin işaret: kullanıcı veri tasarrufunu açmış ya da bağlantı 2G. H834: "3g"/downlink yalnız TAHMİNdir (tünel, VPN, yüksek
 *  gecikmeli hızlı hat da "3g" görünür); onlarla ders açılır açılmaz soru sorulmaz, gerçek bir takılma beklenir. */
function kesinYavas(): boolean {
  const c = baglanti();
  return !!c && (!!c.saveData || /(^|-)2g/.test(c.effectiveType || ''));
}
function dusukSec(v: CdVaryant | undefined): boolean {
  return !!v?.dusuk && cdKaliteTercih() === 'dusuk';
}
/** Bu oturumda sorusu sorulmuş dersler (ders başına bir kez) */
const sorulanDersler = new Set<string>();
function kaliteSorAc() {
  if (!st.key || st.kalite === 'dusuk' || st.kaliteSor || sorulanDersler.has(st.key)) return;
  if (!st.varyantlar.find((x) => x.id === st.vid)?.dusuk) return;
  sorulanDersler.add(st.key);
  set({ kaliteSor: true });
}
let takilmalar: number[] = [];
let beklemeBas = 0;
let sonSarma = 0;
/** Çalarken art arda takılma: 60 sn içinde 2 kez ≥ 2 sn ya da bir kez ≥ 5 sn bekleme → kullanıcıya sor (geçiş yok) */
function takilmaKaydet() {
  const bas = beklemeBas; beklemeBas = 0;
  if (!bas || !audio || kullaniciDurdurdu) return;
  const sure = Date.now() - bas;
  if (bas - sonSarma < 1500 || sure < 2000) return; // sarma/ilk yükleme beklemesi sayılmaz
  const simdi = Date.now();
  takilmalar = [...takilmalar.filter((x) => simdi - x < 60000), simdi];
  // yavaş görünen bağlantıda ilk gerçek takılma (≥ 2 sn) yeter
  if (sure >= 5000 || takilmalar.length >= 2 || yavasBaglanti()) kaliteSorAc();
}
/** Çalan sesi konumu ve oynatma durumu korunarak öteki kopyaya geçirir (süre/zamanlar aynı) */
function kaliteUygula(dusuk: boolean) {
  const a = audio;
  if (!a || !st.key || !st.vid || (st.kalite === 'dusuk') === dusuk) return;
  const t = a.currentTime || st.t || 0;
  const calsin = !a.paused;
  set({ kalite: dusuk ? 'dusuk' : 'yuksek' });
  takilmalar = [];
  a.src = cdSesUrl(st.key, st.vid, false, dusuk);
  a.playbackRate = st.rate;
  a.defaultPlaybackRate = st.rate;
  pitch(a);
  a.addEventListener('loadedmetadata', () => { try { a.currentTime = t; } catch { /* yok */ } if (calsin) a.play().catch(() => {}); }, { once: true });
  a.load();
}
/** Kullanıcı tercihi (oynatıcı seçenekleri): Yüksek / Veri tasarrufu */
export function cdKaliteAyarla(t: CdKaliteTercih) {
  try { localStorage.setItem(KALITE_KEY, t); } catch { /* yok */ }
  if (st.kaliteSor) set({ kaliteSor: false });
  const v = st.varyantlar.find((x) => x.id === st.vid);
  kaliteUygula(dusukSec(v));
  kaliteDinle.forEach((f) => f());
}
/** "Bağlantı yavaş" sorusunun yanıtı: evet → veri tasarrufu (kalıcı tercih), hayır → bu derste yüksek kalır */
export function cdKaliteSorYanit(evet: boolean) {
  if (evet) cdKaliteAyarla('dusuk');
  else set({ kaliteSor: false });
}
const kaliteDinle = new Set<() => void>();
export const cdKaliteAbone = (f: () => void) => { kaliteDinle.add(f); return () => void kaliteDinle.delete(f); };

/* ---------------- eylemler ---------------- */
function kaynakKur(o: CdOzet, vid: string, t0: number, oynat: boolean) {
  const a = ses();
  const v = o.varyantlar.find((x) => x.id === vid);
  const yeniDers = st.key !== o.key;
  if (yeniDers) {
    parasKur(null);
    starts = [];
    ends = [];
  }
  set({
    // no: görünen etiket ("Patoloji 16"); yeniden kurulumda (tekrar) brans gelmez, etiket aynen kalır
    key: o.key, no: cdDersEtiketi(o), baslik: o.baslik, varyantlar: o.varyantlar, vid,
    sonBolum: null, detay: yeniDers ? null : st.detay, dur: v?.sureSn || 0, t: t0, hata: null, bekliyor: oynat,
    ...(yeniDers ? { aktif: -1, cumle: -1, bolum: -1 } : {}),
  });
  const dusuk = dusukSec(v);
  takilmalar = [];
  set({ kalite: dusuk ? 'dusuk' : 'yuksek', kaliteSor: false });
  if (kesinYavas()) kaliteSorAc();
  a.src = cdSesUrl(o.key, vid, false, dusuk);
  a.playbackRate = st.rate;
  a.defaultPlaybackRate = st.rate;
  pitch(a);
  if (t0 > 0) {
    const atla = () => { try { a.currentTime = t0; } catch { /* yok */ } };
    if (a.readyState >= 1) atla();
    else a.addEventListener('loadedmetadata', atla, { once: true });
  }
  zamanlamaKur();
  msMeta();
  if (oynat) a.play().catch((e) => { if (e?.name !== 'AbortError') set({ hata: e?.name === 'NotAllowedError' ? 'Oynatmak için düğmeye dokunun.' : 'Ses çalınamadı.', bekliyor: false }); });
  else a.load();
  // Hızlı oynatmada metin/bölümler arkadan gelir
  if (!st.detay || st.detay.key !== o.key) cdDetayGetir(o.key).then((d) => { if (st.key === d.key) cdDetayBagla(d); }).catch(() => {});
}

/** Dersi/varyantı çal. Aynı ders ve varyant ise yalnız oynat/duraklat. Kullanıcı hareketi içinde çağrılmalı. */
export function cdOynat(o: CdOzet, vid?: string, opts: { t?: number; oynat?: boolean } = {}) {
  const oynat = opts.oynat ?? true;
  // İnternet yokken cihaza indirilen seslerden biri çalınır (indirilmemiş ses açılamaz)
  const secili = cdDersSesSurumu(o.key);
  const kendi = vid || (st.key === o.key && st.vid ? st.vid
    : secili && o.varyantlar.some((x) => x.id === secili) ? secili : tercihVaryant(o.varyantlar));
  const v = cdCevrimdisiVid(o.key, [vid, st.key === o.key ? st.vid : null, kendi]) || kendi;
  if (!v) return;
  if (st.key === o.key && st.vid === v && audio?.getAttribute('src')) {
    if (opts.t != null) cdAtla(opts.t);
    if (oynat) audio.play().catch(() => {});
    return;
  }
  let t0 = opts.t ?? 0;
  if (opts.t == null) {
    const k = cdKayitliKonum(o.key);
    if (k && k.vid === v) t0 = k.t;
  }
  kaynakKur(o, v, t0, oynat);
}

/** Ders ekranı açılınca: aynı ders yüklüyse metni bağlar; başka bir şey çalmıyorsa dersi (oynatmadan) yükler. */
export function cdDetayBagla(d: CdDetay): 'bagli' | 'yuklendi' | 'baska' {
  if (st.key === d.key) {
    if (st.detay !== d) {
      parasKur(d);
      set({ detay: d, varyantlar: d.varyantlar.length ? d.varyantlar : st.varyantlar });
      zamanlamaKur();
      tick();
    }
    return 'bagli';
  }
  if (st.key && st.playing) return 'baska';
  cdOynat(d, undefined, { oynat: false });
  parasKur(d);
  set({ detay: d });
  zamanlamaKur();
  tick();
  return 'yuklendi';
}

export function cdToggle() {
  const a = audio;
  if (!a || !st.key) return;
  if(a.paused && !st.sonBolum && st.detay && soruPlani(st.detay).size && a.duration-a.currentTime<.21) cdAtla(0);
  if (a.paused) a.play().catch((e) => { if (e?.name !== 'AbortError') set({ hata: 'Ses çalınamadı.' }); });
  else cdDuraklat();
}
export function cdDuraklat() { kullaniciDurdurdu = true; audio?.pause(); }
export function cdAtla(t: number) {
  const a = audio;
  if (!a || !st.key) return;
  const max = st.dur || a.duration || 0;
  const v = Math.max(0, max ? Math.min(max - 0.1, t) : t);
  try {
    a.currentTime = v;
  } catch { /* henüz yüklenmedi */ }
  set({ t: v, ...konumBul(v), atlama: st.atlama + 1 });
}
export const cdSar = (d: number) => cdAtla((audio?.currentTime || st.t) + d);
export function cdHiz(r: number) {
  set({ rate: r });
  try { localStorage.setItem(HIZ_KEY, String(r)); } catch { /* yok */ }
  if (audio) {
    audio.playbackRate = r;
    audio.defaultPlaybackRate = r;
    pitch(audio);
  }
}
export function cdHizDongu() {
  const i = (CD_HIZLAR as readonly number[]).indexOf(st.rate);
  cdHiz(CD_HIZLAR[(i + 1) % CD_HIZLAR.length]);
}
/** Varyant değişince aynı paragrafın aynı oranına geçilir (zamanlama yoksa süre oranı) */
export function cdVaryant(vid: string) {
  if (!st.key || vid === st.vid) return;
  // sürümü adlandırılmış seslerde seçim ders için hatırlanır (ders sayfası ve listedeki V1/V2 ile aynı)
  if (st.varyantlar.some((x) => x.surumAd)) cdDersSesSurumuAyarla(st.key, vid);
  const v = st.varyantlar.find((x) => x.id === vid);
  if (!v) return;
  const t = audio?.currentTime || st.t;
  let t0 = st.dur ? (t / st.dur) * (v.sureSn || st.dur) : 0;
  const k = posByI.get(st.aktif);
  if (k != null && starts.length) {
    const frac = Math.min(1, Math.max(0, (t - starts[k]) / Math.max(0.001, ends[k] - starts[k])));
    const z = v.zamanlama?.[st.aktif];
    if (z) t0 = z[0] + frac * (z[1] - z[0]);
  }
  const playing = st.playing;
  kaynakKur({ key: st.key, no: st.no, baslik: st.baslik, varyantlar: st.varyantlar }, vid, t0, playing);
}
/** Önceki/sonraki bölüm. Öncekide bölümün ilk 3 sn'sinden sonraysa aynı bölümün başına döner. */
export function cdBolumAtla(yon: 1 | -1) {
  const b = cdBolumBaslari();
  if (!b.length) return cdSar(yon * 30);
  const t = audio?.currentTime || st.t;
  let cur = 0;
  for (let k = 0; k < b.length; k++) if (b[k] <= t + 0.05) cur = k;
  if (yon > 0) { if (cur + 1 < b.length) cdAtla(b[cur + 1]); return; }
  cdAtla(t - b[cur] > 3 || cur === 0 ? b[cur] : b[cur - 1]);
}
export function cdParagrafa(i: number, oynat = true) {
  const r = cdAralik(i);
  if (!r) return;
  cdAtla(r[0]);
  if (oynat && audio?.paused) audio.play().catch(() => {});
}
/**
 * "Derste dinle" (check-up → ?ara=): sesi bulunan paragrafın başından kesiksiz başlatır.
 * Kesik duyulmasın diye: ders yüklenip zamanlama bağlanana dek beklenir, paragraf (= cümle) başının hemen öncesine
 * atlanır, atlama sonrası tampon dolana (canplay) dek beklenir ve ses ~0,4 sn'de sıfırdan yükseltilerek açılır.
 */
export async function cdParagraftanCal(o: CdOzet, i: number): Promise<boolean> {
  const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));
  if (st.key !== o.key) cdOynat(o, undefined, { oynat: false });
  const a = ses();
  for (let n = 0; n < 60 && !cdAralik(i); n++) await bekle(100);
  const r = cdAralik(i);
  if (!r || st.key !== o.key) return false;
  a.pause();
  const olay = (ad: string, ms: number) => new Promise<void>((res) => {
    const t = setTimeout(res, ms);
    a.addEventListener(ad, () => { clearTimeout(t); res(); }, { once: true });
  });
  if (a.readyState < 1) await olay('loadedmetadata', 6000);
  const hedef = Math.max(0, r[0] - 0.06);
  cdAtla(hedef);
  if (a.readyState < 3) await olay('canplay', 5000);
  const v0 = a.volume > 0 ? a.volume : 1;
  a.volume = 0;
  try { await a.play(); } catch (e: any) {
    a.volume = v0;
    if (e?.name === 'NotAllowedError') set({ hata: 'Oynatmak için düğmeye dokunun.' });
    return false;
  }
  const bas = performance.now();
  const yukselt = () => {
    const k = Math.min(1, (performance.now() - bas) / 400);
    a.volume = v0 * k * k;
    if (k < 1 && !a.paused) requestAnimationFrame(yukselt); else a.volume = v0;
  };
  requestAnimationFrame(yukselt);
  // H835: sekme arka plana geçerse kare döngüsü durur, ses 0'da kalırdı → süre dolunca ses düzeyi kesin geri verilir
  setTimeout(() => { if (a.volume < v0) a.volume = v0; }, 700);
  return true;
}
export function cdKapat() {
  konumKaydet();
  if (audio) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  parasKur(null);
  starts = [];
  ends = [];
  set({ key: null, sonBolum:null, detay: null, vid: null, varyantlar: [], playing: false, t: 0, dur: 0, aktif: -1, cumle: -1, bolum: -1, hata: null, bekliyor: false });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
    } catch { /* yok */ }
  }
}

/* ---------------- Media Session ---------------- */
function msKur() {
  if (!('mediaSession' in navigator)) return;
  const ms = navigator.mediaSession;
  const h = (a: MediaSessionAction, f: MediaSessionActionHandler) => {
    try { ms.setActionHandler(a, f); } catch { /* desteklenmiyor */ }
  };
  h('play', () => { audio?.play().catch(() => {}); });
  h('pause', () => cdDuraklat());
  h('stop', () => cdDuraklat());
  // tasarım S16: kilit ekranında ±15 sn
  h('seekbackward', (d) => cdSar(-(d.seekOffset || 15)));
  h('seekforward', (d) => cdSar(d.seekOffset || 15));
  h('seekto', (d) => { if (d.seekTime != null) cdAtla(d.seekTime); });
  h('previoustrack', () => cdBolumAtla(-1));
  h('nexttrack', () => cdBolumAtla(1));
}
function msMeta() {
  if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
  const v = st.varyantlar.find((x) => x.id === st.vid);
  try {
    // tasarım S16: kilit ekranında o an okunan cümle altyazı satırı (artist), bölüm adı (album)
    const p = st.detay?.bolumler.flatMap((b) => b.paragraflar).find((x) => x.i === st.aktif);
    const ar = p && st.cumle >= 0 ? cdCumleAraligi(st.aktif, st.cumle) : null;
    const cumle = p && ar ? p.metin.slice(ar[0], ar[1]).trim() : '';
    const bolumAd = st.bolum >= 0 ? st.detay?.bolumler[st.bolum]?.baslik : '';
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${st.no ? `${st.no} · ` : ''}${st.baslik}`,
      artist: cumle ? (cumle.length > 110 ? `${cumle.slice(0, 107)}…` : cumle) : 'MeDSor',
      album: bolumAd || `Sesli ders${v?.ses ? ` · ${v.ses}` : ''}`,
      artwork: [
        { src: '/icons/icon-192x192.png?v=9', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512x512.png?v=9', sizes: '512x512', type: 'image/png' },
      ],
    });
  } catch { /* yok */ }
}
function msDurum() {
  if (!('mediaSession' in navigator)) return;
  try { navigator.mediaSession.playbackState = st.playing ? 'playing' : 'paused'; } catch { /* yok */ }
  msKonum();
}
function msKonum() {
  if (!('mediaSession' in navigator) || !audio) return;
  const d = audio.duration;
  if (!Number.isFinite(d) || d <= 0) return;
  try {
    navigator.mediaSession.setPositionState({ duration: d, playbackRate: audio.playbackRate || 1, position: Math.min(d, audio.currentTime || 0) });
  } catch { /* yok */ }
}

// Hız tercihi açılışta okunur (ses öğesi ilk çalmada kurulur)
st = { ...st, rate: okuHiz() };

// Kilit ekranı altyazısı: okunan cümle değişince medya bilgisi yenilenir (cümle başına bir kez)
let msSonCumle = '';
subscribe(() => {
  const k = `${st.key}|${st.aktif}|${st.cumle}`;
  if (k === msSonCumle || !st.key) return;
  msSonCumle = k;
  msMeta();
});

/** Ders numarası listedeki sıradan gelir: liste yüklü değilse (oynatıcı doğrudan açıldı) yükletir ve numara hazır olunca yeniden çizer */
export function useCdNumara(): number {
  const v = useSyncExternalStore(cdNumaraAbone, cdNumaraSurum);
  if (!v) void cdListeGetir().catch(() => { /* çevrimdışı: sunucu numarası kalır */ });
  return v;
}
