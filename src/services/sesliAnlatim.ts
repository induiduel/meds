// Sesli anlatım: ders konuşma metinlerini MP3'e çeviren kuyruk + yönetim uçları.
//
// Veri: data/sesli_anlatim/
//   dersler.json   — ders listesi (sıra, başlık, varsayılan sağlayıcı)   [repo]
//   metin/<key>.md — konuşma metni (# başlık, @@ bölüm, paragraflar)      [repo]
//   kayit.json     — üretilmiş sesler (varyantlar)                        [çalışma durumu]
//   kuyruk.json    — işler                                                [çalışma durumu]
//   butce.json     — ücretli anahtar harcama defteri                       [çalışma durumu]
//   ayar.json      — işçi açık/kapalı
//   ses/<key>/<vid>.mp3, ses/<key>/.parca/<isId>/NNN.mp3 (yarım işin parçaları; kaldığı yerden sürer)
//
// Sağlayıcılar: Microsoft Edge Emel (ücretsiz), Gemini TTS ücretsiz anahtar havuzu (GEMINI_API_KEY + GEMINI_FREE_KEY_N),
// Gemini TTS ücretli anahtar (TTS_PAID_GEMINI_KEY; yalnız panelden elle, bütçe kilidi 850 TL / tavan 900 TL),
// Coqui XTTS v2 — yöneticinin bilgisayarında CPU ile (xtts-yerel): sunucu sentezlemez; işi o PC'deki
// scripts/uretim/sesli_anlatim/xtts_isci.py `/api/sesli-anlatim/yerel/*` uçlarından alır, parçaları yükler, birleştirme burada.
// EMA Lightning (ema-yerel) — aynı yerel işçi protokolü; tek sabit Türkçe ses, yalnız CPU (scripts/uretim/sesli_anlatim/ema_isci.py).
import express from 'express';
import type { Express, Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { Mp3Encoder } from '@breezystack/lamejs';
import { freeGeminiKeyNames } from './aiProvider';
import { isStrongAdmin } from './peopleInsights';
import { gorunurlukKilitle } from './yonetim16/siteAyar.ts';

type Saglayici = 'edge-emel' | 'gemini-ucretsiz' | 'gemini-ucretli' | 'xtts-yerel' | 'ema-yerel';
/** Sunucunun sentezlemediği, işi yöneticinin bilgisayarındaki işçinin aldığı sağlayıcılar */
const YEREL_SAGLAYICILAR: Saglayici[] = ['xtts-yerel', 'ema-yerel'];
const yerelMi = (s: Saglayici) => YEREL_SAGLAYICILAR.includes(s);
type IsDurum = 'bekliyor' | 'calisiyor' | 'kota-bekliyor' | 'bitti' | 'hata' | 'iptal' | 'butce-durdu';

interface Varyant {
  id: string;
  saglayici: Saglayici;
  ses: string;
  model?: string;
  etiket: string;
  ucretli: boolean;
  sureSn: number;
  bayt: number;
  parca: number;
  metinHash: string;
  olusturuldu: string;
  maliyetTL?: number;
  dogrulama?: { parca: number; toplam: number; ortalama: number | null };
  /** Paragraf zamanları [baş, son] sn; dizin = metindeki global paragraf sırası. Aralıklar bitişiktir (son = sonrakinin başı). */
  zamanlama?: [number, number][];
  /** olcum: üretimde ölçüldü · tahmini: parça içi karakter oranı · sessizlik / karakter: zamanlama_cikar.py */
  zamanlamaKaynak?: string;
  /** Klipli ders (yalnız yeni dersler): paragraf başına ses klibinin özeti; dizin = paragraf sırası. Bkz. klipKaydet. */
  klipler?: string[];
}
interface Is {
  id: string;
  key: string;
  saglayici: Saglayici;
  ses: string;
  durum: IsDurum;
  varsayilanYap: boolean;
  ilerleme: { bitti: number; toplam: number };
  olusturuldu: string;
  basladi?: string;
  bitti?: string;
  sonrakiDeneme?: string;
  hata?: string;
  notlar?: string[];
  maliyetTL?: number;
  isteyen?: string;
  /** yerel sağlayıcılar (xtts/ema): işi alan bilgisayar ve son sinyali (sinyal kesilirse iş başka işçiye açılır) */
  isci?: string;
  sinyal?: string;
}
/** klip: paragraf klipleriyle üretilir (2026-10-28'den sonra eklenen dersler); eski dersler bayraksız, eski yolda kalır. */
interface Ders { key: string; no: number; baslik: string; sira: number; ses: 'emel' | 'aoede'; klip?: boolean }

const KOK = path.join(process.cwd(), 'data', 'sesli_anlatim');
const P = {
  dersler: path.join(KOK, 'dersler.json'),
  kayit: path.join(KOK, 'kayit.json'),
  kuyruk: path.join(KOK, 'kuyruk.json'),
  butce: path.join(KOK, 'butce.json'),
  ayar: path.join(KOK, 'ayar.json'),
  /** Yerel ses planı: hangi derse hangi yerel sağlayıcı + konuşmacıyla alternatif üretilecek { key: { saglayici, ses } } */
  plan: path.join(KOK, 'yerel_plan.json'),
  metin: (k: string) => path.join(KOK, 'metin', `${k}.md`),
  sesDir: (k: string) => path.join(KOK, 'ses', k),
  ses: (k: string, v: string) => path.join(KOK, 'ses', k, `${v}.mp3`),
  parcaDir: (k: string, isId: string) => path.join(KOK, 'ses', k, '.parca', isId),
  /** Klip deposu: <özet>.pcm (24 kHz mono s16le, kayıpsız). İş bitince silinmez; aynı paragraf yeniden üretilmez. */
  klip: (k: string, h: string) => path.join(KOK, 'ses', k, '.klip', `${h}.pcm`),
};
const KLIP_OZET = /^[0-9a-f]{40}$/;
const klipliMi = (k: string) => !!oku<Ders[]>(P.dersler, []).find((d) => d.key === k)?.klip;

// Ücretli bütçe: Google'ın 2026 fiyatı 9 $/1M ses tokenı; defter temkinli olsun diye 2 katı ve yüksek kurla hesaplar.
const BUTCE = { tavanTL: 900, kilitTL: 850, sesUsdMilyon: 18, metinUsdMilyon: 2, usdTry: 50 };
const GEMINI_MODEL = 'gemini-3.8-flash-tts';
const GEMINI_SESLER = ['Aoede', 'Kore', 'Leda', 'Despina', 'Sulafat', 'Achernar', 'Callirrhoe', 'Vindemiatrix'];
const EDGE_HIZ = '+12%';
const KELIME_DK = 112; // Emel %12 hızda ölçüldü
const EDGE_PARCA = 2400;
const GEMINI_PARCA = 3000;
const YEREL_PARCA = 3000; // xtts-yerel ve ema-yerel
// XTTS v2 hazır konuşmacıları (Türkçe okunuşu dinlenerek seçildi; ses klonlama yok). Varsayılan Chandra MacFarland:
// muhammedsaban/coqui-xtts-v2-turkish-local'ın Türkçe için önerdiği ses (hız 1.2, ≤220 karakterlik cümle parçaları).
const XTTS_ONCELIKLI = ['Chandra MacFarland', 'Ana Florence', 'Daisy Studious', 'Gracie Wise', 'Sofia Hellen', 'Tammie Ema', 'Alison Dietlinde', 'Claribel Dervla'];
// Tam liste (58 hazır konuşmacı) xtts_ornekler.py'nin yazdığı ornek/xtts_konusmacilar.json'dan; öncelikliler başta
const XTTS_SESLER = (() => {
  try {
    const tam: string[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'sesli_anlatim', 'ornek', 'xtts_konusmacilar.json'), 'utf8'));
    return [...XTTS_ONCELIKLI, ...tam.filter((x) => typeof x === 'string' && !XTTS_ONCELIKLI.includes(x))];
  } catch {
    return XTTS_ONCELIKLI;
  }
})();
/** Bu kadar süre sinyal gelmezse yerel işçi çevrimdışı sayılır; üzerindeki iş başka bir yerel işçiye açılır. */
const YEREL_ZAMAN_ASIMI_MS = 10 * 60000;
// Gemini TTS'e YALNIZ ders metni gider: Türkçe üslup yönergesi modele verildiğinde sesli okunuyordu (k1-28 ücretli
// sürümünde her parçanın başında duyuldu). Yönerge eklemek gerekirse önce kısa bir parçada dökümle doğrulanmalı.
const STIL = '';

const SAGLAYICILAR: Record<Saglayici, { etiket: string; ucretli: boolean; sesler: string[]; varsayilanSes: string }> = {
  'edge-emel': { etiket: 'Microsoft Edge · Emel', ucretli: false, sesler: ['Emel'], varsayilanSes: 'Emel' },
  'gemini-ucretsiz': { etiket: 'Google Gemini TTS · ücretsiz anahtarlar', ucretli: false, sesler: GEMINI_SESLER, varsayilanSes: 'Aoede' },
  'gemini-ucretli': { etiket: 'Google Gemini TTS · ücretli anahtar', ucretli: true, sesler: GEMINI_SESLER, varsayilanSes: 'Aoede' },
  'xtts-yerel': { etiket: 'Coqui XTTS v2 · bu PC (yerel)', ucretli: false, sesler: XTTS_SESLER, varsayilanSes: XTTS_SESLER[0] },
  'ema-yerel': { etiket: 'EMA Lightning · bu PC (yerel)', ucretli: false, sesler: ['Ema'], varsayilanSes: 'Ema' },
};
const parcaSiniri = (s: Saglayici) => (s === 'edge-emel' ? EDGE_PARCA : yerelMi(s) ? YEREL_PARCA : GEMINI_PARCA);
const sesSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const oku = <T,>(p: string, bos: T): T => {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return bos;
  }
};
const yaz = (p: string, v: unknown) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(v, null, 1));
  fs.renameSync(tmp, p);
};
const simdi = () => new Date().toISOString();
const uyu = (ms: number) => new Promise((r) => setTimeout(r, ms));
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
};

let yayinla: (olay: string, veri: any) => void = () => {};
const degisti = (neden: string) => yayinla('sesli_anlatim', { neden, at: simdi() });

const kayitlar = () => oku<Record<string, Varyant[]>>(P.kayit, {});
const kuyruk = () => oku<Is[]>(P.kuyruk, []);
const kuyrukYaz = (q: Is[]) => yaz(P.kuyruk, q);
const isGuncelle = (id: string, f: (i: Is) => void) => {
  const q = kuyruk();
  const i = q.find((x) => x.id === id);
  if (i) {
    f(i);
    kuyrukYaz(q);
  }
  return i;
};
const butce = () => oku(P.butce, { tavanTL: BUTCE.tavanTL, kilitTL: BUTCE.kilitTL, harcananTL: 0, kayitlar: [] as any[] });
const ayar = () => ({ isciAktif: true, ucretliAktif: false, yerelAktif: true, ...oku<Record<string, any>>(P.ayar, {}) });
/** Yerel işçilerin (XTTS, EMA) son sinyali, sağlayıcı başına — yalnız bellekte; panel "bu PC çevrimiçi mi" diye bunu gösterir. */
type YerelSinyal = { ad: string; at: number; isId?: string; not?: string };
const yerelIsciler: Partial<Record<Saglayici, YerelSinyal>> = {};
const sonYerelIsci = () => Object.values(yerelIsciler).sort((a, b) => b!.at - a!.at)[0] || null;

// ---------- metin → parçalar ----------
interface Parca { metin: string; kelime: number; bolumBasi: boolean; ilkParagraf: number }
export interface MetinParagraf { t: string; bolumBasi: boolean; bolumBaslik: string }
/** Konuşma metnini paragraflara ayırır (global sıra = dizin). metniParcala ve canlı ders ucu bunu kullanır. */
export function metinParagraflari(md: string): MetinParagraf[] {
  const satirlar = md.split(/\r?\n/);
  const paragraflar: MetinParagraf[] = [];
  let bolumBasi = true;
  let bolumBaslik = '';
  let tampon: string[] = [];
  const bitir = () => {
    const t = tampon.join('\n').replace(/[ \t]+/g, ' ').trim();
    if (t) {
      paragraflar.push({ t, bolumBasi, bolumBaslik });
      bolumBasi = false;
    }
    tampon = [];
  };
  for (const s of satirlar) {
    if (s.startsWith('# ')) continue;
    if (s.startsWith('@@')) {
      bitir();
      bolumBasi = true;
      bolumBaslik = s.slice(2).trim();
      continue;
    }
    if (!s.trim()) bitir();
    else tampon.push(s.trim());
  }
  bitir();
  return paragraflar;
}
function metniParcala(md: string, sinir: number): Parca[] {
  const paragraflar = metinParagraflari(md);
  const out: Parca[] = [];
  let cur: { t: string[]; bolumBasi: boolean; ilk: number } | null = null;
  const it = (c: { t: string[]; bolumBasi: boolean; ilk: number }) =>
    out.push({ metin: c.t.join('\n'), kelime: c.t.join(' ').split(/\s+/).length, bolumBasi: c.bolumBasi, ilkParagraf: c.ilk });
  for (let idx = 0; idx < paragraflar.length; idx++) {
    const p = paragraflar[idx];
    const uzun = cur ? cur.t.join('\n').length + p.t.length : 0;
    if (!cur || p.bolumBasi || uzun > sinir) {
      if (cur) it(cur);
      cur = { t: [p.t], bolumBasi: p.bolumBasi, ilk: idx };
    } else cur.t.push(p.t);
  }
  if (cur) it(cur);
  // çok küçük bölüm parçalarını bir sonrakiyle birleştirmeden bırak (bölüm araları korunur)
  return out;
}

// ---------- Edge (Emel) ----------
const xml = (s: string) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!);
async function edgeParagraf(metin: string): Promise<Buffer> {
  // Not: tüketici Edge uç noktası <break> gibi ek SSML etiketlerinde akışı yarıda kesiyor; yalnız düz metin gönderilir.
  const tts = new MsEdgeTTS();
  await tts.setMetadata('tr-TR-EmelNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(xml(metin), { rate: EDGE_HIZ });
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const timer = setTimeout(() => {
      tts.close();
      reject(new Error('Edge zaman aşımı'));
    }, 180000);
    audioStream.on('data', (d: Buffer) => chunks.push(d));
    audioStream.on('end', () => {
      clearTimeout(timer);
      tts.close();
      resolve(Buffer.concat(chunks));
    });
    audioStream.on('error', (e: Error) => {
      clearTimeout(timer);
      tts.close();
      reject(e);
    });
  });
}
const sessizlikCache = new Map<string, Buffer>();
/** Edge çıktısıyla aynı biçimde (24 kHz, 48 kbps, mono) sessiz MP3 kareleri. */
function sessizlik(sn: number, kbps = 48): Buffer {
  const k = `${sn}-${kbps}`;
  if (!sessizlikCache.has(k)) {
    const enc = new Mp3Encoder(1, 24000, kbps);
    const parts = [enc.encodeBuffer(new Int16Array(Math.round(24000 * sn))), enc.flush()];
    sessizlikCache.set(k, Buffer.concat(parts.map((u) => Buffer.from(u))));
  }
  return sessizlikCache.get(k)!;
}
async function edgeParagrafDayanikli(par: string): Promise<Buffer> {
  for (let d = 1; ; d++) {
    try {
      const b = await edgeParagraf(par);
      if (!b.length) throw new Error('Edge boş ses');
      return b;
    } catch (e: any) {
      // 429 (çok istek) ve kopan akışta paragraf düzeyinde bekleyip yeniden dene
      if (d >= 6) throw e;
      await uyu((/429/.test(String(e?.message)) ? 20000 : 4000) * d);
    }
  }
}
const EDGE_ES_ZAMANLI = 3;
/** Parça içi paragraf zamanı: [konuşma başı, konuşma sonu] (sn, parçanın başına göre). */
type ParcaZaman = [number, number][];
async function edgeSentezle(p: Parca): Promise<{ buf: Buffer; zaman: ParcaZaman }> {
  // Paragraflar EDGE_ES_ZAMANLI istekle paralel seslendirilir, sıra korunur.
  const paragraflar = p.metin.split('\n');
  const sonuc: Buffer[] = new Array(paragraflar.length);
  let sira = 0;
  const isci = async () => {
    for (;;) {
      const i = sira++;
      if (i >= paragraflar.length) return;
      sonuc[i] = await edgeParagrafDayanikli(paragraflar[i]);
      await uyu(150);
    }
  };
  await Promise.all(Array.from({ length: Math.min(EDGE_ES_ZAMANLI, paragraflar.length) }, isci));
  const out: Buffer[] = [];
  const zaman: ParcaZaman = [];
  let t = 0; // 48 kbps CBR: süre = bayt*8/48000 (sessizlikler dahil gerçek tampon süreleri)
  if (p.bolumBasi) {
    out.push(sessizlik(0.5));
    t += edgeSure(sessizlik(0.5));
  }
  for (const b of sonuc) {
    const bas = t;
    t += edgeSure(b);
    zaman.push([bas, t]);
    out.push(b, sessizlik(0.7));
    t += edgeSure(sessizlik(0.7));
  }
  return { buf: Buffer.concat(out), zaman };
}
const edgeSure = (b: Buffer) => (b.length * 8) / 48000;

// ---------- Gemini ----------
/** Anahtar geçersiz/yetkisiz (401/403): işten deneme hakkı yemez; anahtar 24 saat devre dışı kalır. */
class AnahtarHatasi extends Error {}
class KotaHatasi extends Error {
  constructor(public bekleMs: number, msg: string) {
    super(msg);
  }
}
const anahtarBekleme = new Map<string, number>(); // ad → bu zamana kadar kullanma
function ucretsizAnahtarlar(): { ad: string; deger: string }[] {
  // Önce seslendirmeye ayrılmış ücretsiz anahtarlar (TTS_FREE_GEMINI_KEY_N), sonra genel ücretsiz havuz
  const ozel = Object.keys(process.env)
    .filter((n) => /^TTS_FREE_GEMINI_KEY_\d+$/.test(n))
    .sort((a, b) => Number(a.slice(20)) - Number(b.slice(20)));
  const adlar = [...ozel, 'GEMINI_API_KEY', ...freeGeminiKeyNames()];
  return adlar.map((ad) => ({ ad, deger: (process.env[ad] || '').trim() })).filter((x) => x.deger);
}
function sonrakiPasifikGeceYarisi(): number {
  // Ücretsiz günlük kota Pasifik gece yarısında yenilenir (07:00/08:00 UTC); 08:10 UTC güvenli.
  const d = new Date();
  const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8, 10);
  return t > Date.now() ? t : t + 86400000;
}
function sureOku(s?: string): number {
  const m = /^([\d.]+)s$/.exec(s || '');
  return m ? Math.ceil(parseFloat(m[1]) * 1000) : 0;
}
async function geminiCagir(anahtar: string, sesAdi: string, metin: string): Promise<{ pcm: Buffer; usage: any }> {
  const body = {
    contents: [{ parts: [{ text: STIL + metin }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: sesAdi } } },
    },
  };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 300000);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': anahtar },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = j?.error || {};
      const msg = String(e.message || `HTTP ${r.status}`);
      if (r.status === 429) {
        const det = Array.isArray(e.details) ? e.details : [];
        const gunluk = JSON.stringify(det).includes('PerDay') || /per day|daily|spending cap/i.test(msg);
        const retry = sureOku(det.find((x: any) => x?.retryDelay)?.retryDelay);
        throw new KotaHatasi(gunluk ? sonrakiPasifikGeceYarisi() - Date.now() : Math.max(retry, 20000), msg.slice(0, 200));
      }
      if (r.status >= 500) throw new KotaHatasi(30000, `Gemini ${r.status}: ${msg.slice(0, 160)}`);
      if (r.status === 401 || r.status === 403) throw new AnahtarHatasi(`Gemini ${r.status}: ${msg.slice(0, 160)}`);
      throw new Error(`Gemini ${r.status}: ${msg.slice(0, 200)}`);
    }
    const data = j?.candidates?.[0]?.content?.parts?.find((p: any) => p?.inlineData?.data)?.inlineData?.data;
    if (!data) throw new KotaHatasi(15000, 'Gemini boş ses döndürdü');
    return { pcm: Buffer.from(data, 'base64'), usage: j.usageMetadata || {} };
  } finally {
    clearTimeout(timer);
  }
}
/** Baştaki/sondaki sessizliği kırpar (Gemini kısa parçaların sonuna uzun sessizlik ekleyebiliyor). */
function sessizlikKirp(pcm: Buffer): Buffer {
  const s = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
  const pencere = 480; // 20 ms
  const esik = 600;
  const sesli = (i: number) => {
    let m = 0;
    for (let j = i; j < Math.min(i + pencere, s.length); j++) m = Math.max(m, Math.abs(s[j]));
    return m > esik;
  };
  let bas = 0;
  while (bas < s.length && !sesli(bas)) bas += pencere;
  let son = s.length;
  while (son > bas && !sesli(Math.max(0, son - pencere))) son -= pencere;
  // Gemini her çıktının sonuna, konuşmadan kısa bir boşlukla ayrılmış ~0,2 sn'lik bir "kapanış" patlaması ekliyor:
  // boşluktan sonra gelen 0,35 sn'den kısa son ses parçası atılır (iki kez denenir).
  for (let tur = 0; tur < 2; tur++) {
    let kSon = son;
    while (kSon > bas && !sesli(Math.max(0, kSon - pencere))) kSon -= pencere;
    let kBas = kSon;
    while (kBas > bas && sesli(Math.max(0, kBas - pencere))) kBas -= pencere;
    let bosluk = kBas;
    while (bosluk > bas && !sesli(Math.max(0, bosluk - pencere))) bosluk -= pencere;
    if (kSon - kBas > 0 && kSon - kBas < 0.35 * 24000 && kBas - bosluk >= 0.12 * 24000 && bosluk > bas) son = bosluk;
    else break;
  }
  bas = Math.max(0, bas - 3600); // 150 ms pay
  son = Math.min(s.length, son + 4800); // 200 ms pay
  const out = Buffer.from(s.slice(bas, son).buffer);
  const o = new Int16Array(out.buffer, out.byteOffset, out.length / 2);
  const fade = Math.min(480, Math.floor(o.length / 4)); // 20 ms yumuşak giriş/çıkış: birleşimde tık olmasın
  for (let i = 0; i < fade; i++) {
    o[i] = Math.round((o[i] * i) / fade);
    o[o.length - 1 - i] = Math.round((o[o.length - 1 - i] * i) / fade);
  }
  return out;
}
const BIRLER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
/** 0–999.999.999 arası sayıyı Türkçe yazıya çevirir (döküm karşılaştırması için). */
function sayiYazi(n: number): string {
  if (n === 0) return 'sıfır';
  const uc = (x: number) => (x >= 100 ? (x >= 200 ? BIRLER[Math.floor(x / 100)] : '') + 'yüz' : '') + ONLAR[Math.floor((x % 100) / 10)] + BIRLER[x % 10];
  const milyon = Math.floor(n / 1e6), bin = Math.floor((n % 1e6) / 1000), kalan = n % 1000;
  return (milyon ? uc(milyon) + 'milyon' : '') + (bin ? (bin === 1 ? '' : uc(bin)) + 'bin' : '') + uc(kalan);
}
/** Karşılaştırma için katlanmış harf dizisi: yüzde/sayılar yazıya, aksan/boşluk/noktalama atılır.
 *  Böylece "de ne a" ile "DNA", "yüzde otuz" ile "%30" eşleşir. */
const harfDizisi = (t: string) =>
  t
    .replace(/%\s*(\d+)/g, ' yüzde $1 ')
    .replace(/(\d+)[.,](\d+)/g, (_m, a, b) => ` ${a} virgül ${b} `)
    .replace(/\d+/g, (m) => (m.length <= 9 ? ' ' + sayiYazi(Number(m)) + ' ' : ' ' + m + ' '))
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/[^a-z]/g, '');
/** Kaynak harflerinin dökümde sırayla bulunma oranı (harf düzeyinde LCS / kaynak uzunluğu). */
function benzerlik(kaynak: string, dokum: string): number {
  const a = harfDizisi(kaynak);
  const b = harfDizisi(dokum);
  if (!a.length) return 1;
  let prev = new Uint16Array(b.length + 1);
  let cur = new Uint16Array(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) cur[j] = ca === b.charCodeAt(j - 1) ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    [prev, cur] = [cur, prev];
  }
  return prev[b.length] / a.length;
}
const DOKUM_MODELLER = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'];
/** Ücretsiz anahtarla sesi yazıya döker; kota/erişim yoksa null (doğrulanamadı). */
async function dokumAl(pcm: Buffer): Promise<string | null> {
  const wav = Buffer.alloc(44 + pcm.length);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + pcm.length, 4); wav.write('WAVE', 8); wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(24000, 24);
  wav.writeUInt32LE(48000, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(pcm.length, 40);
  pcm.copy(wav, 44);
  const body = JSON.stringify({
    contents: [{ parts: [{ inlineData: { mimeType: 'audio/wav', data: wav.toString('base64') } }, { text: 'Bu Türkçe ses kaydını baştan sona kelimesi kelimesine yazıya dök. Yalnız dökümü yaz.' }] }],
    generationConfig: { maxOutputTokens: 8000, temperature: 0 },
  });
  for (const model of DOKUM_MODELLER) {
    for (const k of ucretsizAnahtarlar()) {
      const kilit = `dokum:${model}:${k.ad}`;
      if ((anahtarBekleme.get(kilit) || 0) > Date.now()) continue;
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k.deger },
          body,
          signal: AbortSignal.timeout(120000),
        });
        if (r.status === 429) {
          anahtarBekleme.set(kilit, Date.now() + 10 * 60000);
          continue;
        }
        if (r.status === 404 || r.status === 400) break; // model yok → sonraki model
        if (!r.ok) continue;
        const j: any = await r.json();
        const t = (j?.candidates?.[0]?.content?.parts || []).map((x: any) => x?.text || '').join(' ').trim();
        if (t) return t;
      } catch {
        /* sonraki anahtar */
      }
    }
  }
  return null;
}

function pcmMp3(pcm: Buffer, sessizlikSn: number, onceSessizlikSn: number): Buffer {
  const enc = new Mp3Encoder(1, 24000, 64);
  const out: Uint8Array[] = [];
  const blok = 1152 * 32;
  const isle = (s: Int16Array) => {
    for (let i = 0; i < s.length; i += blok) out.push(enc.encodeBuffer(s.subarray(i, i + blok)));
  };
  if (onceSessizlikSn > 0) isle(new Int16Array(Math.round(24000 * onceSessizlikSn)));
  isle(new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2)));
  if (sessizlikSn > 0) isle(new Int16Array(Math.round(24000 * sessizlikSn)));
  out.push(enc.flush());
  return Buffer.concat(out.map((u) => Buffer.from(u)));
}

// ---------- paragraf zamanlaması ----------
const yuvarla = (x: number, b = 2) => Math.round(x * 10 ** b) / 10 ** b;
/** CBR MP3 süresi (lamejs/Edge çıktısında Xing başlığı yok): bayt*8/(kbps*1000). */
const mp3Sure = (b: Buffer | number, kbps: number) => ((typeof b === 'number' ? b : b.length) * 8) / (kbps * 1000);
interface ParcaMeta { sure?: number; kelime?: number; dogrulama?: number; bayt?: number; paragraf?: number; zaman?: [number, number][] }
/** Konuşma süresini paragraflara karakter uzunluğu oranında dağıtır; [baş, son] parçanın başına göre. */
function karakterOraniyla(paragraflar: string[], bas: number, konusma: number, araSessizlik = 0): ParcaZaman {
  const top = paragraflar.reduce((t, x) => t + x.length, 0) || 1;
  const net = Math.max(0, konusma - araSessizlik * paragraflar.length);
  const out: ParcaZaman = [];
  let t = bas;
  for (const x of paragraflar) {
    const d = (net * x.length) / top;
    out.push([t, t + d]);
    t += d + araSessizlik;
  }
  return out;
}
/** Gemini parçası: [önde sessizlik][pcm: paragraflar karakter oranıyla][sonda sessizlik]; gerçek MP3 süresine ölçeklenir. */
function geminiParcaZamani(paragraflar: string[], once: number, pcmSn: number, sona: number, gercekSn: number): ParcaZaman {
  const nominal = once + pcmSn + sona;
  const k = nominal > 0 && gercekSn > 0 ? gercekSn / nominal : 1;
  return karakterOraniyla(paragraflar, once, pcmSn).map(([a, b]) => [a * k, b * k]);
}
/**
 * Gemini parçasında paragraf sınırlarını sesteki gerçek duraklamalara oturtur (karakter oranı yalnız ilk tahmindir).
 * pcm: parçanın konuşması (24 kHz s16), once: konuşmadan önceki sessizlik (sn), zaman: parça içi [bas, son] tahmini.
 */
function sessizligeOturt(pcm: Buffer, once: number, zaman: ParcaZaman): ParcaZaman {
  if (zaman.length < 2) return zaman;
  const s = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
  const pen = 480; // 20 ms
  const sessiz: [number, number][] = [];
  let bas = -1;
  for (let i = 0; i < s.length; i += pen) {
    let m = 0;
    for (let j = i; j < Math.min(i + pen, s.length); j++) m = Math.max(m, Math.abs(s[j]));
    if (m < 400) {
      if (bas < 0) bas = i;
    } else if (bas >= 0) {
      if (i - bas >= 0.22 * 24000) sessiz.push([bas / 24000 + once, i / 24000 + once]);
      bas = -1;
    }
  }
  const out = zaman.map(([a, b]) => [a, b] as [number, number]);
  for (let j = 1; j < out.length; j++) {
    const tahmin = out[j][0];
    const pay = Math.max(1.5, 0.3 * Math.min(out[j - 1][1] - out[j - 1][0], out[j][1] - out[j][0]));
    let en: [number, number] | null = null;
    let enPuan = -Infinity;
    for (const g of sessiz) {
      const orta = (g[0] + g[1]) / 2;
      if (Math.abs(orta - tahmin) > pay || g[1] <= out[j - 1][0] + 0.5) continue;
      const puan = (g[1] - g[0]) * 2 - Math.abs(orta - tahmin) / pay; // uzun ve yakın duraklama
      if (puan > enPuan) (enPuan = puan), (en = g);
    }
    if (en) {
      const sinir = Math.max(en[0], en[1] - 0.1);
      out[j - 1][1] = sinir;
      out[j][0] = sinir;
    }
  }
  return out;
}
/** Parça metalarından global, bitişik paragraf zamanlaması. Eski (zamansız) metalarda parça süresi karakter oranıyla bölünür. */
function zamanlamaBirlestir(sag: Saglayici, parcalar: Parca[], buflar: Buffer[], metalar: ParcaMeta[]): { zamanlama: [number, number][]; kaynak: string } {
  const kbps = sag === 'edge-emel' ? 48 : 64;
  const baslar: number[] = [];
  let ofset = 0;
  let tahmini = false;
  parcalar.forEach((p, i) => {
    const pars = p.metin.split('\n');
    const dur = mp3Sure(buflar[i], kbps);
    const m = metalar[i] || {};
    let z: ParcaZaman | undefined = Array.isArray(m.zaman) && m.zaman.length === pars.length ? m.zaman : undefined;
    if (!z) {
      tahmini = true;
      z = sag === 'edge-emel'
        ? karakterOraniyla(pars, p.bolumBasi ? 0.5 : 0, dur - (p.bolumBasi ? 0.5 : 0), 0.7)
        : geminiParcaZamani(pars, p.bolumBasi && i > 0 ? 0.6 : 0, Math.max(0, dur - 0.6 - (p.bolumBasi && i > 0 ? 0.6 : 0)), 0.6, dur);
    }
    for (const [a] of z) baslar.push(ofset + a);
    ofset += dur;
  });
  const zamanlama = baslar.map((b, i) => [yuvarla(b), yuvarla(i + 1 < baslar.length ? baslar[i + 1] : ofset)] as [number, number]);
  return { zamanlama, kaynak: tahmini ? 'tahmini' : 'olcum' };
}

// ---------- bütçe ----------
const tlHesapla = (usage: any) => {
  const ses = Number(usage?.candidatesTokenCount || 0);
  const metin = Number(usage?.promptTokenCount || 0);
  return ((ses * BUTCE.sesUsdMilyon + metin * BUTCE.metinUsdMilyon) / 1e6) * BUTCE.usdTry;
};
const parcaTahminiTL = (kelime: number) => tlHesapla({ candidatesTokenCount: (kelime / KELIME_DK) * 60 * 25 * 1.3, promptTokenCount: kelime * 3 });

// ---------- işçi ----------
let calisiyor = false;
const durt = () => [...uyandirilar].forEach((f) => f());

async function isIsle(is: Is) {
  const md = fs.readFileSync(P.metin(is.key), 'utf8');
  const parcalar = metniParcala(md, parcaSiniri(is.saglayici));
  const dir = P.parcaDir(is.key, is.id);
  fs.mkdirSync(dir, { recursive: true });
  isGuncelle(is.id, (x) => {
    x.durum = 'calisiyor';
    x.basladi = x.basladi || simdi();
    x.ilerleme = { bitti: x.ilerleme?.bitti || 0, toplam: parcalar.length };
    x.sonrakiDeneme = undefined;
  });
  degisti('basladi');
  let sureToplam = 0;
  for (let i = 0; i < parcalar.length; i++) {
    const dosya = path.join(dir, `${String(i).padStart(3, '0')}.mp3`);
    const meta = `${dosya}.json`;
    if (fs.existsSync(dosya) && fs.existsSync(meta)) {
      sureToplam += oku(meta, { sure: 0 }).sure;
      continue;
    }
    const guncel = kuyruk().find((x) => x.id === is.id);
    if (!guncel || guncel.durum === 'iptal') return;
    if (!ayar().isciAktif) throw new KotaHatasi(60000, 'İşçi durduruldu');
    const p = parcalar[i];
    const beklenen = (p.kelime / KELIME_DK) * 60;
    let buf: Buffer | null = null;
    let sure = 0;
    let ucretliYedek = false;
    let dogrulama: number | undefined; // Gemini: döküm benzerliği %, -1 = doğrulanamadı
    let zaman: ParcaZaman | undefined; // parça içi paragraf zamanları (birleştirmede globale çevrilir)
    // Ücretli işte her deneme para yakar: en fazla 2 deneme (yalnız bağlantı/biçim hatasında), ücretsizde 4
    const maxDeneme = is.saglayici === 'gemini-ucretli' ? 2 : 4;
    for (let deneme = 1; deneme <= maxDeneme && !buf; deneme++) {
      try {
        if (is.saglayici === 'edge-emel') {
          const { buf: b, zaman: z } = await edgeSentezle(p);
          sure = edgeSure(b);
          if (sure < beklenen * 0.55 || sure > beklenen * 1.8) throw new Error(`süre tutarsız (${sure.toFixed(0)} sn, beklenen ~${beklenen.toFixed(0)})`);
          buf = b;
          zaman = z;
        } else {
          const ucretli = is.saglayici === 'gemini-ucretli';
          let parcaUcretli = false; // ücretsiz işte tüm ücretsiz anahtarlar doluyken ücretli yedekle üretilen parça
          let anahtar = '';
          let anahtarAdi = '';
          if (ucretli) {
            anahtar = (process.env.TTS_PAID_GEMINI_KEY || '').trim();
            anahtarAdi = 'TTS_PAID_GEMINI_KEY';
            if (!anahtar) throw new Error('TTS_PAID_GEMINI_KEY tanımlı değil');
            if (!ayar().ucretliAktif) throw new KotaHatasi(60000, 'Ücretli üretim panelden kapatıldı; açılınca kaldığı yerden sürer');
            const b0 = butce();
            if (b0.harcananTL + parcaTahminiTL(p.kelime) > BUTCE.kilitTL) {
              isGuncelle(is.id, (x) => {
                x.durum = 'butce-durdu';
                x.hata = `Bütçe kilidi: harcanan ${b0.harcananTL.toFixed(2)} TL, kilit ${BUTCE.kilitTL} TL (tavan ${BUTCE.tavanTL} TL)`;
              });
              degisti('butce');
              return;
            }
          } else {
            const uygun = ucretsizAnahtarlar().filter((k) => (anahtarBekleme.get(k.ad) || 0) <= Date.now());
            if (uygun.length) {
              anahtar = uygun[0].deger;
              anahtarAdi = uygun[0].ad;
            } else {
              // Bütün ücretsiz anahtarlar denendi ve dolu: ücretli üretim açıksa aynı ders ücretli anahtarla sürer, değilse bekler
              const odenen = (process.env.TTS_PAID_GEMINI_KEY || '').trim();
              const b0 = butce();
              // Aynı dersin ayrı bir ücretli işi/sesi varsa aynı ders iki kez ücretlendirilmesin: bekle
              const ayniDersUcretli =
                kuyruk().some((x) => x.key === is.key && x.saglayici === 'gemini-ucretli' && x.durum !== 'iptal') ||
                (kayitlar()[is.key] || []).some((v) => v.saglayici === 'gemini-ucretli');
              if (ayar().ucretliAktif && odenen && !ayniDersUcretli && b0.harcananTL + parcaTahminiTL(p.kelime) <= BUTCE.kilitTL) {
                anahtar = odenen;
                anahtarAdi = 'TTS_PAID_GEMINI_KEY';
                parcaUcretli = true;
              } else {
                const en = Math.min(...ucretsizAnahtarlar().map((k) => anahtarBekleme.get(k.ad) || Date.now() + 60000));
                throw new KotaHatasi(
                  Math.max(en - Date.now(), 30000),
                  !ayar().ucretliAktif
                    ? 'Tüm ücretsiz anahtarların kotası dolu (ücretli üretim kapalı; kota açılınca aynı ders sürer)'
                    : ayniDersUcretli
                      ? 'Tüm ücretsiz anahtarların kotası dolu; bu dersin ayrı ücretli sesi olduğu için ücretli yedek kullanılmadı, kota açılınca sürer'
                      : 'Tüm ücretsiz anahtarlar dolu ve bütçe kilidine ulaşıldı',
                );
              }
            }
          }
          try {
            const ham = await geminiCagir(anahtar, is.ses, p.metin);
            const usage = ham.usage;
            const pcm = sessizlikKirp(ham.pcm);
            sure = pcm.length / 48000;
            if (ucretli || parcaUcretli) {
              const tl = tlHesapla(usage);
              const b = butce();
              b.harcananTL = +(b.harcananTL + tl).toFixed(4);
              b.kayitlar.push({ at: simdi(), is: is.id, key: is.key, parca: i, ses: usage?.candidatesTokenCount, metin: usage?.promptTokenCount, tl: +tl.toFixed(4) });
              yaz(P.butce, b);
              isGuncelle(is.id, (x) => (x.maliyetTL = +((x.maliyetTL || 0) + tl).toFixed(4)));
            }
            const parali = ucretli || parcaUcretli;
            // Ücretli parçada yalnız açıkça bozuk çıktı (çok kısa/uzun) yeniden denenir; ücretsizde dar aralık
            if (parali ? sure < beklenen * 0.35 || sure > beklenen * 3 : sure < beklenen * 0.5 || sure > beklenen * 2)
              throw new Error(`süre tutarsız (${sure.toFixed(0)} sn, beklenen ~${beklenen.toFixed(0)})`);
            const dokum = await dokumAl(pcm);
            if (dokum !== null) {
              const oran = benzerlik(p.metin, dokum);
              dogrulama = Math.round(oran * 100);
              // Fazladan söz (ör. yönerge okunması, tekrar): döküm kaynak metinden belirgin uzunsa parça bozuktur
              const fazla = harfDizisi(dokum).length / Math.max(1, harfDizisi(p.metin).length);
              if (fazla > 1.12) throw new Error(`dökümde fazladan konuşma var (%${Math.round(fazla * 100)} uzunluk)`);
              // Ücretsizde düşük benzerlik yeniden üretilir; ücretli parçada para yakmamak için ses tutulur, not düşülür
              if (oran < 0.85 && !parali) throw new Error(`döküm uyuşmuyor (%${dogrulama})`);
              if (oran < 0.85) isGuncelle(is.id, (x) => (x.notlar = [...(x.notlar || []).slice(-9), `parça ${i + 1}: döküm benzerliği %${dogrulama} (ücretli; yeniden üretilmedi)`]));
            } else dogrulama = -1;
            const once = p.bolumBasi && i > 0 ? 0.6 : 0;
            buf = pcmMp3(pcm, 0.6, once);
            ucretliYedek = parcaUcretli;
            zaman = sessizligeOturt(pcm, once, geminiParcaZamani(p.metin.split('\n'), once, sure, 0.6, mp3Sure(buf, 64)));
            sure += 0.6 + once;
          } catch (e) {
            if (e instanceof AnahtarHatasi && !ucretli && !parcaUcretli) {
              anahtarBekleme.set(anahtarAdi, Date.now() + 24 * 3600000);
              deneme--;
              if (ucretsizAnahtarlar().every((k) => (anahtarBekleme.get(k.ad) || 0) > Date.now()))
                throw new KotaHatasi(30 * 60000, 'Ücretsiz anahtarların hepsi kota bekliyor ya da geçersiz');
              continue;
            }
            if (e instanceof KotaHatasi && !ucretli && !parcaUcretli) {
              anahtarBekleme.set(anahtarAdi, Date.now() + e.bekleMs);
              // başka anahtarla aynı denemeyi sürdür; hepsi doluysa döngü başı ücretli yedeğe geçer (açıksa) ya da bekler
              deneme--;
              continue;
            }
            throw e;
          }
        }
      } catch (e: any) {
        if (e instanceof KotaHatasi) throw e;
        if (e instanceof AnahtarHatasi && is.saglayici === 'gemini-ucretli') throw new Error(`Ücretli anahtar reddedildi: ${e.message}`);
        if (deneme >= maxDeneme) throw new Error(`Parça ${i + 1}/${parcalar.length}: ${e?.message || e}`);
        isGuncelle(is.id, (x) => (x.notlar = [...(x.notlar || []).slice(-9), `parça ${i + 1} deneme ${deneme}: ${e?.message || e}`]));
        await uyu(4000 * deneme);
      }
    }
    fs.writeFileSync(dosya, buf!);
    fs.writeFileSync(meta, JSON.stringify({ sure, kelime: p.kelime, dogrulama, ucretliYedek, bayt: buf!.length, paragraf: p.metin.split('\n').length, zaman: zaman?.map(([a, b]) => [yuvarla(a, 3), yuvarla(b, 3)]) }));
    sureToplam += sure;
    isGuncelle(is.id, (x) => (x.ilerleme = { bitti: i + 1, toplam: parcalar.length }));
    degisti('ilerleme');
    if (is.saglayici === 'gemini-ucretsiz') await uyu(2500);
  }
  await birlestirKaydet(is, md, parcalar, dir);
}

/** Parçaları tek MP3'e birleştirir, eşleşme kapısından geçirir, varyant olarak kaydeder (Edge/Gemini işçisi ve yerel XTTS ortak). */
async function birlestirKaydet(is: Is, md: string, parcalar: Parca[], dir: string) {
  const sureToplam = parcalar.reduce((t, _, i) => t + (oku<{ sure?: number }>(path.join(dir, `${String(i).padStart(3, '0')}.mp3.json`), {}).sure || 0), 0);
  const vid = `${is.saglayici}-${sesSlug(is.ses)}-${Date.now().toString(36)}`;
  const hedef = P.ses(is.key, vid);
  const parts = parcalar.map((_, i) => fs.readFileSync(path.join(dir, `${String(i).padStart(3, '0')}.mp3`)));
  const metalar = parcalar.map((_, i) => oku<{ dogrulama?: number; ucretliYedek?: boolean }>(path.join(dir, `${String(i).padStart(3, '0')}.mp3.json`), {}));
  const yedekParca = metalar.filter((m) => m.ucretliYedek).length;
  const dogrulanan = metalar.filter((m) => typeof m.dogrulama === 'number' && m.dogrulama >= 0);
  const dogrulamaOzet = is.saglayici === 'edge-emel' || yerelMi(is.saglayici) ? undefined : {
    parca: dogrulanan.length,
    toplam: parcalar.length,
    ortalama: dogrulanan.length ? Math.round(dogrulanan.reduce((t, m) => t + (m.dogrulama || 0), 0) / dogrulanan.length) : null,
  };
  const tum = Buffer.concat(parts);
  const zz = zamanlamaBirlestir(is.saglayici, parcalar, parts, parcalar.map((_, i) => oku<ParcaMeta>(path.join(dir, `${String(i).padStart(3, '0')}.mp3.json`), {})));
  // Eşleşme kapısı (kullanıcı kuralı: her ses metin–slayt–ses eşleşmesine uymalı): paragraf sayısı metinle birebir,
  // zamanlama dosyanın gerçek süresiyle uyumlu ve paragraf aralıkları geçerli olmalı. Uymazsa ses yayına alınmaz;
  // parçalar diskte kalır (yeniden deneme yalnız yeniden birleştirir, ücretli parça yeniden üretilmez).
  const toplamSn = parcalar.reduce((t, _, i) => t + mp3Sure(parts[i], is.saglayici === 'edge-emel' ? 48 : 64), 0);
  const paragrafSayisi = metinParagraflari(md).length;
  const z = zz.zamanlama;
  const sorun =
    z.length !== paragrafSayisi
      ? `paragraf sayısı ${z.length} ≠ metin ${paragrafSayisi}`
      : Math.abs(z[z.length - 1][1] - toplamSn) > 1.5
        ? `zamanlama sonu ${z[z.length - 1][1].toFixed(1)} sn ≠ ses ${toplamSn.toFixed(1)} sn`
        : z.some(([a, b], i) => !(b > a) || (i > 0 && Math.abs(a - z[i - 1][1]) > 0.05))
          ? 'paragraf aralıkları bozuk'
          : '';
  if (sorun) throw new Error(`Eşleşme denetimi geçmedi: ${sorun} — ses yayına alınmadı (parçalar korunuyor)`);
  fs.writeFileSync(hedef, tum);
  const s = SAGLAYICILAR[is.saglayici];
  const v: Varyant = {
    id: vid,
    saglayici: is.saglayici,
    ses: is.ses,
    model: is.saglayici === 'edge-emel' ? 'tr-TR-EmelNeural' : is.saglayici === 'xtts-yerel' ? 'xtts_v2' : is.saglayici === 'ema-yerel' ? 'ema-lightning' : GEMINI_MODEL,
    etiket: `${s.etiket}${is.saglayici === 'edge-emel' ? '' : ` · ${is.ses}`}${yedekParca ? ` · ${yedekParca}/${parcalar.length} parça ücretli yedekle` : ''}`,
    ucretli: s.ucretli,
    sureSn: Math.round(sureToplam),
    bayt: tum.length,
    parca: parcalar.length,
    metinHash: hash(md),
    olusturuldu: simdi(),
    maliyetTL: kuyruk().find((x) => x.id === is.id)?.maliyetTL,
    dogrulama: dogrulamaOzet,
    zamanlama: zz.zamanlama,
    zamanlamaKaynak: zz.kaynak,
  };
  const k = kayitlar();
  const liste = (k[is.key] = k[is.key] || []);
  if (is.varsayilanYap || !liste.length) liste.unshift(v);
  else liste.push(v);
  yaz(P.kayit, k);
  fs.rmSync(dir, { recursive: true, force: true });
  isGuncelle(is.id, (x) => {
    x.durum = 'bitti';
    x.bitti = simdi();
    x.hata = undefined;
  });
  degisti('bitti');
}

/** Klipli ders: işçi paragraf kliplerini (kayıpsız PCM) depoya yükler, TEK seferde MP3'e kodlayıp tam dosyayı ve ölçülü
 *  paragraf zamanlamasını gönderir. Parça ekleri yok (tek kodlama → ek yerinde tık/boşluk olmaz); klipler silinmez, metin
 *  değişince yalnız değişen paragraf seslendirilir. Eşleşme kapısı eski yolla aynıdır. */
function klipKaydet(is: Is, md: string, mp3: Buffer, zamanlama: [number, number][], klipler: string[], kbps = 64) {
  const paragrafSayisi = metinParagraflari(md).length;
  // H799: işçi KBPS'i meta ile bildirir (128 kbps'e geçişte sabit 64 süreyi iki kat ölçüp her sesi reddediyordu)
  const toplamSn = mp3Sure(mp3, kbps);
  const z = zamanlama;
  const sorun =
    klipler.length !== paragrafSayisi || !klipler.every((h) => KLIP_OZET.test(h) && fs.existsSync(P.klip(is.key, h)))
      ? 'klip listesi metinle ya da depoyla uyuşmuyor'
      : z.length !== paragrafSayisi
        ? `paragraf sayısı ${z.length} ≠ metin ${paragrafSayisi}`
        : Math.abs(z[z.length - 1][1] - toplamSn) > 1.5
          ? `zamanlama sonu ${z[z.length - 1][1].toFixed(1)} sn ≠ ses ${toplamSn.toFixed(1)} sn`
          : z.some(([a, b], i) => !(b > a) || (i > 0 && Math.abs(a - z[i - 1][1]) > 0.05))
            ? 'paragraf aralıkları bozuk'
            : '';
  if (sorun) throw new Error(`Eşleşme denetimi geçmedi: ${sorun} — ses yayına alınmadı (klipler korunuyor)`);
  const vid = `${is.saglayici}-${sesSlug(is.ses)}-${Date.now().toString(36)}`;
  fs.mkdirSync(P.sesDir(is.key), { recursive: true });
  fs.writeFileSync(P.ses(is.key, vid), mp3);
  const s = SAGLAYICILAR[is.saglayici];
  const v: Varyant = {
    id: vid,
    saglayici: is.saglayici,
    ses: is.ses,
    model: is.saglayici === 'xtts-yerel' ? 'xtts_v2' : 'ema-lightning',
    etiket: `${s.etiket} · ${is.ses}`,
    ucretli: s.ucretli,
    sureSn: Math.round(toplamSn),
    bayt: mp3.length,
    parca: klipler.length,
    metinHash: hash(md),
    olusturuldu: simdi(),
    zamanlama: z.map(([a, b]) => [yuvarla(a, 3), yuvarla(b, 3)] as [number, number]),
    zamanlamaKaynak: 'olcum',
    klipler,
  };
  const k = kayitlar();
  const liste = (k[is.key] = k[is.key] || []);
  if (is.varsayilanYap || !liste.length) liste.unshift(v);
  else liste.push(v);
  yaz(P.kayit, k);
  isGuncelle(is.id, (x) => {
    x.durum = 'bitti';
    x.bitti = simdi();
    x.hata = undefined;
  });
  degisti('bitti');
}

type Serit = 'edge' | 'gemini' | 'ucretli' | 'yerel';
/** 'yerel' şeridini sunucu çalıştırmaz: işi yöneticinin bilgisayarındaki XTTS / EMA işçisi alır. */
const seritSaglayici = (x: Is): Serit =>
  x.saglayici === 'edge-emel' ? 'edge' : x.saglayici === 'gemini-ucretli' ? 'ucretli' : yerelMi(x.saglayici) ? 'yerel' : 'gemini';
const uyandirilar = new Set<() => void>();

/** Bir şerit: Edge (Emel), ücretsiz Gemini ve ücretli Gemini ayrı servis/anahtar kullandığından üç şerit paralel çalışır;
 *  her şerit kendi içinde tek tek. Ücretli işler hiçbir ücretsiz işi beklemez. */
async function seritDongusu(serit: Serit) {
  for (;;) {
    let bekle = 60000;
    try {
      if (ayar().isciAktif) {
        const q = kuyruk();
        const an = Date.now();
        const sirada = q.filter(
          (x) =>
            seritSaglayici(x) === serit &&
            (x.durum === 'bekliyor' || x.durum === 'kota-bekliyor') &&
            (!x.sonrakiDeneme || Date.parse(x.sonrakiDeneme) <= an) &&
            fs.existsSync(P.metin(x.key)) &&
            (x.saglayici !== 'gemini-ucretli' || ayar().ucretliAktif),
        );
        // Ücretsiz Aoede alternatifleri ders sırasıyla ve TEK TEK: başlamış (kota bekleyen / yarım) bir ücretsiz iş
        // bitmeden sıradaki derse geçilmez.
        let adaylar = sirada;
        if (serit === 'gemini') {
          const yarim = q.find(
            (x) =>
              x.saglayici === 'gemini-ucretsiz' &&
              (x.durum === 'calisiyor' || x.durum === 'kota-bekliyor' || (x.durum === 'bekliyor' && (x.ilerleme?.bitti || 0) > 0)),
          );
          if (yarim) adaylar = sirada.filter((x) => x.id === yarim.id);
        }
        const is = adaylar[0];
        if (is) {
          try {
            await isIsle(is);
          } catch (e: any) {
            if (e instanceof KotaHatasi) {
              isGuncelle(is.id, (x) => {
                x.durum = 'kota-bekliyor';
                x.sonrakiDeneme = new Date(Date.now() + e.bekleMs).toISOString();
                x.hata = e.message;
              });
            } else {
              isGuncelle(is.id, (x) => {
                x.durum = 'hata';
                x.hata = String(e?.message || e).slice(0, 400);
              });
            }
            degisti('hata');
          }
          bekle = 500;
        } else {
          const sonraki = q
            .filter((x) => seritSaglayici(x) === serit && x.durum === 'kota-bekliyor' && x.sonrakiDeneme)
            .map((x) => Date.parse(x.sonrakiDeneme!) - an);
          if (sonraki.length) bekle = Math.max(5000, Math.min(...sonraki, 600000));
        }
      }
    } catch (e) {
      console.error(`[sesli-anlatim] ${serit} şeridi hatası`, e);
    }
    await new Promise<void>((r) => {
      const t = setTimeout(done, bekle);
      function done() {
        clearTimeout(t);
        uyandirilar.delete(done);
        r();
      }
      uyandirilar.add(done);
    });
  }
}

async function isciDongusu() {
  if (calisiyor) return;
  calisiyor = true;
  // yeniden açılışta yarım kalan işler sıraya döner (parçalar diskte durur)
  const q0 = kuyruk();
  q0.forEach((x) => x.durum === 'calisiyor' && !yerelMi(x.saglayici) && (x.durum = 'bekliyor'));
  kuyrukYaz(q0);
  void seritDongusu('edge');
  void seritDongusu('gemini');
  void seritDongusu('ucretli');
}

export function isEkle(key: string, saglayici: Saglayici, ses: string, opts: { varsayilanYap?: boolean; isteyen?: string; one?: boolean } = {}) {
  const q = kuyruk();
  const ayni = q.find((x) => x.key === key && x.saglayici === saglayici && x.ses === ses && ['bekliyor', 'calisiyor', 'kota-bekliyor'].includes(x.durum));
  if (ayni) return ayni;
  const is: Is = {
    id: `is-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    key,
    saglayici,
    ses,
    durum: 'bekliyor',
    varsayilanYap: !!opts.varsayilanYap,
    ilerleme: { bitti: 0, toplam: 0 },
    olusturuldu: simdi(),
    isteyen: opts.isteyen,
  };
  if (opts.one) {
    const ilkBekleyen = q.findIndex((x) => x.durum === 'bekliyor' || x.durum === 'kota-bekliyor');
    q.splice(ilkBekleyen < 0 ? q.length : ilkBekleyen, 0, is);
  } else q.push(is);
  kuyrukYaz(q);
  degisti('ekle');
  durt();
  return is;
}

function durum() {
  const dersler = oku<Ders[]>(P.dersler, []);
  const k = kayitlar();
  const q = kuyruk();
  const b = butce();
  return {
    dersler: dersler.map((d) => {
      const metinVar = fs.existsSync(P.metin(d.key));
      let kelime = 0;
      let bolum = 0;
      let hashNow = '';
      if (metinVar) {
        const md = fs.readFileSync(P.metin(d.key), 'utf8');
        kelime = md.split('\n').filter((l) => !l.startsWith('#') && !l.startsWith('@@')).join(' ').split(/\s+/).filter(Boolean).length;
        bolum = (md.match(/^@@ /gm) || []).length;
        hashNow = hash(md);
      }
      return {
        ...d,
        metin: metinVar,
        kelime,
        bolum,
        tahminiDk: Math.round(kelime / KELIME_DK),
        varyantlar: (k[d.key] || []).map((v) => ({ ...v, metinGuncel: v.metinHash === hashNow })),
        isler: q.filter((x) => x.key === d.key && !['bitti', 'iptal'].includes(x.durum)),
      };
    }),
    kuyruk: q.slice(-400),
    butce: { tavanTL: BUTCE.tavanTL, kilitTL: BUTCE.kilitTL, harcananTL: +b.harcananTL.toFixed(2), kalanTL: +(BUTCE.kilitTL - b.harcananTL).toFixed(2), varsayim: `${BUTCE.sesUsdMilyon} $/1M ses tokenı (gerçek 9 $), 1 $ = ${BUTCE.usdTry} TL — temkinli`, anahtarVar: !!process.env.TTS_PAID_GEMINI_KEY },
    saglayicilar: Object.entries(SAGLAYICILAR).map(([id, s]) => ({ id, ...s })),
    ucretsizAnahtar: ucretsizAnahtarlar().map((x) => ({ ad: x.ad, bekliyorKadar: anahtarBekleme.get(x.ad) && anahtarBekleme.get(x.ad)! > Date.now() ? new Date(anahtarBekleme.get(x.ad)!).toISOString() : null })),
    isci: { aktif: ayar().isciAktif !== false, calisiyor },
    yerel: (() => {
      const ozet = (y: YerelSinyal | null | undefined) => ({
        cevrimici: !!y && Date.now() - y.at < 3 * 60000,
        ad: y?.ad || null,
        sonSinyal: y ? new Date(y.at).toISOString() : null,
        not: y?.not || null,
      });
      return {
        aktif: ayar().yerelAktif !== false,
        ...ozet(sonYerelIsci()),
        isciler: Object.fromEntries(YEREL_SAGLAYICILAR.map((s) => [s, ozet(yerelIsciler[s])])),
      };
    })(),
    ucretliAktif: !!ayar().ucretliAktif,
    yerelPlan: yerelPlan(),
    /** Örneği olan konuşmacılar: "<saglayici>/<ses>" */
    ornekler: Object.entries(SAGLAYICILAR).flatMap(([id, x]) =>
      x.sesler.filter((v) => fs.existsSync(path.join(KOK, 'ornek', `${id}-${sesSlug(v)}.mp3`))).map((v) => `${id}/${v}`),
    ),
  };
}

type PlanSatiri = { saglayici: Saglayici; ses: string; at?: string };
const yerelPlan = () => oku<Record<string, PlanSatiri>>(P.plan, {});
/** Plan satırı zaten karşılanmış mı: aynı sağlayıcı+sesle varyant var ya da iş sırada/çalışıyor. */
function planDurumu(key: string, p: PlanSatiri): 'hazir' | 'sirada' | 'bekliyor' {
  if ((kayitlar()[key] || []).some((v) => v.saglayici === p.saglayici && v.ses === p.ses)) return 'hazir';
  if (kuyruk().some((x) => x.key === key && x.saglayici === p.saglayici && x.ses === p.ses && ['bekliyor', 'calisiyor', 'kota-bekliyor'].includes(x.durum))) return 'sirada';
  return 'bekliyor';
}

function guvenliAnahtar(k: string) {
  return /^k\d+-\d+-[a-z0-9-]+$/.test(k) ? k : null;
}

export function registerSesliAnlatimRoutes(
  app: Express,
  requireAdmin: (req: Request, res: Response, next: NextFunction) => void,
  broadcast: (event: string, data: any) => void,
  adminEmail: string,
) {
  // Okuma uçları genel yönetici denetimiyle; üretim/silme/kuyruk eylemleri (özellikle ücretli anahtar) yalnız
  // doğrulanmış yöneticiyle: loopback, Firebase yönetici jetonu ya da MEDS_PANEL_SECRET (başlık e-postasına güvenilmez).
  const guclu = async (req: Request, res: Response, next: NextFunction) => {
    if (await isStrongAdmin(req, adminEmail)) return next();
    res.status(403).json({ error: 'Bu işlem için yönetici hesabıyla giriş yapmış olmalısın.' });
  };
  yayinla = broadcast;
  fs.mkdirSync(KOK, { recursive: true });

  app.get('/api/sesli-anlatim', requireAdmin, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(durum());
  });

  app.get('/api/sesli-anlatim/metin/:key', requireAdmin, (req, res) => {
    const k = guvenliAnahtar(req.params.key);
    if (!k || !fs.existsSync(P.metin(k))) return res.status(404).json({ error: 'metin yok' });
    res.json({ metin: fs.readFileSync(P.metin(k), 'utf8') });
  });

  app.get('/api/sesli-anlatim/ses/:key/:vid', requireAdmin, (req, res) => {
    const k = guvenliAnahtar(req.params.key);
    const vid = String(req.params.vid).replace(/\.mp3$/, '');
    if (!k || !/^[a-z0-9-]+$/.test(vid)) return res.status(400).end();
    const f = P.ses(k, vid);
    if (!fs.existsSync(f)) return res.status(404).end();
    const st = fs.statSync(f);
    const d = oku<Ders[]>(P.dersler, []).find((x) => x.key === k);
    const v = (kayitlar()[k] || []).find((x) => x.id === vid);
    if (req.query.indir) {
      const ad = `${String(d?.no ?? '').padStart(2, '0')} - ${d?.baslik || k} - ${v?.etiket || vid}.mp3`.replace(/[\\/:*?"<>|]/g, '-');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(ad)}"; filename*=UTF-8''${encodeURIComponent(ad)}`);
    }
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    const range = /bytes=(\d*)-(\d*)/.exec(String(req.headers.range || ''));
    if (range && !req.query.indir) {
      const bas = range[1] ? parseInt(range[1], 10) : 0;
      const son = range[2] ? Math.min(parseInt(range[2], 10), st.size - 1) : st.size - 1;
      if (bas >= st.size || bas > son) return res.status(416).setHeader('Content-Range', `bytes */${st.size}`).end();
      res.status(206);
      res.setHeader('Content-Range', `bytes ${bas}-${son}/${st.size}`);
      res.setHeader('Content-Length', String(son - bas + 1));
      return fs.createReadStream(f, { start: bas, end: son }).pipe(res);
    }
    res.setHeader('Content-Length', String(st.size));
    fs.createReadStream(f).pipe(res);
  });

  app.post('/api/sesli-anlatim/uret', requireAdmin, guclu, (req, res) => {
    const k = guvenliAnahtar(String(req.body?.key || ''));
    const sag = String(req.body?.saglayici || '') as Saglayici;
    const s = SAGLAYICILAR[sag];
    if (!k || !s) return res.status(400).json({ error: 'ders ya da sağlayıcı geçersiz' });
    if (!fs.existsSync(P.metin(k))) return res.status(400).json({ error: 'Bu dersin konuşma metni henüz yok' });
    const ses = s.sesler.includes(String(req.body?.ses)) ? String(req.body.ses) : s.varsayilanSes;
    if (s.ucretli) {
      if (!ayar().ucretliAktif) return res.status(400).json({ error: 'Ücretli üretim kapalı. Önce panelden "Ücretli üretim" anahtarını aç.' });
      if (!process.env.TTS_PAID_GEMINI_KEY) return res.status(400).json({ error: 'Ücretli anahtar sunucuda tanımlı değil' });
      const md = fs.readFileSync(P.metin(k), 'utf8');
      const tahmin = metniParcala(md, GEMINI_PARCA).reduce((t, p) => t + parcaTahminiTL(p.kelime), 0);
      const b = butce();
      const bekleyen = kuyruk()
        .filter((x) => x.saglayici === 'gemini-ucretli' && ['bekliyor', 'calisiyor', 'kota-bekliyor'].includes(x.durum))
        .reduce((t, x) => t + metniParcala(fs.readFileSync(P.metin(x.key), 'utf8'), GEMINI_PARCA).reduce((a, p) => a + parcaTahminiTL(p.kelime), 0), 0);
      if (b.harcananTL + bekleyen + tahmin > BUTCE.kilitTL)
        return res.status(402).json({ error: `Bütçe yetmez: harcanan ${b.harcananTL.toFixed(2)} TL + sıradaki ${bekleyen.toFixed(2)} TL + bu ders ~${tahmin.toFixed(2)} TL > kilit ${BUTCE.kilitTL} TL` });
    }
    // H823: yeniden seslendirmede yeni ses varsayılan olmalı (yoksa sona eklenir, site ve takip kapısı eski sesi kullanır)
    const is = isEkle(k, sag, ses, { isteyen: String(req.headers['x-admin-email'] || 'panel'), one: !!req.body?.one, varsayilanYap: !!req.body?.varsayilanYap });
    res.json({ ok: true, is });
  });

  app.post('/api/sesli-anlatim/kuyruk/:id/:eylem', requireAdmin, guclu, (req, res) => {
    const { id, eylem } = req.params;
    const q = kuyruk();
    const i = q.findIndex((x) => x.id === id);
    if (i < 0) return res.status(404).json({ error: 'iş yok' });
    const is = q[i];
    if (eylem === 'iptal') {
      if (['bitti'].includes(is.durum)) return res.status(400).json({ error: 'bitmiş iş' });
      is.durum = 'iptal';
      fs.rmSync(P.parcaDir(is.key, is.id), { recursive: true, force: true });
    } else if (eylem === 'yeniden') {
      if (!['hata', 'iptal', 'butce-durdu', 'kota-bekliyor'].includes(is.durum)) return res.status(400).json({ error: 'yeniden denenemez' });
      is.durum = 'bekliyor';
      is.hata = undefined;
      is.sonrakiDeneme = undefined;
    } else if (eylem === 'one-al') {
      q.splice(i, 1);
      const ilk = q.findIndex((x) => x.durum === 'bekliyor' || x.durum === 'kota-bekliyor');
      q.splice(ilk < 0 ? q.length : ilk, 0, is);
    } else return res.status(400).json({ error: 'eylem geçersiz' });
    kuyrukYaz(q);
    degisti(eylem);
    durt();
    res.json({ ok: true });
  });

  app.post('/api/sesli-anlatim/varsayilan', requireAdmin, guclu, (req, res) => {
    const k = guvenliAnahtar(String(req.body?.key || ''));
    const kayit = kayitlar();
    const liste = k ? kayit[k] || [] : [];
    const i = liste.findIndex((v) => v.id === req.body?.vid);
    if (i < 0) return res.status(404).json({ error: 'varyant yok' });
    liste.unshift(...liste.splice(i, 1));
    yaz(P.kayit, kayit);
    degisti('varsayilan');
    res.json({ ok: true });
  });

  app.delete('/api/sesli-anlatim/ses/:key/:vid', requireAdmin, guclu, (req, res) => {
    const k = guvenliAnahtar(req.params.key);
    const kayit = kayitlar();
    const liste = k ? kayit[k] || [] : [];
    const i = liste.findIndex((v) => v.id === req.params.vid);
    if (i < 0) return res.status(404).json({ error: 'varyant yok' });
    if (i === 0 && liste.length > 1) return res.status(400).json({ error: 'Önce başka bir sesi varsayılan yap' });
    const [v] = liste.splice(i, 1);
    fs.rmSync(P.ses(k!, v.id), { force: true });
    yaz(P.kayit, kayit);
    degisti('sil');
    res.json({ ok: true });
  });

  app.post('/api/sesli-anlatim/ucretli', requireAdmin, guclu, (req, res) => {
    yaz(P.ayar, { ...ayar(), ucretliAktif: !!req.body?.aktif });
    if (req.body?.aktif) {
      const q = kuyruk();
      q.forEach((x) => x.saglayici === 'gemini-ucretsiz' && x.durum === 'kota-bekliyor' && delete x.sonrakiDeneme);
      kuyrukYaz(q);
    }
    degisti('ucretli');
    durt();
    res.json({ ok: true });
  });

  app.post('/api/sesli-anlatim/isci', requireAdmin, guclu, (req, res) => {
    yaz(P.ayar, { ...ayar(), isciAktif: !!req.body?.aktif });
    degisti('isci');
    durt();
    res.json({ ok: true });
  });

  // ---------- yerel işçiler: XTTS / EMA (yöneticinin bilgisayarı) ----------
  // Yalnız MEDS_PANEL_SECRET (ya da loopback) ile: işçi bu sırrı kendi .env'inden okur.
  // İşçi hangi sağlayıcıya hizmet ettiğini gövdede `saglayici` (ya da x-saglayici) ile bildirir; yoksa xtts-yerel (eski işçi).
  const isciAdi = (req: Request) => String(req.body?.isci || req.headers['x-isci'] || 'yerel').slice(0, 60);
  const isciSaglayici = (req: Request): Saglayici => {
    const s = String(req.body?.saglayici || req.headers['x-saglayici'] || 'xtts-yerel') as Saglayici;
    return yerelMi(s) ? s : 'xtts-yerel';
  };
  const sinyal = (req: Request, isId?: string, not?: string) => {
    const s = isciSaglayici(req);
    yerelIsciler[s] = { ad: isciAdi(req), at: Date.now(), isId, not: not ?? yerelIsciler[s]?.not };
  };
  const yerelIs = (id: string) => kuyruk().find((x) => x.id === id && yerelMi(x.saglayici));

  app.post('/api/sesli-anlatim/yerel/kalp', guclu, (req, res) => {
    const isId = req.body?.isId ? String(req.body.isId) : undefined;
    const onceki = yerelIsciler[isciSaglayici(req)];
    const ilk = !onceki || Date.now() - onceki.at > 3 * 60000;
    sinyal(req, isId, req.body?.not ? String(req.body.not).slice(0, 200) : undefined);
    if (isId) isGuncelle(isId, (x) => yerelMi(x.saglayici) && x.durum === 'calisiyor' && (x.sinyal = simdi()));
    const is = isId ? yerelIs(isId) : undefined;
    if (ilk) degisti('yerel');
    // dur: iş iptal edildi / silindi ya da yerel işçi panelden kapatıldı → işçi parçayı bırakır
    res.json({ ok: true, aktif: ayar().yerelAktif !== false, dur: !!isId && (!is || is.durum !== 'calisiyor' || ayar().yerelAktif === false) });
  });

  app.post('/api/sesli-anlatim/yerel/al', guclu, (req, res) => {
    sinyal(req);
    if (ayar().yerelAktif === false) return res.json({ is: null, neden: 'Yerel işçi panelden kapalı' });
    const ad = isciAdi(req);
    // Kullanıcı kararı (2026-10-22): Oracle'daki EMA konteynerine (oracle-ema) iş verilmez; yalnız yerel bilgisayar işçileri
    if (/^oracle-/.test(ad)) return res.json({ is: null, neden: 'Oracle EMA işçisi kapalı (yalnız yerel bilgisayar)' });
    const sag = isciSaglayici(req);
    const q = kuyruk();
    const an = Date.now();
    // önce bu işçinin yarım bıraktığı ya da sinyali kesilmiş çalışan iş, sonra sıradaki
    const is =
      q.find((x) => x.saglayici === sag && x.durum === 'calisiyor' && (x.isci === ad || !(an - Date.parse(x.sinyal || x.basladi || '') < YEREL_ZAMAN_ASIMI_MS))) ||
      q.find((x) => x.saglayici === sag && x.durum === 'bekliyor' && fs.existsSync(P.metin(x.key)));
    if (!is) return res.json({ is: null });
    const md = fs.readFileSync(P.metin(is.key), 'utf8');
    const parcalar = metniParcala(md, YEREL_PARCA);
    const dir = P.parcaDir(is.key, is.id);
    fs.mkdirSync(dir, { recursive: true });
    const mevcut = parcalar.map((_, i) => i).filter((i) => {
      const f = path.join(dir, `${String(i).padStart(3, '0')}.mp3`);
      return fs.existsSync(f) && fs.existsSync(`${f}.json`);
    });
    isGuncelle(is.id, (x) => {
      x.durum = 'calisiyor';
      x.basladi = x.basladi || simdi();
      x.ilerleme = { bitti: mevcut.length, toplam: parcalar.length };
      x.hata = undefined;
      x.notlar = [...(x.notlar || []).slice(-9), `${simdi()} ${ad} işi aldı (${mevcut.length}/${parcalar.length} parça hazır)`];
      x.isci = ad;
      x.sinyal = simdi();
    });
    sinyal(req, is.id, `${is.key} seslendiriliyor`);
    degisti('basladi');
    res.json({
      is: { id: is.id, key: is.key, ses: is.ses },
      metinHash: hash(md),
      parcalar: parcalar.map((p) => ({ paragraflar: p.metin.split('\n'), bolumBasi: p.bolumBasi, ilkParagraf: p.ilkParagraf })),
      mevcut,
      // Klipli ders: işçi (EMA) paragraf kliplerini kullanır; bu alanları tanımayan işçi eski parça yolunda kalır
      ...(klipliMi(is.key) ? {
        klip: true,
        paragraflar: metinParagraflari(md).map((p) => ({ t: p.t, bolumBasi: p.bolumBasi })),
        klipler: fs.existsSync(path.dirname(P.klip(is.key, 'x'))) ? fs.readdirSync(path.dirname(P.klip(is.key, 'x'))).filter((f) => f.endsWith('.pcm')).map((f) => f.slice(0, -4)) : [],
      } : {}),
    });
  });

  // Parça yükleme: gövde ham MP3 (24 kHz mono 64 kbps CBR, Xing/Info başlığı yok); meta x-parca-meta başlığında JSON
  // {sure, zaman:[[bas,son]…] (parça başına göre, her paragraf için), metinHash}
  app.put('/api/sesli-anlatim/yerel/is/:id/parca/:i', guclu, express.raw({ type: '*/*', limit: '40mb' }), (req, res) => {
    const is = yerelIs(String(req.params.id));
    if (!is || is.durum !== 'calisiyor') return res.status(409).json({ error: 'iş çalışır durumda değil' });
    let meta: { sure?: number; zaman?: [number, number][]; metinHash?: string; not?: string };
    try {
      meta = JSON.parse(Buffer.from(String(req.headers['x-parca-meta'] || ''), 'base64').toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'meta okunamadı' });
    }
    const md = fs.readFileSync(P.metin(is.key), 'utf8');
    if (meta.metinHash !== hash(md)) return res.status(409).json({ error: 'Konuşma metni iş alındıktan sonra değişti; iş yeniden alınmalı' });
    const parcalar = metniParcala(md, YEREL_PARCA);
    const i = parseInt(String(req.params.i), 10);
    const p = parcalar[i];
    const buf = req.body as Buffer;
    if (!p || !Buffer.isBuffer(buf) || buf.length < 1000) return res.status(400).json({ error: 'parça geçersiz' });
    const pars = p.metin.split('\n');
    const z = meta.zaman;
    const gercek = mp3Sure(buf, 64);
    if (!Array.isArray(z) || z.length !== pars.length || z.some(([a, b], j) => !(b > a) || a < 0 || b > gercek + 0.5 || (j > 0 && a < z[j - 1][1] - 0.01)))
      return res.status(400).json({ error: `parça ${i + 1}: zamanlama geçersiz (${z?.length} aralık, ${pars.length} paragraf)` });
    const dir = P.parcaDir(is.key, is.id);
    fs.mkdirSync(dir, { recursive: true });
    const dosya = path.join(dir, `${String(i).padStart(3, '0')}.mp3`);
    fs.writeFileSync(dosya, buf);
    fs.writeFileSync(`${dosya}.json`, JSON.stringify({ sure: gercek, kelime: p.kelime, bayt: buf.length, paragraf: pars.length, zaman: z.map(([a, b]) => [yuvarla(a, 3), yuvarla(b, 3)]) }));
    const hazir = parcalar.filter((_, j) => fs.existsSync(path.join(dir, `${String(j).padStart(3, '0')}.mp3.json`))).length;
    isGuncelle(is.id, (x) => {
      x.ilerleme = { bitti: hazir, toplam: parcalar.length };
      x.sinyal = simdi();
      if (meta.not) x.notlar = [...(x.notlar || []).slice(-9), `parça ${i + 1}: ${String(meta.not).slice(0, 200)}`];
    });
    sinyal(req, is.id, `${is.key} ${hazir}/${parcalar.length} parça`);
    degisti('ilerleme');
    res.json({ ok: true, hazir, toplam: parcalar.length });
  });

  // Klip yükleme (klipli ders): gövde ham PCM (24 kHz mono s16le); ad = işçinin hesapladığı paragraf özeti (sha1)
  app.put('/api/sesli-anlatim/yerel/is/:id/klip/:h', guclu, express.raw({ type: '*/*', limit: '40mb' }), (req, res) => {
    const is = yerelIs(String(req.params.id));
    if (!is || is.durum !== 'calisiyor') return res.status(409).json({ error: 'iş çalışır durumda değil' });
    const h = String(req.params.h);
    const buf = req.body as Buffer;
    if (!klipliMi(is.key) || !KLIP_OZET.test(h)) return res.status(400).json({ error: 'klip geçersiz' });
    if (!Buffer.isBuffer(buf) || buf.length < 4800 || buf.length % 2) return res.status(400).json({ error: 'klip sesi geçersiz' });
    const f = P.klip(is.key, h);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(`${f}.tmp`, buf);
    fs.renameSync(`${f}.tmp`, f);
    isGuncelle(is.id, (x) => {
      x.sinyal = simdi();
    });
    res.json({ ok: true });
  });

  // Klip indirme: işçinin yerel önbelleğinde olmayan (başka bilgisayarda üretilmiş) klip
  app.get('/api/sesli-anlatim/yerel/klip/:key/:h', guclu, (req, res) => {
    const k = guvenliAnahtar(String(req.params.key));
    const h = String(req.params.h);
    if (!k || !KLIP_OZET.test(h) || !fs.existsSync(P.klip(k, h))) return res.status(404).end();
    res.setHeader('Content-Type', 'application/octet-stream');
    fs.createReadStream(P.klip(k, h)).pipe(res);
  });

  // Klipli dersin tam sesi: gövde tek kodlamalı MP3; meta x-tam-meta (base64 JSON) {metinHash, zamanlama, klipler}
  app.put('/api/sesli-anlatim/yerel/is/:id/tam', guclu, express.raw({ type: '*/*', limit: '95mb' }), (req, res) => {
    const is = yerelIs(String(req.params.id));
    if (!is || is.durum !== 'calisiyor') return res.status(409).json({ error: 'iş çalışır durumda değil' });
    let meta: { metinHash?: string; zamanlama?: [number, number][]; klipler?: string[]; kbps?: number };
    try {
      meta = JSON.parse(Buffer.from(String(req.headers['x-tam-meta'] || ''), 'base64').toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'meta okunamadı' });
    }
    const md = fs.readFileSync(P.metin(is.key), 'utf8');
    if (meta.metinHash !== hash(md)) return res.status(409).json({ error: 'Konuşma metni iş alındıktan sonra değişti; iş yeniden alınmalı' });
    const buf = req.body as Buffer;
    if (!Buffer.isBuffer(buf) || buf.length < 1000 || !Array.isArray(meta.zamanlama) || !Array.isArray(meta.klipler))
      return res.status(400).json({ error: 'tam ses ya da meta eksik' });
    try {
      klipKaydet(is, md, buf, meta.zamanlama, meta.klipler.map(String), [32, 48, 64, 96, 128].includes(Number(meta.kbps)) ? Number(meta.kbps) : 64);
      sinyal(req, undefined, `${is.key} bitti`);
      res.json({ ok: true });
    } catch (e: any) {
      isGuncelle(is.id, (x) => {
        x.durum = 'hata';
        x.hata = String(e?.message || e).slice(0, 400);
      });
      degisti('hata');
      res.status(422).json({ error: String(e?.message || e) });
    }
  });

  app.post('/api/sesli-anlatim/yerel/is/:id/bitir', guclu, async (req, res) => {
    const is = yerelIs(String(req.params.id));
    if (!is || is.durum !== 'calisiyor') return res.status(409).json({ error: 'iş çalışır durumda değil' });
    const md = fs.readFileSync(P.metin(is.key), 'utf8');
    const parcalar = metniParcala(md, YEREL_PARCA);
    const dir = P.parcaDir(is.key, is.id);
    const eksik = parcalar.map((_, i) => i).filter((i) => !fs.existsSync(path.join(dir, `${String(i).padStart(3, '0')}.mp3.json`)));
    if (eksik.length) return res.status(400).json({ error: `eksik parça: ${eksik.map((i) => i + 1).join(', ')}` });
    try {
      await birlestirKaydet(is, md, parcalar, dir);
      sinyal(req, undefined, `${is.key} bitti`);
      res.json({ ok: true });
    } catch (e: any) {
      isGuncelle(is.id, (x) => {
        x.durum = 'hata';
        x.hata = String(e?.message || e).slice(0, 400);
      });
      degisti('hata');
      res.status(422).json({ error: String(e?.message || e) });
    }
  });

  app.post('/api/sesli-anlatim/yerel/is/:id/hata', guclu, (req, res) => {
    const is = yerelIs(String(req.params.id));
    if (!is) return res.status(404).json({ error: 'iş yok' });
    const birak = !!req.body?.birak; // işçi kapanıyor: iş sıraya döner, parçalar korunur
    isGuncelle(is.id, (x) => {
      if (x.durum !== 'calisiyor') return;
      x.durum = birak ? 'bekliyor' : 'hata';
      x.hata = birak ? undefined : String(req.body?.hata || 'yerel işçi hatası').slice(0, 400);
    });
    sinyal(req, undefined, birak ? 'iş bırakıldı' : 'hata');
    degisti('hata');
    res.json({ ok: true });
  });

  // Konuşmacı örneği (panelde "Dinle"): data/sesli_anlatim/ornek/<saglayici>-<ses-slug>.mp3 — aynı kısa cümle
  app.get('/api/sesli-anlatim/ornek/:saglayici/:ses', requireAdmin, (req, res) => {
    const sag = String(req.params.saglayici) as Saglayici;
    const s0 = SAGLAYICILAR[sag];
    if (!s0 || !s0.sesler.includes(String(req.params.ses))) return res.status(404).end();
    const f = path.join(KOK, 'ornek', `${sag}-${sesSlug(String(req.params.ses))}.mp3`);
    if (!fs.existsSync(f)) return res.status(404).end();
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    fs.createReadStream(f).pipe(res);
  });

  // Yerel ses planı: { plan: { <key>: { saglayici, ses } | null } } birleştirilir (null satırı siler)
  app.post('/api/sesli-anlatim/yerel/plan', requireAdmin, guclu, (req, res) => {
    const gelen = req.body?.plan;
    if (!gelen || typeof gelen !== 'object') return res.status(400).json({ error: 'plan yok' });
    const plan = yerelPlan();
    for (const [key, v] of Object.entries(gelen as Record<string, any>)) {
      const k = guvenliAnahtar(key);
      if (!k) continue;
      if (!v) {
        delete plan[k];
        continue;
      }
      const sag = String(v.saglayici) as Saglayici;
      if (!yerelMi(sag) || !SAGLAYICILAR[sag]) return res.status(400).json({ error: `yerel sağlayıcı değil: ${sag}` });
      const ses = SAGLAYICILAR[sag].sesler.includes(String(v.ses)) ? String(v.ses) : SAGLAYICILAR[sag].varsayilanSes;
      plan[k] = { saglayici: sag, ses, at: simdi() };
    }
    yaz(P.plan, plan);
    degisti('plan');
    res.json({ ok: true, plan });
  });

  // Planı kuyruğa al: verilen dersler (yoksa tüm plan); hazır ya da zaten sıradaki satırlar atlanır
  app.post('/api/sesli-anlatim/yerel/plan/kuyruga', requireAdmin, guclu, (req, res) => {
    const plan = yerelPlan();
    const keys: string[] = Array.isArray(req.body?.keys) ? req.body.keys.map(String) : Object.keys(plan);
    const dersler = oku<Ders[]>(P.dersler, []);
    const sira = (k: string) => dersler.find((d) => d.key === k)?.sira ?? 9999;
    let eklendi = 0;
    let atlandi = 0;
    for (const k of keys.filter((x) => plan[x]).sort((a, b) => sira(a) - sira(b))) {
      const p = plan[k];
      if (!fs.existsSync(P.metin(k)) || planDurumu(k, p) !== 'bekliyor') {
        atlandi++;
        continue;
      }
      isEkle(k, p.saglayici, p.ses, { isteyen: `plan:${String(req.headers['x-admin-email'] || 'panel')}` });
      eklendi++;
    }
    res.json({ ok: true, eklendi, atlandi });
  });

  // Ders işçisi yayını (scripts/uretim/ders_isci/yayinla.py --sunucu) onaylanan dersi canlı derse ekler: ders listesi, konuşma
  // metni, PDF hizalaması (paragraf → sayfa, metni yazan Claude'un sayfa listesinden) ve varsayılan iki ses: Emel (varsayılan)
  // + EMA (Oracle'daki meds-ema konteyneri). Güncellenen derste metin değişirse yeni sesler varsayılan olur, eskiler kalır.
  // Gövde: { key, no, baslik, metin, sayfalar?: number[], deckId?, dosya?: {path,name,pages,fileId}, capalar?: [[{ses,sayfa,satir,sekil}]] }
  app.post('/api/sesli-anlatim/ders-ekle', guclu, async (req, res) => {
    const k = guvenliAnahtar(String(req.body?.key || ''));
    const metin = String(req.body?.metin || '');
    if (!k) return res.status(400).json({ error: 'ders anahtarı geçersiz' });
    // Dış ajan kapısı (AGENTS kural 24): `ajan` etiketi gelen istek yalnız `<ders>-ag-<etiket>` anahtarına yazar, mevcut
    // anahtarın üstüne ASLA yazmaz (v2/v3 artırımı da yok: çakışmada 409) ve içerik yönetici onayına kadar öğrenciye kapalı doğar.
    const ajan = String(req.body?.ajan || '').trim().toLowerCase();
    const AJANLI = /^k\d+-\d+-ag-[a-z0-9]{2,12}$/.test(k);
    if (ajan || AJANLI) {
      if (!/^[a-z0-9]{2,12}$/.test(ajan) || !AJANLI || !k.endsWith(`-ag-${ajan}`))
        return res.status(400).json({ error: 'dış ajan anahtarı <ders>-ag-<etiket> olmalı ve ajan alanı etiketle eşleşmeli (örn. k2-07-ag-gemini)' });
      if (ajan === 'claude') return res.status(400).json({ error: 'claude etiketi dış ajan için ayrılamaz' });
      if (fs.existsSync(P.metin(k)) || oku<Ders[]>(P.dersler, []).some((d) => d.key === k))
        return res.status(409).json({ error: 'bu ajan anahtarı zaten var; üstüne yazılmaz, yeni etiket/yeni ders kullanın' });
    }
    if (!metin.startsWith('# ') || !/^@@ /m.test(metin)) return res.status(400).json({ error: 'konuşma metni biçimi geçersiz (# başlık, @@ bölüm)' });
    const pars = metinParagraflari(metin);
    if (pars.length < 5) return res.status(400).json({ error: `konuşma metni çok kısa (${pars.length} paragraf)` });
    if (ajan) { try { await gorunurlukKilitle([`sesli:${k}`, `deste:k${k.split('-')[0].slice(1)}p-${k}`, `paket:${k}`], `ajan:${ajan}`); } catch (e: any) { return res.status(500).json({ error: `görünürlük kilidi yazılamadı, ders eklenmedi: ${e?.message}` }); } }
    const eskiMetin = fs.existsSync(P.metin(k)) ? fs.readFileSync(P.metin(k), 'utf8') : null;
    const degisti = eskiMetin !== metin;
    if (degisti) {
      fs.mkdirSync(path.dirname(P.metin(k)), { recursive: true });
      fs.writeFileSync(`${P.metin(k)}.tmp`, metin);
      fs.renameSync(`${P.metin(k)}.tmp`, P.metin(k));
    }
    // ders listesi: yoksa sona ekle (sıra = en büyük + 1), varsa başlığı güncelle
    const dersler = oku<Ders[]>(P.dersler, []);
    const baslik = String(req.body?.baslik || '').trim() || (metin.split('\n')[0] || '').replace(/^#\s*/, '').trim();
    const no = Number(req.body?.no) || Number((/^k\d+-(\d+)-/.exec(k) || [])[1]) || 0;
    const var_ = dersler.find((d) => d.key === k);
    if (var_) var_.baslik = baslik || var_.baslik;
    // yeni ders klipli üretilir (paragraf klipleri, kısmi yeniden seslendirme); var olan derslerin bayrağına dokunulmaz
    else dersler.push({ key: k, no, baslik, sira: Math.max(0, ...dersler.map((d) => d.sira || 0)) + 1, ses: 'emel', klip: true });
    yaz(P.dersler, dersler);
    // PDF hizalaması: paragraf başına sayfa (sayı tutmazsa yazılmaz — canlı ders yalnız metni gösterir)
    const sayfalar: unknown[] = Array.isArray(req.body?.sayfalar) ? req.body.sayfalar : [];
    const dosya = req.body?.dosya && typeof req.body.dosya === 'object' ? req.body.dosya : null;
    let hizalama = 'yok';
    if (dosya && sayfalar.length === pars.length && sayfalar.every((x) => Number.isInteger(x) && (x as number) >= 1 && (!dosya.pages || (x as number) <= dosya.pages))) {
      yaz(path.join(KOK, 'hizalama', `${k}.json`), {
        deckId: String(req.body?.deckId || `k${k.split('-')[0].slice(1)}p-${k}`),
        dosyalar: [{ path: String(dosya.path || ''), name: String(dosya.name || ''), fileId: dosya.fileId ? String(dosya.fileId) : undefined, pages: Number(dosya.pages) || undefined }],
        paragraflar: sayfalar.map((x) => ({ dosya: 0, sayfa: x, guven: 1 })),
        kaynak: 'ders-isci',
      });
      hizalama = 'yazıldı';
    } else if (sayfalar.length) hizalama = `atlandı (${sayfalar.length} sayfa ≠ ${pars.length} paragraf)`;
    // Hazır çok dosyalı hizalama (modül dersleri: birden çok dersin PDF'i, cümle başına sayfa/dosya)
    const hz = req.body?.hizalama && typeof req.body.hizalama === 'object' ? req.body.hizalama : null;
    if (hz && Array.isArray(hz.dosyalar) && hz.dosyalar.length && Array.isArray(hz.paragraflar)) {
      const n = hz.dosyalar.length;
      const gecerli = hz.paragraflar.length === pars.length && hz.paragraflar.every((x: any) => x && Number.isInteger(x.dosya) && x.dosya >= 0 && x.dosya < n
        && Number.isInteger(x.sayfa) && x.sayfa >= 1 && (!Array.isArray(x.dosyalar) || x.dosyalar.every((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) < n)));
      if (gecerli) {
        yaz(path.join(KOK, 'hizalama', `${k}.json`), { deckId: String(hz.deckId || req.body?.deckId || ''), dosyalar: hz.dosyalar, paragraflar: hz.paragraflar, kaynak: String(hz.kaynak || 'ders-ekle'), ...(Array.isArray(hz.sayfaKaynak) ? { sayfaKaynak: hz.sayfaKaynak } : {}) });
        hizalama = 'yazıldı (çok dosyalı)';
      } else hizalama = `atlandı (hizalama ${hz.paragraflar.length} ≠ ${pars.length} paragraf ya da geçersiz)`;
    }
    // Slayt çapaları (Kurul 2+, konusma_v2 → konusma_capalari.json): paragraf başına cümle → {ses, sayfa, satir[], sekil}.
    // pdf_isaret.py bunlarla okunan cümlenin PDF'teki maddesini tahminsiz bulur; metin değişince hash tutmaz, yok sayılır.
    const capalar = Array.isArray(req.body?.capalar) && req.body.capalar.length === pars.length ? req.body.capalar : null;
    if (capalar) yaz(path.join(KOK, 'capa', `${k}.json`), { mdSha1: crypto.createHash('sha1').update(metin).digest('hex'), p: capalar });
    // sesler: metin değiştiyse (ya da hiç ses yoksa). Kurul 1: Emel varsayılan + EMA. Kurul 2+: YALNIZ EMA (varsayılan);
    // Emel ve XTTS kullanılmaz (kullanıcı kararı 2026-10-20).
    const kayit = kayitlar()[k] || [];
    const isteyen = 'ders-isci';
    const isler: string[] = [];
    // Kurul 2+ ve modül dersleri (yalnizEma: true, ör. TBG Sınav Kampı): yalnız EMA, varsayılan
    const yalnizEma = Number((/^k(\d+)-/.exec(k) || [])[1] || 1) >= 2 || req.body?.yalnizEma === true;
    // Kullanıcı kararı (2026-10-21): sesli derslerde yalnız EMA; Emel üretilmez, EMA varsayılan olur.
    void yalnizEma;
    if (degisti || !kayit.some((v) => v.saglayici === 'ema-yerel' && v.metinHash === hash(metin)))
      isler.push(isEkle(k, 'ema-yerel', 'Ema', { isteyen, varsayilanYap: true }).id);
    degisti && yayinla('sesli_anlatim', { neden: 'ders-ekle', key: k, at: simdi() });
    res.json({ ok: true, key: k, yeni: !var_, metinDegisti: degisti, paragraf: pars.length, hizalama, isler });
  });

  app.post('/api/sesli-anlatim/yerel/aktif', requireAdmin, guclu, (req, res) => {
    yaz(P.ayar, { ...ayar(), yerelAktif: !!req.body?.aktif });
    degisti('yerel');
    res.json({ ok: true });
  });

  setTimeout(() => void isciDongusu(), 15000);
}
