// npx tsx scripts/kapilar/klinik_etkilesim.ts [http://localhost:3000]
// Oynatıcıya verilen gerçek metni, ekran yazımını ve soru servisinin etkin kimliklerini sınar.
import assert from 'node:assert/strict';
import { ekranYazimi } from '../../src/services/ekranYazim';
import { dersler } from '../../src/components/canliDers/klinikDuraklar';
import { dogalGecis, duraklar } from '../../src/components/canliDers/klinikAkis';
import type { CdDetay } from '../../src/components/canliDers/canliDersStore';

async function oku(yol:string) {
  const r = await fetch((process.argv[2] || 'http://localhost:3000') + '/api/' + yol);
  assert(r.ok, yol + ' ' + r.status);
  return r.json();
}

async function kontrol() {
  for (const [key, baglar] of Object.entries(dersler)) {
    const d:CdDetay = await oku('canli-ders/' + key);
    assert.equal(d.key,key);
    const pp = d.bolumler.flatMap(b=>b.paragraflar);
    for(const p of pp) p.metin=ekranYazimi(p.metin);
    const liste=duraklar(d);
    for (const [ifade] of baglar) assert.equal(pp.filter(p=>p.metin.includes(ifade)).length,1,ifade);
    assert.equal(liste.size,baglar.length,'Aynı paragrafa birden fazla bağ');
    assert.equal(duraklar({...d,key:key+'-eski'}).size,0);
    const ids=new Set<string>();
    let akis=0;
    for(const [i,{soru,adimlar}] of liste){
      if(adimlar.length){ assert(adimlar.length>=2 && adimlar.every(x=>x.trim())); akis++; }
      if(!soru) continue;
      assert(!ids.has(soru.id) && pp.some(p=>p.i===i+1),soru.id);
      ids.add(soru.id);
      const q=await oku('past-exams/tek/'+encodeURIComponent(soru.id));
      assert(q.id===soru.id && q.kok && q.aciklama && q.siklar.some((s:{k:string})=>s.k===q.dogru),soru.id);
      const a={key,aktif:i,playing:true,atlama:0,t:1}, b={...a,aktif:i+1,t:1.1};
      assert(dogalGecis(key,a,b));
      for(const x of [{playing:false},{atlama:1},{aktif:i-1},{aktif:i+2},{key:'başka'}])
        assert(!dogalGecis(key,a,{...b,...x}));
    }
    console.log(key,akis,'akış',ids.size,'soru');
  }
}
kontrol().catch(e=>{console.error(e);process.exitCode=1});
