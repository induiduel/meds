/** Aralıklar cümle içi [baş, son). Aynı konum için iki kutu varsa satır yeterli. */
export function pdfKelimeOdak(ws: readonly (readonly number[])[], karakter: number) {
  let sonuc = -1;
  for (let i = 0; i < ws.length; i++) {
    const [bas, son] = ws[i];
    if (bas <= karakter && karakter < son) {
      if (sonuc !== -1) return -1;
      sonuc = i;
    }
  }
  return sonuc;
}
