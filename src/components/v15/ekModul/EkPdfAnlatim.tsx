import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight, ArrowUpDown, Captions, ChevronLeft, ChevronRight, Columns2, Crosshair, FileDown, FileText, Maximize2, Minimize2,
  Pause, Play, RotateCcw, RotateCw, Rows2, ScrollText, ZoomIn,
} from 'lucide-react';
import { useV15Baslik } from '../baslik';
import { getCustomApiUrl } from '../../../services/api';
import { gorselUrl, type EkModul } from './ekVeri';
import '../../../styles/v15/ekpdfanlatim.css';

/**
 * Ek modül tipi `pdf-anlatim`: hazır bir PDF'i EMA sesiyle video gibi anlatır (scripts/uretim/ek_modul/pdf_anlatim.py).
 * Görünümler sesli ders oynatıcısındaki gibi: Metin · Metin + PDF (ayrık ekran: masaüstünde yan yana, telefonda üst-alt;
 * yön ve taraf değiştirilebilir) · PDF (isteğe bağlı alt yazı). Seçimler cihazda saklanır.
 * Tek <audio> (tam.mp3) → ekran kilitliyken / sekme arkadayken kesintisiz çalar; Media Session ile kilit ekranı denetimi.
 * Metin takibi: okunan cümlenin çapası PDF'te işaretlenir, kamera bloğu izler; metin panelinde etkin cümle ortada durur,
 * kelimeler sesle ilerler (cümle içinde harf oranıyla kestirilir). Elle kaydırınca takip 5 sn durur, "Canlı konuma dön" çıkar.
 * Başarım: üst bileşen saniyede ~4 kez çizilir; kelime takibi yalnız <KelimeIzi> içinde kendi rAF döngüsüyle döner.
 */
interface Cumle { m: string; z: [number, number] | null }
interface Parca { sayfa: number; satirlar: [number, number, number, number][]; cumleler: Cumle[] }
interface Bolum { id: string; baslik: string; v: string; bas?: number; ses?: { sure: number }; parcalar: Parca[] }
interface Anlatim { sayfaSayisi: number; oran: number; tam?: { sure: number; v: string }; bolumler: Bolum[] }
interface Duz { m: string; t0: number; t1: number; bi: number; pi: number; sayfa: number; satirlar: Parca['satirlar'] }
type Gorunum = 'ikisi' | 'pdf' | 'metin';
type Yon = 'yan-yana' | 'ust-alt';

const DOSYA = import.meta.glob('../../../data/ek_moduller/*/anlatim.json');
const HIZLAR = [0.8, 1, 1.15, 1.3, 1.5, 1.75, 2];
const TAKIP_ARA = 5000;
const OLCEKLER = [1, 1.5, 2, 2.5];
const GORUNUMLER: { id: Gorunum; ad: string; ikon: React.ReactNode }[] = [
  { id: 'metin', ad: 'Metin', ikon: <ScrollText aria-hidden /> },
  { id: 'ikisi', ad: 'Metin + PDF', ikon: <Columns2 aria-hidden /> },
  { id: 'pdf', ad: 'PDF', ikon: <FileText aria-hidden /> },
];
const sa = (sn: number) => {
  const s = Math.max(0, Math.floor(sn));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`;
};
const yerel = {
  al: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  yaz: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* özel pencere */ } },
};
const darMi = () => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)').matches;
const sayfaUrl = (id: string, n: number) => gorselUrl(id, `sayfa/s${String(n).padStart(2, '0')}.webp`);

export default function EkPdfAnlatim({ m, geri }: { m: EkModul; geri: string }) {
  const { ozet } = m;
  useV15Baslik({ baslik: ozet.ad, alt: `${ozet.tur} · Kurul ${ozet.kurul}`, geri });
  const [veri, setVeri] = useState<Anlatim | null | undefined>(undefined);
  useEffect(() => {
    const f = DOSYA[`../../../data/ek_moduller/${ozet.id}/anlatim.json`];
    if (!f) { setVeri(null); return; }
    f().then((x) => setVeri((x as { default: Anlatim }).default), () => setVeri(null));
  }, [ozet.id]);
  if (veri === undefined) return <div className="ekm"><span className="v15-skel ekm-skel" aria-hidden /></div>;
  if (!veri || !veri.tam) return <div className="ekm"><p className="ekm-bos v15-card">Sesli anlatım hazırlanıyor.</p></div>;
  return <Oynatici m={m} v={veri} />;
}

/** Cümlenin kelimelerini sesle ilerletir (kendi rAF döngüsü; üst bileşeni her karede çizdirmez). */
const KelimeIzi: React.FC<{ c: Duz; au: React.RefObject<HTMLAudioElement | null> }> = ({ c, au }) => {
  const kelimeler = useMemo(() => c.m.split(/\s+/), [c.m]);
  const sinir = useMemo(() => {
    const top = kelimeler.reduce((s, w) => s + w.length + 1, 0);
    let acc = 0;
    return kelimeler.map((w) => { const b = acc / top; acc += w.length + 1; return b; });
  }, [kelimeler]);
  const hesap = useCallback(() => {
    const t = au.current?.currentTime ?? 0;
    if (t >= c.t1) return kelimeler.length;
    const p = (t - c.t0) / Math.max(0.3, c.t1 - c.t0);
    let k = -1;
    for (let j = 0; j < sinir.length; j++) if (p >= sinir[j]) k = j;
    return k;
  }, [au, c, kelimeler, sinir]);
  const [kNo, setKNo] = useState(hesap);
  useEffect(() => {
    let raf = 0;
    const d = () => { setKNo(hesap()); raf = requestAnimationFrame(d); };
    raf = requestAnimationFrame(d);
    return () => cancelAnimationFrame(raf);
  }, [hesap]);
  return <>{kelimeler.map((w, k) => <span key={k} className={k < kNo ? 'ok' : k === kNo ? 'su' : 'ileri'}>{w} </span>)}</>;
};

/** Metin paneli: bütün anlatım, bölüm başlıklarıyla; etkin cümle KelimeIzi, öncekiler okunmuş. Yalnız i değişince çizilir. */
const MetinPanel = memo(function MetinPanel({ v, duz, i, au, git, panelRef }: {
  v: Anlatim; duz: Duz[]; i: number; au: React.RefObject<HTMLAudioElement | null>; git: (sn: number) => void; panelRef: React.RefObject<HTMLDivElement | null>;
}) {
  // bölüm → parça → cümle sırası (duz dizinleri)
  const yapi = useMemo(() => {
    const out: { bi: number; parcalar: { pi: number; sayfa: number; idx: number[] }[] }[] = [];
    duz.forEach((d, k) => {
      let b = out[out.length - 1];
      if (!b || b.bi !== d.bi) { b = { bi: d.bi, parcalar: [] }; out.push(b); }
      let p = b.parcalar[b.parcalar.length - 1];
      if (!p || p.pi !== d.pi) { p = { pi: d.pi, sayfa: d.sayfa, idx: [] }; b.parcalar.push(p); }
      p.idx.push(k);
    });
    return out;
  }, [duz]);
  const aktifBi = duz[i].bi;
  return (
    <div className="ekpa-metin" ref={panelRef} tabIndex={0} aria-label="Anlatım metni">
      {yapi.map((b) => (
        <section key={b.bi} className={`ekpa-m-bolum${b.bi < aktifBi ? ' gecti' : ''}`}>
          <h2><button type="button" onClick={() => git(v.bolumler[b.bi].bas || 0)}><span>{b.bi + 1}</span>{v.bolumler[b.bi].baslik}</button></h2>
          {b.parcalar.map((p) => {
            const aktifP = p.idx.includes(i);
            return (
              <p key={p.pi} className={aktifP ? 'aktif' : ''}>
                <button type="button" className="ekpa-m-sayfa" onClick={() => git(duz[p.idx[0]].t0)} aria-label={`Sayfa ${p.sayfa}, buradan dinle`}>s.{p.sayfa}</button>
                {p.idx.map((k) => (
                  <span key={k} data-i={k} className={`ekpa-m-c${k === i ? ' su' : k < i ? ' ok' : ''}`} onClick={() => git(duz[k].t0)}>
                    {k === i ? <KelimeIzi c={duz[k]} au={au} /> : `${duz[k].m} `}
                  </span>
                ))}
              </p>
            );
          })}
        </section>
      ))}
    </div>
  );
});

const Oynatici: React.FC<{ m: EkModul; v: Anlatim }> = ({ m, v }) => {
  const id = m.ozet.id;
  const duz = useMemo<Duz[]>(() => v.bolumler.flatMap((b, bi) => b.parcalar.flatMap((p, pi) => p.cumleler.filter((c) => c.z).map((c) => ({
    m: c.m, t0: (b.bas || 0) + c.z![0], t1: (b.bas || 0) + c.z![1], bi, pi, sayfa: p.sayfa, satirlar: p.satirlar,
  })))), [v]);
  const sure = v.tam!.sure;
  // Bölüm klipleri (H769): 40 dk'lık tek tam.mp3 telefonda açılmadı; ek modüllerin çalışan yolu gibi küçük klipler.
  // Genel zaman t = bölüm başlangıcı (bas) + klip içi saniye.
  const taban = `${(getCustomApiUrl() || '').replace(/\/$/, '')}/api/ek-modul/ses/${id}`;
  const klipAdres = useCallback((bi: number) => `${taban}/${v.bolumler[bi].id}.mp3?v=${v.bolumler[bi].v}`, [taban, v]);
  const basOf = useCallback((bi: number) => v.bolumler[bi].bas || 0, [v]);
  const bolumuBul = useCallback((sn: number) => {
    let r = 0;
    for (let k = 0; k < v.bolumler.length; k++) if ((v.bolumler[k].bas || 0) <= sn + 0.01) r = k;
    return r;
  }, [v]);
  const au = useRef<HTMLAudioElement>(null);
  const kap = useRef<HTMLDivElement>(null);
  const metinRef = useRef<HTMLDivElement>(null);
  const sahne = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(() => Number(yerel.al(`ekpa:${id}:t`)) || 0);
  const [calar, setCalar] = useState(false);
  const [hiz, setHiz] = useState(() => Number(yerel.al('ekpa:hiz')) || 1);
  // PDF büyütme kademesi: telefonda varsayılan 2× (1× sayfada yazı ~5 px kalıyordu)
  const [olcekSeviye, setOlcekSeviye] = useState(() => Number(yerel.al('ekpa:olcek')) || (darMi() ? 2 : 1));
  const [kaydir, setKaydir] = useState({ x: 0, y: 0 }); // elle sürükleme (sayfa kesri); işaretli blok değişince sıfırlanır
  const [gorunum, setGorunum] = useState<Gorunum>(() => (yerel.al('ekpa:gorunum') as Gorunum) || 'ikisi');
  const [yon, setYon] = useState<Yon>(() => (yerel.al('ekpa:yon') as Yon) || (darMi() ? 'ust-alt' : 'yan-yana'));
  const [ters, setTers] = useState(() => yerel.al('ekpa:ters') === '1');
  const [altyazi, setAltyazi] = useState(() => yerel.al('ekpa:altyazi') !== '0');
  const [tam, setTam] = useState(false);
  const [hata, setHata] = useState(false);
  const [takipDurdu, setTakipDurdu] = useState(false);

  useEffect(() => { yerel.yaz('ekpa:gorunum', gorunum); }, [gorunum]);
  useEffect(() => { yerel.yaz('ekpa:yon', yon); }, [yon]);
  useEffect(() => { yerel.yaz('ekpa:ters', ters ? '1' : '0'); }, [ters]);
  useEffect(() => { yerel.yaz('ekpa:altyazi', altyazi ? '1' : '0'); }, [altyazi]);
  useEffect(() => { yerel.yaz('ekpa:olcek', String(olcekSeviye)); }, [olcekSeviye]);
  useEffect(() => { if (au.current) au.current.playbackRate = hiz; yerel.yaz('ekpa:hiz', String(hiz)); }, [hiz]);

  // o anki cümle: t'den küçük-eşit son başlangıç; cümle arasındaki sessizlikte önceki cümle kalır
  const i = useMemo(() => {
    let lo = 0, hi = duz.length - 1, r = 0;
    while (lo <= hi) { const md = (lo + hi) >> 1; if (duz[md].t0 <= t + 0.05) { r = md; lo = md + 1; } else hi = md - 1; }
    return r;
  }, [t, duz]);
  const c = duz[i];
  const bol = v.bolumler[c.bi];

  // Ses yükleme: ses YALNIZ oynat'a basınca istenir (H768: önceden istenince medya çerezi gelmeden kapı 500 dönüyordu).
  // Element bir anda tek bölüm klibi taşır (aktif); bölüm bitince aynı elementte sonrakine geçer (kilit ekranında da sürer).
  // Hata olursa iki kez yeniden yüklenir (load + kaldığı saniye); mesaj yalnız bunlar da başarısızsa çıkar.
  const konum = useRef(t);      // istenen genel konum
  const aktif = useRef(-1);     // elementteki bölüm klibi (-1: henüz yok)
  const bekleyen = useRef<number | null>(null); // klip yüklenince gidilecek klip içi saniye
  const istek = useRef(false);  // kullanıcı oynatmak istiyor
  const deneme = useRef(0);
  const hizRef = useRef(hiz);
  hizRef.current = hiz;
  const yukle = useCallback((bi: number, ic: number, oynat: boolean) => {
    const a = au.current!;
    if (aktif.current !== bi || !a.src) {
      aktif.current = bi;
      bekleyen.current = ic;
      a.src = klipAdres(bi);
      a.load();
    } else if (a.readyState > 0) a.currentTime = ic;
    else bekleyen.current = ic;
    if (oynat) a.play().catch((e: DOMException) => { if (e?.name === 'NotAllowedError') setHata(true); });
  }, [klipAdres]);
  useEffect(() => {
    const a = au.current!;
    let tik = 0;
    const oku = () => {
      if (a.readyState > 0 && aktif.current >= 0 && bekleyen.current == null) {
        konum.current = basOf(aktif.current) + a.currentTime;
        setT(konum.current);
      }
    };
    const oyna = () => { setCalar(true); window.clearInterval(tik); tik = window.setInterval(oku, 250); };
    const dur = () => { setCalar(false); window.clearInterval(tik); oku(); };
    const bitti = () => {
      const n = aktif.current + 1;
      if (n < v.bolumler.length) { konum.current = basOf(n); yukle(n, 0, true); }
      else { setCalar(false); window.clearInterval(tik); istek.current = false; }
    };
    const caliyor = () => { deneme.current = 0; setHata(false); };
    const meta = () => {
      a.playbackRate = hizRef.current;
      const b = bekleyen.current;
      bekleyen.current = null;
      if (b != null && b > 0.3) a.currentTime = Math.min(b, Math.max(0, a.duration - 0.3));
    };
    const hataF = () => {
      if (!istek.current) return;
      if (deneme.current < 2) {
        deneme.current += 1;
        const bi = aktif.current, ic = konum.current - basOf(bi);
        window.setTimeout(() => { bekleyen.current = ic; a.load(); a.play().catch(() => undefined); }, 1200 * deneme.current);
      } else { setHata(true); istek.current = false; }
    };
    a.addEventListener('play', oyna); a.addEventListener('pause', dur); a.addEventListener('ended', bitti); a.addEventListener('playing', caliyor);
    a.addEventListener('seeked', oku); a.addEventListener('error', hataF); a.addEventListener('loadedmetadata', meta);
    return () => {
      window.clearInterval(tik);
      a.removeEventListener('play', oyna); a.removeEventListener('pause', dur); a.removeEventListener('ended', bitti); a.removeEventListener('playing', caliyor);
      a.removeEventListener('seeked', oku); a.removeEventListener('error', hataF); a.removeEventListener('loadedmetadata', meta);
    };
  }, [basOf, yukle, v]);
  const sonKayit = useRef(0);
  useEffect(() => { if (Math.abs(t - sonKayit.current) > 5) { sonKayit.current = t; yerel.yaz(`ekpa:${id}:t`, String(Math.floor(t))); } }, [t, id]);

  const git = useCallback((sn: number) => {
    const a = au.current!;
    const h = Math.min(Math.max(0, sn), sure - 0.2);
    konum.current = h;
    setT(h);
    setTakipDurdu(false);
    if (aktif.current >= 0) { const bi = bolumuBul(h); yukle(bi, h - basOf(bi), !a.paused); }
  }, [sure, bolumuBul, basOf, yukle]);
  const oynatDur = useCallback(() => {
    const a = au.current!;
    if (!a.paused) { istek.current = false; a.pause(); return; }
    istek.current = true;
    deneme.current = 0;
    setHata(false);
    const bi = bolumuBul(konum.current);
    if (a.error) aktif.current = -1; // hata durumundaki element baştan yüklenir
    yukle(bi, konum.current - basOf(bi), true);
  }, [bolumuBul, basOf, yukle]);
  const cumleGit = useCallback((d: number) => { const n = Math.min(Math.max(0, i + d), duz.length - 1); git(duz[n].t0); }, [i, duz, git]);
  const bolumGit = useCallback((d: number) => {
    if (d < 0 && t - (bol.bas || 0) > 3) { git(bol.bas || 0); return; }
    const n = Math.min(Math.max(0, c.bi + d), v.bolumler.length - 1);
    git(v.bolumler[n].bas || 0);
  }, [c.bi, v, git, t, bol]);

  // Media Session: kilit ekranı / kulaklık düğmeleri, bölüm adı başlık olarak
  useEffect(() => {
    try {
      if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({
        title: bol.baslik, artist: m.ozet.ad, album: 'MeDSor · Ek modül', artwork: [{ src: gorselUrl(id, m.ozet.kapak), sizes: '800x496', type: 'image/webp' }],
      });
    } catch { /* eski tarayıcı */ }
  }, [bol.baslik, id, m.ozet]);
  useEffect(() => {
    const ms = navigator.mediaSession;
    if (!ms) return;
    const a = au.current!;
    const h: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => oynatDur()], ['pause', () => a.pause()],
      ['seekbackward', () => git(konum.current - 10)], ['seekforward', () => git(konum.current + 10)],
      ['previoustrack', () => bolumGit(-1)], ['nexttrack', () => bolumGit(1)],
      ['seekto', (d) => { if (d.seekTime != null) git(d.seekTime); }],
    ];
    for (const [k, f] of h) { try { ms.setActionHandler(k, f); } catch { /* desteklenmiyor */ } }
    return () => { for (const [k] of h) { try { ms.setActionHandler(k, null); } catch { /* */ } } };
  }, [git, bolumGit, oynatDur]);
  useEffect(() => {
    try { navigator.mediaSession?.setPositionState?.({ duration: sure, playbackRate: hiz, position: Math.min(t, sure) }); } catch { /* */ }
  }, [Math.floor(t / 5), hiz, sure]); // eslint-disable-line react-hooks/exhaustive-deps

  // klavye: boşluk oynat, ←/→ 5 sn, ↑/↓ cümle
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el?.closest('input,textarea,select,[contenteditable]')) return;
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); oynatDur(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); git(t - 5); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); git(t + 5); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); cumleGit(-1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); cumleGit(1); }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [oynatDur, git, cumleGit, t]);

  // tam ekran
  useEffect(() => {
    const f = () => setTam(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  const tamDegis = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    else kap.current?.requestFullscreen?.().catch(() => setTam((x) => !x));
  };

  // metin takibi: etkin cümle panelin ortasında; elle kaydırma/dokunma takibi 5 sn durdurur
  const sonEl = useRef(0);
  const otoKaydir = useRef(false);
  useEffect(() => {
    const el = metinRef.current;
    if (!el) return;
    const dokun = () => { if (otoKaydir.current) return; sonEl.current = Date.now(); setTakipDurdu(true); };
    el.addEventListener('wheel', dokun, { passive: true });
    el.addEventListener('touchmove', dokun, { passive: true });
    return () => { el.removeEventListener('wheel', dokun); el.removeEventListener('touchmove', dokun); };
  }, [gorunum]);
  useEffect(() => {
    if (!takipDurdu) return;
    const z = window.setInterval(() => { if (Date.now() - sonEl.current > TAKIP_ARA && calar) setTakipDurdu(false); }, 1000);
    return () => window.clearInterval(z);
  }, [takipDurdu, calar]);
  // panel boyutu değişince (pencere, yön, tam ekran) etkin cümleyi yeniden ortala
  const [panelBoy, setPanelBoy] = useState(0);
  useEffect(() => {
    const el = metinRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setPanelBoy(el.clientHeight * 10000 + el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [gorunum]);
  useEffect(() => {
    if (takipDurdu || gorunum === 'pdf') return;
    const p = metinRef.current;
    const el = p?.querySelector<HTMLElement>(`[data-i="${i}"]`);
    if (!p || !el) return;
    // offsetTop panele göre değil (panel konumlu değil, satır içi öğe) → ekran koordinatından hesapla
    const hedef = p.scrollTop + el.getBoundingClientRect().top - p.getBoundingClientRect().top - p.clientHeight * 0.38;
    otoKaydir.current = true;
    // uzak atlamada (sarma, bölüm geçişi) anında; yakın cümlede yumuşak (uzun yumuşak kaydırma yarıda kesilip geride kalıyordu)
    const uzak = Math.abs(hedef - p.scrollTop) > p.clientHeight * 1.5;
    p.scrollTo({ top: Math.max(0, hedef), behavior: uzak ? 'auto' : 'smooth' });
    const z = window.setTimeout(() => { otoKaydir.current = false; }, 700);
    return () => window.clearTimeout(z);
  }, [i, takipDurdu, gorunum, yon, panelBoy]);

  // sonraki sayfa görselini önceden yükle
  useEffect(() => { const n = duz.find((d) => d.sayfa > c.sayfa); if (n) { const im = new Image(); im.src = sayfaUrl(id, n.sayfa); } }, [c.sayfa, duz, id]);

  // sahne oranı (yan yana / üst-alt / tam ekran farklı) → görünen sayfa kesri
  const [sahneOran, setSahneOran] = useState(0.62);
  useEffect(() => {
    const el = sahne.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => { if (el.clientWidth) setSahneOran(el.clientHeight / el.clientWidth); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [gorunum]);
  const kutu = useMemo(() => {
    const s = c.satirlar;
    if (!s.length) return null;
    return { x0: Math.min(...s.map((r) => r[0])), y0: Math.min(...s.map((r) => r[1])), x1: Math.max(...s.map((r) => r[2])), y1: Math.max(...s.map((r) => r[3])) };
  }, [c]);
  // kamera: dikeyde işaretli bloğu izler. Büyütmede blok sahneye sığıyorsa ortalanır, sığmıyorsa bloğun sol başı gösterilir
  // (satır başı okunur); kullanıcı sürükleyerek yana/aşağı bakabilir, yeni blokta kamera yeniden kendisi izler.
  useEffect(() => { setKaydir({ x: 0, y: 0 }); }, [c.bi, c.pi]);
  const kamera = useMemo(() => {
    if (!kutu) return { transform: 'translate(0,0) scale(1)' };
    const olcek = olcekSeviye;
    const gx = 1 / olcek;
    const bw = kutu.x1 - kutu.x0;
    const ox = bw + 0.04 <= gx ? (kutu.x0 + kutu.x1) / 2 - gx / 2 : kutu.x0 - 0.02;
    const tx = Math.min(Math.max(ox + kaydir.x, 0), Math.max(0, 1 - gx));
    const pencere = Math.min(1, sahneOran / v.oran / olcek);
    const bh = kutu.y1 - kutu.y0;
    const ust = bh < pencere * 0.6 ? kutu.y0 - pencere * 0.3 : kutu.y0 - pencere * 0.06;
    const ty = Math.min(Math.max(ust + kaydir.y, 0), Math.max(0, 1 - pencere));
    return { transform: `translate(${-tx * 100 * olcek}%, ${-ty * 100 * olcek}%) scale(${olcek})` };
  }, [olcekSeviye, kutu, v.oran, sahneOran, kaydir]);
  // sahnede sürükleme = kaydırma; kıpırdamadan dokunma = oynat/duraklat
  const surukle = useRef<{ x: number; y: number; kx: number; ky: number; oynadi: boolean } | null>(null);
  const sahneBas = (e: React.PointerEvent) => { surukle.current = { x: e.clientX, y: e.clientY, kx: kaydir.x, ky: kaydir.y, oynadi: false }; };
  const sahneKay = (e: React.PointerEvent) => {
    const s0 = surukle.current, el = sahne.current;
    if (!s0 || !el) return;
    const dx = e.clientX - s0.x, dy = e.clientY - s0.y;
    if (!s0.oynadi && Math.hypot(dx, dy) < 8) return;
    s0.oynadi = true;
    const w = el.clientWidth * olcekSeviye; // sayfanın ekrandaki genişliği (px)
    setKaydir({ x: s0.kx - dx / w, y: s0.ky - dy / (w * v.oran) });
  };
  const sahneBirak = () => { const s0 = surukle.current; surukle.current = null; if (s0 && !s0.oynadi) oynatDur(); };

  const pdfPanel = (
    <div className="ekpa-pdf">
      <div className="ekpa-pdf-bar">
        <span>Sayfa <b>{c.sayfa}</b>/{v.sayfaSayisi}</span>
        <button type="button" className={`ekpa-olcek${olcekSeviye > 1 ? ' acik' : ''}`} onClick={() => setOlcekSeviye((x) => OLCEKLER[(OLCEKLER.indexOf(x) + 1) % OLCEKLER.length] ?? 1)} title="PDF'i büyüt">
          <ZoomIn aria-hidden /><span>{String(olcekSeviye).replace('.', ',')}×</span>
        </button>
        {gorunum === 'pdf' && (
          <button type="button" className={altyazi ? 'acik' : ''} onClick={() => setAltyazi((x) => !x)} aria-pressed={altyazi} title="Alt yazı"><Captions aria-hidden /></button>
        )}
      </div>
      <div className="ekpa-sahne" ref={sahne} onPointerDown={sahneBas} onPointerMove={sahneKay} onPointerUp={sahneBirak} onPointerCancel={() => { surukle.current = null; }}
        role="button" tabIndex={-1} aria-label={calar ? 'Duraklat' : 'Oynat'}>
        <div className="ekpa-kamera" style={kamera}>
          <div className="ekpa-sayfa-kap" style={{ aspectRatio: `1 / ${v.oran}` }}>
            <img key={c.sayfa} src={sayfaUrl(id, c.sayfa)} alt={`PDF sayfa ${c.sayfa}`} draggable={false} />
            {kutu && (
              <div className="ekpa-blok" style={{ left: `${kutu.x0 * 100 - 1}%`, top: `${kutu.y0 * 100 - 0.4}%`, width: `${(kutu.x1 - kutu.x0) * 100 + 2}%`, height: `${(kutu.y1 - kutu.y0) * 100 + 0.8}%` }} />
            )}
            {c.satirlar.map((r, k) => (
              <span key={`${c.bi}-${c.pi}-${k}`} className="ekpa-satir" style={{ left: `${r[0] * 100}%`, top: `${r[1] * 100}%`, width: `${(r[2] - r[0]) * 100}%`, height: `${(r[3] - r[1]) * 100}%`, animationDelay: `${k * 60}ms` }} />
            ))}
          </div>
        </div>
        {!calar && <span className="ekpa-buyuk-oynat" aria-hidden><Play /></span>}
        {gorunum === 'pdf' && altyazi && (
          <p className="ekpa-altyazi" aria-live="off"><KelimeIzi c={c} au={au} /></p>
        )}
      </div>
    </div>
  );
  const metinPanel = <MetinPanel v={v} duz={duz} i={i} au={au} git={git} panelRef={metinRef} />;

  return (
    <div className={`ekpa ekpa-g-${gorunum} ekpa-${yon}${ters ? ' ekpa-ters' : ''}${tam ? ' ekpa-tam' : ''}`} ref={kap}>
      <audio ref={au} preload="none" />
      <div className="ekpa-ust">
        <div className="ekpa-gorunum" role="radiogroup" aria-label="Görünüm">
          {GORUNUMLER.map((g) => (
            <button key={g.id} type="button" role="radio" aria-checked={gorunum === g.id} className={gorunum === g.id ? 'acik' : ''} onClick={() => setGorunum(g.id)}>
              {g.ikon}<span>{g.ad}</span>
            </button>
          ))}
        </div>
        {gorunum === 'ikisi' && (
          <div className="ekpa-yon">
            <button type="button" onClick={() => setYon((y) => (y === 'yan-yana' ? 'ust-alt' : 'yan-yana'))} title={yon === 'yan-yana' ? 'Üst-alt yap' : 'Yan yana yap'}>
              {yon === 'yan-yana' ? <Rows2 aria-hidden /> : <Columns2 aria-hidden />}
            </button>
            <button type="button" onClick={() => setTers((x) => !x)} title="Panellerin yerini değiştir">
              {yon === 'yan-yana' ? <ArrowLeftRight aria-hidden /> : <ArrowUpDown aria-hidden />}
            </button>
          </div>
        )}
        <span className="ekpa-bolum"><b>{c.bi + 1}/{v.bolumler.length}</b> {bol.baslik}</span>
      </div>

      <div className="ekpa-govde">
        {gorunum !== 'metin' && pdfPanel}
        {gorunum !== 'pdf' && metinPanel}
        {takipDurdu && gorunum !== 'pdf' && (
          <button type="button" className="ekpa-canli" onClick={() => setTakipDurdu(false)}><Crosshair aria-hidden /> Canlı konuma dön</button>
        )}
      </div>
      {hata && <p className="ekpa-hata">Ses açılamadı. Bağlantını kontrol edip yeniden oynat.</p>}

      <div className="ekpa-cubuk">
        <div className="ekpa-zaman-cubuk">
          <input type="range" min={0} max={sure} step={0.5} value={Math.min(t, sure)} onChange={(e) => git(Number(e.target.value))} aria-label="Konum"
            style={{ ['--ekpa-dolu' as string]: `${(t / sure) * 100}%` }} />
          <div className="ekpa-isaretler" aria-hidden>
            {v.bolumler.map((b) => <i key={b.id} style={{ left: `${((b.bas || 0) / sure) * 100}%` }} />)}
          </div>
        </div>
        <div className="ekpa-dugmeler">
          <span className="ekpa-sure">{sa(t)} / {sa(sure)}</span>
          <button type="button" onClick={() => bolumGit(-1)} aria-label="Önceki bölüm"><ChevronLeft /></button>
          <button type="button" onClick={() => git(t - 10)} aria-label="10 saniye geri"><RotateCcw /></button>
          <button type="button" className="ekpa-ana" onClick={oynatDur} aria-label={calar ? 'Duraklat' : 'Oynat'}>{calar ? <Pause /> : <Play />}</button>
          <button type="button" onClick={() => git(t + 10)} aria-label="10 saniye ileri"><RotateCw /></button>
          <button type="button" onClick={() => bolumGit(1)} aria-label="Sonraki bölüm"><ChevronRight /></button>
          <span className="ekpa-sag">
            <select value={hiz} onChange={(e) => setHiz(Number(e.target.value))} aria-label="Hız">
              {HIZLAR.map((h) => <option key={h} value={h}>{h}×</option>)}
            </select>
            {m.ozet.pdf[0] && (
              <a className="ekpa-indir" href={gorselUrl(id, m.ozet.pdf[0].dosya)} download target="_blank" rel="noreferrer" title={m.ozet.pdf[0].ad}><FileDown aria-hidden /></a>
            )}
            <button type="button" onClick={tamDegis} aria-label={tam ? 'Tam ekrandan çık' : 'Tam ekran'}>{tam ? <Minimize2 /> : <Maximize2 />}</button>
          </span>
        </div>
      </div>
    </div>
  );
};
