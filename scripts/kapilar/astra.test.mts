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
  assert.equal(rehber(key + '-v3', rows[1], rows).adimlar.length, 3);
  assert.equal(rehber(key + '-v4', rows[1], rows).adimlar.length, 0);
});

import { pdfKelimeOdak } from '../../src/components/canliDers/pdfKelimeOdak';
test('PDF vurgusu yalnız o anda okunan tekil aralıkta görünür', () => {
  const kutu = [[3, 8], [14, 20]];
  assert.deepEqual([0, 3, 7, 8, 12, 14, 20].map(c => pdfKelimeOdak(kutu, c)), [-1, 0, 0, -1, -1, 1, -1]);
  assert.equal(pdfKelimeOdak([...kutu, [3, 8]], 4), -1);
});

import { aciklamalar, konuAcikla } from '../../src/components/canliDers/astraAciklama';
test('Anlamadım basamakları takılınan cümleye göre seçilir, örnek gerekçesiyle verilir', () => {
  const konular = aciklamalar(key+'-v2', rows[1], rows);
  assert.equal(konular[0].adimlar.length, 3);
  assert.ok(konular[0].adimlar.some(t => t.includes('redüktaz')));
  assert.match(konular[0].ornek, /üretim hattı/);
  assert.match(konular[0].sonuc, /Trimetoprim/);
  assert.match(konular[1].soru, /PABA/);
  assert.equal(aciklamalar('k3-06-astra', rows[1], rows).length, 0);
});
test('Kısa geçiş aynı paragrafta kalır, teofilin ile klirens birlikteyse etkileşim anlatılır', () => {
  const yeni = (metin:string, i:number, c:number) => ({ ...rows[0], metin, ara:sade(metin), i,c });
  const x = yeni('Teofilin klirensi neden azalır?',1,0);
  const y = yeni('Bunu nasıl düşünürüz?',1,1);
  const z = yeni('Sonraki adım ne?',2,0);
  const r = [rows[0],x,y,z];
  assert.match(konuAcikla(key,y,r)!.soru,/Teofilin/);
  assert.equal(konuAcikla(key,z,r),null);
  assert.equal(baglam(z,r).once,undefined);
  assert.equal(baglam(z,r).destek,undefined);
});
test('80 yaş ifadesi tabletteki miktara, başka bir ders pilot içeriğine yönlendirmez', () => {
  const metin = '80 yaşındaki hastanın kreatinin klirensi azalıyor.';
  const x = {...rows[0], metin, ara:sade(metin)};
  assert.match(konuAcikla(key,x,[x])!.soru,/Böbrek/);
  assert.match(konuAcikla(key+'-v3',x,[x])!.soru,/Böbrek/);
  assert.equal(konuAcikla(key+'-v4',x,[x]),null);
});
test('Başka bir ilaçta 400 mg geçmesi ko-trimoksazol oranını çağırmaz', () => {
  const metin = 'Ağızdan verilen 400 miligram moksifloksasin.';
  const x = { ...rows[0], metin, ara: sade(metin) };
  assert.match(konuAcikla(key, x, [x])!.soru, /kana/);
});

test('ASTRA v3 aynı ilaç adını taşıyan farklı bağlamları ayırır', () => {
  for (const [metin, konu] of [
    ['Varfarin alan hastaya siprofloksasin başlanıyor.', /protrombin/],
    ['Siprofloksasin için ayrı kateter gerekiyor.', /damar/],
    ['Kinolonları kullanırken yaş neden önemli?', /yaşı/],
    ['Gebelikte kinolon kullanımını nasıl değerlendirirsin?', /Gebelik/],
    ['Sülfasalazin bağırsakta iki parçaya ayrılır.', /Sülfasalazin/],
    ['İdrarda eozinofil görülmesine eozinofilüri denir.', /organda/],
  ] as const) {
    const x = {...rows[0], metin, ara:sade(metin)};
    const a = konuAcikla(key+'-v3',x,[x])!;
    assert.match(a.soru, konu);
    assert.equal(a.adimlar.length, 3);
    assert.ok(a.ornek && a.sonuc);
  }
});

import { klinikAciklama, klinikNotlar } from '../../src/components/canliDers/astraKlinik';
import { kaynakBaglari, odakBaglami, terimVar } from '../../src/components/canliDers/astraOdak';

const lip = 'k3-18-dislipidemide-kullanilan-ilaclar-klinik';
const anti = 'k3-19-antifungal-ilaclar-klinik';
const satir = (metin:string,c=0,baslik='Ezetimib ve bağırsaktan sterol emilimi') =>
  ({...rows[0],metin,ara:sade(metin),c,baslik});
test('Açıklama yalnız kendi ders sürümünde ve bölümünde açılır',()=>{
  const x=satir('Sterollerin emilimini azaltır.');
  assert.match(klinikAciklama(lip,x)!.soru,/Ezetimib/);
  assert.equal(klinikAciklama(anti,x),undefined);
  assert.equal(klinikAciklama(lip+'-v2',x),undefined);
  for (const ders of Object.values(klinikNotlar)) for (const notlar of Object.values(ders)) {
    assert.equal(notlar[0][4],undefined);
    for (const n of notlar) assert(n.slice(0,4).every(t=>typeof t==='string'&&t.trim()));
  }
});
test('Aynı başlık altında kısa devam cümlesinin öznesi doğru paragraftan gelir',()=>{
  const a=satir('Ezetimib hızla emilir.'), b=satir('Etkin biçime dönüşür.',1);
  assert.match(klinikAciklama(lip,b,[a,b])!.soru,/çelişir/);
  assert.doesNotMatch(klinikAciklama(lip,b,[{...a,i:99},b])!.soru,/çelişir/);
});
test('Karaciğer enzimlerinde yükselme tek başına takrolimus etkileşimi değildir',()=>{
  const x=satir('Karaciğer enzimlerinde yükselme görülebilir.',0,'Vorikonazol ve invaziv aspergilloz');
  assert.doesNotMatch(klinikAciklama(anti,x)!.soru,/takrolimus/);
  assert.match(klinikAciklama(anti,{...x,ara:'cyp3a4'})!.soru,/takrolimus/);
});
test('Kısaltma sınırları ve soru bağlamı korunur',()=>{
  assert(!terimVar('vldl','LDL')); assert(terimVar("ldl'nin",'LDL'));
  const p=[satir('Neden?'),satir('Emilim azalır.',1),satir('Diğer konu nedir?',2)];
  assert.deepEqual(odakBaglami(p[0],p).sonra,[p[1]]);
  assert.equal(kaynakBaglari(p[1],[...p,satir('Emilim sonucunda oluşur.',3)]).length,0);
});

import {cumleNotu,cumleIfadeleri} from '../../src/components/canliDers/astraCumle';
test('Aynı paragrafta kaynak ile geri emilim ayrı açıklanır, değişen metne eski not taşınmaz',()=>{
  const k='k3-18-dislipidemide-kullanilan-ilaclar-klinik';
  const ilk={...rows[0],i:141,metin:'Bir kısmı yediklerimizle gelir.'};
  const son={...ilk,c:5,metin:'Bir kısmı da safrayla bağırsağa atılır ve buradan geri emilebilir.'};
  assert.match(cumleNotu(k,ilk)!.anlam,/besinlerden/);
  assert.match(cumleNotu(k,son)!.neden,/dışkıyla/);
  assert.equal(cumleNotu(k,{...ilk,metin:'Bir kısmı değişti.'}),undefined);
  assert.equal(cumleNotu(key,ilk),undefined);
  assert.equal(cumleNotu(k,{...ilk,i:142}),undefined);
});
test('Cümledeki terimler komşudan alınmaz ve birleşik terim önceliklidir',()=>{
  assert.deepEqual(cumleIfadeleri({...rows[0],metin:'LDL reseptörleri artar.'}).map(x=>x[0]),['LDL reseptörü']);
  assert.deepEqual(cumleIfadeleri({...rows[1],metin:'Geri emilim azalır.'}).map(x=>x[0]),['Geri emilim']);
});
import {ilgiliAdim} from '../../src/components/canliDers/astraCumle';
test('Tek ortak kelime veya eşit puan belirli bir adımı öne çıkarmaz',()=>{
 const s={...rows[0],metin:'Karaciğerde LDL reseptörleri artar.'};
 assert.equal(ilgiliAdim(s,['LDL azalır.']),undefined);
 assert.equal(ilgiliAdim(s,['LDL reseptörleri','Karaciğerde LDL']),undefined);
 assert.equal(ilgiliAdim(s,['LDL reseptörleri','LDL']), 'LDL reseptörleri');
});

import { ekranYazimi } from '../../src/services/ekranYazim';
test('Ses metninde geçen taşıyıcı ve test adları ekranda tek kez, doğru biçimde görünür',()=>{
  assert.equal(ekranYazimi('Bu taşıyıcının kısa adı SGLT bir’dir.'),'Bu taşıyıcının kısa adı SGLT1’dir.');
  assert.equal(ekranYazimi('nükleik asit amplifikasyon testi, NAAT, kullanılır.'),'nükleik asit amplifikasyon testi (NAAT) kullanılır.');
});

import {soruPlani} from '../../src/components/canliDers/klinikAkis';
test('Çözümün önünde tüm sorular sırayla yer alır, aynı kimlik iki kere çıkmaz',()=>{
  const ders={key:'k3-00-test-klinik',bolumler:[{paragraflar:[{i:0},{i:1},{i:2}]}],
    v2:{p:{0:[{c:['ilk']}],1:[{c:['a']},{c:['b','a']}],2:[{c:['b','son']}]}}} as unknown as CdDetay;
  assert.deepEqual([...soruPlani(ders)],[[0,['ilk']],[1,['a','b']],[2,['son']]]);
  assert.equal(soruPlani({...ders,key:'k3-00-test'}).size,0);
});
test('Önceki klinik sürümün el ile tanımlanan sorusu izleyen paragrafta durur',()=>{
  const ders={key:'k3-18-dislipidemide-kullanilan-ilaclar-klinik',bolumler:[{paragraflar:[
    {i:5,metin:'Statinler oksidatif stresi'},{i:6,metin:'Çözüm'}]}]} as unknown as CdDetay;
  assert.deepEqual([...soruPlani(ders)],[[6,['d3k2-2023-2024-k3-h15']]]);
});
