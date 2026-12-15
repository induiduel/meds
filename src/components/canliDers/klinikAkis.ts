import { dersler } from './klinikDuraklar';
import type { CdDetay, CdCikmisKonum } from './canliDersStore';

// Tam sürüm anahtarı ve özgün metin parçası. Kaymış ya da belirsiz bağları gösterme.
export type Bag = [ifade: string, adimlar: string[], soru?: string];
export type Durak = { adimlar: string[]; soru?: CdCikmisKonum };
const bellek = new WeakMap<CdDetay, Map<number, Durak>>();

export function duraklar(d: CdDetay) {
  const eski = bellek.get(d);
  if (eski) return eski;
  const liste = new Map<number, Durak>();
  const baglar = dersler[d.key];
  if (baglar) {
    const pp = d.bolumler.flatMap(b => b.paragraflar);
    for (const [ifade, adimlar, id] of baglar) {
      const es = pp.filter(p => p.metin.includes(ifade));
      if (es.length !== 1) continue;
      const i = es[0].i;
      const soru = id ? {id, p:i, c:0, skor:1, kok:'', cevap:'', dogrulandi:true} : undefined;
      liste.set(i, {adimlar, soru});
    }
  }
  bellek.set(d, liste);
  return liste;
}

// Metinle birlikte yayımlanan kimlikler çözüm paragrafının içindedir.
// Eski klinik sürümlerde elle doğrulanmış bağ önceki paragrafı gösterir.
const planlar = new WeakMap<CdDetay, Map<number,string[]>>();
export function soruPlani(d:CdDetay) {
  const eski=planlar.get(d);
  if(eski) return eski;
  const plan=new Map<number,string[]>();
  const tekil=new Set<string>();
  const ekle=(i:number,id:string)=>{
    if(!id || tekil.has(id)) return;
    tekil.add(id);
    plan.set(i,[...(plan.get(i) ?? []),id]);
  };
  const pp=d.bolumler.flatMap(b=>b.paragraflar);
  if(d.key.endsWith('-klinik')){
    for(const {i} of pp){
      for(const c of d.v2?.p?.[i] ?? []) for(const id of c.c ?? []) ekle(i,id);
    }
  }
  if(!plan.size){
    const eskiBag=duraklar(d);
    pp.slice(1).forEach((p,j)=>{
      const soru=eskiBag.get(pp[j].i)?.soru;
      if(soru) ekle(p.i,soru.id);
    });
  }
  planlar.set(d,plan);
  return plan;
}

// Çözüm aralığı aynı paragraftaki bir sonraki sorunun ilk cümlesinde biter.
export function sonSorular(d:CdDetay) {
  return [...soruPlani(d)].flatMap(([i,ids])=>{
    const cs=d.v2?.p?.[i] ?? [];
    const bas=ids.map((id,n)=>n===0 ? 0 : cs.findIndex(c=>c.c?.includes(id)));
    return ids.map((id,n)=>({id,i,ilk:bas[n],son:bas[n+1]}));
  });
}
