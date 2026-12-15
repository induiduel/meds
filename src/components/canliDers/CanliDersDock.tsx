import {DersSonu} from './CdKlinikAkis';
/**
 * Canlı ders oynatıcısı (App düzeyinde, sayfa içeriğinin dışında): ders ekranında tam çubuk (zaman çubuğu + bölüm
 * işaretleri, sarma, hız, ses seçimi, indirme, bölümler), başka sayfalarda küçük mini oynatıcı. Ses öğesi
 * canliDersStore'dadır; bu bileşen yalnız denetimdir.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, Download, ListOrdered as LListOrdered, Pause as LPause, Play as LPlay, RotateCcw as LRotateCcw, RotateCw as LRotateCw, SkipBack as LSkipBack, SkipForward as LSkipForward, X } from 'lucide-react';
import { v16Ikonlu } from '../v16/Ikon';
// v16 açıkken oynatıcı ikonları v16 setinden (yalnız yönetici denemesi), kapalıyken lucide
const Pause = v16Ikonlu(LPause, 'duraklat');
const Play = v16Ikonlu(LPlay, 'oynat');
const RotateCcw = v16Ikonlu(LRotateCcw, 'geri10');
const RotateCw = v16Ikonlu(LRotateCw, 'ileri10');
const SkipBack = v16Ikonlu(LSkipBack, 'onceki');
const SkipForward = v16Ikonlu(LSkipForward, 'sonraki');
const ListOrdered = v16Ikonlu(LListOrdered, 'liste');
import { navigateTo, pathFor } from '../../router';
import {
  CD_HIZLAR, cdDuraklat, cdAtla, cdBolumAtla, cdBolumBaslari, cdDosyaAdi, cdHiz, cdKapat, cdSar, cdSesKisa, cdSesUrl, cdToggle, cdVaryant, cdDurum,
  fmtSure, useCd, cdKaliteTercih, cdKaliteAyarla, cdKaliteAbone, cdKaliteSorYanit, type CdKaliteTercih,
} from './canliDersStore';
import { ListeDockDenetim, ListeDockMenu, ListeDockSecici, TekrarSecici } from './CanliDersListem';
import { CdDaha } from './CanliDersDaha';
import { cdMotivasyonKur } from './canliDersMotivasyon';
import { cdTvMi, cdTvTus, type TvEylem } from './CanliDersTv';
import '../../styles/canli-ders.css';
import { useStudyo } from '../v15/astra/oynatici';
import { useAppearance } from '../../utils/appearance';
import { Star } from 'lucide-react';
import { cdCikmisAc, cikmisSayfada } from './CdCikmisChip';
import { Sheet } from '../ui/Sheet';
import { dersCozucu } from './dersCozucu';
import { useYildizliParagraflar } from '../../services/yildizliParagrafStore';
import { Headphones, MoreHorizontal as LMoreHorizontal, WifiOff } from 'lucide-react';
const MoreHorizontal = v16Ikonlu(LMoreHorizontal, 'daha');
import { cdTampon, cdYenidenDene } from './canliDersStore';
import { useCdCevrimdisi } from './canliDersCevrimdisi';
import { UykuSecici, cdBolumCikmis, cdParagrafTekrar, useCdParagrafTekrar, cdSinavSuzgecAyarla, useCdSinavSuzgec } from './CdSesliEk';

const hizYaz = (r: number) => `${String(r).replace('.', ',')}×`;

/** Ders ekranında oynatıcı küçük hapa indirilebilir (metin alanı genişler); tercih cihazda saklanır */
const GIZLI_KEY = 'medsoru_cd_dock_kucuk_v1';
const gizliOku = () => { try { return localStorage.getItem(GIZLI_KEY) === '1'; } catch { return false; } };

export default function CanliDersDock({ activeTab, dersKey }: { activeTab: string; dersKey?: string }) {
  useEffect(() => { cdMotivasyonKur(); }, []);
  const key = useCd((s) => s.key);
  // Ders ekranında tam oynatıcı: /canliders/<ders> ve Son Prova partı (yüklü ders o sayfanın partıysa)
  const tam = (activeTab === 'canli_ders' && !!dersKey && dersKey === key) || (activeTab === 'son_prova' && !!key && /-son-prova-/.test(key));
  const ref = useRef<HTMLDivElement>(null);
  const [alt, setAlt] = useState(0);
  const [kucukTercih, setKucukHam] = useState(gizliOku);
  const studyo = useStudyo();
  const astra = tam && studyo?.ders === key ? studyo : null;
  const kucuk = !astra && kucukTercih;
  const setKucuk = (v: boolean) => { setKucukHam(v); try { localStorage.setItem(GIZLI_KEY, v ? '1' : '0'); } catch { /* yok */ } };

  // Konum: telefonda alt sekme çubuğunun üstü; yüksekliği sayfaya bildirilir (içerik altta kalmasın)
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const vv = window.visualViewport;
    let t = 0;
    const olc = () => {
      t = 0;
      const kok = document.documentElement;
      const tamFs = kok.classList.contains('cd-tam-ekran') || kok.classList.contains('is-app-fullscreen');
      const tabs = document.querySelector<HTMLElement>('.v15-tabs, .a13-island-wrap, .s12-tabs, .sh-tabs');
      // Görünür alanı visualViewport'tan ölç: iOS Safari/Chrome'da adres çubuğu ve klavye
      // window.innerHeight'i değiştirmeden görünür alanı kaydırır; dock aksi hâlde tarayıcı
      // altlığının altında/klavyenin arkasında kalıyordu.
      const viewH = Math.round(vv?.height || window.innerHeight);
      const viewTop = Math.round(vv?.offsetTop || 0);
      const viewBottom = viewTop + viewH;
      let b = Math.max(0, window.innerHeight - viewBottom);
      if (!tamFs && tabs && getComputedStyle(tabs).display !== 'none') {
        const r = tabs.getBoundingClientRect();
        if (r.height > 0 && r.top < viewBottom) b = Math.max(b, viewBottom - r.top);
      }
      setAlt(b);
      const gizli = getComputedStyle(el).display === 'none';
      kok.style.setProperty('--cd-dock-h', `${gizli ? 0 : Math.round(el.offsetHeight + b)}px`);
      window.dispatchEvent(new Event('cd:dock'));
    };
    const plan = () => { if (!t) t = window.setTimeout(olc, 30); };
    const fsPlan = () => {
      olc();
      window.setTimeout(olc, 100);
    };
    olc();
    const ro = new ResizeObserver(plan);
    ro.observe(el);
    const tabs = document.querySelector('.v15-tabs, .a13-island-wrap, .s12-tabs, .sh-tabs');
    if (tabs) ro.observe(tabs);
    window.addEventListener('resize', plan);
    vv?.addEventListener('resize', plan);
    vv?.addEventListener('scroll', plan);
    window.addEventListener('cd:tam-ekran', fsPlan);
    window.addEventListener('medsor:fullscreenchange', fsPlan);
    document.addEventListener('fullscreenchange', fsPlan);
    document.addEventListener('webkitfullscreenchange', fsPlan);
    document.documentElement.classList.add('cd-dock-acik');
    return () => {
      window.clearTimeout(t);
      ro.disconnect();
      window.removeEventListener('resize', plan);
      vv?.removeEventListener('resize', plan);
      vv?.removeEventListener('scroll', plan);
      window.removeEventListener('cd:tam-ekran', fsPlan);
      window.removeEventListener('medsor:fullscreenchange', fsPlan);
      document.removeEventListener('fullscreenchange', fsPlan);
      document.removeEventListener('webkitfullscreenchange', fsPlan);
      document.documentElement.classList.remove('cd-dock-acik');
      document.documentElement.style.removeProperty('--cd-dock-h');
      window.dispatchEvent(new Event('cd:dock'));
    };
  }, [tam, key, kucuk]);

  // Klavye / TV kumandası (yalnız ders ekranında): boşluk-OK-⏯ oynat/duraklat, ←/→ 10 sn, ⏪/⏩ 30 sn,
  // TV'de ▲/▼ ve kanal/parça tuşları bölüm atlar (CanliDersTv)
  useEffect(() => {
    if (!tam) return;
    const tv = cdTvMi();
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (t?.closest?.('[role="slider"], [role="dialog"], [role="menu"], [role="alertdialog"]')) return;
      if (e.key === ' ' || e.code === 'Space') {
        if (t && /^(BUTTON|A)$/.test(t.tagName)) return; // odaktaki düğme kendi işini yapar
        e.preventDefault();
        cdToggle();
        return;
      }
      // AB10: [ ve ] oynatma hızını bir basamak düşürür / artırır (CD_HIZLAR)
      if (e.key === '[' || e.key === ']') {
        const i = (CD_HIZLAR as readonly number[]).indexOf(cdDurum().rate);
        const j = Math.max(0, Math.min(CD_HIZLAR.length - 1, (i < 0 ? 2 : i) + (e.key === ']' ? 1 : -1)));
        e.preventDefault();
        cdHiz(CD_HIZLAR[j]);
        return;
      }
      const ey = cdTvTus(e, tv);
      if (!ey) return;
      // OK: odakta düğme/bağlantı varsa onu çalıştırsın
      if ((e.key === 'Enter' || e.keyCode === 13) && t && /^(BUTTON|A)$/.test(t.tagName)) return;
      e.preventDefault();
      if (ey === 'degistir') cdToggle();
      else if (ey === 'oynat') { if (!cdDurum().playing) cdToggle(); }
      else if (ey === 'duraklat') { if (cdDurum().playing) cdToggle(); }
      else if (ey === 'geri') cdSar(-10);
      else if (ey === 'ileri') cdSar(10);
      else if (ey === 'geriCok') cdSar(-30);
      else if (ey === 'ileriCok') cdSar(30);
      else if (ey === 'oncekiBolum') cdBolumAtla(-1);
      else cdBolumAtla(1);
      if (tv) tvGoster(ey);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [tam]);
  // TV: basılan tuşun kısa geri bildirimi
  const [tvIz, setTvIz] = useState<{ m: string; n: number } | null>(null);
  const tvGoster = (ey: TvEylem) => {
    const m: Record<TvEylem, string> = { degistir: cdDurum().playing ? '▶ Oynatılıyor' : '❚❚ Duraklatıldı', oynat: '▶ Oynatılıyor', duraklat: '❚❚ Duraklatıldı',
      geri: '◀ 10 sn geri', ileri: '10 sn ileri ▶', geriCok: '⏪ 30 sn geri', ileriCok: '30 sn ileri ⏩', oncekiBolum: '▲ Önceki bölüm', sonrakiBolum: '▼ Sonraki bölüm' };
    setTvIz((x) => ({ m: m[ey], n: (x?.n || 0) + 1 }));
  };
  useEffect(() => { if (!tvIz) return; const i = window.setTimeout(() => setTvIz(null), 1200); return () => window.clearTimeout(i); }, [tvIz]);

  const sonDetay=useCd(s=>s.sonBolum?s.detay:null);
  if (!key) return null;
  return (
    <div ref={ref} className={`cd-root cd-dock ${tam ? (kucuk ? 'is-tam is-kucuk' : 'is-tam') : 'is-mini'}`} style={{ bottom: alt }} role="region" aria-label="Sesli ders oynatıcısı">
      {!tam && sonDetay && <DersSonu detay={sonDetay}/>}
      <BaglantiKoptu />
      {!tam ? <MiniOynatici /> : astra ? <AstraOynatici bolumler={astra.bolumler} /> : kucuk ? <KucukOynatici onAc={() => setKucuk(false)} /> : <TamOynatici onKucult={() => setKucuk(true)} />}
      {tvIz && <div key={tvIz.n} className="cd-tv-iz" role="status">{tvIz.m}</div>}
    </div>
  );
}

/* ---------------- ortak ---------------- */

function OynatDugme({ buyuk }: { buyuk?: boolean }) {
  const playing = useCd((s) => s.playing);
  const bekliyor = useCd((s) => s.bekliyor && s.playing);
  return (
    <button
      type="button"
      className={`cd-oynat${buyuk ? ' is-buyuk' : ''}${bekliyor ? ' is-bekliyor' : ''}`}
      onClick={cdToggle}
      aria-label={playing ? 'Duraklat' : 'Oynat'}
      title={playing ? 'Duraklat (boşluk)' : 'Oynat (boşluk)'}
    >
      {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
    </button>
  );
}

function HizSecici() {
  const rate = useCd((s) => s.rate);
  return (
    <label className="cd-sec" title="Oynatma hızı">
      <span className="cd-sr">Oynatma hızı</span>
      <select value={rate} onChange={(e) => cdHiz(Number(e.target.value))} aria-label="Oynatma hızı">
        {CD_HIZLAR.map((r) => <option key={r} value={r}>{hizYaz(r)}</option>)}
      </select>
    </label>
  );
}

function SesSecici() {
  const vid = useCd((s) => s.vid);
  const varyantlar = useCd((s) => s.varyantlar);
  if (varyantlar.length < 2) {
    const v = varyantlar[0];
    return v ? <span className="cd-ses-tek" title={v.etiket || undefined}>{cdSesKisa(v)}</span> : null;
  }
  return (
    <label className="cd-sec" title="Ses">
      <span className="cd-sr">Ses</span>
      <select value={vid || ''} onChange={(e) => cdVaryant(e.target.value)} aria-label="Ses seçimi">
        {varyantlar.map((v) => <option key={v.id} value={v.id} title={v.etiket || undefined}>{cdSesKisa(v)}</option>)}
      </select>
    </label>
  );
}

function IndirBag() {
  const key = useCd((s) => s.key);
  const vid = useCd((s) => s.vid);
  const no = useCd((s) => s.no);
  const baslik = useCd((s) => s.baslik);
  const varyantlar = useCd((s) => s.varyantlar);
  if (!key || !vid) return null;
  const v = varyantlar.find((x) => x.id === vid);
  return (
    <a className="cd-ib" href={cdSesUrl(key, vid, true)} download={cdDosyaAdi(no, baslik, v?.ses || v?.etiket)} aria-label="MP3 indir" title="MP3 indir">
      <Download aria-hidden />
    </a>
  );
}

/* ---------------- zaman çubuğu ---------------- */

function ZamanCubugu({ orta }: { orta?: React.ReactNode } = {}) {
  const t = useCd((s) => s.t);
  const dur = useCd((s) => s.dur);
  const zs = useCd((s) => s.zs);
  const detay = useCd((s) => s.detay);
  const [surukle, setSurukle] = useState<number | null>(null);
  /** İmlecin (fare/kalem) üstünde durduğu zaman; dokunmatikte yalnız sürüklerken dolar */
  const [uzerinde, setUzerinde] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  /*
   * YouTube tarzı bölüm çubuğu: her bölüm ayrı bir parça (aralarında boşluk), dolu kısım parça parça ilerler.
   * Üstüne gelince parça kalınlaşır ve ipucunda "Bölüm k · ad" + zaman görünür; tıklama/sürükleme o ana atlar.
   */
  const parcalar = useMemo(() => {
    const b = cdBolumBaslari();
    if (!dur || b.length < 2) return [{ s: 0, e: dur || 1, ad: '', k: -1 }];
    return b.map((s, k) => ({ s, e: k + 1 < b.length ? b[k + 1] : dur, ad: detay?.bolumler[k]?.baslik || `Bölüm ${k + 1}`, k }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zs, detay, dur]);
  const goster = surukle ?? t;
  const oran = dur > 0 ? Math.min(1, goster / dur) : 0;

  const xden = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / Math.max(1, r.width))) * dur;
  };
  const onDown = (e: React.PointerEvent) => {
    if (!dur || e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    (e.currentTarget as HTMLElement).focus();
    setSurukle(xden(e.clientX));
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dur) return;
    const x = xden(e.clientX);
    if (surukle != null) setSurukle(x);
    if (e.pointerType !== 'touch') setUzerinde(x);
  };
  const onUp = (e: React.PointerEvent) => {
    if (surukle == null) return;
    cdAtla(xden(e.clientX));
    setSurukle(null);
  };
  const bolumIndex = (x: number) => {
    for (let k = parcalar.length - 1; k >= 0; k--) if (x >= parcalar[k].s) return k;
    return 0;
  };
  const onKey = (e: React.KeyboardEvent) => {
    // Shift + ok: önceki / sonraki bölümün başı (YouTube'daki bölüm atlama)
    if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && parcalar.length > 1) {
      e.preventDefault(); e.stopPropagation();
      const k = bolumIndex(t);
      const hedef = e.key === 'ArrowRight' ? Math.min(parcalar.length - 1, k + 1) : (t - parcalar[k].s > 3 ? k : Math.max(0, k - 1));
      cdAtla(parcalar[hedef].s);
      return;
    }
    const m: Record<string, number> = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -60, PageUp: 60 };
    if (e.key in m) { e.preventDefault(); e.stopPropagation(); cdSar(m[e.key]); }
    else if (e.key === 'Home') { e.preventDefault(); cdAtla(0); }
    else if (e.key === 'End') { e.preventDefault(); cdAtla(Math.max(0, dur - 1)); }
  };
  const ipucuZaman = surukle ?? uzerinde;
  const ipucuParca = ipucuZaman != null ? parcalar[bolumIndex(ipucuZaman)] : undefined;
  const ipucuOran = ipucuZaman != null && dur > 0 ? ipucuZaman / dur : 0;
  const etkinParca = bolumIndex(goster);

  return (
    <div className={`cd-zaman${orta !== undefined ? ' cd15-zaman' : ''}`}>
      <span className="cd-sure">{fmtSure(goster)}</span>
      {orta ? <span className="cd15-zaman-orta">{orta}</span> : null}
      <div
        ref={ref}
        className={`cd-cubuk${surukle != null ? ' is-surukle' : ''}${parcalar.length > 1 ? ' is-bolumlu' : ''}`}
        role="slider"
        tabIndex={0}
        aria-label={parcalar.length > 1 ? 'Konum (Shift + ok: bölüm atla)' : 'Konum'}
        aria-valuemin={0}
        aria-valuemax={Math.round(dur)}
        aria-valuenow={Math.round(goster)}
        aria-valuetext={`${fmtSure(goster)} / ${fmtSure(dur)}${parcalar[etkinParca]?.ad ? `, ${parcalar[etkinParca].ad}` : ''}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerLeave={() => setUzerinde(null)}
        onPointerUp={onUp}
        onPointerCancel={() => { setSurukle(null); setUzerinde(null); }}
        onKeyDown={onKey}
      >
        <div className="cd-parcalar">
          {parcalar.map((p) => {
            const gen = Math.max(0, p.e - p.s);
            const dolu = gen > 0 ? Math.min(1, Math.max(0, (goster - p.s) / gen)) : 0;
            const ustunde = ipucuParca === p && parcalar.length > 1;
            return (
              <span key={p.k} className={`cd-bparca${ustunde ? ' is-ustunde' : ''}${p.k === parcalar[etkinParca]?.k ? ' is-etkin' : ''}`} style={{ flexGrow: gen || 1 }}>
                <i style={{ transform: `scaleX(${dolu})` }} />
              </span>
            );
          })}
        </div>
        <span className="cd-tutamac" style={{ left: `${oran * 100}%` }} />
        {ipucuZaman != null && (
          <span className="cd-ipucu" style={{ ['--x' as string]: ipucuOran }}>
            {ipucuParca?.ad && <b>{ipucuParca.k + 1}. {ipucuParca.ad}</b>}
            <span>{fmtSure(ipucuZaman)}</span>
          </span>
        )}
      </div>
      <span className="cd-sure">{fmtSure(dur)}</span>
    </div>
  );
}

/* ---------------- bölümler ---------------- */

function BolumMenu() {
  const [acik, setAcik] = useState(false);
  const detay = useCd((s) => s.detay);
  const bolum = useCd((s) => s.bolum);
  const zs = useCd((s) => s.zs);
  const ref = useRef<HTMLDivElement>(null);
  const baslar = useMemo(() => cdBolumBaslari(), [zs, detay]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!acik) return;
    const dis = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setAcik(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setAcik(false); } };
    document.addEventListener('pointerdown', dis);
    document.addEventListener('keydown', esc, true);
    requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('.cd-bolumler .is-on, .cd-bolumler button')?.focus());
    return () => {
      document.removeEventListener('pointerdown', dis);
      document.removeEventListener('keydown', esc, true);
    };
  }, [acik]);
  if (!detay || detay.bolumler.length < 2) return null;
  const simdiki = bolum >= 0 ? detay.bolumler[bolum]?.baslik || `Bölüm ${bolum + 1}` : '';
  return (
    <div className="cd-menu-kap" ref={ref}>
      <button
        type="button"
        className={`cd-ib cd-bolum-btn${acik ? ' is-on' : ''}`}
        aria-haspopup="menu"
        aria-expanded={acik}
        onClick={() => setAcik((x) => !x)}
        title={simdiki ? `Şu anki bölüm: ${simdiki}` : 'Bölümler'}
        aria-label={`Bölümler${bolum >= 0 ? ` (şu an ${bolum + 1}/${detay.bolumler.length}: ${simdiki})` : ''}`}
      >
        <ListOrdered aria-hidden />
        <span className="cd-bolum-sira">{bolum >= 0 ? bolum + 1 : '–'}/{detay.bolumler.length}</span>
      </button>
      {acik && (
        <div className="cd-bolumler" role="menu" aria-label="Bölümler">
          {detay.bolumler.map((b, k) => (
            <button
              key={k}
              type="button"
              role="menuitem"
              className={k === bolum ? 'is-on' : ''}
              onClick={() => { if (baslar[k] != null) cdAtla(baslar[k]); setAcik(false); }}
            >
              <span className="cd-bl-no">{k + 1}</span>
              <span className="cd-bl-ad">{b.baslik || `Bölüm ${k + 1}`}</span>
              {baslar[k] != null && <span className="cd-bl-t">{fmtSure(baslar[k])}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- tam / mini ---------------- */

function Hata() {
  const hata = useCd((s) => s.hata);
  const sor = useCd((s) => s.kaliteSor);
  return <>
    {hata ? <p className="cd-hata">{hata}</p> : null}
    {sor ? (
      <div className="cd-kalite-sor" role="alertdialog" aria-label="Bağlantı yavaş">
        <span>Bağlantın yavaş görünüyor. Veri tasarruflu sese (daha düşük kalite) geçilsin mi?</span>
        <div><button type="button" onClick={() => cdKaliteSorYanit(true)}>Geç</button><button type="button" onClick={() => cdKaliteSorYanit(false)}>Yüksek kalsın</button></div>
      </div>
    ) : null}
  </>;
}

/** Önceki/sonraki bölüm (bölüm yoksa 30 sn sarar) */
function BolumAtla({ yon }: { yon: 1 | -1 }) {
  const bolumVar = useCd((s) => (s.detay?.bolumler.length || 0) > 1);
  const ad = bolumVar ? (yon < 0 ? 'Önceki bölüm (bölüm başı)' : 'Sonraki bölüm') : yon < 0 ? '30 saniye geri' : '30 saniye ileri';
  return (
    <button type="button" className="cd-ib cd-sar" onClick={() => cdBolumAtla(yon)} aria-label={ad} title={ad}>
      {yon < 0 ? <SkipBack aria-hidden /> : <SkipForward aria-hidden />}
      <span>{bolumVar ? 'bölüm' : '30'}</span>
    </button>
  );
}

/** Şu an anlatılan bölüm: oynatıcının üst satırı */
function SimdikiBolum() {
  const bolum = useCd((s) => s.bolum);
  const ad = useCd((s) => (s.bolum >= 0 ? s.detay?.bolumler[s.bolum]?.baslik || '' : ''));
  const n = useCd((s) => s.detay?.bolumler.length || 0);
  if (bolum < 0 || n < 2) return null;
  return (
    <p className="cd-simdi" aria-live="polite">
      <span>Bölüm {bolum + 1}/{n}</span> {ad || `Bölüm ${bolum + 1}`}
    </p>
  );
}

/** Ders ekranında küçültülmüş oynatıcı: oynat/duraklat, ince ilerleme, bölüm adı; dokununca açılır */
function KucukOynatici({ onAc }: { onAc: () => void }) {
  const t = useCd((s) => Math.floor(s.t));
  const dur = useCd((s) => s.dur);
  const bolum = useCd((s) => s.bolum);
  const detay = useCd((s) => s.detay);
  const ad = (bolum >= 0 && detay?.bolumler[bolum]?.baslik) || 'Sesli ders';
  return (
    <div className="cd-kucuk">
      <OynatDugme />
      <button type="button" className="cd-kucuk-ad" onClick={onAc} aria-label="Oynatıcıyı aç">
        <b>{ad}</b>
        <span className="cd-kucuk-ilerleme" aria-hidden><i style={{ transform: `scaleX(${dur ? Math.min(1, t / dur) : 0})` }} /></span>
        <small>{fmtSure(t)} / {fmtSure(dur)}</small>
      </button>
      <button type="button" className="cd-ib" onClick={onAc} aria-label="Oynatıcıyı aç" title="Oynatıcıyı aç"><ChevronUp aria-hidden /></button>
    </div>
  );
}

/** Henüz dinlenmemiş derste ne yapılacağını söyleyen satır (metnin üstüne binmez) */
function BaslaIpucu() {
  const playing = useCd((s) => s.playing);
  const t = useCd((s) => Math.floor(s.t));
  const [basladi, setBasladi] = useState(false);
  useEffect(() => { if (playing) setBasladi(true); }, [playing]);
  const baslik = useCd((s) => s.detay?.baslik);
  const dkey = useCd((s) => s.key);
  const coz = dersCozucu(baslik, dkey || undefined);
  if (basladi || playing) return null;
  return (
    <>
      <p className="cd-basla-satir">{t >= 5 ? `Oynat'a bas: ${fmtSure(t)} konumundan sürer.` : "Başlatmak için oynat'a bas ya da metinde bir paragrafa dokun."}</p>
      {coz && <button type="button" className="ui-btn cd15-cozucu-on" onClick={() => navigateTo(coz.url)}>Önce sesli soru çözücüyle dene{coz.soru ? ` · ${coz.soru} soru` : ''}</button>}
    </>
  );
}

/* ---------------- çıkmış şeridi (tasarım S21) ---------------- */
/** Okunan paragrafın eşlendiği slaytta doğrulanmış çıkmış soru varsa: "Bu slayttaki bilgi n kez çıkmışta soruldu · Çöz" */
function CikmisSerit() {
  const aktif = useCd((s) => s.aktif);
  const detay = useCd((s) => s.detay);
  const e = aktif >= 0 ? detay?.pdf?.paragraflar?.[aktif] : null;
  const sorular = e ? cikmisSayfada(detay?.cikmisKonum, e.dosya ?? 0, e.sayfa) : [];
  if (!sorular.length) return null;
  return (
    <button type="button" className="cd15-cip" onClick={() => cdCikmisAc(sorular)}
      aria-label={`Bu slayttaki bilgi ${sorular.length} kez çıkmışta soruldu, çöz`} title={`Bu slayttaki bilgi ${sorular.length} kez çıkmışta soruldu`}>
      <Star aria-hidden />
      <span>Çıkmış {sorular.length}</span>
      <b>Çöz</b>
    </button>
  );
}

/* ---------------- bölüm sonu (tasarım S18) ---------------- */
const BOLUM_DUR_KEY = 'medsoru_cd_bolum_dur_v1';
const bolumDurOku = () => { try { return localStorage.getItem(BOLUM_DUR_KEY) === '1'; } catch { return false; } };
function BolumDurAnahtar() {
  const [on, setOn] = useState(bolumDurOku);
  return (
    <input type="checkbox" role="switch" className="cd15-sw" checked={on} aria-label="Bölüm sonunda dur"
      onChange={(e) => { setOn(e.target.checked); try { localStorage.setItem(BOLUM_DUR_KEY, e.target.checked ? '1' : '0'); } catch { /* yok */ } }} />
  );
}
/** Ses bir bölümü doğal akışla bitirip sonrakine geçtiğinde (sarma/atlama değil) "Bölüm sonunda dur" açıksa durur ve sorar */
function BolumSonu() {
  const bolum = useCd((s) => s.bolum);
  const playing = useCd((s) => s.playing);
  const detay = useCd((s) => s.detay);
  const t = useCd((s) => s.t);
  const onceki = useRef<{ bolum: number; t: number }>({ bolum, t });
  const [biten, setBiten] = useState<number | null>(null);
  useEffect(() => {
    const o = onceki.current;
    onceki.current = { bolum, t };
    if (!playing || !detay || bolum !== o.bolum + 1 || t - o.t > 3 || t < o.t) return;
    if (!bolumDurOku()) return;
    cdDuraklat();
    setBiten(o.bolum);
  }, [bolum, playing, detay, t]);
  if (biten == null || !detay) return null;
  const ad = detay.bolumler[biten]?.baslik || `Bölüm ${biten + 1}`;
  const sonraki = detay.bolumler[biten + 1]?.baslik;
  const baslar = cdBolumBaslari();
  const deste = (detay as { desteId?: string }).desteId;
  const kapat = () => setBiten(null);
  return (
    <div className="cf-root" onMouseDown={(e) => e.target === e.currentTarget && kapat()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="cd15-bs-t" className="cf cd15-bs">
        <span className="cf-ic"><ListOrdered aria-hidden /></span>
        <h2 id="cd15-bs-t" className="cf-t">Bölüm {biten + 1} bitti</h2>
        <p className="cf-m"><b>{ad}</b>{sonraki ? <><br />Sıradaki: {sonraki}</> : null}</p>
        <div className="cf-acts cd15-bs-acts">
          <button type="button" className="ui-btn" onClick={() => { if (baslar[biten] != null) cdAtla(baslar[biten]); cdToggle(); kapat(); }}>Tekrar dinle</button>
          {deste && <button type="button" className="ui-btn" onClick={() => { kapat(); navigateTo(`/dersler/interaktif/${encodeURIComponent(deste)}`); }}>Pekiştir</button>}
          <button type="button" className="ui-btn is-primary" onClick={() => { cdToggle(); kapat(); }}>Devam et</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- oynatıcı seçenekleri çekmecesi (tasarım S28 + S09) ---------------- */
/** ASTRA'da ders seçeneklerine, klasik görünümde oynatıcıya yerleşir. */
export function SesAyarlari({ bolumDurdur }: { bolumDurdur?: boolean }) {
  const kTercih = React.useSyncExternalStore(cdKaliteAbone, cdKaliteTercih, () => 'yuksek' as CdKaliteTercih);
  const kalite = useCd((s) => s.kalite);
  const dusukVar = useCd((s) => !!s.varyantlar.find((v) => v.id === s.vid)?.dusuk);
  const kaliteAciklama = !dusukVar ? 'Bu dersin düşük bit hızlı kopyası henüz yok'
    : kalite === 'dusuk' ? 'Şu an veri tasarruflu ses çalıyor (yarı boyut, süre aynı)'
    : 'Şu an yüksek kalite çalıyor · bağlantı yavaşlarsa geçmek isteyip istemediğin sorulur';
  const ptek = useCdParagrafTekrar();
  const aktifP = useCd((s) => s.aktif);
  return (
    <>
      <div className="cd15-sat"><span className="cd15-sat-t"><b>Ses</b></span><SesSecici /></div>
      <div className="cd15-sat cd15-sat-blok"><span className="cd15-sat-t"><b>Ses kalitesi</b><small>{kaliteAciklama}</small></span>
        <div className="v15-seg" role="radiogroup" aria-label="Ses kalitesi">
          {([['yuksek', 'Yüksek'], ['dusuk', 'Veri tasarrufu']] as [CdKaliteTercih, string][]).map(([k, ad]) => (
            <button key={k} type="button" role="radio" aria-checked={kTercih === k} disabled={!dusukVar && k === 'dusuk'} onClick={() => cdKaliteAyarla(k)}>{ad}</button>
          ))}
        </div></div>
      <div className="cd15-sat"><span className="cd15-sat-t"><b>Oynatma listesi</b><small>Seç ve sırayla çal</small></span><ListeDockSecici /></div>
      <div className="cd15-sat"><span className="cd15-sat-t"><b>Tekrar</b><small>Ders bitince ne olsun</small></span><TekrarSecici /></div>
      {bolumDurdur && <label className="cd15-sat"><span className="cd15-sat-t"><b>Bölüm sonunda dur</b><small>Her bölüm bitince ses durur, sorar</small></span><BolumDurAnahtar /></label>}
      <div className="cd15-sat"><span className="cd15-sat-t"><b>Paragrafı tekrar dinle</b><small>{ptek ? `${ptek.kez - ptek.kalan + 1}/${ptek.kez}. dinleyiş · başka yere atlayınca biter` : 'Okunan paragraf baştan, art arda çalar'}</small></span>
        <div className="v15-seg" role="group" aria-label="Paragraf tekrarı">
          {[2, 3].map((n) => <button key={n} type="button" aria-pressed={!!ptek && ptek.kez === n} onClick={() => cdParagrafTekrar(n)} disabled={aktifP < 0}>{n}×</button>)}
          {ptek && <button type="button" onClick={() => cdParagrafTekrar(null)}>Bitir</button>}
        </div></div>
      <div className="cd15-sat"><span className="cd15-sat-t"><b>Uyku zamanlayıcısı</b><small>Süre dolunca ya da bölüm bitince ses durur</small></span><UykuSecici /></div>
    </>
  );
}

function OynaticiSecenek({ acik, onKapat }: { acik: boolean; onKapat: () => void }) {
  const rate = useCd((s) => s.rate);
  const detay = useCd((s) => s.detay);
  const bolum = useCd((s) => s.bolum);
  const zs = useCd((s) => s.zs);
  const baslar = useMemo(() => cdBolumBaslari(), [zs, detay]); // eslint-disable-line react-hooks/exhaustive-deps
  const yildiz = useYildizliParagraflar().filter((y) => (y.meta as { dersKey?: string } | undefined)?.dersKey === detay?.key);
  const [sekme, setSekme] = useState<'bolum' | 'yildiz'>('bolum');
  const sinavSuz = useCdSinavSuzgec();
  const bolCik = useMemo(() => cdBolumCikmis(detay), [detay]);
  const toplamCik = bolCik.reduce((t, n) => t + n, 0);
  const enCok = toplamCik > 0 ? bolCik.indexOf(Math.max(...bolCik)) : -1;
  return (
    <Sheet open={acik} onClose={onKapat} title="Oynatıcı" width={420} className="cd15-sheet">
      <div className="cd15-cek">
        <div className="cd15-grup">
          <div className="cd15-sat cd15-sat-blok"><span className="cd15-sat-t"><b>Hız</b><small>Diğer hızlar: alttaki hız hapına dokundukça değişir</small></span>
            <div className="v15-seg cd15-hizlar" role="radiogroup" aria-label="Oynatma hızı">
              {[1, 1.25, 1.5, 1.75, 2].filter((r) => (CD_HIZLAR as readonly number[]).includes(r) || r === 1).map((r) => (
                <button key={r} type="button" role="radio" aria-checked={rate === r} aria-current={rate === r ? 'page' : undefined} onClick={() => cdHiz(r)}>{hizYaz(r)}</button>
              ))}
            </div>
          </div>
          <SesAyarlari bolumDurdur />
          {detay?.v2 && (
            <label className="cd15-sat"><span className="cd15-sat-t"><b>Yalnız sınav işaretlileri</b><small>Metinde yalnız çıkmış, hoca ya da öğrenci işaretli paragraflar kalır</small></span>
              <input type="checkbox" role="switch" className="cd15-sw" checked={sinavSuz} onChange={(e) => cdSinavSuzgecAyarla(e.target.checked)} aria-label="Yalnız sınav işaretli paragrafları göster" /></label>
          )}
          <div className="cd15-sat"><span className="cd15-sat-t"><b>MP3 indir</b></span><IndirBag /></div>
        </div>
        {toplamCik > 0 && (
          <p className="cd15-cik-ozet" role="note"><Star aria-hidden /><span>Bu derste çıkmışta sorulan <b>{toplamCik}</b> madde var{enCok >= 0 ? <>; en çok <b>{enCok + 1}. bölümde</b> ({detay!.bolumler[enCok].baslik || `Bölüm ${enCok + 1}`})</> : null}.</span></p>
        )}
        {detay && (
          <>
            <div className="v15-seg" role="tablist" aria-label="Liste">
              <button type="button" role="tab" aria-selected={sekme === 'bolum'} aria-current={sekme === 'bolum' ? 'page' : undefined} onClick={() => setSekme('bolum')}>Bölümler ({detay.bolumler.length})</button>
              <button type="button" role="tab" aria-selected={sekme === 'yildiz'} aria-current={sekme === 'yildiz' ? 'page' : undefined} onClick={() => setSekme('yildiz')}>Yıldızlılarım ({yildiz.length})</button>
            </div>
            {sekme === 'bolum' ? (
              <ol className="cd15-bl">
                {detay.bolumler.map((b, k) => (
                  <li key={k}>
                    <button type="button" className={k === bolum ? 'is-on' : ''} aria-current={k === bolum ? 'true' : undefined}
                      onClick={() => { if (baslar[k] != null) cdAtla(baslar[k]); onKapat(); }}>
                      <span className="cd15-bl-no">{k + 1}</span>
                      <span className="cd15-bl-ad">{b.baslik || `Bölüm ${k + 1}`}</span>
                      {bolCik[k] > 0 && <span className="cd15-bl-cik" title={`Bu bölümde çıkmışta sorulan ${bolCik[k]} madde`}><Star aria-hidden />{bolCik[k]}</span>}
                      {baslar[k] != null && <span className="cd15-bl-t">{fmtSure(baslar[k])}</span>}
                    </button>
                  </li>
                ))}
              </ol>
            ) : yildiz.length ? (
              <ol className="cd15-bl">
                {yildiz.map((y) => (
                  <li key={y.id}>
                    <button type="button" onClick={() => { onKapat(); navigateTo(y.deeplink); }}>
                      <span className="cd15-bl-no">★</span>
                      <span className="cd15-bl-ad">{y.metin.slice(0, 120)}{y.metin.length > 120 ? '…' : ''}</span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : <p className="v15-cap">Bu derste yıldızladığın paragraf yok. Paragrafın yanındaki yıldıza ya da metni seçip "Yıldızla"ya dokun.</p>}
          </>
        )}
      </div>
    </Sheet>
  );
}

/** Hız seçici: düğmeye dokununca yukarı açılan kart — hazır hızlar, ince ayar kaydırıcısı ve −/+ (Esc / dışarı tıklama kapatır). */
const HIZ_HAZIR = [0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
function HizAcilir({ className }: { className: string }) {
  const rate = useCd((s) => s.rate);
  const [acik, setAcik] = useState(false);
  const kok = useRef<HTMLDivElement>(null);
  const liste = CD_HIZLAR as readonly number[];
  const i = Math.max(0, liste.indexOf(rate));
  useEffect(() => {
    if (!acik) return;
    const dis = (e: PointerEvent) => { if (kok.current && !kok.current.contains(e.target as Node)) setAcik(false); };
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setAcik(false); } };
    document.addEventListener('pointerdown', dis);
    document.addEventListener('keydown', tus, true);
    return () => { document.removeEventListener('pointerdown', dis); document.removeEventListener('keydown', tus, true); };
  }, [acik]);
  const adim = (d: number) => cdHiz(liste[Math.max(0, Math.min(liste.length - 1, i + d))]);
  return (
    <div className="cd-hizs" ref={kok}>
      <button type="button" className={className} onClick={() => setAcik((a) => !a)} aria-haspopup="dialog" aria-expanded={acik} aria-label={`Oynatma hızı ${hizYaz(rate)} (seç)`} title="Oynatma hızı">{hizYaz(rate)}</button>
      {acik && (
        <div className="cd-hizs-kart" role="dialog" aria-label="Oynatma hızı">
          <div className="cd-hizs-ust">
            <button type="button" className="cd-hizs-adim" onClick={() => adim(-1)} disabled={i <= 0} aria-label="Yavaşlat">−</button>
            <output className="cd-hizs-deger" aria-live="polite">{hizYaz(rate)}</output>
            <button type="button" className="cd-hizs-adim" onClick={() => adim(1)} disabled={i >= liste.length - 1} aria-label="Hızlandır">+</button>
          </div>
          <input className="cd-hizs-kay" type="range" min={0} max={liste.length - 1} step={1} value={i} onChange={(e) => cdHiz(liste[Number(e.target.value)])} aria-label="Hız ince ayarı" aria-valuetext={hizYaz(rate)} />
          <div className="cd-hizs-hazir" role="radiogroup" aria-label="Hazır hızlar">
            {HIZ_HAZIR.filter((r) => liste.includes(r)).map((r) => (
              <button key={r} type="button" role="radio" aria-checked={rate === r} className={rate === r ? 'is-on' : ''} onClick={() => { cdHiz(r); setAcik(false); }}>{hizYaz(r)}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Masaüstünde tek satırlı kapsül, dar alanda süre ve denetimler iki satır. */
function AstraOynatici({ bolumler }: { bolumler: () => void }) {
  const bolum = useCd(s => s.bolum);
  const detay = useCd(s => s.detay);
  const sayi = detay?.bolumler.length ?? 0;
  const baslik = detay?.bolumler[bolum]?.baslik;
  const sar = (sn: -10 | 10) => {
    const ad = sn < 0 ? '10 saniye geri' : '10 saniye ileri';
    const Ikon = sn < 0 ? RotateCcw : RotateCw;
    return <button type="button" className="cd-ib am-sar" aria-label={ad} title={ad} onClick={() => cdSar(sn)}>
      <Ikon aria-hidden /><span aria-hidden>10</span>
    </button>;
  };
  return (
    <div className="cd-tam cd15-oyn am-oynatici">
      <ListeDockDenetim dar />
      <div className="am-kapsul">
        <div className="am-denetim" role="group" aria-label="Oynatma denetimleri">
          <BolumAtla yon={-1} />
          {sar(-10)}
          <OynatDugme buyuk />
          {sar(10)}
          <BolumAtla yon={1} />
        </div>
        <ZamanCubugu orta="" />
        {sayi > 1 && <button type="button" className="am-parca" aria-haspopup="dialog" onClick={bolumler}
          aria-label={bolum >= 0 ? `Bölüm seç, ${bolum + 1} / ${sayi}` : 'Bölüm seç'} title={baslik || 'Bölümler'}>
          {bolum >= 0 ? `${bolum + 1}/${sayi}` : 'Bölümler'}
        </button>}
        <CikmisSerit />
        <HizAcilir className="cd15-hiz" />
      </div>
      <Hata />
      <BolumSonu />
    </div>
  );
}

/** v15 (tasarım S19 · bölüm dilimli oynatıcı): üstte bölüm parçalı çubuk, altında süre · "k · bölüm" · toplam,
 *  en altta hız hapı | önceki · −10 · büyük oynat · +10 · sonraki | ⋯ (bölümler, liste, ses, tekrar, MP3) */
function TamOynaticiV15({ onKucult }: { onKucult: () => void }) {
  const bolum = useCd((s) => s.bolum);
  const ad = useCd((s) => (s.bolum >= 0 ? s.detay?.bolumler[s.bolum]?.baslik || '' : ''));
  const rate = useCd((s) => s.rate);
  const [secenek, setSecenek] = useState(false);
  return (
    <div className="cd-tam cd15-oyn">
      <button type="button" className="cd-ib cd-kucult" onClick={onKucult} aria-label="Oynatıcıyı küçült" title="Oynatıcıyı küçült"><ChevronDown aria-hidden /></button>
      <ZamanCubugu orta="" />
      <ListeDockDenetim dar />
      <div className="cd15-den">
        <HizAcilir className="cd15-hiz" />
        <div className="cd15-den-orta">
          <BolumAtla yon={-1} />
          <button type="button" className="cd-ib cd-sar" onClick={() => cdSar(-10)} aria-label="10 saniye geri" title="10 sn geri (←)"><RotateCcw aria-hidden /></button>
          <OynatDugme buyuk />
          <button type="button" className="cd-ib cd-sar" onClick={() => cdSar(10)} aria-label="10 saniye ileri" title="10 sn ileri (→)"><RotateCw aria-hidden /></button>
          <BolumAtla yon={1} />
        </div>
        <span className="cd15-den-ad" title={ad || undefined}>{bolum >= 0 && ad ? `${bolum + 1} · ${ad}` : ''}</span>
        <CikmisSerit />
        <button type="button" className="cd-ib cd15-daha-b" onClick={() => setSecenek(true)} aria-haspopup="dialog" aria-label="Oynatıcı seçenekleri: hız, ses, tekrar, bölümler" title="Oynatıcı seçenekleri"><MoreHorizontal aria-hidden /></button>
      </div>
      <Hata />
      <BolumSonu />
      <OynaticiSecenek acik={secenek} onKapat={() => setSecenek(false)} />
    </div>
  );
}

function TamOynatici({ onKucult }: { onKucult: () => void }) {
  const { v15 } = useAppearance();
  if (v15) return <TamOynaticiV15 onKucult={onKucult} />;
  return (
    <div className="cd-tam">
      <button type="button" className="cd-ib cd-kucult" onClick={onKucult} aria-label="Oynatıcıyı küçült" title="Oynatıcıyı küçült"><ChevronDown aria-hidden /></button>
      <BaslaIpucu />
      <SimdikiBolum />
      <ZamanCubugu />
      <ListeDockDenetim dar />
      <div className="cd-denetim">
        <div className="cd-denetim-sol">
          <BolumMenu />
          <ListeDockDenetim />
        </div>
        <div className="cd-denetim-orta">
          <BolumAtla yon={-1} />
          <button type="button" className="cd-ib cd-sar" onClick={() => cdSar(-10)} aria-label="10 saniye geri" title="10 sn geri (←)"><RotateCcw aria-hidden /><span>10</span></button>
          <OynatDugme buyuk />
          <button type="button" className="cd-ib cd-sar" onClick={() => cdSar(10)} aria-label="10 saniye ileri" title="10 sn ileri (→)"><RotateCw aria-hidden /><span>10</span></button>
          <BolumAtla yon={1} />
        </div>
        <div className="cd-denetim-sag">
          <HizSecici />
          <CdDaha etiket="Oynatıcı seçenekleri (ses, tekrar, MP3)" yukari className="cd-dock-daha">
            <div className="cd-daha-satir"><span>Ses</span><SesSecici /></div>
            <div className="cd-daha-satir"><span>Liste</span><ListeDockSecici /></div>
            <div className="cd-daha-satir"><span>Tekrar</span><TekrarSecici /></div>
            <div className="cd-daha-satir"><span>MP3 indir</span><IndirBag /></div>
          </CdDaha>
        </div>
      </div>
      <Hata />
    </div>
  );
}

function MiniOynatici() {
  const key = useCd((s) => s.key);
  const no = useCd((s) => s.no);
  const baslik = useCd((s) => s.baslik);
  const rate = useCd((s) => s.rate);
  const t = useCd((s) => Math.floor(s.t));
  const dur = useCd((s) => s.dur);
  const hata = useCd((s) => s.hata);
  const don = () => key && navigateTo(pathFor('canli_ders', key));
  return (
    <div className="cd-mini">
      <div className="cd-mini-ilerleme" aria-hidden><i style={{ transform: `scaleX(${dur ? Math.min(1, t / dur) : 0})` }} /></div>
      <span className="cd-mini-kare" aria-hidden><Headphones /></span>
      <button type="button" className="cd-mini-ad" onClick={don} aria-label={`Derse dön: ${baslik}`}>
        <b>{no ? `${no} · ` : ''}{baslik}</b>
        <small>{hata || `Sesli ders · ${fmtSure(t)} / ${fmtSure(dur)}`}</small>
      </button>
      <OynatDugme />
      <ListeDockDenetim mini />
      <ListeDockMenu />
      <HizAcilir className="cd-ib cd-mini-hiz" />
      <button type="button" className="cd-ib cd-mini-don" onClick={don} aria-label="Derse dön" title="Derse dön"><ArrowUpRight aria-hidden /></button>
      <button type="button" className="cd-ib" onClick={cdKapat} aria-label="Oynatıcıyı kapat" title="Kapat"><X aria-hidden /></button>
    </div>
  );
}

/**
 * Bağlantı koptu (tasarım S17): çevrimdışıyken ve ders indirilmemişken oynatıcının üstünde uyarı kartı.
 * "Ses mm:ss'de durdu" (arabellek bitip bekliyorsa) ya da arabellekte kalan süre; bağlantı gelince "Tekrar dene"
 * sesi kaldığı yerden yeniden yükler. İndirilmiş derste kart çıkmaz (çevrimdışı kesintisiz çalar).
 */
function BaglantiKoptu() {
  const key = useCd((s) => s.key);
  const t = useCd((s) => Math.floor(s.t));
  const bekliyor = useCd((s) => s.bekliyor);
  const { kayit } = useCdCevrimdisi(key || '');
  const [cevrimici, setCevrimici] = useState(() => typeof navigator === 'undefined' || navigator.onLine);
  const [koptu, setKoptu] = useState(false);
  useEffect(() => {
    const on = () => setCevrimici(true);
    const off = () => { setCevrimici(false); setKoptu(true); };
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  useEffect(() => { if (!cevrimici) setKoptu(true); }, [cevrimici]);
  if (!key || kayit || !koptu) return null;
  const tampon = Math.round(cdTampon());
  return (
    <div className={`cd-baglanti${cevrimici ? ' is-geldi' : ''}`} role="status">
      <WifiOff aria-hidden />
      <div>
        <b>{cevrimici ? 'Bağlantı geri geldi' : bekliyor || tampon < 1 ? `Ses ${fmtSure(t)}'de durdu` : 'Bağlantı koptu'}</b>
        <small>{cevrimici ? 'Kaldığın yerden sürdürebilirsin.' : tampon >= 1 ? `Arabellekte ${tampon} sn kaldı. Dersi indirirsen kesintisiz dinlersin.` : 'Bağlantı gelince kaldığın yerden sürer. Dersi indirirsen kesintisiz dinlersin.'}</small>
      </div>
      <button type="button" onClick={() => { cdYenidenDene(); if (navigator.onLine) setKoptu(false); }} disabled={!cevrimici}>Tekrar dene</button>
      {cevrimici && <button type="button" className="cd-baglanti-x" onClick={() => setKoptu(false)} aria-label="Kapat"><X aria-hidden /></button>}
    </div>
  );
}
