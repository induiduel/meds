import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, BookOpen, BookOpenCheck, Brain, Check, ChevronLeft, ChevronRight, Columns2, Filter, Headphones, Heart, History, Layers, Link2, ListChecks,
  BarChart3, FileDown, Network, Pause, Play, Printer, Timer, ArrowDown, Stethoscope, RotateCcw, Search, Shuffle, Sparkles, Star, Table2, Target, TriangleAlert, X,
} from 'lucide-react';
import { linkClick, navigateTo } from '../../../../router';
import { useV15Baslik } from '../../baslik';
import { EkMd, useSira } from '../ekOrtak';
import type { EkModul } from '../ekVeri';
import {
  ALANLAR, adGizle, alanDeger, useBaskiModu, aramaMetni, atlasYukle, disMi, durumOku, durumYaz, iliskiYukle, katla, sonaEkle, temiz,
  type Alan, type AtlasDurum, type Ilac, type IlacAile, type IlacAtlasVeri, type IlacIliski, type IliskiSoru,
} from './ilacVeri';
import '../../../../styles/v15/ilac-atlasi.css';
import { yazdir } from './yazdir';

const IlacEk = React.lazy(() => import('./IlacEk'));

/**
 * v15 · Farmakoloji ilaç atlası (ek modül). Adres: /dersler/ek-moduller/kurul<N>/<modül>/<bölüm>/<öğe>.
 * Bölümler: '' atlas (arama + süzgeç) · ilac · aile · kavram (hastalık/belirti) · tablolar · olustur (dinamik tablo)
 * · calis (kart + "Hangi ilaç?") · anlatim (EMA sesli) · cikmis (çıkmış haritası ve ezber önceliği).
 */
type Bolum = '' | 'ilac' | 'aile' | 'kavram' | 'tablolar' | 'olustur' | 'calis' | 'anlatim' | 'cikmis' | 'karsilastir' | 'analiz' | 'klinik' | 'reseptor' | 'disa';
export interface Ctx { v: IlacAtlasVeri; m: EkModul; yol: (b?: Bolum, k?: string | null) => string; ilac: Map<string, Ilac>; aile: Map<string, IlacAile>; adla: Map<string, Ilac> }

export const Bag: React.FC<{ to: string; className?: string; children: React.ReactNode; title?: string }> = ({ to, children, ...p }) => (
  <a href={to} onClick={linkClick(() => navigateTo(to))} {...p}>{children}</a>
);

/** Liste maddesi: dış kaynak rozeti + metindeki ilaç adlarını bağlantıya çevirme */
export const Madde: React.FC<{ s: string; c: Ctx; haric?: string }> = ({ s, c, haric }) => {
  const parca = useMemo(() => ilacBagla(temiz(s), c, haric), [s, c, haric]);
  return <>{parca}{disMi(s) && <span className="ia-dis" title="Ders notunda yok; genel tıp/TUS kaynağından eklendi">dış kaynak</span>}</>;
};
let adDesen: { re: RegExp; ctx: Ctx } | null = null;
function ilacBagla(t: string, c: Ctx, haric?: string): React.ReactNode[] {
  if (!adDesen || adDesen.ctx !== c) {
    const adlar = [...c.adla.keys()].filter((a) => a.length > 3).sort((a, b) => b.length - a.length).map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    adDesen = { re: new RegExp(`(?<![\\p{L}])(${adlar.join('|')})(?![\\p{L}])`, 'giu'), ctx: c };
  }
  const out: React.ReactNode[] = [];
  let son = 0;
  for (const m of t.matchAll(adDesen.re)) {
    const i = c.adla.get(katla(m[0]));
    if (!i || i.id === haric) continue;
    out.push(t.slice(son, m.index));
    out.push(<Bag key={out.length} to={c.yol('ilac', i.id)} className="ia-ilacbag">{m[0]}</Bag>);
    son = (m.index || 0) + m[0].length;
  }
  out.push(t.slice(son));
  return out;
}
export const Liste: React.FC<{ d: string[]; c: Ctx; haric?: string; kisa?: number }> = ({ d, c, haric, kisa }) => {
  const [hepsiAcik, setHepsi] = useState(false);
  const hepsi = useBaskiModu() || hepsiAcik;
  const l = kisa && !hepsi && d.length > kisa + 1 ? d.slice(0, kisa) : d;
  return (
    <>
      <ul className="ia-liste">{l.map((s, i) => <li key={i} className={disMi(s) ? 'is-dis' : undefined}><Madde s={s} c={c} haric={haric} /></li>)}</ul>
      {l.length < d.length && <button type="button" className="ia-dahafazla" onClick={() => setHepsi(true)}>+{d.length - l.length} madde daha</button>}
    </>
  );
};
export const Onem: React.FC<{ n: number }> = ({ n }) => (
  <span className={`ia-onem is-${n}`} title={n === 3 ? 'Çıkmışta soruldu / notta vurgulu' : n === 2 ? 'Ayrıntılı anlatıldı' : 'Kısa geçti'}>
    {Array.from({ length: 3 }, (_, i) => <Star key={i} aria-hidden className={i < n ? 'is-dolu' : ''} />)}
    <span className="ia-sr">önem {n}/3</span>
  </span>
);

type AtlasProps = { m: EkModul; b: string; konu: string | null; yol: (b?: string, k?: string | null) => string };
/** Sayfa başlığı (PDF dosya adı): sayfanın h1'i, yoksa üst çubuk başlığı */
const sayfaBasligi = () => (document.querySelector('.ekm.ia h1')?.textContent || document.title.split('·')[0] || 'İlaç Atlası').trim();
/** Her sayfada: o sayfanın tamamını yazdırır (PDF oluşturucu sayfası kendi düğmesini kullanır) */
const SayfaPdf: React.FC = () => (
  <button type="button" className="ia-pdf" onClick={() => void yazdir('.ekm.ia', sayfaBasligi())} aria-label="Bu sayfayı PDF olarak yazdır" title="Bu sayfayı PDF olarak yazdır">
    <Printer aria-hidden /> <span>PDF</span>
  </button>
);
/** Bant başlığında: yalnız o bölümü yazdırır */
const BantPdf: React.FC = () => (
  <button type="button" className="ia-bant-pdf" aria-label="Bu bölümü PDF olarak yazdır" title="Bu bölümü PDF olarak yazdır"
    onClick={(e) => {
      const bolum = e.currentTarget.closest('.ia-grup, .ia-bolum, section');
      const ad = e.currentTarget.parentElement?.firstChild?.parentElement?.textContent?.replace(/\d+ (madde|soru).*$/, '').trim() || 'Bölüm';
      void yazdir(bolum, `${sayfaBasligi()} · ${ad}`);
    }}><Printer aria-hidden /></button>
);

export default function IlacAtlasi(p: AtlasProps) {
  return <><IlacAtlasiIc {...p} />{p.b !== 'disa' && <SayfaPdf />}</>;
}

function IlacAtlasiIc({ m, b, konu, yol }: AtlasProps) {
  const [v, setV] = useState<IlacAtlasVeri | null>(null);
  const [hata, setHata] = useState(false);
  useEffect(() => { atlasYukle().then(setV, () => setHata(true)); }, []);
  const c = useMemo<Ctx | null>(() => {
    if (!v) return null;
    const adla = new Map<string, Ilac>();
    v.ilaclar.forEach((i) => [i.ad, ...i.diger_adlar].forEach((a) => { if (!adla.has(katla(a))) adla.set(katla(a), i); }));
    return { v, m, yol: yol as Ctx['yol'], ilac: new Map(v.ilaclar.map((i) => [i.id, i])), aile: new Map(v.aileler.map((a) => [a.id, a])), adla };
  }, [v, m, yol]);
  useEffect(() => { window.scrollTo?.(0, 0); }, [b, konu]);
  if (hata) return <div className="ekm"><p className="ekm-bos v15-card">İlaç atlası yüklenemedi.</p></div>;
  if (!c) return <div className="ekm"><span className="v15-skel ekm-skel" aria-hidden /></div>;
  const ilac = konu ? c.ilac.get(konu) : undefined;
  if (b === 'ilac' && ilac) return <IlacSayfa key={ilac.id} c={c} i={ilac} />;
  if (b === 'aile' && konu && c.aile.get(konu)) return <AileSayfa key={konu} c={c} a={c.aile.get(konu)!} />;
  if (b === 'kavram') return <KavramSayfa key={konu || '-'} c={c} id={konu} />;
  if (b === 'tablolar') return <Tablolar c={c} />;
  if (b === 'olustur') return <Olustur c={c} />;
  if (b === 'calis') return <Calis c={c} />;
  if (b === 'anlatim') return <Anlatimlar key={konu || '-'} c={c} id={konu} />;
  if (b === 'cikmis') return <CikmisHaritasi c={c} />;
  if (b === 'analiz' || b === 'klinik' || b === 'reseptor' || b === 'disa') {
    return <React.Suspense fallback={<div className="ekm"><span className="v15-skel ekm-skel" aria-hidden /></div>}><IlacEk c={c} b={b} konu={konu} /></React.Suspense>;
  }
  if (b === 'karsilastir') return <Karsilastir key={konu || '-'} c={c} ids={(konu || '').split(',').filter((x) => c.ilac.has(x)).slice(0, 4)} />;
  return <Atlas c={c} />;
}

/* ——— ana sayfa: arama + süzgeç + aile ağacı ——— */
const SIRA = { aile: 'Aileye göre', onem: 'Sınav önemine göre', cikmis: 'Çıkmış sayısına göre', ad: 'A–Z' } as const;
const Atlas: React.FC<{ c: Ctx }> = ({ c }) => {
  const { v } = c;
  useV15Baslik({ baslik: c.m.ozet.ad, alt: `Kurul ${c.m.ozet.kurul} · ${v.ilaclar.length} ilaç`, geri: '/dersler/ek-moduller/kurul' + c.m.ozet.kurul });
  const sp = new URLSearchParams(location.search);
  const [q, setQ] = useState(sp.get('q') || '');
  const [ders, setDers] = useState(sp.get('ders') || '');
  const [onem, setOnem] = useState(0);
  const [yalnizCikmis, setYalnizCikmis] = useState(false);
  const [sira, setSira] = useState<keyof typeof SIRA>('aile');
  const [listeAcik, setListeAcik] = useState(false);
  const metin = useMemo(() => new Map(v.ilaclar.map((i) => [i.id, aramaMetni(i, c.aile.get(i.aile))])), [v, c]);
  const sonuc = useMemo(() => {
    const t = katla(q.trim()).split(/\s+/).filter(Boolean);
    let r = v.ilaclar.filter((i) => (!ders || i.dersler.includes(ders)) && i.onem >= onem && (!yalnizCikmis || i.cikmis.length) && t.every((x) => metin.get(i.id)!.includes(x)));
    if (sira === 'onem') r = [...r].sort((a, b) => b.onem - a.onem || b.cikmis.length - a.cikmis.length);
    if (sira === 'cikmis') r = [...r].sort((a, b) => b.cikmis.length - a.cikmis.length || b.onem - a.onem);
    if (sira === 'ad') r = [...r].sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
    return r;
  }, [v, q, ders, onem, yalnizCikmis, sira, metin]);
  const gruplar = useMemo(() => {
    if (sira !== 'aile') return null;
    const g = new Map<string, Ilac[]>();
    sonuc.forEach((i) => g.set(i.aile, [...(g.get(i.aile) || []), i]));
    const ust = new Map<string, [IlacAile, Ilac[]][]>();
    v.aileler.forEach((a) => { const l = g.get(a.id); if (l) ust.set(a.ust || a.ad, [...(ust.get(a.ust || a.ad) || []), [a, l]]); });
    return [...ust.entries()];
  }, [sonuc, sira, v]);
  const kavramEsle = useMemo(() => {
    const t = katla(q.trim());
    return t.length < 3 ? [] : v.kavramlar.filter((k) => katla(k.ad).includes(t)).slice(0, 8);
  }, [q, v]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key !== '/' || /input|textarea|select/i.test((e.target as HTMLElement)?.tagName || '')) return;
      e.preventDefault(); document.querySelector<HTMLInputElement>('.ia-ara input')?.focus();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);
  const cikmisN = v.ilaclar.reduce((t, i) => t + (i.cikmis.length ? 1 : 0), 0);
  return (
    <div className="ekm ia">
      <header className="ia-kapak v15-card">
        <span className="ekm-tur">{c.m.ozet.tur} · Kurul {c.m.ozet.kurul}</span>
        <h1>{c.m.ozet.ad}</h1>
        <p>{c.m.ozet.aciklama}</p>
        <ul className="ekm-sayac" role="list">
          <li><b>{v.ilaclar.length}</b> ilaç</li><li><b>{v.aileler.length}</b> ilaç ailesi</li><li><b>{v.dersler.length}</b> ders</li>
          <li><b>{cikmisN}</b> ilaç çıkmışta</li><li><b>{v.tablolar.length}</b> tablo</li><li><b>{v.anlatimlar.length}</b> sesli anlatım</li>
        </ul>
      </header>

      <nav className="ia-modlar" aria-label="Çalışma yolları">
        {([
          ['cikmis', Target, 'Neye çalışmalıyım?', 'Çıkmış haritası, ezber önceliği'],
          ['calis', Brain, 'Hızlı tekrar', 'Kartlar ve "Hangi ilaç?" testi'],
          ['anlatim', Headphones, 'Sesli anlatımlar', 'EMA ile mekanizma ve ayrımlar'],
          ['tablolar', Table2, 'Hazır tablolar', 'Notlardaki karşılaştırmalar'],
          ['olustur', Layers, 'Tablo oluştur', 'İlaçları ve sütunları sen seç'],
          ['kavram', Link2, 'Hastalık ve belirti', 'Hastalıktan ilaca git'],
          ['karsilastir', Columns2, 'Karşılaştır', 'İki-dört ilacı yan yana koy'],
          ['analiz', BarChart3, 'Çıkmış analisti', 'Ne, nasıl, hangi ilaçtan soruldu'],
          ['klinik', Stethoscope, 'Klinik sorular', 'Vaka şeması, sesli giriş, çözümlü'],
          ['reseptor', Network, 'Reseptör ve mekanizma', 'Hedefe göre kategorili anlatım'],
          ['disa', FileDown, 'PDF oluştur', 'Her aşaması seçilebilir dışa aktarım'],
        ] as const).map(([b, Ic, ad, ack]) => (
          <Bag key={b} to={c.yol(b)} className="ia-mod v15-card"><Ic aria-hidden /><b>{ad}</b><span>{ack}</span></Bag>
        ))}
      </nav>

      <SonFav c={c} />

      <section className="ia-arama v15-card" aria-label="İlaç ara">
        <label className="ia-ara"><Search aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="İlaç, hastalık, belirti, reseptör, yan etki… (ör. miyozis, GABA, status)" aria-label="Atlasta ara" />
          {q && <button type="button" onClick={() => setQ('')} aria-label="Aramayı temizle"><X aria-hidden /></button>}
        </label>
        <div className="ia-suzgec"><Filter aria-hidden />
          <select value={ders} onChange={(e) => setDers(e.target.value)} aria-label="Ders">
            <option value="">Tüm dersler</option>
            {v.dersler.map((d) => <option key={d.key} value={d.key}>{d.ad}</option>)}
          </select>
          <select value={onem} onChange={(e) => setOnem(Number(e.target.value))} aria-label="Önem">
            <option value={0}>Her önem</option><option value={2}>★★ ve üstü</option><option value={3}>Yalnız ★★★</option>
          </select>
          <select value={sira} onChange={(e) => setSira(e.target.value as keyof typeof SIRA)} aria-label="Sıralama">
            {Object.entries(SIRA).map(([k, a]) => <option key={k} value={k}>{a}</option>)}
          </select>
          <label className="ia-kutu"><input type="checkbox" checked={yalnizCikmis} onChange={(e) => setYalnizCikmis(e.target.checked)} /> Çıkmışta sorulanlar</label>
        </div>
        {kavramEsle.length > 0 && (
          <p className="ia-kavramoner">Konu olarak: {kavramEsle.map((k) => <Bag key={k.id} to={c.yol('kavram', k.id)} className="ia-cip">{k.ad} <small>{k.ilaclar.length}</small></Bag>)}</p>
        )}
        <p className="ia-sonucn" aria-live="polite">{sonuc.length} ilaç</p>
      </section>

      {!q.trim() && !ders && !onem && !yalnizCikmis && sira === 'aile' && !listeAcik ? (
        <AileHaritasi c={c} listeAc={() => setListeAcik(true)} />
      ) : gruplar ? gruplar.map(([ust, aileler]) => (
        <section key={ust} className="ia-ust">
          <h2 className="ekm-h2">{ust}</h2>
          {aileler.map(([a, l]) => (
            <div key={a.id} className="ia-aile v15-card" style={{ '--r': ustRenk(a.ust || a.ad) } as React.CSSProperties}>
              <Bag to={c.yol('aile', a.id)} className="ia-aile-bas"><b>{a.ad}</b><span>{l.length} ilaç · aile tablosu</span><ChevronRight aria-hidden /></Bag>
              <IlacSatirlar c={c} l={l} />
            </div>
          ))}
        </section>
      )) : <div className="ia-aile v15-card"><IlacSatirlar c={c} l={sonuc} aileGoster /></div>}
      {!sonuc.length && <p className="ekm-bos v15-card">Bu aramaya uyan ilaç yok. Hastalık ya da belirti adıyla arayabilirsin.</p>}
      <p className="ekm-not">İlaç adlarının tamamı Kurul 2 farmakoloji ders notlarından alındı. <span className="ia-dis">dış kaynak</span> rozetli maddeler ders notunda yoktur; genel tıp ve TUS kaynaklarından eklenmiştir.</p>
    </div>
  );
};
/** Üst başlık (ilaç sınıfı) → renk: aynı sınıfın aileleri her ekranda aynı renkte */
const RENKLER = ['var(--color-accent)', 'var(--color-ai, var(--color-accent))', 'var(--color-ok)', 'var(--color-warn)', 'var(--color-bad)', 'var(--color-clinic, var(--color-accent))'];
export const ustRenk = (ust: string) => RENKLER[[...ust].reduce((t, ch) => (t * 31 + ch.charCodeAt(0)) >>> 0, 7) % RENKLER.length];

/** Aile haritası: ders → ilaç sınıfı → aile kutuları (ilaç sayısı, çıkmış yoğunluğu). Arama/süzgeç yokken listenin yerine. */
const AileHaritasi: React.FC<{ c: Ctx; listeAc: () => void }> = ({ c, listeAc }) => {
  const dersler = useMemo(() => c.v.dersler.map((d) => {
    const aileler = c.v.aileler.filter((a) => a.dersler[0] === d.key).map((a) => {
      const l = c.v.ilaclar.filter((i) => i.aile === a.id);
      return { a, n: l.length, cik: l.reduce((t, i) => t + i.cikmis.length, 0), ust: l.filter((i) => i.onem === 3).slice(0, 3) };
    }).filter((x) => x.n);
    return { d, aileler };
  }).filter((x) => x.aileler.length), [c]);
  const enCok = Math.max(1, ...dersler.flatMap((x) => x.aileler.map((y) => y.cik)));
  return (
    <section className="ia-harita2" aria-label="İlaç aileleri haritası">
      <div className="ia-harita2-bas"><h2>İlaç aileleri</h2>
        <button type="button" className="ia-mini" onClick={listeAc}>Tüm ilaçları liste olarak gör</button></div>
      <p className="ia-harita2-not"><span className="ia-isi" aria-hidden><i /><i /><i /></span> Kutunun alt çubuğu çıkmış soru yoğunluğudur; yıldızlı adlar sınavda en çok sorulanlar.</p>
      {dersler.map(({ d, aileler }) => (
        <div key={d.key} className="ia-harita2-ders">
          <h3>{d.ad}<small>{aileler.reduce((t, x) => t + x.n, 0)} ilaç</small></h3>
          <ul className="ia-aile-izgara" role="list">{aileler.map(({ a, n, cik, ust }) => (
            <li key={a.id} style={{ '--r': ustRenk(a.ust || a.ad) } as React.CSSProperties}>
              <Bag to={c.yol('aile', a.id)} className="ia-aile-kutu">
                {a.ust && <small className="ia-aile-ust">{a.ust}</small>}
                <b>{a.ad}</b>
                {ust.length > 0 && <span className="ia-aile-ilac">{ust.map((i) => `★ ${i.ad}`).join(' · ')}</span>}
                <span className="ia-aile-alt"><span>{n} ilaç{cik ? ` · ${cik} çıkmış` : ''}</span>
                  <span className="ia-isi-cubuk" aria-hidden><i style={{ width: `${Math.max(cik ? 8 : 0, (cik / enCok) * 100)}%` }} /></span></span>
              </Bag>
            </li>))}</ul>
        </div>
      ))}
    </section>
  );
};

/** Son baktıkların + favoriler: hızlı dönüş (cihazda) */
const SonFav: React.FC<{ c: Ctx }> = ({ c }) => {
  const [d] = useState(durumOku);
  const son = d.son.map((x) => c.ilac.get(x)).filter(Boolean) as Ilac[];
  const fav = Object.keys(d.fav).map((x) => c.ilac.get(x)).filter(Boolean) as Ilac[];
  if (!son.length && !fav.length) return null;
  return (
    <section className="ia-sonfav v15-card" aria-label="Son baktıkların ve favoriler">
      {fav.length > 0 && <p className="ia-cipler"><Heart aria-hidden className="ia-sonfav-ic" />{fav.map((i) => <Bag key={i.id} to={c.yol('ilac', i.id)} className="ia-cip">{i.ad}</Bag>)}</p>}
      {son.length > 0 && <p className="ia-cipler"><History aria-hidden className="ia-sonfav-ic" />{son.map((i) => <Bag key={i.id} to={c.yol('ilac', i.id)} className="ia-cip">{i.ad}</Bag>)}</p>}
    </section>
  );
};
export const IlacSatirlar: React.FC<{ c: Ctx; l: Ilac[]; aileGoster?: boolean }> = ({ c, l, aileGoster }) => (
  <ul className="ia-satirlar" role="list">
    {l.map((i) => (
      <li key={i.id}>
        <Bag to={c.yol('ilac', i.id)} className="ia-satir">
          <span className="ia-satir-ad"><b>{i.ad}</b>{i.alt_grup && <small>{i.alt_grup}</small>}{aileGoster && <small>{c.aile.get(i.aile)?.ad}</small>}
            {(i.hedef || i.etki_tipi) && <span className="ia-satir-cip">{i.etki_tipi && <span className="is-tip">{temiz(i.etki_tipi).slice(0, 28)}</span>}{i.hedef && <span>{temiz(i.hedef).slice(0, 34)}</span>}</span>}</span>
          <span className="ia-satir-ayirt">{temiz(i.ayirt_edici[0] || i.mekanizma || '')}</span>
          <span className="ia-satir-rozet">{i.cikmis.length > 0 && <span className="ia-cikmisrozet">{i.cikmis.length} çıkmış</span>}<Onem n={i.onem} /></span>
        </Bag>
      </li>
    ))}
  </ul>
);

/* ——— ilaç kartı ——— */
const KART_BOLUM = [
  ['sinav', 'Sınav'], ['mekanizma', 'Mekanizma'], ['klinik', 'Klinik'], ['guvenlik', 'Güvenlik'], ['kinetik', 'Kinetik'],
  ['bag', 'Bağlantılar'], ['cikmis', 'Çıkmış'],
] as const;
const IlacSayfa: React.FC<{ c: Ctx; i: Ilac }> = ({ c, i }) => {
  const a = c.aile.get(i.aile);
  useV15Baslik({ baslik: i.ad, alt: a?.ad || 'İlaç', geri: c.yol() });
  const kardes = c.v.ilaclar.filter((x) => x.aile === i.aile);
  const sira = kardes.findIndex((x) => x.id === i.id);
  const onceki = sira > 0 ? kardes[sira - 1] : null, sonraki = sira >= 0 && sira < kardes.length - 1 ? kardes[sira + 1] : null;
  const anl = c.v.anlatimlar.filter((x) => x.ilaclar.includes(i.id));
  const [d, setD] = useState<AtlasDurum>(durumOku);
  const [il, setIl] = useState<IlacIliski | null>(null);
  useEffect(() => { sonaEkle(i.id); iliskiYukle().then(setIl, () => undefined); }, [i.id]);
  const isaretle = (k: 'bildim' | 'tekrar' | 'fav') => {
    const y = { ...durumOku(), bildim: { ...d.bildim }, tekrar: { ...d.tekrar }, fav: { ...d.fav } };
    if (y[k][i.id]) delete y[k][i.id];
    else { y[k][i.id] = 1; if (k !== 'fav') delete y[k === 'bildim' ? 'tekrar' : 'bildim'][i.id]; }
    durumYaz(y); setD(y);
  };
  const kavramlar = c.v.kavramlar.filter((k) => k.ilaclar.includes(i.id));
  const ili = il?.ilac[i.id];
  const sorular = (ili?.soru || []).map((q) => [q, il!.soru[q]] as const).filter(([, q]) => q);
  const gecisDers = useMemo(() => {
    const g = new Map<string, { b: string; c: string }[]>();
    (ili?.gecis || []).forEach((x) => g.set(x.d, [...(g.get(x.d) || []), x]));
    return [...g.entries()];
  }, [ili]);
  const L = (k: Alan) => alanDeger(i, k);
  const kutu = (k: Alan, ad: string, sinif = '') => (L(k).length ? <section className={`ia-bolum v15-card ${sinif}`}><h3>{ad}<small className="ia-say">{L(k).length}</small></h3><Liste d={L(k)} c={c} haric={i.id} kisa={5} /></section> : null);
  const say = (...k: Alan[]) => k.reduce((t, x) => t + L(x).length, 0);
  const sure = i.sure || {};
  const hizli: [string, string | undefined][] = [
    ['Kullanım', i.kullanim?.[0]], ['Başlangıç', sure.baslangic], ['Etki süresi', sure.etki_suresi], ['Yarı ömür', sure.yari_omur],
  ];
  const puf = [...(i.sinav_puf || []), ...i.ayirt_edici.filter((x) => !(i.sinav_puf || []).some((y) => katla(y) === katla(x)))];
  const zeh = i.zehirlenme || {};
  const [pufAcikDurum, setPufAcik] = useState(false);
  const pufAcik = useBaskiModu() || pufAcikDurum;
  return (
    <div className="ekm ia ia-kartsayfa">
      <header className="ia-ilac-bas v15-card">
        <div className="ia-yol">
          <Bag to={c.yol()}>Atlas</Bag><ChevronRight aria-hidden />{a && <><span>{a.ust}</span><ChevronRight aria-hidden /><Bag to={c.yol('aile', a.id)}>{a.ad}</Bag></>}
        </div>
        <div className="ia-bas-satir">
          <h1>{i.ad}</h1><Onem n={i.onem} />
          {i.cikmis.length + sorular.length > 0 && <span className="ia-cikmisrozet">{new Set([...i.cikmis.map((q) => q.id), ...sorular.map(([q]) => q)]).size} çıkmış</span>}
          <button type="button" className={`ia-fav${d.fav[i.id] ? ' is-acik' : ''}`} onClick={() => isaretle('fav')} aria-pressed={!!d.fav[i.id]} aria-label="Favorilere ekle"><Heart aria-hidden /></button>
        </div>
        {i.tek_cumle && <p className="ia-tekcumle"><Madde s={i.tek_cumle} c={c} haric={i.id} /></p>}
        {i.diger_adlar.length > 0 && <p className="ia-diger">Diğer adlar: {i.diger_adlar.join(', ')}</p>}
        <p className="ia-meta">{i.alt_grup && <span className="ia-etiket is-tip">{i.alt_grup}</span>}
          {i.dersler.length > 1 ? (
            <details className="ia-meta-ders"><summary>{i.dersler.length} derste geçiyor</summary>{i.dersler.map((k) => c.v.dersler.find((x) => x.key === k)?.ad || k).join(' · ')}</details>
          ) : <span>{c.v.dersler.find((x) => x.key === i.dersler[0])?.ad}</span>}</p>
        <TekBakis c={c} i={i} />
        {hizli.some(([, v]) => v) && (
          <ul className="ia-hizli" role="list">{hizli.filter(([, v]) => v).map(([k, v]) => (
            <li key={k} className={k.startsWith('Antagonist') ? 'is-antidot' : undefined}><small>{k}</small><span><Madde s={v as string} c={c} haric={i.id} /></span></li>))}</ul>
        )}
        <div className="ia-isaret">
          <button type="button" className={d.bildim[i.id] ? 'is-acik' : ''} onClick={() => isaretle('bildim')} aria-pressed={!!d.bildim[i.id]}><Check aria-hidden /> Biliyorum</button>
          <button type="button" className={d.tekrar[i.id] ? 'is-acik is-tekrar' : ''} onClick={() => isaretle('tekrar')} aria-pressed={!!d.tekrar[i.id]}><RotateCcw aria-hidden /> Tekrar edeceğim</button>
          <Bag to={c.yol('klinik', i.id)} className="ia-isaret-bag is-kli"><Stethoscope aria-hidden /> Klinik vakalar</Bag>
          {(i.karistirilan?.[0]?.id || kardes.length > 1) && (
            <Bag to={c.yol('karsilastir', [i.id, i.karistirilan?.find((x) => x.id)?.id || kardes.find((x) => x.id !== i.id)?.id].filter(Boolean).join(','))} className="ia-isaret-bag"><Columns2 aria-hidden /> Karşılaştır</Bag>
          )}
        </div>
      </header>

      <nav className="ia-kartnav" aria-label="Kart bölümleri">
        {KART_BOLUM.map(([id, ad]) => <a key={id} className={`is-n-${id}`} href={`#ia-${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`ia-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{ad}</a>)}
      </nav>

      <section id="ia-sinav" className="ia-bolum ia-ayirt v15-card is-t-sinav">
        <h2 className="ia-bant"><Target aria-hidden /> Sınavda en güçlü noktalar<small className="ia-say">{puf.length} madde</small><BantPdf /></h2>
        {puf.length ? <ol className="ia-puf">{puf.slice(0, pufAcik ? undefined : 6).map((s, n) => <li key={n} className={disMi(s) ? 'is-dis' : undefined}><Madde s={s} c={c} haric={i.id} /></li>)}</ol> : <p>Bu ilaç notta kısa geçiyor.</p>}
        {!pufAcik && puf.length > 7 && <button type="button" className="ia-dahafazla" onClick={() => setPufAcik(true)}>+{puf.length - 6} nokta daha</button>}
        {i.ezber && <p className="ia-ezber"><Sparkles aria-hidden /> {i.ezber}</p>}
        {(i.cikmis_kalip?.length || 0) > 0 && <><h3>Çıkmış soru kalıbı ve tuzak</h3><Liste d={i.cikmis_kalip!} c={c} haric={i.id} /></>}
      </section>
      {(i.karistirilan?.length || 0) > 0 && (
        <section className="ia-bolum v15-card is-t-sinav ia-karis-kutu"><h2 className="ia-bant"><Shuffle aria-hidden /> Karıştırılan ilaçlar<small className="ia-say">{i.karistirilan!.length}</small><BantPdf /></h2>
          <ul className="ia-karis" role="list">{i.karistirilan!.map((x, n) => (
            <li key={n}><span className="ia-karis-ad">{x.id ? <Bag to={c.yol('ilac', x.id)}>{x.ad}</Bag> : x.ad}</span>
              <span><Madde s={x.fark} c={c} haric={i.id} /></span>
              {x.id && <Bag to={c.yol('karsilastir', `${i.id},${x.id}`)} className="ia-mini">Yan yana <Columns2 aria-hidden /></Bag>}</li>))}</ul>
        </section>
      )}

      <section id="ia-mekanizma" className="ia-grup is-t-mek">
        <h2 className="ia-bant"><Network aria-hidden /> Mekanizma ve etkiler<small className="ia-say">{say('etkiler', 'agonistler')} madde</small><BantPdf /></h2>
        {i.mekanizma && <section className="ia-bolum v15-card"><h3>Etki mekanizması</h3><p><Madde s={i.mekanizma} c={c} haric={i.id} /></p></section>}
        <div className="ia-izgara">{kutu('etkiler', 'Farmakolojik etkiler')}{kutu('agonistler', 'Agonist / aynı yönde etkili')}</div>
      </section>

      <section id="ia-klinik" className="ia-grup is-t-kli">
        <h2 className="ia-bant"><Stethoscope aria-hidden /> Klinik kullanım<small className="ia-say">{say('endikasyonlar', 'kontrendikasyonlar', 'kullanim', 'klinik_senaryo')} madde</small><BantPdf /></h2>
        <div className="ia-izgara">
          {kutu('endikasyonlar', 'Endikasyon', 'is-yesil')}
          {kutu('kontrendikasyonlar', 'Kontrendikasyon', 'is-kirmizi')}
          {kutu('kullanim', 'Kullanım şekli / uygulama yolu')}
          {kutu('klinik_senaryo', 'Klinik senaryo (vaka kalıbı)')}
        </div>
      </section>

      <section id="ia-guvenlik" className="ia-grup is-t-guv">
        <h2 className="ia-bant"><TriangleAlert aria-hidden /> Güvenlik<small className="ia-say">{say('yan_etkiler', 'dikkat', 'ozel_gruplar', 'antagonistler', 'etkilesimler', 'tehlikeler')} madde</small><BantPdf /></h2>
        {(L('tehlikeler').length > 0 || zeh.bulgular?.length || zeh.tedavi?.length) ? (
          <section className="ia-bolum ia-tehlike v15-card">
            <h3><TriangleAlert aria-hidden /> Tehlikeler ve zehirlenme</h3>
            {L('tehlikeler').length > 0 && <Liste d={L('tehlikeler')} c={c} haric={i.id} />}
            <div className="ia-izgara">
              {zeh.bulgular?.length ? <div><h4>Zehirlenme / doz aşımı bulguları</h4><Liste d={zeh.bulgular} c={c} haric={i.id} /></div> : null}
              {zeh.tedavi?.length ? <div><h4>Tedavi / antidot</h4><Liste d={zeh.tedavi} c={c} haric={i.id} /></div> : null}
            </div>
          </section>
        ) : null}
        <div className="ia-izgara">
          {kutu('yan_etkiler', 'Yan etki')}
          {kutu('dikkat', 'Dikkat edilecekler', 'is-sari')}
          {kutu('ozel_gruplar', 'Özel gruplar (gebelik, yaşlı, yetmezlik)')}
          {kutu('antagonistler', 'Antagonist / antidot')}
          {kutu('etkilesimler', 'Etkileşim')}
        </div>
      </section>

      <section id="ia-kinetik" className="ia-grup is-t-kin">
        <h2 className="ia-bant"><Timer aria-hidden /> Farmakokinetik<small className="ia-say">{say('farmakokinetik')} madde</small><BantPdf /></h2>
        {(sure.baslangic || sure.etki_suresi || sure.yari_omur || sure.not) && (
          <ul className="ia-sure v15-card" role="list">
            {([['Başlangıç', sure.baslangic], ['Etki süresi', sure.etki_suresi], ['Yarı ömür', sure.yari_omur]] as const).map(([k, v]) => <li key={k}><small>{k}</small><b>{v ? temiz(v) : '—'}</b></li>)}
            {sure.not && <li className="is-genis"><small>Not</small><Madde s={sure.not} c={c} haric={i.id} /></li>}
          </ul>
        )}
        {kutu('farmakokinetik', 'Emilim, metabolizma, atılım')}
      </section>

      <section id="ia-bag" className="ia-grup is-t-bag">
        <h2 className="ia-bant"><Link2 aria-hidden /> Bağlantılar<small className="ia-say">hastalık · ders · ses</small><BantPdf /></h2>
        {kavramlar.length > 0 && (
          <section className="ia-bolum v15-card"><h3><Link2 aria-hidden /> Hastalık ve belirtiler</h3>
            <p className="ia-cipler">{kavramlar.map((k) => <Bag key={k.id} to={c.yol('kavram', k.id)} className={`ia-cip is-${k.tur}`}>{k.ad}<small>{k.ilaclar.length}</small></Bag>)}</p></section>
        )}
        {gecisDers.length > 0 && (
          <section className="ia-bolum v15-card"><h3><BookOpen aria-hidden /> Başka Kurul 2 derslerinde ({gecisDers.length} ders)</h3>
            {gecisDers.map(([k, l]) => (
              <details key={k} className="ia-gecis"><summary><b>{il?.dersler[k] || k}</b><small>{l.length} geçiş</small></summary>
                <ul className="ia-liste">{l.map((x, n) => <li key={n}>{x.b && <small className="ia-ders">{x.b} · </small>}<Madde s={x.c} c={c} haric={i.id} /></li>)}</ul></details>
            ))}
          </section>
        )}
        {anl.length > 0 && (
          <section className="ia-bolum v15-card"><h3><Headphones aria-hidden /> Sesli anlatım</h3>
            <p className="ia-cipler">{anl.map((x) => <Bag key={x.id} to={c.yol('anlatim', x.id)} className="ia-cip"><Play aria-hidden /> {x.baslik}</Bag>)}</p></section>
        )}
      </section>

      <section id="ia-cikmis" className="ia-grup is-t-cik">
        <h2 className="ia-bant"><BookOpenCheck aria-hidden /> Çıkmış sorular<small className="ia-say">{i.cikmis.length + sorular.length} soru</small><BantPdf /></h2>
        {i.cikmis.length > 0 && (
          <section className="ia-bolum ia-cikmis v15-card"><h3><BookOpenCheck aria-hidden /> Bu ilacı soran sorular ({i.cikmis.length})</h3>
            <ul className="ia-liste">{i.cikmis.map((q) => <li key={q.id + q.ders}><b>{q.yil}</b> · {q.ozet} <span className="ia-cevap">Cevap: {q.cevap}</span></li>)}</ul></section>
        )}
        {sorular.map(([id, q]) => <CikmisSoru key={id} c={c} q={q} ders={il?.dersler[q.d] || q.d} haric={i.id} />)}
        {!i.cikmis.length && !sorular.length && <p className="ekm-bos v15-card">{il ? 'Bu ilacın adı Kurul 2 çıkmışlarında geçmiyor.' : 'Yükleniyor…'}</p>}
      </section>

      <nav className="ia-oncesonra" aria-label="Aile içinde gezin">
        {onceki ? <Bag to={c.yol('ilac', onceki.id)} className="ia-git v15-card"><ChevronLeft aria-hidden /> {onceki.ad}</Bag> : <span />}
        {sonraki && <Bag to={c.yol('ilac', sonraki.id)} className="ia-git v15-card is-sag">{sonraki.ad} <ChevronRight aria-hidden /></Bag>}
      </nav>
      {kardes.length > 1 && (
        <section className="ia-bolum v15-card"><h2>Aynı ailede ({a?.ad})</h2>
          <IlacSatirlar c={c} l={kardes.filter((x) => x.id !== i.id)} />
          <Bag to={c.yol('aile', i.aile)} className="ia-git">Aile karşılaştırma tablosu <ArrowRight aria-hidden /></Bag></section>
      )}
      {i.bolumler.length > 0 && <p className="ekm-not">Ders notundaki yeri: {i.bolumler.join(' · ')}</p>}
    </div>
  );
};

/** Tek bakış: ilaç → (etki tipi) → hedef → ilk etki; antidot ayrı dal. Görsel özet, ayrıntı aşağıdaki bantlarda. */
const TekBakis: React.FC<{ c: Ctx; i: Ilac }> = ({ c, i }) => {
  if (!i.hedef && !i.etki_tipi && !i.etkiler.length) return null;
  const etki = i.etkiler[0] || i.endikasyonlar[0];
  return (
    <figure className="ia-akis" aria-label={`${i.ad} etki şeması`}>
      <div className="ia-akis-satir">
        <span className="ia-dugum is-ilac">{i.ad}</span>
        {i.etki_tipi && <span className="ia-ok"><small>{temiz(i.etki_tipi)}</small><ArrowRight aria-hidden /></span>}
        {i.hedef && <span className="ia-dugum is-hedef"><small>Hedef</small>{temiz(i.hedef)}</span>}
        {etki && <><span className="ia-ok"><ArrowRight aria-hidden /></span><span className="ia-dugum is-etki"><small>Sonuç</small><Madde s={etki} c={c} haric={i.id} /></span></>}
      </div>
      {i.antagonistler[0] && (
        <div className="ia-akis-dal"><ArrowDown aria-hidden /><span className="ia-dugum is-antidot"><small>Antagonist / antidot</small><Madde s={i.antagonistler[0]} c={c} haric={i.id} /></span></div>
      )}
    </figure>
  );
};

/** Çıkmış soru: kök + şıklar; "Cevabı göster" ile doğru şık ve şık açıklamaları açılır (önce kendin çöz) */
export const CikmisSoru: React.FC<{ c: Ctx; q: IliskiSoru; ders: string; haric?: string }> = ({ c, q, ders, haric }) => {
  const [sec, setSec] = useState<string | null>(null);
  const baski = useBaskiModu();
  const acik = sec !== null || baski;
  return (
    <section className="ia-bolum ia-soru v15-card">
      <small className="ia-ders">{ders}{q.s ? ` · ${q.s}` : ''}</small>
      <p className="ia-soru-kok">{q.k}</p>
      <ul className="ia-soru-sik" role="list">{Object.entries(q.o).map(([h, t]) => (
        <li key={h}><button type="button" disabled={acik} onClick={() => setSec(h)}
          className={acik ? (h === q.c ? 'is-dogru' : h === sec ? 'is-yanlis' : '') : ''}><b>{h}</b> <span>{t}</span></button>
          {acik && q.a[h] && <p className="ia-soru-ack"><Madde s={q.a[h]} c={c} haric={haric} /></p>}</li>))}</ul>
      {!acik ? <button type="button" className="ia-mini" onClick={() => setSec('')}>Cevabı göster</button>
        : <p className="ia-soru-son">Doğru cevap <b>{q.c}</b>{sec && (sec === q.c ? ' — doğru bildin.' : ` — sen ${sec} dedin.`)}{q.z && <> {q.z}</>}</p>}
    </section>
  );
};

/* ——— karşılaştırma: 2-4 ilaç yan yana, tüm alanlar ——— */
const Karsilastir: React.FC<{ c: Ctx; ids: string[] }> = ({ c, ids }) => {
  useV15Baslik({ baslik: 'Karşılaştır', alt: 'İlaçlar yan yana', geri: c.yol() });
  const l = ids.map((x) => c.ilac.get(x)).filter(Boolean) as Ilac[];
  const [q, setQ] = useState('');
  const t = katla(q.trim());
  const git = (y: string[]) => navigateTo(c.yol('karsilastir', y.join(',')));
  const oner = t ? c.v.ilaclar.filter((i) => !ids.includes(i.id) && katla(i.ad).includes(t)).slice(0, 12)
    : l[0] ? c.v.ilaclar.filter((i) => i.aile === l[0].aile && !ids.includes(i.id)).slice(0, 12) : [];
  const alanlar = ALANLAR.filter((a) => l.some((i) => alanDeger(i, a.k).length));
  return (
    <div className="ekm ia">
      <section className="ia-arama v15-card">
        <p className="ia-cipler">{l.map((i) => (
          <button key={i.id} type="button" className="ia-cip is-acik" onClick={() => git(ids.filter((x) => x !== i.id))} aria-label={`${i.ad} çıkar`}>{i.ad} <X aria-hidden /></button>))}</p>
        {l.length < 4 && <>
          <label className="ia-ara"><Search aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Karşılaştırmaya ilaç ekle" aria-label="Karşılaştırmaya ilaç ekle" /></label>
          {oner.length > 0 && <p className="ia-cipler">{!t && <small className="ia-ders">Aynı aileden:</small>}{oner.map((i) => <button key={i.id} type="button" className="ia-cip" onClick={() => { setQ(''); git([...ids, i.id]); }}>+ {i.ad}</button>)}</p>}
        </>}
      </section>
      {l.length >= 2 ? (
        <div className="ia-tablo-kap ia-karsi" role="region" aria-label="Karşılaştırma" tabIndex={0}>
          <table className="ia-tablo">
            <thead><tr><th scope="col">Özellik</th>{l.map((i) => <th key={i.id} scope="col"><Bag to={c.yol('ilac', i.id)}>{i.ad}</Bag><small>{c.aile.get(i.aile)?.ad}</small></th>)}</tr></thead>
            <tbody>{alanlar.map((a) => (
              <tr key={a.k} className={a.k === 'sinav_puf' || a.k === 'ayirt_edici' ? 'is-vurgu' : undefined}><th scope="row">{a.ad}</th>
                {l.map((i) => { const d = alanDeger(i, a.k); return <td key={i.id}>{d.length > 1 ? <Liste d={d} c={c} haric={i.id} /> : d[0] ? <Madde s={d[0]} c={c} haric={i.id} /> : <span className="ia-yok">—</span>}</td>; })}</tr>))}
              <tr><th scope="row">Birbirinden farkı</th>{l.map((i) => {
                const f = (i.karistirilan || []).filter((x) => ids.includes(x.id));
                return <td key={i.id}>{f.length ? <ul className="ia-liste">{f.map((x, n) => <li key={n}><b>{x.ad}:</b> {temiz(x.fark)}</li>)}</ul> : <span className="ia-yok">—</span>}</td>;
              })}</tr>
            </tbody>
          </table>
        </div>
      ) : <p className="ekm-bos v15-card">Karşılaştırmak için en az iki ilaç seç.</p>}
    </div>
  );
};
/* ——— dinamik tablo (aile sayfası ve oluşturucu ortak) ——— */
export const Tablo: React.FC<{ c: Ctx; l: Ilac[]; alanlar: Alan[]; baslik?: string }> = ({ c, l, alanlar, baslik }) => (
  <div className="ia-tablo-kap" role="region" aria-label={baslik || 'Karşılaştırma tablosu'} tabIndex={0}>
    <table className="ia-tablo">
      <thead><tr><th scope="col">İlaç</th>{alanlar.map((k) => <th key={k} scope="col">{ALANLAR.find((a) => a.k === k)?.ad}</th>)}</tr></thead>
      <tbody>{l.map((i) => (
        <tr key={i.id}><th scope="row"><Bag to={c.yol('ilac', i.id)}>{i.ad}</Bag>{i.cikmis.length > 0 && <span className="ia-cikmisrozet">çıkmış</span>}</th>
          {alanlar.map((k) => { const d = alanDeger(i, k); return <td key={k}>{d.length > 1 ? <Liste d={d} c={c} haric={i.id} /> : d[0] ? <Madde s={d[0]} c={c} haric={i.id} /> : <span className="ia-yok">—</span>}</td>; })}</tr>
      ))}</tbody>
    </table>
  </div>
);
const AileSayfa: React.FC<{ c: Ctx; a: IlacAile }> = ({ c, a }) => {
  useV15Baslik({ baslik: a.ad, alt: a.ust, geri: c.yol() });
  const l = c.v.ilaclar.filter((i) => i.aile === a.id).sort((x, y) => y.onem - x.onem);
  const tablolar = c.v.tablolar.filter((t) => t.satirlar.some((r) => l.some((i) => katla(r[0] || '').includes(katla(i.ad)))));
  return (
    <div className="ekm ia">
      <header className="ia-ilac-bas v15-card"><div className="ia-yol"><Bag to={c.yol()}>Atlas</Bag><ChevronRight aria-hidden /><span>{a.ust}</span></div>
        <h1>{a.ad}</h1><p>{a.ozet}</p></header>
      <h2 className="ekm-h2">Ayırt edici karşılaştırma<span>Aynı ailenin ilaçlarını sınavda birbirinden ayıran noktalar</span></h2>
      <Tablo c={c} l={l} alanlar={['ayirt_edici', 'mekanizma', 'endikasyonlar', 'yan_etkiler']} baslik={a.ad} />
      {tablolar.map((t) => <HazirTablo key={t.id} c={c} t={t} />)}
      <Bag to={`${c.yol('olustur')}?aile=${encodeURIComponent(a.id)}`} className="ia-git v15-card">Bu aileyle kendi tablonu oluştur <ArrowRight aria-hidden /></Bag>
    </div>
  );
};

/* ——— hastalık / belirti dizini ——— */
const KavramSayfa: React.FC<{ c: Ctx; id: string | null }> = ({ c, id }) => {
  const k = id ? c.v.kavramlar.find((x) => x.id === id) : null;
  useV15Baslik({ baslik: k ? k.ad : 'Hastalık ve belirti', alt: k ? (k.tur === 'hastalik' ? 'Hastalık / durum' : 'Belirti / bulgu') : 'İlaçlarla bağlantılar', geri: k ? c.yol('kavram') : c.yol() });
  const [q, setQ] = useState('');
  const [tur, setTur] = useState<'' | 'hastalik' | 'belirti'>('');
  if (k) {
    const l = k.ilaclar.map((x) => c.ilac.get(x)).filter(Boolean) as Ilac[];
    const rol = (i: Ilac) => {
      const t = katla(k.ad);
      const var_ = (d: string[]) => d.find((s) => katla(s).includes(t));
      return var_(i.endikasyonlar) ? ['Tedavide kullanılır', var_(i.endikasyonlar)!] : var_(i.kontrendikasyonlar) ? ['Kontrendike', var_(i.kontrendikasyonlar)!]
        // aynı bulgu istenen etki de olabilir (pilokarpin → miyozis): "yan etki" yalnız etkiler/endikasyonda geçmiyorsa
        : var_(i.yan_etkiler) && !var_(i.etkiler) ? ['Yan etki olarak görülür', var_(i.yan_etkiler)!]
        : var_(i.etkiler) || var_(i.belirtiler) || var_(i.yan_etkiler) ? ['Etkisi / yol açtığı bulgu', (var_(i.etkiler) || var_(i.belirtiler) || var_(i.yan_etkiler))!]
        : ['İlişkili', var_(i.dikkat) || var_(i.ayirt_edici) || ''];
    };
    const gr = new Map<string, [Ilac, string][]>();
    l.forEach((i) => { const [r, s] = rol(i); gr.set(r, [...(gr.get(r) || []), [i, s]]); });
    return (
      <div className="ekm ia">
        <header className="ia-ilac-bas v15-card"><div className="ia-yol"><Bag to={c.yol()}>Atlas</Bag><ChevronRight aria-hidden /><Bag to={c.yol('kavram')}>Hastalık ve belirti</Bag></div>
          <h1>{k.ad}</h1><p>{l.length} ilaçla bağlantılı.</p></header>
        {[...gr.entries()].map(([r, x]) => (
          <section key={r} className="ia-bolum v15-card"><h2>{r}</h2>
            <ul className="ia-satirlar" role="list">{x.map(([i, s]) => (
              <li key={i.id}><Bag to={c.yol('ilac', i.id)} className="ia-satir"><span className="ia-satir-ad"><b>{i.ad}</b><small>{c.aile.get(i.aile)?.ad}</small></span>
                <span className="ia-satir-ayirt">{temiz(s)}</span><span className="ia-satir-rozet"><Onem n={i.onem} /></span></Bag></li>))}</ul>
          </section>
        ))}
      </div>
    );
  }
  const t = katla(q.trim());
  const l = c.v.kavramlar.filter((x) => (!tur || x.tur === tur) && (!t || katla(x.ad).includes(t))).sort((a, b) => b.ilaclar.length - a.ilaclar.length || a.ad.localeCompare(b.ad, 'tr'));
  return (
    <div className="ekm ia">
      <section className="ia-arama v15-card">
        <label className="ia-ara"><Search aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Hastalık ya da belirti ara (ör. glokom, miyozis)" aria-label="Hastalık ya da belirti ara" /></label>
        <div className="ia-sekme" role="tablist">{([['', 'Hepsi'], ['hastalik', 'Hastalık / durum'], ['belirti', 'Belirti / bulgu']] as const).map(([k2, ad]) => (
          <button key={k2} type="button" role="tab" aria-selected={tur === k2} className={tur === k2 ? 'is-acik' : ''} onClick={() => setTur(k2)}>{ad}</button>))}</div>
      </section>
      <p className="ia-cipler ia-kavramlar">{l.map((x) => <Bag key={x.id} to={c.yol('kavram', x.id)} className={`ia-cip is-${x.tur}`}>{x.ad}<small>{x.ilaclar.length}</small></Bag>)}</p>
    </div>
  );
};

/* ——— hazır tablolar ——— */
const HazirTablo: React.FC<{ c: Ctx; t: IlacAtlasVeri['tablolar'][number] }> = ({ c, t }) => (
  <section className="ia-bolum v15-card">
    <h2>{t.baslik}<small className="ia-ders">{c.v.dersler.find((d) => d.key === t.ders)?.ad || t.ders}</small></h2>
    <div className="ia-tablo-kap" role="region" aria-label={t.baslik} tabIndex={0}>
      <table className="ia-tablo"><thead><tr>{t.sutunlar.map((s, i) => <th key={i} scope="col">{s}</th>)}</tr></thead>
        <tbody>{t.satirlar.map((r, i) => <tr key={i}>{r.map((h, j) => (j === 0 ? <th key={j} scope="row"><Madde s={h} c={c} /></th> : <td key={j}><Madde s={h} c={c} /></td>))}</tr>)}</tbody></table>
    </div>
  </section>
);
const Tablolar: React.FC<{ c: Ctx }> = ({ c }) => {
  useV15Baslik({ baslik: 'Hazır tablolar', alt: `${c.v.tablolar.length} karşılaştırma`, geri: c.yol() });
  const [ders, setDers] = useState('');
  const l = c.v.tablolar.filter((t) => !ders || t.ders === ders);
  return (
    <div className="ekm ia">
      <div className="ia-sekme ia-sekme-kay" role="tablist">
        <button type="button" role="tab" aria-selected={!ders} className={!ders ? 'is-acik' : ''} onClick={() => setDers('')}>Hepsi</button>
        {c.v.dersler.filter((d) => c.v.tablolar.some((t) => t.ders === d.key)).map((d) => (
          <button key={d.key} type="button" role="tab" aria-selected={ders === d.key} className={ders === d.key ? 'is-acik' : ''} onClick={() => setDers(d.key)}>{d.ad}</button>))}
      </div>
      {l.map((t) => <HazirTablo key={t.id} c={c} t={t} />)}
    </div>
  );
};

/* ——— tablo oluşturucu (öğrencinin isteğiyle) ——— */
const HAZIR_SABLON: { ad: string; alanlar: Alan[] }[] = [
  { ad: 'Ayırt edici liste', alanlar: ['ayirt_edici'] },
  { ad: 'Mekanizma + hedef', alanlar: ['hedef', 'etki_tipi', 'mekanizma'] },
  { ad: 'Klinik kullanım', alanlar: ['endikasyonlar', 'kontrendikasyonlar'] },
  { ad: 'Güvenlik', alanlar: ['yan_etkiler', 'dikkat', 'antagonistler'] },
  { ad: 'Farmakokinetik', alanlar: ['farmakokinetik', 'etkilesimler'] },
];
const Olustur: React.FC<{ c: Ctx }> = ({ c }) => {
  useV15Baslik({ baslik: 'Tablo oluştur', alt: 'İlaçları ve sütunları seç', geri: c.yol() });
  const sp = new URLSearchParams(location.search);
  const [secim, setSecim] = useState<Set<string>>(() => new Set(c.v.ilaclar.filter((i) => i.aile === sp.get('aile')).map((i) => i.id)));
  const [alanlar, setAlanlar] = useState<Alan[]>(['ayirt_edici', 'mekanizma', 'endikasyonlar']);
  const [q, setQ] = useState('');
  const [yalnizCikmis, setYalnizCikmis] = useState(false);
  const t = katla(q.trim());
  const aday = c.v.ilaclar.filter((i) => !t || katla(i.ad).includes(t) || katla(c.aile.get(i.aile)?.ad || '').includes(t));
  const ekle = (ids: string[], ac: boolean) => setSecim((s) => { const y = new Set(s); ids.forEach((x) => (ac ? y.add(x) : y.delete(x))); return y; });
  const l = c.v.ilaclar.filter((i) => secim.has(i.id) && (!yalnizCikmis || i.cikmis.length));
  const alanDegis = (k: Alan) => setAlanlar((a) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k].sort((x, y) => ALANLAR.findIndex((z) => z.k === x) - ALANLAR.findIndex((z) => z.k === y))));
  return (
    <div className="ekm ia ia-olustur">
      <section className="ia-bolum v15-card ia-yazdirma-yok">
        <h2><ListChecks aria-hidden /> 1 · İlaçları seç <small className="ia-ders">{secim.size} seçili</small></h2>
        <p className="ia-cipler">
          {c.v.aileler.map((a) => { const ids = c.v.ilaclar.filter((i) => i.aile === a.id).map((i) => i.id); const hepsi = ids.every((x) => secim.has(x));
            return <button key={a.id} type="button" className={`ia-cip ${hepsi ? 'is-acik' : ''}`} onClick={() => ekle(ids, !hepsi)}>{a.ad}<small>{ids.length}</small></button>; })}
        </p>
        <p className="ia-cipler">
          {c.v.dersler.map((d) => { const ids = c.v.ilaclar.filter((i) => i.dersler.includes(d.key)).map((i) => i.id); const hepsi = ids.length > 0 && ids.every((x) => secim.has(x));
            return <button key={d.key} type="button" className={`ia-cip is-ders ${hepsi ? 'is-acik' : ''}`} onClick={() => ekle(ids, !hepsi)}>{d.ad}</button>; })}
        </p>
        <label className="ia-ara"><Search aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tek tek eklemek için ilaç ara" aria-label="İlaç ara" /></label>
        {t && <p className="ia-cipler">{aday.slice(0, 40).map((i) => <button key={i.id} type="button" className={`ia-cip ${secim.has(i.id) ? 'is-acik' : ''}`} onClick={() => ekle([i.id], !secim.has(i.id))}>{i.ad}</button>)}</p>}
        <div className="ia-satirdugme"><button type="button" onClick={() => setSecim(new Set())}>Seçimi temizle</button>
          <button type="button" onClick={() => setSecim(new Set(c.v.ilaclar.filter((i) => i.onem === 3).map((i) => i.id)))}>Yalnız ★★★ ilaçlar</button>
          <label className="ia-kutu"><input type="checkbox" checked={yalnizCikmis} onChange={(e) => setYalnizCikmis(e.target.checked)} /> Yalnız çıkmışta sorulanlar</label></div>
      </section>
      <section className="ia-bolum v15-card ia-yazdirma-yok">
        <h2><Table2 aria-hidden /> 2 · Sütunları seç</h2>
        <p className="ia-cipler">{HAZIR_SABLON.map((s) => <button key={s.ad} type="button" className="ia-cip is-sablon" onClick={() => setAlanlar(s.alanlar)}>{s.ad}</button>)}</p>
        <p className="ia-cipler">{ALANLAR.map((a) => <button key={a.k} type="button" className={`ia-cip ${alanlar.includes(a.k) ? 'is-acik' : ''}`} aria-pressed={alanlar.includes(a.k)} onClick={() => alanDegis(a.k)}>{a.ad}</button>)}</p>
      </section>
      {l.length && alanlar.length ? (
        <>
          <div className="ia-satirdugme ia-yazdirma-yok"><button type="button" onClick={() => window.print()}><Printer aria-hidden /> Yazdır / PDF</button></div>
          <Tablo c={c} l={l} alanlar={alanlar} />
        </>
      ) : <p className="ekm-bos v15-card">Tablo için en az bir ilaç ve bir sütun seç.</p>}
    </div>
  );
};

/* ——— hızlı tekrar: kartlar + "Hangi ilaç?" ——— */
const karistir = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const Calis: React.FC<{ c: Ctx }> = ({ c }) => {
  useV15Baslik({ baslik: 'Hızlı tekrar', alt: 'Kartlar ve "Hangi ilaç?"', geri: c.yol() });
  const [kip, setKip] = useState<'kart' | 'test'>('test');
  const [ders, setDers] = useState('');
  const [kume, setKume] = useState<'hepsi' | 'onemli' | 'tekrar'>('onemli');
  const [d, setD] = useState<AtlasDurum>(durumOku);
  const havuz = useMemo(() => c.v.ilaclar.filter((i) => (!ders || i.dersler.includes(ders)) && i.ayirt_edici.some((s) => !disMi(s))
    && (kume === 'hepsi' || (kume === 'onemli' ? i.onem >= 2 : d.tekrar[i.id]))), [c, ders, kume, d.tekrar]);
  return (
    <div className="ekm ia">
      <section className="ia-arama v15-card">
        <div className="ia-sekme" role="tablist">
          <button type="button" role="tab" aria-selected={kip === 'test'} className={kip === 'test' ? 'is-acik' : ''} onClick={() => setKip('test')}>Hangi ilaç?</button>
          <button type="button" role="tab" aria-selected={kip === 'kart'} className={kip === 'kart' ? 'is-acik' : ''} onClick={() => setKip('kart')}>Kartlar</button>
        </div>
        <div className="ia-suzgec">
          <select value={ders} onChange={(e) => setDers(e.target.value)} aria-label="Ders"><option value="">Tüm dersler</option>{c.v.dersler.map((x) => <option key={x.key} value={x.key}>{x.ad}</option>)}</select>
          <select value={kume} onChange={(e) => setKume(e.target.value as typeof kume)} aria-label="Küme">
            <option value="onemli">★★ ve üstü</option><option value="hepsi">Tüm ilaçlar</option><option value="tekrar">"Tekrar edeceğim" listem</option></select>
          <span className="ia-sonucn">{havuz.length} ilaç</span>
        </div>
      </section>
      {havuz.length < 2 ? <p className="ekm-bos v15-card">Bu kümede yeterli ilaç yok. {kume === 'tekrar' && 'İlaç kartlarında "Tekrar edeceğim" düğmesiyle listeni kur.'}</p>
        : kip === 'test' ? <Test key={ders + kume} c={c} havuz={havuz} d={d} setD={setD} /> : <Kartlar key={ders + kume} c={c} havuz={havuz} d={d} setD={setD} />}
    </div>
  );
};
type DurumP = { c: Ctx; havuz: Ilac[]; d: AtlasDurum; setD: (d: AtlasDurum) => void };
const Test: React.FC<DurumP> = ({ c, havuz, d, setD }) => {
  const soruKur = () => {
    const i = havuz[Math.floor(Math.random() * havuz.length)];
    // ipucu: ayırt edici + sınav püf + klinik senaryo (dış kaynak maddesi soru olmaz)
    const ip = karistir([...i.ayirt_edici, ...(i.sinav_puf || []), ...(i.klinik_senaryo || [])].filter((s) => !disMi(s)))[0];
    // çeldiriciler önce aynı aileden, sonra aynı dersten: ayrım gücü sınansın
    const aynı = karistir(c.v.ilaclar.filter((x) => x.id !== i.id && x.aile === i.aile));
    const ders = karistir(c.v.ilaclar.filter((x) => x.id !== i.id && x.aile !== i.aile && x.dersler.some((k) => i.dersler.includes(k))));
    const sec = karistir([i, ...[...aynı, ...ders].slice(0, 4)]);
    return { i, ip: adGizle(ip, i), sec };
  };
  const [s, setS] = useState(soruKur);
  const [cevap, setCevap] = useState<string | null>(null);
  const [skor, setSkor] = useState([0, 0]);
  const sec = (id: string) => {
    if (cevap) return;
    setCevap(id);
    const dogru = id === s.i.id;
    setSkor(([a, b]) => [a + (dogru ? 1 : 0), b + 1]);
    const q = d.quiz[s.i.id] || [0, 0];
    const y = { ...d, quiz: { ...d.quiz, [s.i.id]: [q[0] + (dogru ? 1 : 0), q[1] + 1] as [number, number] }, tekrar: { ...d.tekrar } };
    if (!dogru) y.tekrar[s.i.id] = 1;
    durumYaz(y); setD(y);
  };
  return (
    <section className="ia-test v15-card" aria-live="polite">
      <p className="ia-test-skor">Doğru {skor[0]} / {skor[1]}</p>
      <p className="ia-test-ipucu">{s.ip}</p>
      <p className="ia-test-soru">Bu özellik hangi ilacın?</p>
      <div className="ia-test-sec">{s.sec.map((x) => (
        <button key={x.id} type="button" disabled={!!cevap} onClick={() => sec(x.id)}
          className={cevap ? (x.id === s.i.id ? 'is-dogru' : x.id === cevap ? 'is-yanlis' : '') : ''}>{x.ad}<small>{c.aile.get(x.aile)?.ad}</small></button>))}</div>
      {cevap && (
        <div className="ia-test-son">
          <p>{cevap === s.i.id ? 'Doğru.' : <>Doğrusu <b>{s.i.ad}</b>. Yanlış bildiğin ilaç "Tekrar edeceğim" listene eklendi.</>}</p>
          <div className="ia-satirdugme"><Bag to={c.yol('ilac', s.i.id)} className="ia-git">{s.i.ad} kartını aç <ArrowRight aria-hidden /></Bag>
            <button type="button" className="is-ana" onClick={() => { setS(soruKur()); setCevap(null); }}>Sonraki soru <ChevronRight aria-hidden /></button></div>
        </div>
      )}
    </section>
  );
};
const Kartlar: React.FC<DurumP> = ({ c, havuz, d, setD }) => {
  const [sira] = useState(() => karistir(havuz));
  const [n, setN] = useState(0);
  const [acik, setAcik] = useState(false);
  const i = sira[n % sira.length];
  const isaret = (k: 'bildim' | 'tekrar') => {
    const y = { ...d, bildim: { ...d.bildim }, tekrar: { ...d.tekrar } };
    y[k][i.id] = 1; delete y[k === 'bildim' ? 'tekrar' : 'bildim'][i.id];
    durumYaz(y); setD(y); setAcik(false); setN(n + 1);
  };
  return (
    <section className="ia-kart v15-card">
      <p className="ia-test-skor">{(n % sira.length) + 1} / {sira.length} · bildiğin {Object.keys(d.bildim).length}</p>
      <h2>{i.ad}</h2><p className="ia-diger">{c.aile.get(i.aile)?.ad}{i.alt_grup ? ` · ${i.alt_grup}` : ''}</p>
      {!acik ? <button type="button" className="ia-kart-ac" onClick={() => setAcik(true)}>Mekanizma ve ayırt edici noktayı göster</button> : (
        <div className="ia-kart-arka">
          {i.mekanizma && <p><b>Mekanizma:</b> <Madde s={i.mekanizma} c={c} haric={i.id} /></p>}
          <Liste d={i.ayirt_edici} c={c} haric={i.id} />
          {i.antagonistler.length > 0 && <p><b>Antagonist / antidot:</b> {i.antagonistler.map(temiz).join(', ')}</p>}
          <div className="ia-satirdugme"><button type="button" onClick={() => isaret('tekrar')}><RotateCcw aria-hidden /> Tekrar</button>
            <button type="button" className="is-ana" onClick={() => isaret('bildim')}><Check aria-hidden /> Biliyorum</button></div>
        </div>
      )}
    </section>
  );
};

/* ——— EMA sesli anlatımlar ——— */
const Anlatimlar: React.FC<{ c: Ctx; id: string | null }> = ({ c, id }) => {
  const x = id ? c.v.anlatimlar.find((a) => a.id === id) : null;
  useV15Baslik({ baslik: x ? x.baslik : 'Sesli anlatımlar', alt: 'EMA · mekanizma, belirti, ayrım', geri: x ? c.yol('anlatim') : c.yol() });
  const [ders, setDers] = useState('');
  if (x) return <AnlatimOyna key={x.id} c={c} x={x} />;
  const l = c.v.anlatimlar.filter((a) => !ders || a.ders === ders);
  return (
    <div className="ekm ia">
      <div className="ia-sekme ia-sekme-kay" role="tablist">
        <button type="button" role="tab" aria-selected={!ders} className={!ders ? 'is-acik' : ''} onClick={() => setDers('')}>Hepsi</button>
        {c.v.dersler.map((d) => <button key={d.key} type="button" role="tab" aria-selected={ders === d.key} className={ders === d.key ? 'is-acik' : ''} onClick={() => setDers(d.key)}>{d.ad}</button>)}
      </div>
      <ul className="ia-satirlar v15-card" role="list">{l.map((a) => (
        <li key={a.id}><Bag to={c.yol('anlatim', a.id)} className="ia-satir">
          <span className="ia-satir-ad"><b>{a.baslik}</b><small>{c.v.dersler.find((d) => d.key === a.ders)?.ad}</small></span>
          <span className="ia-satir-ayirt">{a.ilaclar.map((k) => c.ilac.get(k)?.ad).filter(Boolean).join(', ')}</span>
          <span className="ia-satir-rozet">{c.m.klip[a.id] ? <><Headphones aria-hidden /> {Math.round(c.m.klip[a.id].sure / 60) || 1} dk</> : <small>ses hazırlanıyor</small>}</span></Bag></li>))}</ul>
    </div>
  );
};
const AnlatimOyna: React.FC<{ c: Ctx; x: IlacAtlasVeri['anlatimlar'][number] }> = ({ c, x }) => {
  const sira = useSira(c.m, [x.id], undefined, () => x.baslik);
  const l = c.v.anlatimlar.filter((a) => a.ders === x.ders);
  const sonraki = l[l.indexOf(x) + 1];
  return (
    <div className="ekm ia">
      <section className="ia-bolum v15-card">
        <small className="ia-ders">{c.v.dersler.find((d) => d.key === x.ders)?.ad}</small>
        <h1 className="ia-anl-bas">{x.baslik}</h1>
        {sira.sesVar ? (
          <button type="button" className="ia-oynat" onClick={sira.dugme} aria-label={sira.caliyor ? 'Duraklat' : 'Dinle'}>
            {sira.caliyor ? <Pause aria-hidden /> : <Play aria-hidden />} {sira.caliyor ? 'Duraklat' : 'EMA ile dinle'}
            {sira.klipAn.d > 0 && <small>{Math.floor(sira.klipAn.t)} / {Math.floor(sira.klipAn.d)} sn</small>}
          </button>
        ) : <p className="ekm-not">Bu anlatımın sesi hazırlanıyor; notu okuyabilirsin.</p>}
        <EkMd md={x.ekran} />
      </section>
      <section className="ia-bolum v15-card"><h2>Anlatımdaki ilaçlar</h2>
        <IlacSatirlar c={c} l={x.ilaclar.map((k) => c.ilac.get(k)).filter(Boolean) as Ilac[]} /></section>
      {sonraki && <Bag to={c.yol('anlatim', sonraki.id)} className="ia-git v15-card">Sonraki: {sonraki.baslik} <ArrowRight aria-hidden /></Bag>}
    </div>
  );
};

/* ——— çıkmış haritası ve ezber önceliği ——— */
const CikmisHaritasi: React.FC<{ c: Ctx }> = ({ c }) => {
  useV15Baslik({ baslik: 'Neye çalışmalıyım?', alt: 'Çıkmış haritası ve ezber önceliği', geri: c.yol() });
  const d = durumOku();
  const dersler = c.v.dersler.map((x) => {
    const l = c.v.ilaclar.filter((i) => i.dersler.includes(x.key));
    const soru = new Set(l.flatMap((i) => i.cikmis.filter((q) => q.ders === x.key).map((q) => q.id)));
    return { ...x, n: l.length, soru: soru.size, cik: l.filter((i) => i.cikmis.some((q) => q.ders === x.key)).sort((a, b) => b.cikmis.length - a.cikmis.length) };
  }).sort((a, b) => b.soru - a.soru);
  const enCok = Math.max(1, ...dersler.map((x) => x.soru));
  const ezber = c.v.ilaclar.filter((i) => i.onem === 3 && !d.bildim[i.id]).sort((a, b) => b.cikmis.length - a.cikmis.length);
  const aileler = c.v.aileler.map((a) => ({ a, n: c.v.ilaclar.filter((i) => i.aile === a.id).reduce((t, i) => t + i.cikmis.length, 0) })).filter((x) => x.n).sort((x, y) => y.n - x.n).slice(0, 12);
  const zayif = Object.entries(d.quiz).filter(([, [a, b]]) => b >= 1 && a / b < 0.6).map(([k]) => c.ilac.get(k)).filter(Boolean) as Ilac[];
  return (
    <div className="ekm ia">
      <p className="ekm-giris v15-card"><TriangleAlert aria-hidden /><span>Öncelik sırası: <b>çıkmışta sorulan ilaçlar</b> → aynı ailenin <b>ayırt edici</b> noktaları → ★★ ilaçların mekanizması. "Biliyorum" dediğin ilaçlar ezber listesinden düşer.</span></p>
      <h2 className="ekm-h2">Derslere göre çıkmış yoğunluğu<span>Çubuk: dersin ilaçlarına bağlanan farklı çıkmış soru sayısı</span></h2>
      <ul className="ia-harita v15-card" role="list">{dersler.map((x) => (
        <li key={x.key}><div className="ia-harita-ust"><b>{x.ad}</b><span>{x.soru} soru · {x.n} ilaç</span></div>
          <span className="ia-cubuk" aria-hidden><i style={{ width: `${(x.soru / enCok) * 100}%` }} /></span>
          {x.cik.length > 0 && <p className="ia-cipler">{x.cik.slice(0, 12).map((i) => <Bag key={i.id} to={c.yol('ilac', i.id)} className="ia-cip">{i.ad}<small>{i.cikmis.filter((q) => q.ders === x.key).length}</small></Bag>)}</p>}</li>))}</ul>
      <h2 className="ekm-h2">En çok soru çıkan ilaç aileleri</h2>
      <p className="ia-cipler v15-card ia-pad">{aileler.map(({ a, n }) => <Bag key={a.id} to={c.yol('aile', a.id)} className="ia-cip">{a.ad}<small>{n}</small></Bag>)}</p>
      {zayif.length > 0 && <><h2 className="ekm-h2">Testte zorlandıkların<span>"Hangi ilaç?" testinde başarı %60'ın altında</span></h2>
        <div className="ia-aile v15-card"><IlacSatirlar c={c} l={zayif} aileGoster /></div></>}
      <h2 className="ekm-h2">Ezber listesi ({ezber.length})<span>★★★ ilaçlar, çıkmış sayısına göre; ayırt edici noktasıyla</span></h2>
      <div className="ia-aile v15-card"><IlacSatirlar c={c} l={ezber} aileGoster /></div>
      <Bag to={`${c.yol('olustur')}`} className="ia-git v15-card">Ezber listesinden tablo oluştur (Yalnız ★★★ düğmesi) <ArrowRight aria-hidden /></Bag>
    </div>
  );
};
