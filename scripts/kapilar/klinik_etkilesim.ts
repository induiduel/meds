// npx tsx scripts/kapilar/klinik_etkilesim.ts [http://localhost:3000]
// Oynatıcıya verilen gerçek metni, ekran yazımını ve soru servisinin etkin kimliklerini sınar.
import assert from 'node:assert/strict';
import { ekranYazimi } from '../../src/services/ekranYazim';
import { dersler } from '../../src/components/canliDers/klinikDuraklar';
import { soruPlani, duraklar } from '../../src/components/canliDers/klinikAkis';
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
    for(const {adimlar} of liste.values()){
      if(adimlar.length){ assert(adimlar.length>=2 && adimlar.every(x=>x.trim())); akis++; }
    }
    const plan=soruPlani(d);
    for(const [i,sorular] of plan){
      assert(pp.some(p=>p.i===i), 'Çözüm paragrafı yok');
      for(const id of sorular){
        assert(!ids.has(id), 'Tekrarlanan soru '+id);
        ids.add(id);
        const q=await oku('past-exams/tek/'+encodeURIComponent(id));
        assert(q.id===id && q.kok && q.siklar.some((s:{k:string})=>s.k===q.dogru),id);
      }
    }
    for(const p of pp) for(const c of d.v2?.p?.[p.i]??[]) for(const id of c.c??[])
      assert(ids.has(id),'Eksik soru durağı '+id);
    console.log(key,akis,'akış',ids.size,'soru');
  }
}
kontrol().catch(e=>{console.error(e);process.exitCode=1});
