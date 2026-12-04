/**
 * Çok oyunculu uçtan uca sınama: gerçek WebSocket üzerinden 4 insan istemcisi her oyunu oynar.
 * `MEDS_MASA_TEST=1 MEDS_MASA_DEVIR_MS=1500 MEDS_MASA_KURUCU_DEVIR_MS=1000 npx tsx src/services/masa/cokOyunculu.sinama.ts` (hata → çıkış ≠ 0).
 * İnsanların hamlesi motor.botHamle ile seçilir ama ağdan (ws) gönderilir; sunucu yolu (kimlik, oda, sıra, görünüm, sonEl) gerçektir.
 * Senaryolar: (1) her oyun türünde 2 el tam oyun, (2) sırası gelen oyuncu kopar → bot devralır → geri gelince koltuğunu alır,
 * (3) kurucu kopar → kalan oyuncu durdur/devam ve sonraki eli yönetebilir.
 */
import http from 'node:http';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { masaSunucu } from './sunucu';
import { MOTORLAR } from './motorlar';
import type { OyunTur } from './tipler';

const require = createRequire(import.meta.url);
const WS = require('ws');
const S: any = masaSunucu;
const rng = () => Math.random();
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Ist { ws: any; ad: string; ben?: string; oda?: any; hatalar: string[]; acik: boolean }

async function istemci(port: number, ad: string): Promise<Ist> {
  const ws = new WS(`ws://127.0.0.1:${port}/api/masa/ws`);
  const i: Ist = { ws, ad, hatalar: [], acik: true };
  ws.on('message', (ham: any) => {
    const m = JSON.parse(ham.toString());
    if (m.t === 'girdi') i.ben = m.ben;
    else if (m.t === 'durum') i.oda = m.oda;
    else if (m.t === 'hata') i.hatalar.push(`${m.kod || ''}:${m.mesaj}`);
  });
  ws.on('close', () => { i.acik = false; });
  await new Promise((r, j) => { ws.once('open', r); ws.once('error', j); });
  ws.send(JSON.stringify({ t: 'gir', jeton: `test:${ad}`, ad }));
  for (let k = 0; k < 100 && !i.ben; k++) await bekle(10);
  assert.ok(i.ben, `${ad} kimliği yok`);
  return i;
}
const yolla = (i: Ist, m: unknown) => i.ws.send(JSON.stringify(m));
async function kosul(f: () => boolean, ms: number, ne: string) {
  const son = Date.now() + ms;
  while (Date.now() < son) { if (f()) return; await bekle(15); }
  throw new Error(`zaman aşımı: ${ne}`);
}

/** Sırası gelen insanların hamlesini ağdan yollar; el bitene dek */
async function elOyna(oda: any, oyuncular: Ist[], ms = 60_000) {
  const son = Date.now() + ms;
  let hamle = 0;
  while (oda.asama === 'oyun') {
    if (Date.now() > son) throw new Error(`${oda.tur}: el bitmedi (${hamle} hamle)`);
    let yapti = false;
    for (const i of oyuncular) {
      if (!i.acik) continue;
      const k = oda.oyuncular.find((x: any) => x.id === i.ben);
      if (!k || k.bot) continue;
      const h = MOTORLAR[oda.tur as OyunTur].botHamle(oda.durum, i.ben!, rng);
      if (!h) continue;
      const surum = oda.surum;
      const hs = i.hatalar.length;
      yolla(i, { t: 'hamle', h });
      await kosul(() => oda.surum !== surum || i.hatalar.length > hs, 3000, `${oda.tur} hamle yanıtı`);
      assert.equal(i.hatalar.length, hs, `${oda.tur} hamlesi reddedildi: ${i.hatalar.at(-1)} ${JSON.stringify(h)}`);
      hamle++; yapti = true; break;
    }
    if (!yapti) await bekle(30); // botun ya da kopuk oyuncunun sırası
  }
  return hamle;
}

async function main() {
  const server = http.createServer();
  masaSunucu.initialize(server, {
    rootDir: process.cwd(), isPgOnline: () => false,
    kisiKimlik: (uid) => `k-${uid}`, kisiAd: (uid) => uid, uidBul: () => null, notifyStudent: () => undefined,
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  const port = (server.address() as any).port;
  S.yuklendi = true;

  // (1) Her tür: 4 insan (go/xox/cizgi 2), 2 el
  const turler: [OyunTur, number][] = [['duz', 4], ['yuzbir', 4], ['yedili', 4], ['takim', 4], ['remi', 4], ['kastet', 4], ['domino', 4], ['pisti', 4], ['uno', 4], ['xox', 2], ['go', 2], ['cizgi', 2]];
  for (const [tur, n] of turler) {
    const ist = await Promise.all(Array.from({ length: n }, (_, j) => istemci(port, `${tur}${j}`)));
    const [kur, ...diger] = ist;
    yolla(kur, { t: 'kur', tur, ayar: { elSayisi: 3 } });
    await kosul(() => !!kur.oda?.kod, 2000, `${tur} kur`);
    const kod = kur.oda.kod;
    for (const i of diger) { yolla(i, { t: 'katil', kod }); await kosul(() => i.oda?.kod === kod, 2000, `${tur} katıl`); }
    if (tur === 'takim') { yolla(kur, { t: 'takim', takim: 'B', hedef: ist[1].ben }); yolla(kur, { t: 'takim', takim: 'A', hedef: ist[2].ben }); yolla(kur, { t: 'takim', takim: 'B', hedef: ist[3].ben }); await bekle(100); }
    yolla(kur, { t: 'baslat' });
    const oda = S.odalar.get(kod);
    await kosul(() => oda.asama === 'oyun', 2000, `${tur} başlat (${kur.hatalar.at(-1)})`);
    let toplam = 0;
    for (let el = 1; el <= 3; el++) {
      toplam += await elOyna(oda, ist);
      assert.ok(oda.asama === 'elSonu' || oda.asama === 'bitti', `${tur}: el sonu yok`);
      // her istemcinin son görünümü sunucuyla aynı sürümde ve sonuç içeriyor
      await kosul(() => ist.every((i) => i.oda?.surum === oda.surum), 2000, `${tur} görünüm eşitlenmesi`);
      assert.ok(ist.every((i) => i.oda.elSonuc), `${tur}: istemcide el sonucu yok`);
      if (el < 3 && oda.asama !== 'bitti') { yolla(kur, { t: 'sonrakiEl' }); await kosul(() => oda.asama === 'oyun', 2000, `${tur} sonraki el`); }
    }
    assert.equal(oda.asama, 'bitti', `${tur}: maç 3 elde bitmedi`);
    console.log(`  ✓ ${tur}: ${n} insan, 3 el, ${toplam} ağ hamlesi`);
    for (const i of ist) i.ws.close();
    await bekle(50);
  }

  // (2) Sırası gelen insan kopar → bot devralır → döner, koltuğu geri alır; (3) kurucu kopar → diğerleri yönetir
  {
    const ist = await Promise.all([0, 1, 2, 3].map((j) => istemci(port, `kop${j}`)));
    const [kur, ...diger] = ist;
    yolla(kur, { t: 'kur', tur: 'duz', ayar: { elSayisi: 3 } });
    await kosul(() => !!kur.oda?.kod, 2000, 'kur');
    const kod = kur.oda.kod;
    for (const i of diger) { yolla(i, { t: 'katil', kod }); await kosul(() => i.oda?.kod === kod, 2000, 'katıl'); }
    yolla(kur, { t: 'baslat' });
    const oda = S.odalar.get(kod);
    await kosul(() => oda.asama === 'oyun', 2000, 'başlat');
    // kurucu (sırası gelsin gelmesin) kopar
    kur.ws.close();
    await kosul(() => !S.bagliSet(oda).has(kur.ben), 2000, 'kopma');
    // kısa kopmada yetki geçmez (kurucu atılamaz, durdurulamaz)
    yolla(ist[1], { t: 'cikar', hedef: kur.ben }); yolla(ist[1], { t: 'durdur' }); await bekle(200);
    assert.ok(!oda.durdu && oda.kurucu === kur.ben && oda.oyuncular.some((k: any) => k.id === kur.ben), 'kısa kopmada kurucu yetkisi geçti');
    // süre dolunca kurucu rolü işlem yapan bağlı oyuncuya geçer
    await bekle(1100);
    yolla(ist[1], { t: 'durdur' }); await kosul(() => oda.durdu, 2000, 'kurucusuz durdur');
    assert.equal(oda.kurucu, ist[1].ben, 'kurucu rolü devredilmedi');
    yolla(ist[1], { t: 'devam' }); await kosul(() => !oda.durdu, 2000, 'kurucusuz devam');
    // el kurucusuz biter: kurucunun sırası gelince 1,5 sn sonra bot oynar
    await elOyna(oda, diger, 120_000);
    const k0 = oda.oyuncular.find((k: any) => k.id === kur.ben);
    assert.ok(k0.bot, 'kopuk kurucunun yerine bot geçmedi');
    yolla(ist[1], { t: 'sonrakiEl' }); await kosul(() => oda.asama === 'oyun', 2000, 'kurucusuz sonraki el');
    // kurucu geri gelir, koltuğunu alır
    const geri = await istemci(port, 'kop0');
    yolla(geri, { t: 'katil', kod });
    await kosul(() => geri.oda?.kod === kod && !oda.oyuncular.find((k: any) => k.id === geri.ben).bot, 2000, 'koltuk geri');
    assert.ok(!geri.oda.izliyor, 'dönen kurucu izleyici oldu');
    await elOyna(oda, [geri, ...diger], 120_000);
    console.log('  ✓ kopma: kurucusuz durdur/devam/sonraki el, kopuk sırada bot devri, dönüşte koltuk geri');
    for (const i of [geri, ...diger]) i.ws.close();
  }

  console.log('\nTAMAM: çok oyunculu uçtan uca sınama geçti.');
  process.exit(0);
}
main().catch((e) => { console.error('HATA:', e?.stack || e); process.exit(1); });
