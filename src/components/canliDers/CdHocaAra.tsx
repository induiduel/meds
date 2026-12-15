// Sesli derste "Hocanın sorabileceği soru" ara sayfası (kullanıcı kararı 2026-10-29; AGENTS.md kural 27).
// Hoca üslubuna göre soru çıkabilecek slaytın son paragrafı bitince ders sesi durur, yerine yapay bir soru sayfası açılır:
// EMA soruyu okur (q-N), kısa bir düşünme payından sonra çözer (c-N) ve çözümü önceki slaytlara dayanarak anlatır (a-N);
// sayfa kapanınca ders bir sonraki slayttan sürer. Araç çubuğundaki ünlem (CdHocaAraDugme) tüm soruları ardışık oynatır.
// Veri: src/data/k<N>hocaara_cozucu/{index,<kod>}.json (scripts/uretim/hoca_ara_soru/kur.py birlestir); aynı sorular ders dışında
// /soru-cozucu?brans=k<N>hocaara ile çözülür. Ses tek oynatıcıdan sırayla çalınır; ders sesi çalarsa ara ses susar.
import { getCustomApiUrl, safeJsonFetch } from '../../services/api';
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, CircleAlert, Pause, Play, X } from 'lucide-react';
import { dersSoruKaydet } from '../../services/calismaTakip';
import { kayitHaritasi, okunanAralik } from '../spots/cozucu/okunanKelime';
import { klipYolu, HARFLER, type CDers, type CDizin, type CSoru, type Harf, type Klip } from '../spots/cozucu/cozucuVeri';
import type { Brans } from '../spots/brans';
import { cdAbone, cdDurum, cdDuraklat, cdParagrafa, cdToggle } from './canliDersStore';
import '../../styles/v15/hoca_ara.css';

/** kaynak: çıkmış ara soru (k<N>cikmisara, scripts/uretim/cikmis_ara/kur.py) — klipler dersin sesli çözücüsünden (yeni ses yok) */
interface AraKaynak { brans: Brans; klasor: string; no: number; klip: Record<string, Klip> }
type AraSoru = CSoru & { ara: NonNullable<CSoru['ara']>; anlatim: string; kaynak?: AraKaynak };
interface AraDers { brans: Brans; ders: Omit<CDers, 'sorular'> & { sorular: AraSoru[] }; ortak: CDizin['ortak'] }

const DIZIN = import.meta.glob('../../data/k*hocaara_cozucu/index.json', { eager: true, import: 'default' }) as Record<string, CDizin & { dersler: { kod: string; key?: string }[] }>;
const DERS = import.meta.glob('../../data/k*hocaara_cozucu/*.json', { import: 'default' }) as Record<string, () => Promise<CDers>>;
const CIKMIS = import.meta.glob('../../data/k*cikmisara/k*.json', { import: 'default' }) as Record<string, () => Promise<{ kod: string; sorular: AraSoru[] }>>;
const onbellek = new Map<string, Promise<AraDers | null>>();

/** Ders anahtarının ara soruları (yoksa null) */
export function hocaAraYukle(key: string): Promise<AraDers | null> {
  let p = onbellek.get(key);
  if (p) return p;
  p = (async () => {
    let hoca: AraDers | null = null;
    for (const [yol, d] of Object.entries(DIZIN)) {
      // H801: yalnız tam anahtar — ayrı paragraflı sürüm (…-klinik) hoca sorusunu kendi hizalamasıyla k<N>cikmisara'dan alır
      const x = d.dersler.find((y) => y.key === key);
      if (!x) continue;
      const brans = /data\/(k[^/]*)_cozucu\//.exec(yol)?.[1] as Brans;
      const f = DERS[yol.replace('index.json', `${x.kod}.json`)];
      if (f) hoca = { brans, ders: (await f()) as unknown as AraDers['ders'], ortak: d.ortak || {} };
      break;
    }
    // Çıkmış sorular (2026-11-25): örnek/ara sorularla aynı sayfada okunur ve çözülür; numara ara sorulardan sonra sürer
    const kurul = /^k(\d)-/.exec(key)?.[1];
    const fc = Object.entries(CIKMIS).find(([y]) => y.endsWith(`/k${kurul}cikmisara/${key}.json`))?.[1];
    const cik = fc ? ((await fc().catch(() => null))?.sorular || []) : [];
    if (!cik.length) return hoca?.ders.sorular?.length ? hoca : null;
    const taban = hoca?.ders.sorular?.length ? hoca : (() => {
      const e = Object.entries(DIZIN).find(([y]) => y.includes(`/k${kurul}hocaara_cozucu/`));
      return { brans: `k${kurul}hocaara` as Brans, ders: { kod: key, sorular: [] } as unknown as AraDers['ders'], ortak: e?.[1].ortak || {} };
    })();
    const n0 = taban.ders.sorular.length;
    return { ...taban, ders: { ...taban.ders, sorular: [...taban.ders.sorular, ...cik.map((q, i) => ({ ...q, no: n0 + i + 1 }))] } };
  })().catch(() => null);
  onbellek.set(key, p);
  return p;
}

export function useHocaAra(key: string | null | undefined): AraDers | null {
  const [v, setV] = useState<AraDers | null>(null);
  useEffect(() => {
    let iptal = false;
    setV(null);
    if (key) hocaAraYukle(key).then((x) => { if (!iptal) setV(x); });
    return () => { iptal = true; };
  }, [key]);
  return v;
}

/* ── tercih: ders içinde kendiliğinden açılsın mı (öğrenci kapatabilir) ── */
const TERCIH = 'medsoru_hoca_ara_oto_v1';
// Varsayılan AÇIK (kullanıcı kararı 2026-11-26; 2026-11-17'deki KAPALI kararının yerine): ara ve çıkmış sorular derste
// kendiliğinden açılır; öğrenci kutuyu kapatırsa ('0') kapalı kalır
export const otoAcik = () => { try { return localStorage.getItem(TERCIH) !== '0'; } catch { return true; } };
const tercihDinleyici = new Set<() => void>();
const tercihAbone = (f: () => void) => { tercihDinleyici.add(f); return () => { tercihDinleyici.delete(f); }; };
const otoYaz = (v: boolean) => { try { localStorage.setItem(TERCIH, v ? '1' : '0'); } catch { /* özel pencere */ } tercihDinleyici.forEach((f) => f()); };
/* ── tercih: soru okununca kendiliğinden çözülsün mü (2026-11-06; kapalıysa öğrenci şık seçer ya da Çöz'e basar) ── */
const COZ_TERCIH = 'medsoru_hoca_ara_coz_v1';
const cozAcik = () => { try { return localStorage.getItem(COZ_TERCIH) !== '0'; } catch { return true; } };
const cozYaz = (v: boolean) => { try { localStorage.setItem(COZ_TERCIH, v ? '1' : '0'); } catch { /* özel pencere */ } tercihDinleyici.forEach((f) => f()); };
/** Görünüm çekmecesi › Okuma: ara soru tercihleri her zaman buradan açılıp kapanır (2026-11-24; soru sayfasındaki kutu yalnız soru açılınca görünüyordu) */
export function useHocaAraTercih(): { oto: boolean; setOto: (v: boolean) => void; coz: boolean; setCoz: (v: boolean) => void } {
  const oto = useSyncExternalStore(tercihAbone, otoAcik);
  const coz = useSyncExternalStore(tercihAbone, cozAcik);
  return { oto, setOto: otoYaz, coz, setCoz: cozYaz };
}

/* ── açık sayfa durumu ── */
type Acik = { veri: AraDers; liste: AraSoru[]; i: number; hepsi: boolean; caliyordu: boolean; devam: number | null } | null;
let acik: Acik = null;
const dinle = new Set<() => void>();
const ayarla = (a: Acik) => { acik = a; dinle.forEach((f) => f()); };
const abone = (f: () => void) => { dinle.add(f); return () => { dinle.delete(f); }; };

function ac(veri: AraDers, liste: AraSoru[], hepsi: boolean, devam: number | null) {
  const s = cdDurum();
  const caliyordu = s.playing;
  if (caliyordu) cdDuraklat();
  ayarla({ veri, liste, i: 0, hepsi, caliyordu: caliyordu || devam != null, devam });
  tani('soru-acildi', { n: liste.length, hepsi, dersCaliyordu: caliyordu });
}

/* ── tek ses oynatıcısı: her çalış öncekini keser; eski onended'ler jetonla düşer ──
 * iOS/iPadOS Safari (H-iPad 2026-12-03): bir <audio> ögesi ancak kullanıcı dokunuşu içinde play() edilmişse sonradan
 * dokunuşsuz çalabilir. Ara soru slayt bitince (dokunuşsuz) açıldığı için her seferinde `new Audio()` kurmak iPad'de
 * NotAllowedError veriyordu; hata "geç" sayılıp soru sessizce akıp kapanıyordu. Artık TEK öge kullanılır, ilk dokunuşta
 * sessiz bir klip çalınarak kilidi açılır; yeniden denemede de aynı öge korunur. Yine de engellenirse soru beklemede
 * kalır ve öğrenci oynat düğmesine dokununca sürer (onEngel). */
const SESSIZ = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
let ses: HTMLAudioElement | null = null;
let jeton = 0;
let acildi = false;
/** Geçici tanı (H762 devamı, 2026-12-03): yalnız iOS/iPadOS'ta ara soru sesinin akışı sunucu günlüğüne yazılır
 *  (/api/admin/console-logs, kaynak 'hoca-ara-ses'). Kök neden bulununca kaldırılacak. */
const IOS = typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
function tani(olay: string, ek: Record<string, unknown> = {}) {
  if (!IOS) return;
  const el = ses;
  const durum = el ? { paused: el.paused, rs: el.readyState, ns: el.networkState, err: el.error?.code, t: +el.currentTime.toFixed(2), vol: el.volume, muted: el.muted, rate: el.playbackRate } : null;
  try {
    void safeJsonFetch('/api/admin/console-logs', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: 'info', source: 'hoca-ara-ses', message: JSON.stringify({ olay, acildi, ...ek, durum, ua: navigator.userAgent.slice(0, 160) }) }) } as RequestInit);
  } catch { /* tanı */ }
}
function sesOge(): HTMLAudioElement {
  if (!ses) { ses = new Audio(); ses.preload = 'auto'; ses.setAttribute('playsinline', ''); }
  return ses;
}
function kilidiAc() {
  if (acildi) return;
  const el = sesOge();
  if (el.src && !el.paused) { acildi = true; return; }
  el.src = SESSIZ;
  el.play().then(() => { acildi = true; if (el.src === SESSIZ) el.pause(); tani('kilit-acildi'); }).catch((e) => { tani('kilit-red', { hata: e?.name, msj: String(e?.message || '').slice(0, 120) }); });
}
if (typeof window !== 'undefined') {
  const f = () => { kilidiAc(); if (acildi) ['pointerdown', 'touchend', 'keydown'].forEach((t) => window.removeEventListener(t, f, true)); };
  ['pointerdown', 'touchend', 'keydown'].forEach((t) => window.addEventListener(t, f, true));
}
function hizUygula(el: HTMLAudioElement) {
  const r = cdDurum().rate || 1;
  const x = el as HTMLAudioElement & { mozPreservesPitch?: boolean; webkitPreservesPitch?: boolean };
  x.preservesPitch = true; x.mozPreservesPitch = true; x.webkitPreservesPitch = true;
  el.defaultPlaybackRate = r;
  el.playbackRate = r;
}
function sesDur() { jeton++; if (ses) { ses.onended = null; ses.ontimeupdate = null; ses.onerror = null; ses.pause(); } }
function sesCal(url: string | null, okumaSn: number, onT: (t: number) => void, onEngel?: () => void): Promise<boolean> {
  sesDur();
  const j = jeton;
  return new Promise((coz) => {
    if (!url) { // klip yoksa okuma süresi kadar bekle (metin ekranda)
      const t0 = performance.now();
      const id = window.setInterval(() => {
        if (j !== jeton) { clearInterval(id); coz(false); return; }
        const t = ((performance.now() - t0) / 1000) * (cdDurum().rate || 1);
        onT(t);
        if (t >= okumaSn) { clearInterval(id); coz(true); }
      }, 100);
      return;
    }
    // Yükleme hatasında ("Format error"/"no supported source", canlıda aralıklı) klip önbellek kıran ekle BİR kez yeniden
    // yüklenir; ikinci hatada geçilir. Aynı hata hem play() reddi hem error olayı olarak gelebilir: yalnız kendi denemesi
    // hâlâ etkinse işlenir (yoksa tek hata iki kez sayılıp klip atlanıyordu).
    let deneme = 0;
    const el = sesOge();
    const yukle = () => {
      const d = deneme;
      const benim = () => j === jeton && ses === el && d === deneme;
      const hata = () => {
        if (!benim()) return;
        if (deneme++ === 0) { console.warn('[hoca-ara] klip yüklenemedi, yeniden deneniyor:', url); yukle(); } else coz(true);
      };
      el.ontimeupdate = () => { if (benim()) onT(el.currentTime); };
      el.onended = () => { if (benim()) coz(true); };
      el.onerror = () => { tani('yukleme-hata', { url: url.slice(-90), deneme }); hata(); };
      el.onplaying = () => { if (benim()) tani('caliyor', { url: url.slice(-60), deneme }); el.onplaying = null; };
      el.src = deneme ? `${url}${url.includes('?') ? '&' : '?'}yd=${Date.now()}` : url;
      // Ders sesiyle aynı hız ve ton (2026-11-25); iOS src değişince hızı sıfırlar, bu yüzden src'den sonra uygulanır
      hizUygula(el);
      el.onloadedmetadata = () => hizUygula(el);
      el.play().catch((e) => {
        tani('play-red', { hata: e?.name, msj: String(e?.message || '').slice(0, 120), url: url.slice(-60), benim: benim() });
        if (!benim()) return;
        if (e?.name === 'NotSupportedError') hata();
        // iPad: dokunuşsuz çalma engellendi → atlamak yerine bekle; oynat düğmesi aynı ögeyi sürdürür
        else if (e?.name === 'NotAllowedError') onEngel?.();
        else if (e?.name !== 'AbortError') coz(true);
      });
    };
    yukle();
  });
}
const okumaSn = (m: string) => Math.max(2, (m.match(/\S+/g) || []).length * 0.42);

/** Ders ekranında bir kez bulunur: tetikleyici (slayt bitti → soru sayfası) + açık sayfa */
export function CdHocaAraKok({ dersKey }: { dersKey: string }) {
  const veri = useHocaAra(dersKey);
  const a = useSyncExternalStore(abone, () => acik);
  const gosterilen = useRef(new Set<number>());
  useEffect(() => { gosterilen.current = new Set(); }, [dersKey]);
  useEffect(() => () => { sesDur(); ayarla(null); }, []);
  useEffect(() => {
    if (!veri) return;
    let onceki = cdDurum().aktif;
    let caliyordu = cdDurum().playing;
    const birak = cdAbone(() => {
      const s = cdDurum();
      // Sayfa açıkken ders sesi yeniden başlatılırsa ara ses susar ve sayfa kalkar (iki ses üst üste çalmaz)
      if (s.playing && !caliyordu && acik) { sesDur(); ayarla(null); }
      caliyordu = s.playing;
      if (s.aktif === onceki) return;
      const bitti = onceki;
      onceki = s.aktif;
      if (!s.playing || acik || !otoAcik() || s.aktif !== bitti + 1) return;
      const liste = veri.ders.sorular.filter((q) => q.ara.paragraf === bitti && !gosterilen.current.has(q.no));
      if (!liste.length) return;
      liste.forEach((q) => gosterilen.current.add(q.no));
      ac(veri, liste, false, s.aktif);
    });
    return () => { birak(); };
  }, [veri]);
  if (!a) return null;
  const kapat = () => {
    sesDur();
    const x = acik;
    ayarla(null);
    if (!x?.caliyordu || cdDurum().playing) return;
    if (x.devam != null) cdParagrafa(x.devam); else cdToggle();
  };
  return createPortal(<AraSayfa a={a} onKapat={kapat} />, document.body);
}

/** Araç çubuğu ünlemi: tüm ara soruları ardışık okutup çözdürür */
export function CdHocaAraDugme({ dersKey }: { dersKey: string }) {
  const veri = useHocaAra(dersKey);
  if (!veri) return null;
  const n = veri.ders.sorular.length;
  return (
    <button type="button" className="cd-btn is-ikon ha-dugme" onClick={() => ac(veri, veri.ders.sorular, true, null)}
      aria-label={`Ders içi sorular (${n}) — hepsini sesli çöz`} title={`Hocanın sorabileceği ve çıkmış sorular (${n}): okur, çözer`}>
      <CircleAlert aria-hidden /><span className="ha-dugme-n" aria-hidden>{n}</span>
    </button>
  );
}

/** klipte okunan bir metin parçası: vurgu anahtarı + ekrandaki ögesi (kelime takibi için). Öge SIRADAN seçilir, is-okunan
 *  sınıfından değil: sınıf React'in sonraki çiziminde taşınır, geçiş karesinde yeni cümlenin zamanı eski ögeye uygulanıyordu. */
interface Parca { metin: string; vurgu: string | null; sel?: string; atla?: string }

type Evre = 'oku' | 'dusun' | 'coz' | 'anlat' | 'bitti';
const BEKLE_SN = 5;

function AraSayfa({ a, onKapat }: { a: NonNullable<Acik>; onKapat: () => void }) {
  const { veri, liste, hepsi } = a;
  const q = liste[Math.min(a.i, liste.length - 1)];
  const [evre, setEvre] = useState<Evre>('oku');
  const [secim, setSecim] = useState<Harf | null>(null);
  const [vurgu, setVurgu] = useState<string | null>(null); // 'kok' | harf | 'anlatim'
  const [kalan, setKalan] = useState(BEKLE_SN);
  const [durdu, setDurdu] = useState(false);
  const { oto, setOto, coz: otoCoz, setCoz: setOtoCoz } = useHocaAraTercih();
  const otoCozRef = useRef(otoCoz);
  otoCozRef.current = otoCoz;
  const akis = useRef(0);
  const { brans, ders, ortak } = veri;

  const klip = useCallback((ad: string): { url: string | null; k?: Klip } => {
    const kn = q.kaynak;
    if (kn) {
      const kad = ad.replace(new RegExp(`^([a-z])-${q.no}(?=$|-)`), `$1-${kn.no}`);
      const k = kn.klip[kad];
      return k ? { url: `${getCustomApiUrl() || ''}${klipYolu(kn.brans, 'ema', kn.klasor, kad)}?v=${k.v}`, k } : { url: null };
    }
    const k = ders.klip?.[ad];
    if (!k) return { url: null };
    // Ses API alanından istenir: <audio> Authorization taşıyamaz, medya çerezi yalnız API alanına yazılır (auth.ts);
    // göreli adres ana alana gidip erişim kapısında 500 alıyordu (önbellekte yoksa "Format error", anlatım atlanıyordu).
    return { url: `${getCustomApiUrl() || ''}${klipYolu(brans, 'ema', ders.klasor || ders.kod, ad)}?v=${k.v}`, k };
  }, [brans, ders, q]);
  const ortakUrl = (ad: string) => (ortak[ad] ? `${getCustomApiUrl() || ''}${klipYolu(brans, 'ema', 'ortak', ad)}?v=${ortak[ad].v}` : null);

  /** çalan klibin bağlamı: zaman kaydı (cümle başına), kayıt → (parça, cümle) haritası, parçalar */
  const klipRef = useRef<{ z: [number, number][]; harita: ReturnType<typeof kayitHaritasi>; parcalar: Parca[]; url: string | null } | null>(null);
  const vurguRef = useRef<string | null>(null);
  /** t anında okunan parça + cümle (her karede sesin anlık zamanından: timeupdate ~0,25 sn geride kalıyordu) */
  const konum = (t: number) => {
    const x = klipRef.current;
    if (!x || !x.z.length) return null;
    let c = 0;
    for (let q = 0; q < x.z.length; q++) if (t + 0.08 >= x.z[q][0]) c = q;
    const h = x.harita[c] || { m: Math.min(c, x.parcalar.length - 1), s: 0, ns: 1 };
    const ilk = c - h.s, son = ilk + h.ns - 1;
    return { p: x.parcalar[h.m], o: { b: x.z[c][0], e: x.z[c][1], s: h.s, ns: h.ns, mb: x.z[ilk]?.[0] ?? x.z[c][0], me: x.z[son]?.[1] ?? x.z[c][1] } };
  };
  const vurguYap = (v: string | null) => { if (vurguRef.current !== v) { vurguRef.current = v; setVurgu(v); } };
  /** Bir klibi çalar; parça bütün olarak, okunan kelime cümle içinde vurgulanır */
  const cal = useCallback(async (ad: string, parcalar: Parca[]) => {
    const { url, k } = klip(ad);
    const z = k?.zaman || [];
    klipRef.current = { z, harita: kayitHaritasi(z.length, parcalar.map((x) => x.metin)), parcalar, url };
    return sesCal(url, okumaSn(parcalar.map((x) => x.metin).join(' ')), (t) => {
      const n = konum(t);
      vurguYap(n ? n.p?.vurgu ?? null : parcalar[0]?.vurgu ?? null);
    }, () => setDurdu(true));
  }, [klip]); // eslint-disable-line react-hooks/exhaustive-deps

  // okunan kelime (CSS Highlight API, .ha-sayfa ile kapsamlı): sesle her karede
  useEffect(() => {
    const H = (CSS as unknown as { highlights?: Map<string, unknown> }).highlights;
    const HL = (window as unknown as { Highlight?: new (r: Range) => unknown }).Highlight;
    if (!H || !HL) return;
    let raf = 0, sonR: Range | null = null;
    const dongu = () => {
      raf = requestAnimationFrame(dongu);
      const n = ses && !ses.paused && klipRef.current?.url ? konum(ses.currentTime) : null;
      if (n) vurguYap(n.p?.vurgu ?? null);
      const kap = n?.p?.sel ? document.querySelector(`.ha-sayfa ${n.p.sel}`) : null;
      if (!n || !kap || !ses) { if (sonR) { H.delete('ha-okunan'); sonR = null; } return; }
      const r = okunanAralik(kap, ses.currentTime, n.o, n.p.atla);
      if (!r || (sonR && r.startContainer === sonR.startContainer && r.startOffset === sonR.startOffset)) return;
      sonR = r;
      H.set('ha-okunan', new HL(r));
    };
    raf = requestAnimationFrame(dongu);
    return () => { cancelAnimationFrame(raf); H.delete('ha-okunan'); };
  }, []);

  const sonraki = useCallback(() => {
    if (a.i < liste.length - 1) ayarla({ ...a, i: a.i + 1 });
    else onKapat();
  }, [a, liste.length, onKapat]);

  /** çözüm + slayt anlatımı, ardından sonraki soru / derse dönüş */
  const cozVeAnlat = useCallback(async (no: number, yanlis: Harf | null, dogruSecti = false) => {
    const id = akis.current;
    const dur = () => id !== akis.current;
    setEvre('coz');
    if (yanlis) {
      if (!(await sesCal(ortakUrl('yanlis'), 0.8, () => {}, () => setDurdu(true))) || dur()) return;
      if (!(await cal(`s-${no}-${yanlis}`, [{ metin: q.siklar[yanlis], vurgu: yanlis, sel: `.ha-siklar > .ha-sik:nth-child(${HARFLER.indexOf(yanlis) + 1}) small` }])) || dur()) return;
    }
    if (!(await cal(dogruSecti ? `d-${no}` : `c-${no}`, [{ metin: q.cozum, vurgu: q.dogru }])) || dur()) return; // çözüm metni ekranda yazılı değil: kelime vurgusu yok
    setEvre('anlat');
    if (q.anlatim && !(await cal(`a-${no}`, [{ metin: q.anlatim, vurgu: 'anlatim', sel: '.ha-anlat p' }])) || dur()) return;
    setEvre('bitti');
    vurguYap(null);
    await new Promise((r) => setTimeout(r, 1200));
    if (!dur()) sonraki();
  }, [cal, q, sonraki]); // eslint-disable-line react-hooks/exhaustive-deps

  // Soru değişince: oku → düşünme payı → çöz → anlat
  useEffect(() => {
    const id = ++akis.current;
    const dur = () => id !== akis.current;
    setEvre('oku'); setSecim(null); vurguYap(null); setDurdu(false); setKalan(BEKLE_SN);
    (async () => {
      const ok = await cal(`q-${q.no}`, [{ metin: q.soru, vurgu: 'kok', sel: '.ha-kok' }, ...HARFLER.map((h, i) => ({ metin: q.secenekler[h], vurgu: h, sel: `.ha-siklar > .ha-sik:nth-child(${i + 1}) > span`, atla: 'small' }))]);
      if (!ok || dur()) return;
      setEvre('dusun'); vurguYap(null); klipRef.current = null;
      for (let s = BEKLE_SN; s > 0; s--) {
        setKalan(s);
        await new Promise((r) => setTimeout(r, 1000));
        if (dur()) return;
        if (!otoCozRef.current) return; // otomatik çöz kapalı: öğrencinin seçimini bekle
      }
      cozVeAnlat(q.no, null);
    })();
    return () => { akis.current++; sesDur(); };
  }, [q.no]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onKapat(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onKapat]);

  const sec = (h: Harf) => {
    if (secim) { // çözülmüş soruda şıkka dokunmak o şıkkın açıklamasını okur
      akis.current++;
      setDurdu(false);
      cal(`s-${q.no}-${h}`, [{ metin: q.siklar[h], vurgu: h, sel: `.ha-siklar > .ha-sik:nth-child(${HARFLER.indexOf(h) + 1}) small` }]);
      return;
    }
    akis.current++;
    setSecim(h);
    dersSoruKaydet(cdDurum().key, 'hoca', q.kaynak ? `${q.kaynak.klasor}-${q.kaynak.no}` : `${ders.kod}-${q.no}`);
    cozVeAnlat(q.no, h === q.dogru ? null : h, h === q.dogru);
  };
  const hemenCoz = () => { akis.current++; cozVeAnlat(q.no, null); };
  const otoCozDegis = (v: boolean) => {
    setOtoCoz(v);
    if (v && evre === 'dusun') hemenCoz(); // bekleyen soruyu hemen çöz
  };
  const duraklat = () => {
    if (!ses) return;
    if (durdu) { acildi = true; ses.play().catch(() => {}); setDurdu(false); } else { ses.pause(); setDurdu(true); }
  };
  const cozuldu = evre === 'coz' || evre === 'anlat' || evre === 'bitti';
  const sira = Math.min(a.i, liste.length - 1);
  const git = (n: number) => ayarla({ ...a, i: n });

  return (
    <div className="ha-kat" role="presentation">
      <div className="ha-sayfa" role="dialog" aria-modal="true" aria-label="Hocanın sorabileceği soru">
        <header className="ha-bas">
          <span className="ha-et"><CircleAlert aria-hidden /> {q.tur === 'cikmis' ? `Çıkmış soru${q.sinav ? ` · ${q.sinav}` : ''}` : 'Hocanın sorabileceği soru'}</span>
          <span className="ha-no">{hepsi || liste.length > 1 ? `${sira + 1}/${liste.length} · ` : ''}{q.ara.sayfa}. slayttan sonra</span>
          {(hepsi || liste.length > 1) && <button type="button" className="ha-ib" disabled={sira <= 0} onClick={() => git(sira - 1)} aria-label="Önceki soru"><ChevronLeft aria-hidden /></button>}
          {(hepsi || liste.length > 1) && <button type="button" className="ha-ib" disabled={sira >= liste.length - 1} onClick={() => git(sira + 1)} aria-label="Sonraki soru"><ChevronRight aria-hidden /></button>}
          <button type="button" className="ha-ib" onClick={duraklat} aria-label={durdu ? 'Sesi sürdür' : 'Sesi duraklat'}>{durdu ? <Play aria-hidden /> : <Pause aria-hidden />}</button>
          <button type="button" className="ha-ib" onClick={onKapat} aria-label={hepsi ? 'Kapat' : 'Atla ve derse dön'}><X aria-hidden /></button>
        </header>
        <div className="ha-govde">
          <p className={`ha-kok${vurgu === 'kok' ? ' is-okunan' : ''}`}>{q.soru}</p>
          <div className="ha-siklar" role="radiogroup" aria-label="Seçenekler">
            {HARFLER.map((h) => {
              const d = h === q.dogru;
              const cls = !cozuldu ? '' : d ? ' is-dogru' : h === secim ? ' is-yanlis' : ' is-soluk';
              return (
                <button key={h} type="button" role="radio" aria-checked={h === secim} className={`ha-sik${cls}${vurgu === h ? ' is-okunan' : ''}`} onClick={() => sec(h)}>
                  <b>{h}</b>
                  <span>{q.secenekler[h]}{cozuldu && (vurgu === h || d) && <small>{q.siklar[h]}</small>}</span>
                </button>
              );
            })}
          </div>
          {evre === 'dusun' && (
            <p className="ha-dusun">
              {otoCoz ? <>Düşün: {kalan} sn sonra çözüyorum · </> : <>Şıkkını seç ya da · </>}
              <button type="button" onClick={hemenCoz}>{otoCoz ? 'Hemen çöz' : 'Çözümü göster'}</button>
            </p>
          )}
          {(evre === 'anlat' || evre === 'bitti') && q.anlatim && (
            <section className={`ha-anlat${vurgu === 'anlatim' ? ' is-okunan' : ''}`} aria-label="Slaytlardan çözüm">
              <h3>Slaytlardan çözüm <span>{q.sayfa.map((p) => `${p}. slayt`).join(' · ')}</span></h3>
              <p>{q.anlatim}</p>
            </section>
          )}
        </div>
        <footer className="ha-alt">
          {!hepsi && (
            <label className="ha-oto">
              <input type="checkbox" checked={oto} onChange={(e) => setOto(e.target.checked)} />
              Derste kendiliğinden göster
            </label>
          )}
          <label className="ha-oto">
            <input type="checkbox" checked={otoCoz} onChange={(e) => otoCozDegis(e.target.checked)} />
            Otomatik çöz
          </label>
          <span className="ha-bosluk" />
          {cozuldu && sira < liste.length - 1 && <button type="button" className="ha-btn is-soft" onClick={() => git(sira + 1)}>Sonraki soru</button>}
          <button type="button" className="ha-btn" onClick={onKapat}><Play aria-hidden /> {hepsi ? 'Kapat' : 'Derse dön'}</button>
        </footer>
      </div>
    </div>
  );
}
