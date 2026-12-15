import React,{useEffect,useRef,useState} from 'react';
import {cdSesUrl,cdSonBolum,useCd,type CdDetay} from './canliDersStore';
import {CdCikmisPencereKok,useTekSoru} from './CdCikmisChip';
import {CdHocaAraKok,useHocaAra,useHocaAraTercih} from './CdHocaAra';
import {duraklar,sonSorular,soruPlani} from './klinikAkis';
import {dersSoruKaydet} from '../../services/calismaTakip';
import './klinikAkis.css';

export function KlinikSoruTercihi({detay}:{detay:CdDetay}){
  const {oto,setOto}=useHocaAraTercih();
  const planli=soruPlani(detay).size>0;
  const eski=useHocaAra(planli?null:detay.key);
  const bitti=useCd(s=>s.key===detay.key && s.dur>0 && s.t>=s.dur-.7 && !s.playing);
  if(planli) return bitti?<button type="button" onClick={()=>cdSonBolum('soru')}>Soruları çöz</button>:null;
  if(!eski) return null;
  return <button type="button" aria-pressed={oto} onClick={()=>setOto(!oto)}>{oto?'Soruları çöz':'Soruları geç'}</button>;
}

function Pencere({ad,children}:{ad:string;children:React.ReactNode}){
  const kutu=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=kutu.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog ref={kutu} className="cd-soru-mola" aria-label={ad}
    onCancel={e=>{e.preventDefault();cdSonBolum(null);}}
    onKeyDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()}>{children}</dialog>;
}

function Soru({ders,id,no,adet}:{ders:string;id:string;no:number;adet:number}){
  const {veri,hata,secim,setSecim}=useTekSoru(id);
  const [ses,setSes]=useState<'sessiz'|'okuyor'|'hata'>('sessiz');
  const kayit=useRef<HTMLAudioElement|null>(null);
  const motor=window.speechSynthesis;
  const okuma=useRef<SpeechSynthesisUtterance|null>(null);
  function dur(){
    if(kayit.current){
      kayit.current.pause();
      kayit.current.onended=null;
    }
    if(okuma.current){
      okuma.current.onend=okuma.current.onerror=null;
      okuma.current=null;
      motor.cancel();
    }
  }
  function oku(){
    const a=kayit.current;
    if(!a || a.error){yedek();return;}
    a.currentTime=0;
    a.onended=()=>setSes('sessiz');
    setSes('okuyor');
    a.play().catch(e=>{
      if(a===kayit.current && e.name!=='AbortError') yedek();
    });
  }
  function yedek(){
    if(!motor || !veri){setSes('hata');return;}
    dur();
    const u=new SpeechSynthesisUtterance([veri.kok,...veri.siklar.map(s=>s.k+'. '+s.m)].join('. '));
    okuma.current=u;
    u.lang='tr-TR';
    u.rate=.95;
    u.onend=()=>{okuma.current=null;setSes('sessiz');};
    u.onerror=()=>{okuma.current=null;setSes('hata');};
    setSes('okuyor');
    motor.speak(u);
  }
  useEffect(()=>{
    if(!veri) return;
    let iptal=false;
    async function yukle(){
      if(!crypto.subtle){yedek();return;}
      const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
      if(iptal) return;
      const ad=Array.from(new Uint8Array(bytes).slice(0,10),b=>b.toString(16).padStart(2,'0')).join('');
      kayit.current=new Audio(cdSesUrl(ders,'soru-'+ad));
      oku();
    }
    void yukle();
    return ()=>{iptal=true;dur();kayit.current=null;};
  },[veri,ders,id]);
  return <Pencere ad="Çıkmış soru">
    <header>Çıkmış soru {no+1} / {adet}
      {veri && <button type="button" onClick={()=>{if(ses==='okuyor'){dur();setSes('sessiz');}else oku();}}>
        {ses==='okuyor'?'Okumayı durdur':'Soruyu oku'}</button>}</header>
    <div className="cd-soru-icerik">
      {hata?<p role="alert">{hata} Bağlantını kontrol et.</p>:!veri?<p role="status">Soru yükleniyor…</p>:<>
        {ses==='hata' && <small>Ses başlamadı. Soruyu oku düğmesini kullanabilirsin.</small>}
        <p>{veri.kok}</p>
        {veri.siklar.map(s=><button type="button" key={s.k} disabled={!!secim}
          className={secim && s.k===veri.dogru?'dogru':s.k===secim?'yanlis':''}
          onClick={()=>{dur();setSes('sessiz');setSecim(s.k);dersSoruKaydet(ders,'cikmis',id);}}>
          <b>{s.k}</b> {s.m}</button>)}
        {secim && <p role="status">{secim===veri.dogru?'Doğru.':'Doğru yanıt '+veri.dogru+'.'}</p>}
      </>}
    </div>
    <footer>
      <button type="button" onClick={()=>cdSonBolum(null)}>Bitir</button>
      <button type="button" onClick={()=>{dur();cdSonBolum(secim?'cozum':'soru',secim?no:no+1);}}>
        {secim?'Çözümü dinle':'Bu soruyu geç'}</button>
    </footer>
  </Pencere>;
}

export function CdKlinikKok({detay}:{detay:CdDetay}){
  return <>
    <CdHocaAraKok key={'ara-'+detay.key} dersKey={detay.key} otomatik={!soruPlani(detay).size}/>
    <CdCikmisPencereKok key={detay.key}/>
    <DersSonu detay={detay}/>
  </>;
}

export function DersSonu({detay}:{detay:CdDetay}){
  const son=useCd(s=>s.key===detay.key?s.sonBolum:null);
  const sorular=sonSorular(detay);
  return <>
    {son?.asama==='bitti' && <Pencere ad="Ders bitti">
      <header>Ders bitti</header>
      <div className="cd-soru-icerik"><p>{detay.baslik}</p>
        <p>{sorular.length} çıkmış soruyu çözmek ve sesli çözümleri dinlemek ister misin?</p></div>
      <footer><button type="button" onClick={()=>cdSonBolum(null)}>Dersi bitir</button>
        <button type="button" onClick={()=>cdSonBolum('soru')}>Sorulara geç</button></footer>
    </Pencere>}
    {son?.asama==='soru' && sorular[son.no] && <Soru key={sorular[son.no].id} ders={detay.key} id={sorular[son.no].id} no={son.no} adet={sorular.length}/>}
    {son?.asama==='cozum' && <div className="cd-cozum-son" role="region" aria-label="Sesli çözüm">
      Çözüm {son.no+1} / {sorular.length}
      <button type="button" onClick={()=>cdSonBolum('soru',son.no+1)}>Çözümü geç</button>
      <button type="button" onClick={()=>cdSonBolum(null)}>Bitir</button></div>}
    {son?.asama==='tamam' && <Pencere ad="Sorular tamamlandı"><header>Sorular tamamlandı</header>
      <footer><button type="button" onClick={()=>cdSonBolum(null)}>Kapat</button></footer></Pencere>}
  </>;
}
export function CdKlinikAkis({detay, i}: {detay:CdDetay; i:number}) {
  const adimlar=duraklar(detay).get(i)?.adimlar ?? [];
  if(!adimlar.length) return null;
  return <div className="cd-klinik-akis">
    {adimlar.length > 0 && <ol aria-label="Mekanizma">
      {adimlar.map((ad,n) => <li key={n}>{n > 0 && <span aria-hidden>→</span>}{ad}</li>)}
    </ol>}
  </div>;
}
