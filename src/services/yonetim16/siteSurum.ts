/**
 * Yönetim v16 › Site › Sürüm (salt okunur, server-only, 2026-10-28).
 *  GET /api/admin/site/surum → { not: guncelleme_notu.json, derleme: dist/surum.json, dagitim: dist/dagitim.json, gecmis: surum_gunlugu.json (son 50), dagitimlar: <MEDS_TEMP_DIR>/dagitim_gunlugu.jsonl }
 */
import type express from 'express';
import fs from 'fs';
import path from 'path';

const oku = (f: string) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

/** dagit.sh'ın her dağıtımda (sessiz dahil) eklediği satırlar; en yeni önce */
function dagitimGunlugu(f: string, n: number) {
  try {
    return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).slice(-n).reverse()
      .map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  } catch { return []; }
}

export function registerSiteSurumRoutes(app: express.Express, d: { rootDir: string; requireAdmin: express.RequestHandler }) {
  app.get('/api/admin/site/surum', d.requireAdmin, (req, res) => {
    const n = Math.max(1, Math.min(200, Number(req.query.n) || 50));
    const gunluk = oku(path.join(d.rootDir, 'src', 'data', 'surum_gunlugu.json'));
    res.json({
      not: oku(path.join(d.rootDir, 'guncelleme_notu.json')),
      derleme: oku(path.join(d.rootDir, 'dist', 'surum.json')),
      dagitim: oku(path.join(d.rootDir, 'dist', 'dagitim.json')),
      gecmis: Array.isArray(gunluk?.surumler) ? gunluk.surumler.slice(0, n) : [],
      dagitimlar: dagitimGunlugu(path.join(process.env.MEDS_TEMP_DIR || path.join(d.rootDir, '..', 'meds_temp'), 'dagitim_gunlugu.jsonl'), n),
      gecmisUretildi: gunluk?.uretildi || null,
    });
  });
}
