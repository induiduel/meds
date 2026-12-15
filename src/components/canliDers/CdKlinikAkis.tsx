import React, {useEffect} from 'react';
import {cdAbone, cdDurum, type CdDetay} from './canliDersStore';
import {cdCikmisAc, CdCikmisPencereKok, cikmisAcik} from './CdCikmisChip';
import {otoAcik} from './CdHocaAra';
import {dogalGecis, duraklar} from './klinikAkis';
import './klinikAkis.css';

export function CdKlinikKok({detay}: {detay:CdDetay}) {
  useEffect(() => {
    const liste = duraklar(detay);
    if (!liste.size) return;
    const soruldu = new Set<string>();
    let son = cdDurum();
    return cdAbone(() => {
      const once = son;
      son = cdDurum();
      if (!dogalGecis(detay.key, once, son) || !navigator.onLine || !otoAcik() || cikmisAcik()) return;
      const q = liste.get(once.aktif)?.soru;
      if (!q || soruldu.has(q.id)) return;
      soruldu.add(q.id);
      cdCikmisAc([q]);
    });
  }, [detay]);
  return <CdCikmisPencereKok key={detay.key} />;
}

export function CdKlinikAkis({detay, i}: {detay:CdDetay; i:number}) {
  const durak = duraklar(detay).get(i);
  if (!durak) return null;
  const {adimlar, soru} = durak;
  return <div className="cd-klinik-akis">
    {adimlar.length > 0 && <ol aria-label="Mekanizma">
      {adimlar.map((ad,n) => <li key={n}>{n > 0 && <span aria-hidden>→</span>}{ad}</li>)}
    </ol>}
    {soru && <button type="button" onClick={() => cdCikmisAc([soru])}>Çıkmış soruyu çöz</button>}
  </div>;
}
