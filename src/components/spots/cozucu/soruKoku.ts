/** Soru kökünü giriş + öncüller (I., II., …) + soru cümlesi olarak ayırır. Veride öncüller hem satır satır
 *  ("…:\nI. …\nII. …") hem tek satırda ("I. … II. … Bu ifadelerden…") gelir; metin AYNEN korunur (kelime vurgusu
 *  okunanKelime.ts metin düğümlerini sırayla tarar), yalnız bloklara bölünür. */
export interface KokParca { giris: string; onculler: { no: string; metin: string }[]; soru: string }

const ROMA = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export function kokAyir(s: string): KokParca | null {
  const t = s.replace(/[ \t]+/g, ' ').trim();
  // öncül başlangıçları: sıradaki Roma rakamı + nokta, başta ya da boşluk/iki nokta sonrası
  const yerler: { no: string; i: number; bas: number }[] = [];
  let ara = 0;
  for (const no of ROMA) {
    const re = new RegExp(`(^|[\\s:])${no}[.)]\\s`, 'g');
    re.lastIndex = ara;
    const m = re.exec(t);
    if (!m) break;
    const i = m.index + m[1].length;
    yerler.push({ no, i, bas: i + m[0].length - m[1].length });
    ara = yerler[yerler.length - 1].bas;
  }
  if (yerler.length < 2) return null;
  const giris = t.slice(0, yerler[0].i).replace(/\s+/g, ' ').trim();
  const onculler = yerler.map((y, k) => ({ no: `${y.no}.`, metin: t.slice(y.bas, yerler[k + 1]?.i ?? t.length).trim() }));
  // son öncülden soru cümlesini ayır: "Bu/Yukarıdaki…/…lerden hangileri…" ile başlayan son cümle
  const son = onculler[onculler.length - 1];
  let soru = '';
  const nl = son.metin.lastIndexOf('\n');
  if (nl > 0) { soru = son.metin.slice(nl + 1).trim(); son.metin = son.metin.slice(0, nl); }
  for (const o of onculler) o.metin = o.metin.replace(/\s+/g, ' ').trim();
  if (soru) return son.metin ? { giris, onculler, soru } : null;
  const m = son.metin.match(/^(.*?[.!?:])\s+((?:Bu|Bunlar|Yukarıdaki|Yukarıda|Verilen|Hangileri|Aşağıdaki)[^]*|[^.!?]*\bhangi[^]*)$/i)
    || son.metin.match(/^(.*?)\s+((?:ifadeler|bilgiler|özellikler|yargılar)(?:in|i)?den\s+hangi[^]*)$/i);
  if (m) { son.metin = m[1].trim(); soru = m[2].trim(); }
  if (!son.metin) return null;
  return { giris, onculler, soru };
}
