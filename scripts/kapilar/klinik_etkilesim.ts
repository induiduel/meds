// npx tsx scripts/kapilar/klinik_etkilesim.ts [http://localhost:3000]
// Oynatıcıya verilen gerçek metni, ekran yazımını ve soru servisinin etkin kimliklerini sınar.
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import { ekranYazimi } from '../../src/services/ekranYazim';
import { dersler } from '../../src/components/canliDers/klinikDuraklar';
import { soruPlani, duraklar, sonSorular } from '../../src/components/canliDers/klinikAkis';
import type { CdDetay } from '../../src/components/canliDers/canliDersStore';

async function oku(yol:string) {
  const r = await fetch((process.argv[2] || 'http://localhost:3000') + '/api/' + yol);
  assert(r.ok, yol + ' ' + r.status);
  return r.json();
}

async function kontrol() {
  const dizin=fileURLToPath(new URL('../../src/data/k3cikmisara/',import.meta.url));
  const anahtarlar=new Set([...Object.keys(dersler), ...readdirSync(dizin)
    .filter(f=>/^k3-\d{2}-.+-klinik\.json$/.test(f)).map(f=>f.slice(0,-5))]);
  for (const key of anahtarlar) {
    const baglar=dersler[key]??[];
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
    if(!plan.size){
      const eski=JSON.parse(readFileSync(dizin+key+'.json','utf8'));
      assert.equal(eski.key,key);
      assert(eski.sorular?.length, key+' boş soru listesi');
      const duraklar=new Set<number>();
      for(const q of eski.sorular){
        const i=q.ara?.paragraf;
        assert(pp.some(p=>p.i===i) && pp.some(p=>p.i===i+1),key+' eksik dönüş '+i);
        assert(q.soru?.trim() && q.secenekler?.[q.dogru]?.trim(),key+' eksik yanıt '+q.no);
        const kok=q.soru.trim().replace(/\s+/g,' ');
        assert(!ids.has(kok),key+' tekrarlanan soru '+q.no);
        ids.add(kok);
        duraklar.add(i);
      }
      console.log(key,duraklar.size,'sesli durak',ids.size,'soru');
      continue;
    }
    const son=sonSorular(d);
    assert.deepEqual(son.map(q=>q.id),[...plan.values()].flat(),key+" soru sırası");
    for(const q of son){
      assert(q.ilk>=0 && (q.son==null || q.son>q.ilk),key+" çözüm aralığı "+q.id);
      if(q.ilk>0) assert(d.varyantlar.some(v=>Number.isFinite(v.cumleZaman?.[q.i]?.[q.ilk-1])),key+" çözüm zamanı "+q.id);
    }
    const kaynaklar=new Set<string>();
    for(const [i,sorular] of plan){
      assert(pp.some(p=>p.i===i), 'Çözüm paragrafı yok');
      for(const id of sorular){
        assert(!ids.has(id), 'Tekrarlanan soru '+id);
        ids.add(id);
        const q=await oku('past-exams/tek/'+encodeURIComponent(id));
        const kaynak=q.kaynakId??q.id;
        assert(!kaynaklar.has(kaynak),key+' birleştirilmiş soru tekrarı '+kaynak);
        kaynaklar.add(kaynak);
        assert(q.id===id && q.kok && q.siklar.some((s:{k:string})=>s.k===q.dogru),id);
      }
    }
    for(const p of pp) for(const c of d.v2?.p?.[p.i]??[]) for(const id of c.c??[])
      assert(ids.has(id),'Eksik soru durağı '+id);
    console.log(key,akis,'akış',ids.size,'soru');
  }
}
kontrol().catch(e=>{console.error(e);process.exitCode=1});
