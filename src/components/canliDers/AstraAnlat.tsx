import React, { useMemo, useRef, useState } from 'react';
import { aciklamalar } from './astraAciklama';
import { type Satir } from './astraModel';
import { klinikAciklama } from './astraKlinik';
import { odakBaglami, terimVar, kaynakBaglari } from './astraOdak';
import { duraklar } from './klinikAkis';
import type { CdDetay } from './canliDersStore';
import { cdTerimKatmani } from './CdTerimKatman';
import './astraAnlat.css';

type Props = { detay: CdDetay; satir: Satir; rows: Satir[]; mekanizma?: React.ReactNode };

export function AstraAnlat({ detay, satir, rows, mekanizma }: Props) {
  const konular = useMemo(() => aciklamalar(detay.key, satir, rows), [detay.key, satir, rows]);
  const [secim, sec] = useState(0);
  const ornek = useRef<HTMLDivElement>(null);
  const konu = konular[secim] ?? konular[0];
  if (!konu) return <KaynakAnlat detay={detay} satir={satir} rows={rows} mekanizma={mekanizma} />;
  return <section className="as-anlat" aria-label="Adım adım açıklama">
    <blockquote className="as-odak">{satir.metin}</blockquote>
    <div aria-live="polite" className="as-anlat-icerik">
      <div>
      <h3>{konu.soru}</h3>
      <button className="as-ornege" onClick={() => {
        ornek.current?.focus({ preventScroll: true });
        ornek.current?.scrollIntoView({ block: 'start' });
      }}>Örneği gör ↓</button>
      <ol>{konu.adimlar.map((metin, i) => <li key={i}>{metin}</li>)}</ol>
      </div>
      <div className="as-ornek" ref={ornek} tabIndex={-1}>
        <h4>Bir örnekle düşün</h4>
        <p>{konu.ornek}</p>
        <p>{konu.sonuc}</p>
      </div>
    </div>
    {konular.length > 1 && <label className="as-konu-sec">
      <span>Aynı paragrafta</span>
      <select aria-label="Aynı paragrafta başka bir konuyu açıkla" value={secim}
        onChange={e => {
          sec(Number(e.currentTarget.value));
          e.currentTarget.closest('.as-scroll')?.scrollTo(0, 0);
        }}>
        {konular.map((k, i) => <option key={k.soru} value={i}>{k.soru}</option>)}
      </select>
    </label>}
    {!secim && mekanizma}
  </section>;
}

function KaynakAnlat({ detay, satir, rows, mekanizma }: Props) {
  const not = klinikAciklama(detay.key, satir, rows);
  const akis = duraklar(detay).get(satir.i)?.adimlar;
  const { once, sonra, soru } = odakBaglami(satir, rows);
  const baglar = soru || not ? [] : kaynakBaglari(satir, rows);
  const es = detay.pdf?.paragraflar[satir.i];
  const katman = useMemo(() => cdTerimKatmani(detay.terim, detay.kisaltma), [detay.terim, detay.kisaltma]);
  const terimler = katman?.[String(es?.dosya ?? 0)]?.[String(satir.sayfa)]?.t ?? [];
  const anlamlar = terimler.filter(t => t.t && (t.a || t.acilim) && terimVar(satir.ara, t.t))
    .sort((a,b) => b.t.length - a.t.length).slice(0,3);
  const baglam = <div className="as-kaynak">
    {once.length > 0 && <p>{once.map(x=>x.metin).join(' ')}</p>}
    <mark>{satir.metin}</mark>
    {sonra.length > 0 && <p>{sonra.map(x=>x.metin).join(' ')}</p>}
  </div>;
  return <section className="as-anlat" aria-label="Cümle ve konu açıklaması">
    <blockquote className="as-odak">{satir.metin}</blockquote>
    {soru && sonra.length > 0 && <div className="as-yanit"><h4>Derste verilen yanıt</h4>
      <p>{sonra.map(x=>x.metin).join(' ')}</p></div>}
    {anlamlar.length > 0 && <dl className="as-tanim">{anlamlar.map(t =>
      <div key={t.t}><dt>{t.t}</dt><dd>{[t.acilim,t.a].filter((x,i,a)=>x && a.indexOf(x)===i).join(' · ')}</dd></div>)}</dl>}
    {baglar.map(([ad, x]) => <div className="as-yanit" key={ad}><h4>{ad}</h4><p>{x.metin}</p></div>)}
    {not && <>
      <h3>{not.soru}</h3>
      <ol>{not.adimlar.map((x,i)=><li key={i}>{x}</li>)}</ol>
    </>}
    {!!akis?.length && <div className="as-ornek">
      <h4>Bu paragraftaki mekanizma</h4>
      <p>{akis.join(' → ')}</p>
    </div>}
    {mekanizma}
    {not?.diger.map(([baslik, a, b, c]) => <details key={baslik} className="as-baglam">
      <summary>{baslik}</summary>
      <ol>{[a,b,c].map((adim,i) => <li key={i}>{adim}</li>)}</ol>
    </details>)}
    {(once.length > 0 || sonra.length > 0) && <details className="as-baglam" open={!not && !soru}>
      <summary>Cümleyi paragraf içinde oku</summary>
      {baglam}
    </details>}
    {!not && !baglar.length && !anlamlar.length && !akis?.length && !(soru && sonra.length > 0) &&
      <p className="as-eksik">Bu cümle için ayrı bir açıklama henüz yok.</p>}
  </section>;
}
