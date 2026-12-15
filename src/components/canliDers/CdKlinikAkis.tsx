import React, {useEffect, useRef, useState} from 'react';
import {cdAbone, cdAralik, cdAtla, cdDurum, cdDuraklat, cdToggle, type CdDetay} from './canliDersStore';
import {cdCikmisAc, CdCikmisPencereKok, cikmisAcik, useTekSoru} from './CdCikmisChip';
import {CdHocaAraKok, otoAcik, useHocaAra, useHocaAraTercih} from './CdHocaAra';
import {duraklar, soruPlani} from './klinikAkis';
import {dersSoruKaydet} from '../../services/calismaTakip';
import './klinikAkis.css';

type Bekleme={key:string; ids:string[]; bas:number; sira:number};
export function KlinikSoruTercihi({detay}:{detay:CdDetay}){
  const {oto,setOto}=useHocaAraTercih();
  const planli=soruPlani(detay).size>0;
  const eski=useHocaAra(planli?null:detay.key);
  if(!planli && !eski) return null;
  return <button type="button" aria-pressed={oto} title={oto?'Soru gelince dur ve yanıtı bekle':'Soruları geç ve anlatımı sürdür'}
    onClick={()=>setOto(!oto)}>{oto?'Soruları çöz':'Soruları geç'}</button>;
}

function SoruMolasi({b,ilerle}:{b:Bekleme;ilerle:(hepsi:boolean)=>void}){
  const kutu=useRef<HTMLDialogElement>(null);
  const id=b.ids[b.sira];
  const {veri,hata,secim,setSecim}=useTekSoru(id);
  useEffect(()=>{
    const el=kutu.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  const son=b.sira===b.ids.length-1;
  return <dialog ref={kutu} className="cd-soru-mola" aria-label="Çıkmış soru" onCancel={e=>e.preventDefault()}
    onKeyDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()}>
    <header>Çıkmış soru {b.ids.length>1 && (b.sira+1)+' / '+b.ids.length}
      <small>Ders duraklatıldı</small></header>
    <div className="cd-soru-icerik">
      {hata ? <p role="alert">{hata} Bağlantını kontrol et.</p> : !veri ? <p role="status">Soru yükleniyor…</p> :
      <>
        <p>{veri.kok}</p>
        {veri.siklar.map(s=><button type="button" key={s.k} disabled={!!secim}
          className={secim && s.k===veri.dogru?'dogru':s.k===secim?'yanlis':''}
          onClick={()=>{setSecim(s.k);dersSoruKaydet(b.key,'cikmis',id);}}>
          <b>{s.k}</b> {s.m}
        </button>)}
        {secim && <p role="status">{secim===veri.dogru?'Doğru.':'Doğru yanıt '+veri.dogru+'.'} {son?'Açıklamayı derste dinleyebilirsin.':''}</p>}
      </>}
    </div>
    <footer>
      <button type="button" onClick={()=>ilerle(true)}>Soruları geç</button>
      <button type="button" onClick={()=>ilerle(false)}>{!secim?'Bu soruyu geç':son?'Çözümü dinle':'Sonraki soru'}</button>
    </footer>
  </dialog>;
}

export function CdKlinikKok({detay}: {detay:CdDetay}) {
  const [bekle,setBekle]=useState<Bekleme|null>(null);
  const kilit=useRef<Bekleme|null>(null);
  const {setOto}=useHocaAraTercih();
  useEffect(()=>{
    const plan=soruPlani(detay);
    kilit.current=null;
    setBekle(null);
    if(!plan.size) return;
    const soruldu=new Set<string>();
    let once=cdDurum();
    const izle=()=>{
      const s=cdDurum(), a=once;
      once=s;
      if(s.key!==detay.key){
        if(kilit.current){kilit.current=null;setBekle(null);}
        soruldu.clear();
        return;
      }
      if(!s.playing) return;
      if(kilit.current){cdDuraklat();return;}
      if(!otoAcik() || cikmisAcik()) return;
      // Sarma sırasında aradaki soruları açma. Doğrudan çözümün
      // başlangıcından oynatılırsa aynı durak yine geçerlidir.
      const bas=cdAralik(s.aktif)?.[0];
      if(bas==null) return;
      const gecis=a.key===s.key && a.playing && a.atlama===s.atlama && a.aktif<s.aktif && s.t>=a.t;
      if(!gecis && Math.abs(s.t-bas)>.12) return;
      const ids=plan.get(s.aktif)?.filter(id=>!soruldu.has(id));
      if(!ids?.length) return;
      const b={key:detay.key,ids,bas,sira:0};
      kilit.current=b;
      ids.forEach(id=>soruldu.add(id));
      cdDuraklat();
      setBekle(b);
    };
    const iptal=cdAbone(izle);
    izle();
    return iptal;
  },[detay]);
  function ilerle(hepsi:boolean){
    const b=kilit.current;
    if(!b || b.key!==cdDurum().key) return;
    if(hepsi) setOto(false);
    if(!hepsi && b.sira+1<b.ids.length){
      kilit.current={...b,sira:b.sira+1};
      setBekle(kilit.current);
      return;
    }
    kilit.current=null;
    setBekle(null);
    cdAtla(b.bas);
    if(!cdDurum().playing) cdToggle();
  }
  return <><CdHocaAraKok key={"ara-"+detay.key} dersKey={detay.key} otomatik={!soruPlani(detay).size} /><CdCikmisPencereKok key={detay.key} />
    {bekle && bekle.key===detay.key && <SoruMolasi key={bekle.ids[bekle.sira]} b={bekle} ilerle={ilerle}/>}
  </>;
}

export function CdKlinikAkis({detay, i}: {detay:CdDetay; i:number}) {
  const adimlar=duraklar(detay).get(i)?.adimlar ?? [];
  const ids=soruPlani(detay).get(i);
  if(!ids && !adimlar.length) return null;
  return <div className="cd-klinik-akis">
    {adimlar.length > 0 && <ol aria-label="Mekanizma">
      {adimlar.map((ad,n) => <li key={n}>{n > 0 && <span aria-hidden>→</span>}{ad}</li>)}
    </ol>}
    {ids && <button type="button" onClick={()=>cdCikmisAc(ids.map(id=>({id,p:i,c:0,skor:1,kok:'',cevap:'',dogrulandi:true})))}>
      {ids.length>1?'Çıkmış soruları çöz':'Çıkmış soruyu çöz'}</button>}
  </div>;
}
