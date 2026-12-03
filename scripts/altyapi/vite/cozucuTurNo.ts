/**
 * Sanal modül `virtual:cozucu-cikmis-no`: { "<branş>/<ders kodu>": [çıkmış soru no'ları] }.
 * Soru çözücü ilerlemesi (localStorage, soru no → sonuç) türe göre (örnek / çıkmış) sayılırken hangi no'nun çıkmış olduğunu
 * ders dosyasını (klipleriyle yüzlerce KB) indirmeden bilmek için; her derlemede src/data/<branş>_cozucu/*.json'dan
 * yeniden üretilir, elle yazılan bir dosya olmadığından bayatlamaz. Birkaç KB.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const KIMLIK = 'virtual:cozucu-cikmis-no';
const COZULMUS = `\0${KIMLIK}`;

export function cozucuTurNo(kok: string): Plugin {
  const veri = path.join(kok, 'src', 'data');
  return {
    name: 'cozucu-cikmis-no',
    resolveId: (id) => (id === KIMLIK ? COZULMUS : null),
    load(id) {
      if (id !== COZULMUS) return null;
      const sonuc: Record<string, number[]> = {};
      for (const klasor of fs.readdirSync(veri)) {
        const m = /^(.+)_cozucu$/.exec(klasor);
        if (!m) continue;
        const dizin = path.join(veri, klasor);
        for (const dosya of fs.readdirSync(dizin)) {
          if (!dosya.endsWith('.json') || dosya === 'index.json') continue;
          const tam = path.join(dizin, dosya);
          this.addWatchFile(tam);
          try {
            const d = JSON.parse(fs.readFileSync(tam, 'utf8'));
            const no = (Array.isArray(d?.sorular) ? d.sorular : []).filter((q: any) => q?.tur === 'cikmis').map((q: any) => q.no);
            if (no.length) sonuc[`${m[1]}/${d.kod ?? dosya.slice(0, -5)}`] = no;
          } catch { /* bozuk/eksik dosya: o ders sayılmaz */ }
        }
      }
      return `export default ${JSON.stringify(sonuc)};`;
    },
  };
}
