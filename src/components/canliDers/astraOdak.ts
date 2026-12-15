import { sade, type Satir } from './astraModel';

export function odakBaglami(s: Satir, rows: Satir[]) {
  const grup = rows.filter(x => x.i === s.i && x.baslik === s.baslik);
  const n = grup.findIndex(x => x.c === s.c);
  if (n < 0) return { once: [], sonra: [], soru: false };
  // Zamirle başlayan bir cümlede özneyi, soruda ise ardından verilen yanıtı koru.
  let bas = Math.max(0, n - 1);
  while (bas > 0 && n - bas < 4 && /^(bu|buna|bunun|burada|boylece|o|ayni|dolayisiyla|biri|ikincisi|ancak)\b/.test(grup[bas].ara)) bas--;
  const soru = s.metin.endsWith('?');
  const sonra:Satir[] = [];
  for (const x of grup.slice(n+1)) {
    if (x.metin.endsWith('?') || sonra.length >= (soru ? 4 : 2)) break;
    sonra.push(x);
  }
  return {once:grup.slice(bas,n), sonra, soru};
}

// Sözcüğün ortasındaki kısa bir kısaltma eşleşme değildir (ör. HDL ile LDL).
export function terimVar(ara:string, metin:string) {
  const t = sade(metin.trim());
  if (!t) return false;
  const temizle = (x:string) => x.replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const ad = temizle(t);
  return ad.length > 1 && (' '+temizle(ara)+' ').includes(' '+ad+' ');
}

// Aynı paragrafta açıkça kurulmuş tanım veya gerekçeyi bul. Sırf komşu diye
// farklı bir kavramı seçme. Soru ve yeni konu geçişleri arama sınırıdır.
export function kaynakBaglari(s: Satir, rows: Satir[]) {
  const p = rows.filter(x => x.i === s.i && x.baslik === s.baslik);
  const kelimeler = (a:string) => a.split(/[^a-z0-9]+/).filter(t =>
    t.length >= 4 && !/^(hangi|neden|nasil|hasta|gore|icin|daha|sonra|ayni|ilac|olan|olarak|simdi|burada|birlikte|durum|etki)/.test(t));
  const iz = kelimeler(s.ara).map(t=>t.slice(0,7));
  const sonuc = new Map<string,Satir>();
  const yakin = p.filter(x => x.c !== s.c && !x.metin.endsWith('?'))
    .sort((a,b) => Math.abs(a.c-s.c)-Math.abs(b.c-s.c));
  for (const x of yakin) {
    if (p.some(y => y.c>Math.min(x.c,s.c) && y.c<Math.max(x.c,s.c) && y.metin.endsWith('?'))) continue;
    const bag = x.c === s.c+1 && /^(bu nedenle|buna |bu yuzden|yani |cunku |boylece |bu isleme |bu duruma )/.test(x.ara);
    if (!bag && !kelimeler(x.ara).some(t=>iz.includes(t.slice(0,7)))) continue;
    const ad = /\b(denir|diyoruz|anlamina gelir|demektir|adlandirilir)\b/.test(x.ara) ? 'Tanım'
      : /\b(cunku|nedeni|kaynaklanir|baglidir)\b/.test(x.ara) ? 'Gerekçe'
      : /\b(boylece|bu nedenle|bu yuzden|sonucunda|yol acar)\b/.test(x.ara) ? 'Sonuç' : '';
    if (ad && !sonuc.has(ad)) sonuc.set(ad,x);
  }
  return [...sonuc.entries()].sort((a,b)=>a[1].c-b[1].c);
}
