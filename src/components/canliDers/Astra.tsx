import {soruPlani} from './klinikAkis';
import { CdKlinikAkis, KlinikSoruTercihi } from './CdKlinikAkis';
import { Maximize2, Minimize2, SlidersHorizontal, ChevronLeft } from 'lucide-react';
import { useStudyoBagla } from '../v15/astra/oynatici';
import { YanMenuDugmesi } from '../v15/astra/YanMenuDugmesi';
import { pathFor, navigateTo, linkClick } from '../../router';
import { cdTerimKatmani } from './CdTerimKatman';
import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CircleHelp,
  Headphones,
  MonitorPlay,
  NotebookPen,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  type CdDetay,
  cdParagrafSinirlari,
  cdKonusulanKarakter,
  cdCumleyeGit,
  cdDuraklat,
  useCd,
  cdDurum,
  cdToggle,
} from './canliDersStore';
import { baglam, dizin, id, rehber, sade, type Satir } from './astraModel';
import './astra.css';
import { AstraAnlat } from './AstraAnlat';

const AstraIndir = React.lazy(() => import('./AstraIndir'));
function Cumle({ satir, ders }: { satir: Satir; ders: string }) {
  const c = useCd((st) =>
    st.key === ders && st.aktif === satir.i && st.cumle === satir.c
      ? (cdKonusulanKarakter()?.c ?? -1)
      : -1,
  );
  const t = satir.metin;
  const pos = c - satir.bosluk;
  if (pos < 0) return <p>{t}</p>;
  const a = t.lastIndexOf(' ', pos) + 1;
  const b = t.indexOf(' ', pos + 1);
  const son = b < 0 ? t.length : b;
  return (
    <p>
      {t.slice(0, a)}
      <mark>{t.slice(a, son)}</mark>
      {t.slice(son)}
    </p>
  );
}

const modes = [
  ['Dinle', Headphones],
  ['İzle', MonitorPlay],
  ['Çalış', NotebookPen],
] as const;
type Panel = 'Anlamadım' | 'Tekrar' | 'Ara' | null;
type Props = {
  detay: CdDetay;
  pdf: ((hedef: (sayfa: number) => void) => React.ReactNode) | null;
  kapali: boolean;
  daralt: (v: boolean) => void;
  deneyBar?: { tam: boolean; tamDegis: () => void; bolum: () => void; menu: () => void };
};
function oku(key: string): string[] {
  try {
    const a: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(a)) return a.filter((k) => typeof k === 'string');
  } catch {
    /* Tarayıcı kalıcı depolamaya izin vermeyebilir. */
  }
  return [];
}
export default function Astra({ detay: d, pdf, kapali, daralt, deneyBar: bar }: Props) {
  const [mod, setMod] = useState(pdf ? 1 : 0);
  const [pdfSayfa, setPdfSayfa] = useState<number>();
  const [sekme, sec] = useState('Canlı Anlatım');
  const [limit, setLimit] = useState(32);
  const [elle, setElle] = useState(false);
  const atlama = useCd(st => st.key === d.key ? st.atlama : 0);
  useEffect(() => { setElle(false); }, [atlama]);
  const [panel, setPanel] = useState<Panel>(null);
  const [query, setQuery] = useState('');
  const [uyari, setUyari] = useState('');
  const [sabit, setSabit] = useState<Satir | null>(null);
  const aktif = useCd((st) =>
    st.key === d.key ? st.aktif + '.' + st.cumle : '',
  );
  const cozum = useCd(st=>st.key===d.key && st.sonBolum?.asama==='cozum');
  const rows = useMemo(() => {
    const plan=soruPlani(d);
    return dizin(d, cdParagrafSinirlari).filter(r=>plan.has(r.i)===cozum);
  }, [d,cozum]);
  const positions = useMemo(
    () => new Map(rows.map((x, i) => [id(x), i])),
    [rows],
  );
  const ix = positions.get(aktif) ?? 0;
  const s = sabit || rows[ix];
  useStudyoBagla(d.key, kapali || !s ? undefined : bar?.bolum);
  const localKey =
    'medsor:astra:1:' + d.key + ':' + (d.varyantlar[0]?.id ?? '');
  const [pins, setPins] = useState(() => oku(localKey));
  const [kalici, setKalici] = useState(true);
  const kutu = useRef<HTMLDivElement>(null);
  const geri = useRef<HTMLButtonElement | null>(null);
  const odak = useRef<HTMLDivElement>(null);
  const devam = useRef(false);
  const ara = sade(query.trim());
  const sonuc = useMemo(
    () =>
      panel === 'Ara'
        ? rows.filter((x) => x.ara.includes(ara))
        : panel === 'Tekrar'
          ? rows.filter((x) => pins.includes(id(x)))
          : [],
    [rows, ara, panel, pins],
  );
  useEffect(() => {
    if (panel) {
      odak.current?.scrollTo(0, 0);
      (odak.current?.querySelector('input') || odak.current)?.focus({
        preventScroll: true,
      });
    }
  }, [panel]);
  useEffect(() => {
    if (panel || mod !== 2 || kapali) return;
    const el = kutu.current,
      node = el?.querySelector<HTMLElement>('[data-pos="' + ix + '"]');
    el?.querySelector('[aria-current]')?.removeAttribute('aria-current');
    node?.setAttribute('aria-current', 'true');
    if (elle) return;
    if (el && node) el.scrollTop = node.offsetTop - el.clientHeight / 3;
  }, [mod, ix, panel, kapali, elle, rows]);
  const deney = !!bar;
  const onem = useMemo(() => {
    const secili = new Set<string>();
    if (deney && d.vurgu) for (const x of rows) {
      if (d.vurgu[x.i]?.some(([a,b,t]) => t === 'c' && x.bas < b && x.bas + x.metin.length > a)) secili.add(id(x));
    }
    return secili;
  }, [deney, d, rows]);
  const metin = useMemo(
    () =>
      mod === 2
        ? rows.map((x, n) => (
            <React.Fragment key={id(x)}>
              {x.baslik !== rows[n - 1]?.baslik && <h3>{x.baslik}</h3>}
              <button data-pos={n} className={onem.has(id(x)) ? 'am-onem' : undefined}>{x.metin}</button>
            </React.Fragment>
          ))
        : null,
    [mod, rows, onem],
  );
  useEffect(() => setLimit(32), [ara, panel]);
  if (kapali || !s)
    return (
      <button className="cd-btn" onClick={() => daralt(false)}>
        ASTRA görünümü
      </button>
    );
  const guide = rehber(d.key, s, rows);
  const { destek, once } =
    panel === 'Anlamadım' ? baglam(s, rows) : { destek: null, once: null };
  const pin = (x: Satir, add = true) => {
    const next = add
      ? [...new Set([...pins, id(x)])]
      : pins.filter((k) => k !== id(x));
    setPins(next);
    try {
      localStorage.setItem(localKey, JSON.stringify(next));
      setKalici(true);
    } catch {
      setKalici(false);
    }
  };
  function kapat(resume = true) {
    setPanel(null);
    setSabit(null);
    setUyari('');
    const st = cdDurum();
    if (resume && devam.current && st.key === d.key && !st.playing) cdToggle();
    devam.current = false;
    requestAnimationFrame(() => geri.current?.focus({ preventScroll: true }));
  }
  function ac(p: Panel, button: HTMLButtonElement) {
    if (p === panel) {
      kapat();
      return;
    }
    if (!panel) {
      geri.current = button;
      devam.current = cdDurum().key === d.key && cdDurum().playing;
      if (devam.current) cdDuraklat();
      setSabit(s);
    }
    if (p === 'Anlamadım') pin(s);
    setPanel(p);
    setUyari('');
  }
  function git(x: Satir) {
    if (!cdCumleyeGit(d.key, x.i, x.c)) {
      setUyari('Ses konumu henüz hazır değil. Dersi başlatıp tekrar dene.');
      return;
    }
    setElle(false);
    if (panel) kapat(false);
    setUyari('');
  }
  const geriYol = pathFor('ders_detay', d.key);
  const bolum = d.bolumler.findIndex(b => b.paragraflar.some(p => p.i === s.i));
  const alinti = (x: Satir) => (
    <button className="as-alinti" onClick={() => git(x)}>
      <RotateCcw size={15} />
      {x.metin}
    </button>
  );
  const adim = guide.adimlar.length > 1 && (
    <div className="as-yol" role="group" aria-label="İlgili kavramlara git">
      {guide.adimlar[0]?.ad === 'Sentetaz' && (
        <svg
          className="as-folat"
          viewBox="0 0 330 80"
          role="img"
          aria-label="Sülfametoksazol sentetazı, trimetoprim redüktazı engeller. Tetrahidrofolat üretimi aksar."
        >
          <path
            d="M24 52 H306 m-9 -5 9 5 -9 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          {['Sülfametoksazol', 'Trimetoprim'].map((ad, n) => (
            <g
              key={ad}
              transform={'translate(' + (70 + 110 * n) + ' 0)'}
              className={guide.adimlar[n]?.aktif ? 'as-active' : ''}
            >
              <text x="0" y="17" textAnchor="middle">
                {ad}
              </text>
              <path
                d="M0 24 V43 M-12 43H12"
                stroke="currentColor"
                strokeWidth="3"
              />
              <circle cx="0" cy="52" r="5" fill="currentColor" />
              <text x="0" y="73" textAnchor="middle">
                {n ? 'Redüktaz' : 'Sentetaz'}
              </text>
            </g>
          ))}
          <text x="277" y="73" textAnchor="middle">
            Tetrahidrofolat
          </text>
        </svg>
      )}
      {guide.adimlar.map(({ hedef, ad, aktif }, n) => (
        <button key={n} aria-current={aktif} onClick={() => git(hedef)}>
          <span>{n + 1}</span>
          {ad}
        </button>
      ))}
    </div>
  );
  const sayfa = mod === 1 ? pdfSayfa : s.sayfa;
  const okunan = <>
    <small>
      <Sparkles size={14} /> {s.baslik}
      {sayfa && ' · s. ' + sayfa}
    </small>
    <Cumle satir={s} ders={d.key} />
  </>;
  return (
    <section
      className="astra"
      aria-label="ASTRA ders stüdyosu"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && panel) {
          e.stopPropagation();
          kapat();
        }
      }}
    >
      <div className="as-bar">
        {bar ? <div className="am-ders-ad">
          {!bar.tam && <YanMenuDugmesi />}
          {!bar.tam && <a href={geriYol} aria-label="Geri" onClick={linkClick(() => {
            if ((window as Window & { __icGezinti?: boolean }).__icGezinti && history.length > 1) history.back();
            else navigateTo(geriYol);
          })}><ChevronLeft size={20} /></a>}
          <strong title={d.baslik}>{d.baslik}</strong>
          {bolum >= 0 && d.bolumler.length > 1 && <button onClick={bar.bolum} aria-label="Bölümleri aç" aria-haspopup="dialog">Part {bolum+1}/{d.bolumler.length}</button>}
        </div> : <button
          className="as-brand"
          onClick={() => {
            kapat();
            daralt(true);
          }}
          title="Klasik görünüme dön"
          aria-label="Klasik görünüme dön"
        >
          <ArrowLeft size={15} /> {d.key.endsWith('-astra-v3') ? 'ASTRA v3' : d.key.endsWith('-astra-v2') ? 'ASTRA v2' : 'ASTRA'}
        </button>}
        <KlinikSoruTercihi detay={d} />
        <div className="as-modes">
          {modes.map(([name, Icon], i) => (
            <button
              key={name}
              disabled={i === 1 && !pdf}
              aria-pressed={!panel && mod === i}
              onClick={() => {
                if (panel) kapat();
                setMod(i);
              }}
            >
              <Icon size={16} />
              {name}
            </button>
          ))}
        </div>
        <button
          aria-label="Derste ara"
          aria-pressed={panel === 'Ara'}
          onClick={(e) => ac('Ara', e.currentTarget)}
        >
          <Search size={17} />
        </button>
        <button
          aria-label={'Tekrar listesi, ' + pins.length}
          aria-pressed={panel === 'Tekrar'}
          onClick={(e) => ac('Tekrar', e.currentTarget)}
        >
          <Bookmark size={16} />
          {pins.length}
        </button>
        {bar && <>
          <button title="Ders seçenekleri" aria-label="Ders seçenekleri" aria-haspopup="dialog" onClick={bar.menu}><SlidersHorizontal size={18} /></button>
          <button aria-label={bar.tam ? 'Tam ekrandan çık' : 'Tam ekran'} onClick={bar.tamDegis}>
            {bar.tam ? <><Minimize2 size={18} /><span>Çıkış</span></> : <Maximize2 size={18} />}
          </button>
        </>}
      </div>
      {uyari && <small role="alert">{uyari}</small>}
      {!kalici && (
        <small role="status">
          Tekrar listesi yalnızca bu oturumda saklanıyor.
        </small>
      )}
      {panel ? (
        <div className="as-scroll" ref={odak} tabIndex={-1}>
          <div className={panel === 'Anlamadım' ? 'as-inner as-destek' : 'as-inner'}>
            <div className="as-row">
              <h2>{panel === 'Anlamadım' ? 'Cümleyi açıkla' : panel}</h2>
              <button onClick={() => kapat()}>
                <X size={16} /> Derse dön
              </button>
            </div>
            {panel === 'Anlamadım' ? (
              <>
                <small>
                  {s.baslik} {s.sayfa && ' · Kaynak s. ' + s.sayfa}
                </small>

                <AstraAnlat key={d.key + ':' + id(s)} detay={d} satir={s} rows={rows} mekanizma={adim} />
                <button className="as-replay" onClick={() => git(s)}><RotateCcw size={16} /> Seçili cümleyi dinle</button>
                {destek && (
                  <>
                    <small>Aynı paragraftan dinle</small>
                    {alinti(destek)}
                  </>
                )}
                <div className="as-actions">
                  {once && once !== destek && (
                    <button onClick={() => git(once)}>
                      <RotateCcw size={16} /> Önceki cümleden dinle
                    </button>
                  )}
                  <button onClick={() => pin(s, !pins.includes(id(s)))}>
                    <Check size={15} />
                    {pins.includes(id(s))
                      ? 'Tekrara eklendi · çıkar'
                      : 'Tekrara ekle'}
                  </button>
                </div>
              </>
            ) : (
              <>
                {panel === 'Ara' ? (
                  <input
                    type="search"
                    aria-label="Ders metninde ara"
                    placeholder="Terim veya cümle ara"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                ) : (
                  <p>
                    Zorlandığın cümleler bu tarayıcıda saklanır. Dinlemek için
                    cümleyi seç.
                  </p>
                )}
                <small>
                  {sonuc.length
                    ? sonuc.length + ' cümle'
                    : panel === 'Ara'
                      ? 'Eşleşme bulunamadı.'
                      : 'Henüz kayıt yok.'}
                </small>
                {sonuc.slice(0, limit).map((x) => (
                  <div className="as-row" key={id(x)}>
                    {alinti(x)}
                    {panel === 'Tekrar' && (
                      <button
                        aria-label="Listeden çıkar"
                        onClick={() => pin(x, false)}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
                {sonuc.length > limit && (
                  <button onClick={() => setLimit((n) => n + 32)}>
                    Daha fazla göster
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className={'as-body as-mod' + mod}>
            {mod === 1 && <div className="as-sheet">{pdf?.(setPdfSayfa)}</div>}
            {mod === 2 && (
              <div
                className="as-list"
                ref={kutu}
                onWheel={() => setElle(true)}
                onTouchMove={() => setElle(true)}
                onClick={(e) => {
                  const n = (e.target as Element).closest('button')?.dataset
                    .pos;
                  if (n && rows[Number(n)]) git(rows[Number(n)]);
                }}
              >
                {metin}
              </div>
            )}
            <div className="as-reading">
              {bar && <div className="am-sekmeler" role="group" aria-label="Ders içeriği">
                {['Canlı Anlatım', 'Notlarım', 'Kavramlar'].map(ad =>
                  <button key={ad} aria-pressed={sekme === ad} onClick={() => sec(ad)}>{ad}</button>)}
                {aktif && sekme === 'Canlı Anlatım' && <span>Senkron</span>}
              </div>}
              {bar && sekme !== 'Canlı Anlatım' ?
                <DersEk detay={d} notlar={sekme === 'Notlarım'} satir={s} /> :
              <div className="as-now" key={id(s)}>
                {bar && rows[ix-1] && <button className="am-komsu" onClick={() => git(rows[ix-1])}>{rows[ix-1].metin}</button>}
                {bar ? <div className={onem.has(id(s)) ? "am-okunan am-onem" : "am-okunan"}>{okunan}</div> : okunan}
                {adim}
                <CdKlinikAkis detay={d} i={s.i} />
                {bar && rows[ix+1] && <button className="am-komsu" onClick={() => git(rows[ix+1])}>{rows[ix+1].metin}</button>}
                {mod === 0 && (
                  <React.Suspense fallback={null}>
                    <AstraIndir ders={d.key} />
                  </React.Suspense>
                )}
              </div>}
              <div
                className="as-foot"
                role="group"
                aria-label="Cümle işlemleri"
              >
                {mod === 2 && elle && (
                  <button onClick={() => setElle(false)}>Takibe dön</button>
                )}
                <button
                  onClick={() => git(s)}
                  aria-label="Cümleyi tekrar dinle"
                >
                  <RotateCcw size={17} />
                </button>
                <button
                  className="as-help"
                  onClick={(e) => ac('Anlamadım', e.currentTarget)}
                >
                  <CircleHelp size={18} /> Anlamadım
                </button>
                <button
                  aria-label="Tekrara kaydet"
                  aria-pressed={pins.includes(id(s))}
                  onClick={() => pin(s, !pins.includes(id(s)))}
                >
                  <Bookmark size={17} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function DersEk({ detay, notlar, satir }: { detay: CdDetay; notlar: boolean; satir: Satir }) {
  const terimler = useMemo(() => {
    const katman = cdTerimKatmani(detay.terim, detay.kisaltma);
    const sonuc = new Map<string, string>();
    for (const dosya of Object.values(katman || {})) {
      for (const sayfa of Object.values(dosya)) {
        for (const x of sayfa.t) sonuc.set(x.t, x.a);
      }
    }
    return Array.from(sonuc);
  }, [detay]);
  const anahtar = 'medsor:astra:not:' + detay.key;
  const [not, yaz] = useState(() => {
    try { return localStorage.getItem(anahtar) || ''; } catch { return ''; }
  });
  const [hata, bildir] = useState(false);
  if (notlar) return <div className="am-ek">
    <label htmlFor="am-not">Ders notum</label>
    <textarea id="am-not" placeholder="Bu dersle ilgili notlarını yaz" value={not} onChange={e => {
      yaz(e.target.value);
      try { localStorage.setItem(anahtar, e.target.value); bildir(false); } catch { bildir(true); }
    }} />
    <small role="status">{hata ? 'Not kaydedilemedi. Kapatmadan önce kopyala.' : 'Yalnızca bu tarayıcıda saklanır.'}</small>
  </div>;
  return <dl className="am-ek">{terimler.length ? terimler.map(([ad, aciklama]) =>
    <React.Fragment key={ad}><dt>{ad}</dt><dd>{aciklama}</dd></React.Fragment>
  ) : <><dt>{satir.baslik}</dt><dd>Bu derste ayrı bir kavram listesi yok. Cümlenin bağlamını görmek için Anlamadım’ı seç.</dd></>}</dl>;
}
