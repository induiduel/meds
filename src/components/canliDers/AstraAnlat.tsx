import React, { useMemo, useRef, useState } from 'react';
import { aciklamalar } from './astraAciklama';
import { sade, type Satir } from './astraModel';
import type { CdDetay } from './canliDersStore';
import { cdTerimKatmani } from './CdTerimKatman';
import './astraAnlat.css';

type Props = { detay: CdDetay; satir: Satir; rows: Satir[]; mekanizma?: React.ReactNode };

export function AstraAnlat({ detay, satir, rows, mekanizma }: Props) {
  const konular = useMemo(() => aciklamalar(detay.key, satir, rows), [detay.key, satir, rows]);
  const [secim, sec] = useState(0);
  const ornek = useRef<HTMLDivElement>(null);
  const konu = konular[secim] ?? konular[0];
  if (!konu) return <KaynakAnlat detay={detay} satir={satir} rows={rows} />;
  return <section className="as-anlat" aria-label="Adım adım açıklama">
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

// Yeni bir dersin kendi açıklamaları hazır değilse yalnız dersin sözlüğü ve aynı
// paragraftaki cümleler kullanılır. Farklı dersin örneğini öğrenciye taşıma.
function KaynakAnlat({ detay, satir, rows }: Props) {
  const paragraf = rows.filter(x => x.i === satir.i && x.baslik === satir.baslik);
  const es = detay.pdf?.paragraflar[satir.i];
  const katman = cdTerimKatmani(detay.terim, detay.kisaltma);
  const terimler = katman?.[String(es?.dosya ?? 0)]?.[String(satir.sayfa)]?.t ?? [];
  const terim = terimler.filter(t => t.t && t.a && satir.ara.includes(sade(t.t)))
    .sort((a,b) => b.t.length - a.t.length)[0];
  const ornek = paragraf.find(x => /\b(orneg|soz gelimi|diyelim|dusunelim|olguda|hastada|yasinda)/.test(x.ara));
  const once = paragraf.filter(x => x.c < satir.c && x !== ornek).at(-1);
  const sonra = paragraf.find(x => x.c > satir.c && x !== ornek);
  const cumleler = [once?.metin, satir !== ornek ? satir.metin : null, sonra?.metin].filter(Boolean);
  return <section className="as-anlat" aria-label="Dersin kendi anlatımı">
    <h3>{terim ? terim.t + ' ne demek?' : satir.baslik}</h3>
    <ol>
      {terim && <li>{terim.a}</li>}
      {cumleler.map((metin,i) => <li key={i}>{metin}</li>)}
    </ol>
    {ornek && <div className="as-ornek"><h4>Dersteki örnek</h4><p>{ornek.metin}</p></div>}
  </section>;
}
