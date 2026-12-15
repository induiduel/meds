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

type An = {key: string | null; aktif:number; playing:boolean; atlama:number; t:number};
export function dogalGecis(key:string, a:An, b:An) {
  return a.key === key && b.key === key && a.playing && b.playing &&
    a.aktif >= 0 && b.aktif === a.aktif + 1 && a.atlama === b.atlama &&
    b.t >= a.t && b.t - a.t < 2;
}
