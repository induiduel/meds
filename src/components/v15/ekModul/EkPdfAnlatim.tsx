import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileDown, ListOrdered, Maximize2, Minimize2, Pause, Play, RotateCcw, RotateCw, ZoomIn } from 'lucide-react';
import { useV15Baslik } from '../baslik';
import { getCustomApiUrl } from '../../../services/api';
import { gorselUrl, type EkModul } from './ekVeri';
import '../../../styles/v15/ekpdfanlatim.css';

/**
 * Ek modül tipi `pdf-anlatim`: hazır bir PDF'i EMA sesiyle video gibi anlatır (scripts/uretim/ek_modul/pdf_anlatim.py).
 * Tek <audio> (tam.mp3) → ekran kilitliyken / sekme arkadayken kesintisiz çalar; Media Session ile kilit ekranı denetimi.
 * Metin takibi: o an okunan cümlenin çapası PDF sayfasında işaretlenir (satır kutuları), kamera o bloğa yaklaşır,
 * alt yazıda kelimeler sesle birlikte ilerler (kelime zamanı cümle içinde harf oranıyla kestirilir).
 */
interface Cumle { m: string; z: [number, number] | null }
interface Parca { sayfa: number; satirlar: [number, number, number, number][]; cumleler: Cumle[] }
interface Bolum { id: string; baslik: string; bas?: number; ses?: { sure: number }; parcalar: Parca[] }
interface Anlatim { sayfaSayisi: number; oran: number; tam?: { sure: number; v: string }; bolumler: Bolum[] }
interface Duz { m: string; t0: number; t1: number; bi: number; pi: number; sayfa: number; satirlar: Parca['satirlar'] }

const DOSYA = import.meta.glob('../../../data/ek_moduller/*/anlatim.json');
const HIZLAR = [0.8, 1, 1.15, 1.3, 1.5, 1.75, 2];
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

const Oynatici: React.FC<{ m: EkModul; v: Anlatim }> = ({ m, v }) => {
  const id = m.ozet.id;
  const duz = useMemo<Duz[]>(() => v.bolumler.flatMap((b, bi) => b.parcalar.flatMap((p, pi) => p.cumleler.filter((c) => c.z).map((c) => ({
    m: c.m, t0: (b.bas || 0) + c.z![0], t1: (b.bas || 0) + c.z![1], bi, pi, sayfa: p.sayfa, satirlar: p.satirlar,
  })))), [v]);
  const sure = v.tam!.sure;
  const src = `${(getCustomApiUrl() || '').replace(/\/$/, '')}/api/ek-modul/ses/${id}/tam.mp3?v=${v.tam!.v}`;
  const au = useRef<HTMLAudioElement>(null);
  const kap = useRef<HTMLDivElement>(null);
  const dokum = useRef<HTMLOListElement>(null);
  const [t, setT] = useState(() => Number(yerel.al(`ekpa:${id}:t`)) || 0);
  const [calar, setCalar] = useState(false);
  const [hiz, setHiz] = useState(() => Number(yerel.al('ekpa:hiz')) || 1);
  const [yakin, setYakin] = useState(() => yerel.al('ekpa:yakin') === '1');
  const [liste, setListe] = useState(false);
  const [tam, setTam] = useState(false);
  const [hata, setHata] = useState(false);

  // o anki cümle: t'den küçük-eşit son başlangıç (ikili arama); cümle arasındaki sessizlikte önceki cümle kalır
  const i = useMemo(() => {
    let lo = 0, hi = duz.length - 1, r = 0;
    while (lo <= hi) { const md = (lo + hi) >> 1; if (duz[md].t0 <= t + 0.05) { r = md; lo = md + 1; } else hi = md - 1; }
    return r;
  }, [t, duz]);
  const c = duz[i];
  const bol = v.bolumler[c.bi];

  // süre akışı: çalarken rAF ile akıcı (kelime takibi), duraklıyken olaylarla
  useEffect(() => {
    const a = au.current!;
    a.playbackRate = hiz;
    let raf = 0;
    const dongu = () => { setT(a.currentTime); raf = requestAnimationFrame(dongu); };
    const oyna = () => { setCalar(true); cancelAnimationFrame(raf); raf = requestAnimationFrame(dongu); };
    const dur = () => { setCalar(false); cancelAnimationFrame(raf); setT(a.currentTime); };
    const zaman = () => { if (a.paused) setT(a.currentTime); };
    const hataF = () => setHata(true);
    a.addEventListener('play', oyna); a.addEventListener('pause', dur); a.addEventListener('ended', dur);
    a.addEventListener('timeupdate', zaman); a.addEventListener('seeked', zaman); a.addEventListener('error', hataF);
    return () => {
      cancelAnimationFrame(raf);
      a.removeEventListener('play', oyna); a.removeEventListener('pause', dur); a.removeEventListener('ended', dur);
      a.removeEventListener('timeupdate', zaman); a.removeEventListener('seeked', zaman); a.removeEventListener('error', hataF);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (au.current) au.current.playbackRate = hiz; yerel.yaz('ekpa:hiz', String(hiz)); }, [hiz]);
  useEffect(() => { yerel.yaz('ekpa:yakin', yakin ? '1' : '0'); }, [yakin]);
  // kaldığı yer: ilk yüklemede konum, sonra 5 sn'de bir kayıt
  useEffect(() => {
    const a = au.current!;
    const ilk = () => { if (t > 1 && t < sure - 2) a.currentTime = t; };
    a.addEventListener('loadedmetadata', ilk, { once: true });
    return () => a.removeEventListener('loadedmetadata', ilk);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const sonKayit = useRef(0);
  useEffect(() => { if (Math.abs(t - sonKayit.current) > 5) { sonKayit.current = t; yerel.yaz(`ekpa:${id}:t`, String(Math.floor(t))); } }, [t, id]);

  const git = useCallback((sn: number) => { const a = au.current!; a.currentTime = Math.min(Math.max(0, sn), sure - 0.2); setT(a.currentTime); }, [sure]);
  const oynatDur = useCallback(() => { const a = au.current!; if (a.paused) { setHata(false); a.play().catch(() => setHata(true)); } else a.pause(); }, []);
  const cumleGit = useCallback((d: number) => { const n = Math.min(Math.max(0, i + d), duz.length - 1); git(duz[n].t0); }, [i, duz, git]);
  const bolumGit = useCallback((d: number) => {
    const n = Math.min(Math.max(0, c.bi + d), v.bolumler.length - 1);
    git(d < 0 && t - (bol.bas || 0) > 3 ? bol.bas || 0 : v.bolumler[n].bas || 0);
  }, [c.bi, v, git, t, bol]);

  // Media Session: kilit ekranı / kulaklık düğmeleri, bölüm adı başlık olarak
  useEffect(() => {
    const ms = navigator.mediaSession;
    if (!ms) return;
    try {
      ms.metadata = new MediaMetadata({ title: bol.baslik, artist: m.ozet.ad, album: 'MeDSor · Ek modül', artwork: [{ src: gorselUrl(id, m.ozet.kapak), sizes: '800x496', type: 'image/webp' }] });
    } catch { /* eski tarayıcı */ }
  }, [bol.baslik, id, m.ozet]);
  useEffect(() => {
    const ms = navigator.mediaSession;
    if (!ms) return;
    const a = au.current!;
    const h: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => void a.play()], ['pause', () => a.pause()],
      ['seekbackward', () => git(a.currentTime - 10)], ['seekforward', () => git(a.currentTime + 10)],
      ['previoustrack', () => bolumGit(-1)], ['nexttrack', () => bolumGit(1)],
      ['seekto', (d) => { if (d.seekTime != null) git(d.seekTime); }],
    ];
    for (const [k, f] of h) { try { ms.setActionHandler(k, f); } catch { /* desteklenmiyor */ } }
    return () => { for (const [k] of h) { try { ms.setActionHandler(k, null); } catch { /* */ } } };
  }, [git, bolumGit]);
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

  // döküm listesinde o anki cümleyi görünür tut
  useEffect(() => {
    if (!liste) return;
    dokum.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [i, liste]);

  // sonraki sayfa görselini önceden yükle
  useEffect(() => { const n = duz.find((d) => d.sayfa > c.sayfa); if (n) { const im = new Image(); im.src = sayfaUrl(id, n.sayfa); } }, [c.sayfa, duz, id]);

  // kamera: işaretli bloğa yaklaş (sayfa genişliği × 1.55), dikeyde bloğu ortala
  const kutu = useMemo(() => {
    const s = c.satirlar;
    if (!s.length) return null;
    return { x0: Math.min(...s.map((r) => r[0])), y0: Math.min(...s.map((r) => r[1])), x1: Math.max(...s.map((r) => r[2])), y1: Math.max(...s.map((r) => r[3])) };
  }, [c]);
  // sahnenin en/boy oranı (telefon/PC/tam ekran farklı): görünen sayfa kesrini hesaplamak için ölçülür
  const sahne = useRef<HTMLDivElement>(null);
  const [sahneOran, setSahneOran] = useState(0.62);
  useEffect(() => {
    const el = sahne.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => { if (el.clientWidth) setSahneOran(el.clientHeight / el.clientWidth); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // kamera: sayfa tam genişlikte, dikeyde işaretli bloğu izler (blok üstte üçte birlik yere gelir). Yakınlaştırma açıkken
  // satırları kesmeden en çok 1.35 kat büyütür (bloğun eni sahneye sığar).
  const kamera = useMemo(() => {
    if (!kutu) return { transform: 'translate(0,0) scale(1)' };
    const olcek = yakin ? Math.max(1, Math.min(1.35, 0.96 / Math.max(0.2, kutu.x1 - kutu.x0 + 0.04))) : 1;
    const gx = 1 / olcek;
    const tx = Math.min(Math.max((kutu.x0 + kutu.x1) / 2 - gx / 2, 0), 1 - gx);
    const pencere = Math.min(1, sahneOran / v.oran / olcek); // sayfa yüksekliğinin görünen kesri
    const bh = kutu.y1 - kutu.y0;
    const ust = bh < pencere * 0.6 ? kutu.y0 - pencere * 0.3 : kutu.y0 - pencere * 0.06;
    const ty = Math.min(Math.max(ust, 0), 1 - pencere);
    return { transform: `translate(${-tx * 100 * olcek}%, ${-ty * 100 * olcek}%) scale(${olcek})` };
  }, [yakin, kutu, v.oran, sahneOran]);

  // kelime takibi: cümle süresini harf sayısıyla paylaştır
  const kelimeler = useMemo(() => c.m.split(/\s+/), [c.m]);
  const sinirlar = useMemo(() => {
    const top = kelimeler.reduce((s, w) => s + w.length + 1, 0);
    let acc = 0;
    return kelimeler.map((w) => { const b = acc / top; acc += w.length + 1; return b; });
  }, [kelimeler]);
  const ilerleme = Math.min(Math.max((t - c.t0) / Math.max(0.3, c.t1 - c.t0), 0), 1);
  let kNo = -1;
  for (let k = 0; k < sinirlar.length; k++) if (ilerleme >= sinirlar[k]) kNo = k;
  if (t > c.t1) kNo = kelimeler.length; // cümle bitti: hepsi okundu

  return (
    <div className={`ekpa${tam ? ' ekpa-tam' : ''}`} ref={kap}>
      <audio ref={au} src={src} preload="metadata" />
      <div className="ekpa-ust">
        <span className="ekpa-bolum"><b>{c.bi + 1}/{v.bolumler.length}</b> {bol.baslik}</span>
        <span className="ekpa-sayfa">Sayfa {c.sayfa}/{v.sayfaSayisi}</span>
      </div>
      <div className="ekpa-sahne" ref={sahne} onClick={oynatDur} role="button" tabIndex={-1} aria-label={calar ? 'Duraklat' : 'Oynat'}>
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
        {!calar && (
          <span className="ekpa-buyuk-oynat" aria-hidden><Play /></span>
        )}
      </div>
      <p className="ekpa-altyazi" aria-live="off">
        {kelimeler.map((w, k) => (
          <span key={k} className={k < kNo ? 'ok' : k === kNo ? 'su' : ''}>{w} </span>
        ))}
      </p>
      {hata && <p className="ekpa-hata">Ses açılamadı. Bağlantını kontrol edip yeniden oynat.</p>}
      <div className="ekpa-cubuk">
        <div className="ekpa-zaman-cubuk">
          <input type="range" min={0} max={sure} step={0.5} value={Math.min(t, sure)} onChange={(e) => git(Number(e.target.value))} aria-label="Konum"
            style={{ ['--ekpa-dolu' as string]: `${(t / sure) * 100}%` }} />
          <div className="ekpa-isaretler" aria-hidden>
            {v.bolumler.map((b) => <i key={b.id} style={{ left: `${((b.bas || 0) / sure) * 100}%` }} title={b.baslik} />)}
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
            <button type="button" className={yakin ? 'acik' : ''} onClick={() => setYakin((x) => !x)} aria-pressed={yakin} aria-label="Anlatılan yere yaklaş"><ZoomIn /></button>
            <button type="button" className={liste ? 'acik' : ''} onClick={() => setListe((x) => !x)} aria-pressed={liste} aria-label="Bölümler ve metin"><ListOrdered /></button>
            <button type="button" onClick={tamDegis} aria-label={tam ? 'Tam ekrandan çık' : 'Tam ekran'}>{tam ? <Minimize2 /> : <Maximize2 />}</button>
          </span>
        </div>
      </div>
      {liste && (
        <ol className="ekpa-dokum" ref={dokum}>
          {v.bolumler.map((b, bi) => (
            <li key={b.id}>
              <button type="button" className={`ekpa-dokum-b${bi === c.bi ? ' su' : ''}`} onClick={() => git(b.bas || 0)}>
                <b>{bi + 1}.</b> {b.baslik} <small>{sa(b.bas || 0)}</small>
              </button>
              {bi === c.bi && (
                <p>
                  {duz.map((d, k) => d.bi === bi && (
                    <span key={k} data-i={k} className={k === i ? 'su' : k < i ? 'ok' : ''} onClick={() => git(d.t0)}>{d.m} </span>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
      {m.ozet.pdf.map((p) => (
        <a key={p.id} className="ekpa-indir" href={gorselUrl(id, p.dosya)} download target="_blank" rel="noreferrer"><FileDown aria-hidden /> {p.ad}</a>
      ))}
    </div>
  );
};

const sayfaUrl = (id: string, n: number) => gorselUrl(id, `sayfa/s${String(n).padStart(2, '0')}.webp`);
