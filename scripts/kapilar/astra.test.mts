/** npx tsx --test scripts/kapilar/astra.test.mts */
import test from 'node:test';
import assert from 'node:assert/strict';
import { dizin, baglam, id, rehber, sade } from '../../src/components/canliDers/astraModel';
import type { CdDetay } from '../../src/components/canliDers/canliDersStore';

const key = 'k3-05-sulfonamidler-trimetoprim-ve-kinolonlar-astra';
const a = 'Sentetaz ilk hedef. ';
const b = 'Redüktaz ikinci hedef.';
const c = 'Tetrahidrofolat üretimi aksar.';
const d = {key, bolumler:[{baslik:'Folat',paragraflar:[
  {i:0,metin:a+b,sinir:[a.length,a.length+b.length]},
  {i:1,metin:c}
]}],pdf:{paragraflar:[{sayfa:3},{sayfa:4}]}} as CdDetay;
const rows=dizin(d,(_,t)=>[t.length]);
test('Zamanlanmış cümle kimliğini ve sayfasını korur',()=>{
  assert.deepEqual(rows.map(id),['0.0','0.1','1.0']);
  assert.deepEqual(rows.map(x=>x.sayfa),[3,3,4]);
  assert.equal(rows[1].metin,b);
  assert.equal(baglam(rows[1],rows).once,rows[0]);
});
test('Türkçe arama harfleri ve şema bağlantıları',()=>{
  assert.equal(sade('İLAÇ, SÜRE, IŞIK'),'ilac, sure, isik');
  const r=rehber(key,rows[1],rows);
  assert.deepEqual(r.adimlar.map(x=>id(x.hedef)),rows.map(id));
  assert.deepEqual(r.adimlar.map(x=>x.aktif),[false,true,false]);
  assert.equal(rehber('k3-06-astra',rows[1],rows).adimlar.length,0);
  assert.equal(rehber(key,rows[1],[rows[1]]).adimlar.length,1);
});

test('ASTRA v2 aynı dersin mekanizma bağlantılarını kendi satırlarında kurar', () => {
  const v2 = rehber(key + '-v2', rows[1], rows);
  assert.deepEqual(v2.adimlar.map(x => id(x.hedef)), rows.map(id));
  assert.equal(rehber(key + '-v3', rows[1], rows).adimlar.length, 0);
});
