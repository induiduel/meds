/**
 * Ders PDF'lerini diskte bulur (Öğren ekranındaki PDF görüntüleyici ve "PDF'te aç" için). Server-only.
 *
 * Dosyalar iki yerde olabilir: `MEDS_DATABASE_DIR/ders_notlari_pdf` (düz klasör) ve Drive'dan inen
 * ham kaynaklar `MEDS_DOWNLOADS_DIR/drive_root/**` (kurul/ders alt klasörleri). Ad karşılaştırması Unicode NFC +
 * Türkçe küçük harf ile yapılır (Drive'dan gelen NFD adlar da eşleşir). Dizin taraması 10 dk önbelleklenir.
 *
 * Deste → PDF eşlemesi `src/data/deckPdfSources.json` dosyasındadır (`scripts/build_deck_pdf_sources.py` üretir;
 * drive_root'a göre göreli yol, içerikle doğrulanmış). Dosyada olmayan desteye PDF gösterilmez (tahmin yok).
 */
import fs from 'fs';
import path from 'path';

const CACHE_MS = 10 * 60 * 1000;

interface PdfIndex {
  at: number;
  /** ad anahtarı → tam yol (ilk bulunan) */
  byName: Map<string, string>;
  /** drive_root'a göre NFC göreli yol → tam yol */
  byRel: Map<string, string>;
  /** drive_root altındaki ders PDF'leri */
  driveFiles: { rel: string; full: string }[];
}
let cache: PdfIndex | null = null;

const norm = (s: string) => s.normalize('NFC').toLocaleLowerCase('tr-TR').replace(/\.pdf$/i, '').replace(/\s+/g, ' ').trim();

/** Türkçe karakterleri katlar: "Glomerüler" → "glomeruler". */
const fold = (s: string) =>
  s
    .normalize('NFC')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '');

/** Numara öneki, boşluk ve noktalama farklarını yok sayan ad anahtarı ("1) Patolojiye Giriş" = "1)Patolojiye Giriş"). */
const nameKey = (s: string) =>
  fold(path.basename(s))
    .replace(/\.pdf$/, '')
    .replace(/^\s*\d+\s*\)\s*/, '')
    .replace(/_?20\d\d$/, '')
    .replace(/[^a-z0-9]+/g, '');

function dirs() {
  const db = process.env.MEDS_DATABASE_DIR || path.resolve(process.cwd(), '..', 'meds_database');
  const dl = process.env.MEDS_DOWNLOADS_DIR || path.resolve(process.cwd(), '..', 'meds_downloads');
  return { notes: path.join(db, 'ders_notlari_pdf'), drive: path.join(dl, 'drive_root'), downloads: dl };
}

function walk(dir: string, visit: (full: string, name: string) => void, depth = 0) {
  if (depth > 6) return;
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, visit, depth + 1);
    else if (e.isFile() && /\.pdf$/i.test(e.name)) visit(full, e.name);
  }
}

function index(): PdfIndex {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache;
  const { notes, drive, downloads } = dirs();
  const byName = new Map<string, string>();
  const byRel = new Map<string, string>();
  const driveFiles: PdfIndex['driveFiles'] = [];
  const addName = (full: string, name: string) => {
    const k = norm(name);
    if (!byName.has(k)) byName.set(k, full);
  };
  walk(notes, addName);
  walk(drive, (full, name) => {
    addName(full, name);
    const rel = path.relative(drive, full).normalize('NFC');
    byRel.set(rel, full);
    driveFiles.push({ rel, full });
  });
  walk(downloads, addName); // çıkmış soru PDF'leri vb. (yalnız ada göre)
  cache = { at: Date.now(), byName, byRel, driveFiles };
  return cache;
}

/** Dosya adına göre PDF'in tam yolunu döner; bulunamazsa null. */
export function findLecturePdf(requestedName: string): string | null {
  const target = norm(path.basename(String(requestedName || '')));
  if (!target) return null;
  const files = index().byName;
  const exact = files.get(target);
  if (exact && fs.existsSync(exact)) return exact;
  // Numara öneki ("1)") ya da küçük ad farkları: içerme eşleşmesi, en kısa fark kazanır.
  let best: { p: string; diff: number } | null = null;
  for (const [key, p] of files) {
    if (key.includes(target) || target.includes(key)) {
      const diff = Math.abs(key.length - target.length);
      if (!best || diff < best.diff) best = { p, diff };
    }
  }
  return best && fs.existsSync(best.p) ? best.p : null;
}

/* ------------------------------------------------------------------ deste → PDF */

interface SourceFile {
  path: string;
  name: string;
  fileId?: string;
  pages?: number;
}
export interface DeckSourceEntry {
  title: string;
  files: SourceFile[];
  /** slaytNo → [başlangıç, bitiş, dosyaIndeksi?] */
  slides?: Record<string, number[]>;
  /** PDF yoksa: ders programındaki tarih */
  missing?: { tarih?: string };
}
interface SourcesFile {
  generatedAt?: string;
  decks: Record<string, DeckSourceEntry>;
}
const sourceCache = new Map<string, { mtime: number; data: SourcesFile }>();

/**
 * Eşleme dosyası: derlemeyle gelen `src/data/deckPdfSources.json` ve Oracle'da ders işçisinin her Drive taramasından
 * sonra yazdığı `MEDS_DOWNLOADS_DIR/_deck_pdf_sources.json`; `generatedAt`'i yeni olan kullanılır.
 */
function deckSources(): SourcesFile {
  const { downloads } = dirs();
  const candidates = [path.join(downloads, '_deck_pdf_sources.json'), path.resolve(process.cwd(), 'src', 'data', 'deckPdfSources.json')];
  let best: SourcesFile | null = null;
  for (const p of candidates) {
    try {
      const m = fs.statSync(p).mtimeMs;
      let c = sourceCache.get(p);
      if (!c || c.mtime !== m) {
        c = { mtime: m, data: JSON.parse(fs.readFileSync(p, 'utf8')) };
        sourceCache.set(p, c);
      }
      if (!best || String(c.data.generatedAt || '') > String(best.generatedAt || '')) best = c.data;
    } catch {
      /* dosya yok / yarım yazılmış */
    }
  }
  return best || { decks: {} };
}

/**
 * Sanal desteler: birden çok dersin PDF'lerini tek destede birleştirir (sıra = dosya indeksi). TBG Sınav Kampı sesli dersi
 * altı genetik dersinin slaytlarını tek görüntüleyicide açar (data/sesli_anlatim/hizalama/k1-70-tbg-sinav-kampi.json).
 */
export const SANAL_DESTELER: Record<string, { title: string; decks: string[]; files?: SourceFile[] }> = {
  // Sesli ders V2 (2026-10-23): Öğren destesi k1p-k1-65 eski birleşik PDF'e (33) Memenin Benign) bağlı; sınav odaklı sesli
  // özet asıl ders PDF'iyle anlatıldı ve hizalandı.
  'k1p-k1-65-meme-kanseri-ve-molekuler-tipleri-sesli-v2': {
    title: 'Meme Kanseri ve Moleküler Tipleri',
    decks: [],
    files: [{ path: 'Kurul 1/Tıbbi Patoloji/35) Meme Kanseri ve Moleküler Tipleri.pdf', name: '35) Meme Kanseri ve Moleküler Tipleri.pdf', pages: 67, fileId: '1xtoC_Gck7KgK4YCeRMCSQqVZ8vB9Wl2g' } as SourceFile],
  },
  // 2026-27 Kurul 2 (2026-10-27): işçisiz, elle üretilen sesli ders; Öğren destesi henüz yok, bu yılın okul PDF'i doğrudan bağlı.
  'k2p-k2-01-norolojik-hastaya-yaklasim': {
    title: 'Nörolojik Hastaya Yaklaşım',
    decks: [],
    files: [{ path: 'Kurul 2/Nöroloji/1)Nörolojik hastaya yaklaşım.pdf', name: '1)Nörolojik hastaya yaklaşım.pdf', pages: 9, fileId: '1W9hP005FeexiyGBlCyKGRGcIKKg9W-jm' } as SourceFile],
  },
  // 2026-11-03 Beyin ve Sinir Cerrahisi: derse Zeynep hoca girdi, sınav asıl hoca Sinan Apaydın'ın slaytlarından; bağlı PDF onun
  // Drive klasöründen (1c8b1CPiZaNx2ZlxxdHWITUw15dNIT0jx). Spinal travmalar 2026-11-03'te k2-12'den ayrı derse (k2-64) bölündü.
  'k2p-k2-12-kafa-ve-omurilik-yaralanmalari': {
    title: 'Kafa ve Omurilik Yaralanmaları',
    decks: [],
    files: [{ path: 'Kurul 2/Beyin ve Sinir Cerrahisi/1)Kafa ve Omurilik Yaralanmaları.pdf', name: '1)Kafa ve Omurilik Yaralanmaları.pdf', pages: 76, fileId: '1ran23mdEnl_4p9CxbiYQwLustck52Agk' } as SourceFile],
  },
  'k2p-k2-13-medulla-spinalis-lezyonlari': {
    title: 'Medulla Spinalis Lezyonları: Omurga Tümörleri',
    decks: [],
    files: [{ path: 'Kurul 2/Beyin ve Sinir Cerrahisi/2)Omurga Tümörleri.pdf', name: '2)Omurga Tümörleri.pdf', pages: 20, fileId: '1KagKsjrTCiYoy7JE7qOfSJYMKMv7ntqk' } as SourceFile],
  },
  'k2p-k2-14-intrakraniyal-kitlelerde-belirti-ve-bulgular': {
    title: 'İntrakraniyal Kitlelerde Belirti ve Bulgular',
    decks: [],
    files: [{ path: 'Kurul 2/Beyin ve Sinir Cerrahisi/3)Beyin Tümörleri.pdf', name: '3)Beyin Tümörleri.pdf', pages: 68, fileId: '1NoH24LBMQUz4IZjglxCXgHo5PT6XeujF' } as SourceFile],
  },
  'k2p-k2-64-spinal-travmalar': {
    title: 'Spinal Travmalar',
    decks: [],
    files: [{ path: 'Kurul 2/Beyin ve Sinir Cerrahisi/4)Spinal Travmalar.pdf', name: '4)Spinal Travmalar.pdf', pages: 57, fileId: '1qOQ4DYspVXBXoyxahYyNzsfvwWT4LDgf' } as SourceFile],
  },
  // 2026-11-04 Kurul 2, 3. parti (Öğren askıda, destesiz): okul PDF'i doğrudan bağlı. k2-07'nin bu yılki PDF'i okul Drive'ında henüz
  // yok (kullanıcı yerelden paylaştı) → fileId yok; eski 2023-24 dersi (k2p-k2-07-genel-anestezik-ilaclar, SINAMA) arşivde kalır.
  'k2p-k2-07-genel-anestezik-ilaclarin-farmakolojisi': {
    title: 'Genel Anestezik İlaçların Farmakolojisi',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /2)Genel Anestezik İlaçların Farmakolojisi.pdf', name: '2)Genel Anestezik İlaçların Farmakolojisi.pdf', pages: 60 } as SourceFile],
  },
  'k2p-k2-15-sizofrenik-bozukluklar': {
    title: 'Şizofreni ve Diğer Psikotik Bozukluklar',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /2)Şizofreni ve Diğer Psikotik Bozukluklar.pdf', name: '2)Şizofreni ve Diğer Psikotik Bozukluklar.pdf', pages: 49, fileId: '12rnNztA96t0UgWWLiLRvKp52XCw3FDKz' } as SourceFile],
  },
  'k2p-k2-16-norolojik-rehabilitasyona-giris-ve-genel-ilkeler': {
    title: 'Nörolojik Rehabilitasyona Giriş ve Genel İlkeler',
    decks: [],
    files: [{ path: 'Kurul 2/FTR/1)Nörolojik rehabilitasyona giriş ve genel ilkeler.pdf', name: '1)Nörolojik rehabilitasyona giriş ve genel ilkeler.pdf', pages: 43, fileId: '1lj1IYdYpYjhq602-179jVlQ3vh6DpDDh' } as SourceFile],
  },
  // 2026-11-06 Kurul 2, 5. parti (Öğren askıda, destesiz): okul PDF'i doğrudan bağlı.
  'k2p-k2-19-bipolar-bozukluk': {
    title: 'Bipolar Duygudurum Bozukluğu',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /3)Bipolar Duygudurum Boz..pdf', name: '3)Bipolar Duygudurum Boz..pdf', pages: 44, fileId: '1HIwUJUNM8We6Ca3ktASvsQLJu_WQ29AH' } as SourceFile],
  },
  'k2p-k2-20-psikiyatrik-bozukluklarda-uygulanan-tedaviler': {
    title: 'Psikiyatrik Bozukluklarda Uygulanan Tedaviler',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /6)Psikiyatride Tedaviler.pdf', name: '6)Psikiyatride Tedaviler.pdf', pages: 32, fileId: '1i-HGVkF67IhZQzntDD4Ebbnm-DUIbJm2' } as SourceFile],
  },
  'k2p-k2-21-sedatif-ve-hipnotik-ilaclar': {
    title: 'Sedatif ve Hipnotik İlaçlar',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /3)Sedatif ve Hipnotik İlaçlar.pdf', name: '3)Sedatif ve Hipnotik İlaçlar.pdf', pages: 55, fileId: '19yvtKOAtgBQpWEdbSIKaPBtEeSq4MoF4' } as SourceFile],
  },
  // 2026-11-06 H?: k2-17/k2-18 sesli dersleri kayıtsızdı → görüntüleyici "Drive'da aç" yedeğine düşüyordu.
  'k2p-k2-17-periferik-noropati': {
    title: 'Periferik Nöropati',
    decks: [],
    files: [{ path: 'Kurul 2/Nöroloji/5)POLİNÖROPATİLER.pdf', name: '5)POLİNÖROPATİLER.pdf', pages: 23, fileId: '1lrl3iqDXRocQPW3oesoWzLePPhMfclsQ' } as SourceFile],
  },
  'k2p-k2-18-bazal-gangliyonlar-ve-ekstrapiramidal-sistem': {
    title: 'Bazal Gangliyonlar ve Ekstrapiramidal Sistem',
    decks: [],
    files: [{ path: 'Kurul 2/Nöroloji/6)Bazal Ganglionlar.pdf', name: '6)Bazal Ganglionlar.pdf', pages: 20, fileId: '1-O48d9vY81Z--Kx3COklUtyn4kRwNTC5' } as SourceFile],
  },
  'k2p-k2-37-okb-ve-iliskili-bozukluklar': {
    title: 'OKB ve İlişkili Diğer Bozukluklar',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /4)OKB.pdf', name: '4)OKB.pdf', pages: 23, fileId: '1Naxqd5sF5saLsUVpq6HvT6LME3Daq2MV' } as SourceFile],
  },
  // 2026-11-09 6. parti (k2-22, k2-23, k2-24, k2-58): deste yok, PDF sanal desteyle bağlanır.
  'k2p-k2-22-psikosomatik-bozukluklar': {
    title: 'Psikosomatik Bozukluklar',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /7)Psikosomatik Hastalıklar.pdf', name: '7)Psikosomatik Hastalıklar.pdf', pages: 51, fileId: '1aHOgFatMfF77svtBsLRuZKMMXbEt5kk1' } as SourceFile],
  },
  'k2p-k2-23-cinsel-kimlik-bozukluklari': {
    title: 'Cinsel Kimlik ve İşlev Bozuklukları',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /8)Cinsel Kimlik ve İşlev Bozuklukları.pdf', name: '8)Cinsel Kimlik ve İşlev Bozuklukları.pdf', pages: 44, fileId: '1gK3h7HLvGvuHNjBc6VmC6p_701rEl52X' } as SourceFile],
  },
  'k2p-k2-24-epilepsi': {
    title: 'Epilepsi',
    decks: [],
    files: [{ path: 'Kurul 2/Nöroloji/7)Epilepsi.pdf', name: '7)Epilepsi.pdf', pages: 51, fileId: '1hM273583cLORxhcCSW8ySEEH66tOkws_' } as SourceFile],
  },
  'k2p-k2-58-alkoller': {
    title: 'Alkoller',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /4)Alkoller.pdf', name: '4)Alkoller.pdf', pages: 53, fileId: '1MZQ1Xlesc_NQbQJZFwYtKbDsf7d16_LQ' } as SourceFile],
  },
  // 2026-11-10 7. parti (k2-26, k2-27): deste yok.
  'k2p-k2-26-norolojik-hastaliklar': {
    title: 'Nörolojik Hastalıklar ve Genetiği',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Genetik/2)Nörolojik Hastalıklar ve Genetiği.pdf', name: '2)Nörolojik Hastalıklar ve Genetiği.pdf', pages: 98, fileId: '1cpBFefnLEa1Y4gouNh_1nMscR-5EuaAH' } as SourceFile],
  },
  'k2p-k2-27-aile-hekimliginde-periyodik-muayeneler-1': {
    title: 'Periyodik Sağlık Muayeneleri',
    decks: [],
    files: [{ path: 'Kurul 2/Aile Hekimliği /1)PERİYODİK MUAYENELER.pdf', name: '1)PERİYODİK MUAYENELER.pdf', pages: 135, fileId: '1ct_laG60bexcgGkR8L4ekjbdgkUWSvnM' } as SourceFile],
  },
  // 2026-11-10 8. parti (k2-28): deste yok.
  'k2p-k2-28-sik-gorulen-norolojik-hastaliklar-ve-rehabilitasyo': {
    title: 'Sık Görülen Nörolojik Hastalıklarda Rehabilitasyon',
    decks: [],
    files: [{ path: 'Kurul 2/FTR/2)NÖROLOJİK HASTALIKLARDA REHABİLİTASYON.pdf', name: '2)NÖROLOJİK HASTALIKLARDA REHABİLİTASYON.pdf', pages: 46, fileId: '1zGxWg8ORUzrkGZIECiMg6bV6u42op6W2' } as SourceFile],
  },
  // 2026-11-12 9. parti (k2-29, k2-30, k2-31): deste yok.
  'k2p-k2-29-santral-sinir-sistemi-enfeksiyonlari': {
    title: 'Santral Sinir Sistemi Enfeksiyonları',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Patoloji/3)Santral Sinir Sistemi Enfeksiyonları.pdf', name: '3)Santral Sinir Sistemi Enfeksiyonları.pdf', pages: 57, fileId: '10NYEyjYvB8k8Qt_1zHA55wcUoA4gA0Xl' } as SourceFile],
  },
  'k2p-k2-30-norodejeneratif-hastaliklar': {
    title: 'Nörodejeneratif Hastalıklar',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Patoloji/4)Nörodejeneratif Hastalıklar.pdf', name: '4)Nörodejeneratif Hastalıklar.pdf', pages: 67, fileId: '1P7PYS5R2fJOJ44tIL0tqYj0VHT5EqKke' } as SourceFile],
  },
  'k2p-k2-31-medulla-spinalis-hastaliklari': {
    title: 'Medulla Spinalis Hastalıkları',
    decks: [],
    files: [{ path: 'Kurul 2/Nöroloji/8)Medulla Spinalis Hastalıkları.pdf', name: '8)Medulla Spinalis Hastalıkları.pdf', pages: 46, fileId: '1ISKIIXBm01K1ohrRtdoOJrHxqrVknPwf' } as SourceFile],
  },
  // 2026-11-13 Kurul 2, Nöroloji (Öğren askıda, destesiz): 2026-27 seçmeli staj PDF'leri doğrudan bağlı.
  // k2-62 ders programında 5. hafta (27 Kasım) İrfan Yavaş adına kayıtlı; PDF kapağında Dr. A. Serkan Emekli imzası var.
  'k2p-k2-62-kraniyal-sinir-muayenesi': {
    title: 'Kraniyal Sinir Muayenesi',
    decks: [],
    files: [{ path: 'Kurul 2/Nöroloji/9)Kraniyal Sinir Muayenesi.pdf', name: '9)Kraniyal Sinir Muayenesi.pdf', pages: 36 } as SourceFile],
  },
  'k2p-k2-65-serebrovaskuler-hastaliklar': {
    title: 'Serebrovasküler Hastalıklar',
    decks: [],
    files: [{ path: 'Kurul 2/Nöroloji/10)Serebrovasküler Hastalıklar.pdf', name: '10)Serebrovasküler Hastalıklar.pdf', pages: 60 } as SourceFile],
  },
  // 2026-11-18 (H624): k2-40/41/42 yayınlanmış ama kayıtsızdı → "PDF uygulama içinde açılamıyor".
  'k2p-k2-40': {
    title: 'Santral Sinir Sistemi Tümörleri',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Patoloji/5)Santral Sinir Sistemi Tümörleri.pdf', name: '5)Santral Sinir Sistemi Tümörleri.pdf', pages: 58 } as SourceFile],
  },
  'k2p-k2-41-otonom-sinir-sistemi-farmakolojisi': {
    title: 'Otonom Sinir Sistemi Farmakolojisi',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /7)Otonom Sinir Sistemi Farmakolojisi.pdf', name: '7)Otonom Sinir Sistemi Farmakolojisi.pdf', pages: 56 } as SourceFile],
  },
  // 2026-11-18 k2-43 Konsültasyon-Liyezon Psikiyatrisi: deste yok, okul PDF'i sanal desteyle bağlı (H627).
  'k2p-k2-43': {
    title: 'Konsültasyon-Liyezon Psikiyatrisi',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /16)Konsültasyon-Liyezyon Psikiyatrisi.pdf', name: '16)Konsültasyon-Liyezyon Psikiyatrisi.pdf', pages: 29, fileId: '1XFnx2cE2Eqdtxn8cX86tyGqg4yKlxfDP' } as SourceFile],
  },
  'k2p-k2-42': {
    title: 'Nörogelişimsel Bozukluklar',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /13)NGB.pdf', name: '13)NGB.pdf', pages: 40 } as SourceFile],
  },
  'k2p-k2-38-travma-ve-stres-baglantili-bozukluklar': {
    title: 'Travma ve Stres Bağlantılı Bozukluklar',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /5)TSSB.pdf', name: '5)TSSB.pdf', pages: 28, fileId: '1C8cwvudGGlO19JebFMKyf9cLIG7Tq2jK' } as SourceFile],
  },
  // 2026-11-15 Opioid (k2-33, tasarruf kipi): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-33-opioid-analjezikler-ve-antagonistleri': {
    title: 'Opioid Analjezikler ve Antagonistleri',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /5)Opioid Analjezikler ve Antagonistleri.pdf', name: '5)Opioid Analjezikler ve Antagonistleri.pdf', pages: 71, fileId: '1RszF-tApYv66d0T262k-xYz4vOpBiQ7-' } as SourceFile],
  },
  // 2026-11-15 Unipolar Depresyon (k2-34, tasarruf kipi): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-34-unipolar-depresyon': {
    title: 'Unipolar Depresyon',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /9)Depresyon.pdf', name: '9)Depresyon.pdf', pages: 41, fileId: '160ZyGIBKdGrGk37o0FwoaMReRlt32OE5' } as SourceFile],
  },
  // 2026-11-15 Kişilik Bozuklukları (k2-35, tasarruf kipi): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-35-kisilik-bozukluklari': {
    title: 'Kişilik Bozuklukları',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /10)Kişilik Bozuklukları.pdf', name: '10)Kişilik Bozuklukları.pdf', pages: 41, fileId: '1o9JnHhv1IcF8CWDO3WdyVNukO7Ikh_9P' } as SourceFile],
  },
  // 2026-11-16 DEHB (k2-49, tasarruf kipi): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-49-dikkat-eksikligi-hiperaktivite-bozuklugu': {
    title: 'Dikkat Eksikliği Hiperaktivite Bozukluğu',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /11)Dikkat Eksikliği Hiperaktivite Bozukluğu.pdf', name: '11)Dikkat Eksikliği Hiperaktivite Bozukluğu.pdf', pages: 18, fileId: '1QcgXnrYC37RB4Ob7a6UC9WGC6mz2l0zf' } as SourceFile],
  },
  // 2026-11-16 Dışa Atım Bozuklukları (k2-50, tasarruf kipi): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-50-disa-atim-bozukluklari': {
    title: 'Dışa Atım Bozuklukları',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /12)Dışa Atım Bozuklukları .pdf', name: '12)Dışa Atım Bozuklukları .pdf', pages: 23, fileId: '1B5-r9jmHPoUy5tP6uxBdXBfBRyKviPA3' } as SourceFile],
  },
  // 2026-11-18 Aile Hekimliğine Yaklaşım (k2-36): deste yok, okul PDF'i sanal desteyle bağlı (okul Drive'ında dosya adı "WONCA Ağacı").
  'k2p-k2-36-aile-hekimligine-yaklasim': {
    title: 'Aile Hekimliğine Yaklaşım',
    decks: [],
    files: [{ path: 'Kurul 2/Aile Hekimliği /2)WONCA Ağacı.pdf', name: '2)WONCA Ağacı.pdf', pages: 41, fileId: '1N_AQKkuIfP837t37B1FKVZZgXe6OwJn1' } as SourceFile],
  },
  // 2026-11-18 Kolinoseptör Bloke Edici İlaçlar (k2-39): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-39-kolinoseptor-bloke-edici-ilaclar': {
    title: 'Kolinoseptör Bloke Edici İlaçlar',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /6)Kolinoseptör- Bloke Edici İlaçlar.pdf', name: '6)Kolinoseptör- Bloke Edici İlaçlar.pdf', pages: 51, fileId: '12byFU4tOyNDKwBU98m6TeCFAShJrI9MS' } as SourceFile],
  },
  // 2026-11-18 Damgalama (k2-44): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-44-damgalama': {
    title: 'Damgalama',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /15)Damgalama .pdf', name: '15)Damgalama .pdf', pages: 25, fileId: '1HxlqscK07z5pqXfqUYUV57XYjm3ZUcZj' } as SourceFile],
  },
  // 2026-11-18 İntihar ve Kendine Zarar Verme (k2-45): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-45': {
    title: 'İntihar ve Kendine Zarar Verme',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /14)İntihar.pdf', name: '14)İntihar.pdf', pages: 40, fileId: '1nzqZ9x7N5YYOdKw9iDdAETa20YXw4YqG' } as SourceFile],
  },
  // 2026-11-18 Sempatomimetikler (k2-46): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-46-sempatomimetikler': {
    title: 'Sempatomimetikler',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /8)Adrenoseptör Agonistler- Sempatomimetik İlaçlar.pdf', name: '8)Adrenoseptör Agonistler- Sempatomimetik İlaçlar.pdf', pages: 70, fileId: '1XvzBvCXmqEr6AvEopn208NGg7_6O9T_g' } as SourceFile],
  },
  // 2026-11-23 Adrenoseptör Antagonist İlaçlar (k2-47): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-47-adrenoseptor-antagonist-ilaclar': {
    title: 'Adrenoseptör Antagonist İlaçlar',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /9)Adrenoseptor-Antagonist-Ilaclar.pdf', name: '9)Adrenoseptor-Antagonist-Ilaclar.pdf', pages: 40, fileId: '1XUngQdqfONiMCGrjEsPPU_HfxL3HC9L2' } as SourceFile],
  },
  // 2026-11-23 Lokal Anestezik İlaçlar (k2-48): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-48-lokal-anestezik-ilaclar': {
    title: 'Lokal Anestezik İlaçlar',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /10)Lokal Anestezik İlaçlar:Temel Bilimden Kliniğe.pdf', name: '10)Lokal Anestezik İlaçlar:Temel Bilimden Kliniğe.pdf', pages: 64, fileId: '1sAmg-E-Mj6-u33zmK_f3SKFkWl6r3nGu' } as SourceFile],
  },
  // 2026-11-23 Kolinoseptör Aktive Edici İlaçlar ve Kolinesteraz İnhibitörleri (k2-51): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-51-kolinoseptor-aktive-edici-ve-kolinesteraz-inhibitorleri': {
    title: 'Kolinoseptör Aktive Edici İlaçlar ve Kolinesteraz İnhibitörleri',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /11)Kolinoseptor-Aktive-Edici-ve-Kolinesteraz-Inhibitorleri.pdf', name: '11)Kolinoseptor-Aktive-Edici-ve-Kolinesteraz-Inhibitorleri.pdf', pages: 46, fileId: '1dQ63ClQywir4OzySRAjmYaCe-6nHGjND' } as SourceFile],
  },
  // 2026-11-26 Antiepileptik İlaçlar (k2-25): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-25-antiepileptik-ilaclar': {
    title: 'Antiepileptik İlaçlar',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /12)Antiepileptik İlaçlar.pdf', name: '12)Antiepileptik İlaçlar.pdf', pages: 106, fileId: '16jZRJS2lUoh9chjWd2O3T5roq3zw93Fu' } as SourceFile],
  },
  // 2026-11-26 Psikiyatrik Hastalıklar ve Genetik Analizi (k2-59): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-59-psikiyatrik-hastaliklar-ve-genetik-analizi': {
    title: 'Psikiyatrik Hastalıklar ve Genetik Analizi',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Genetik/5)Psikiyatrik Hastalıklar ve Genetik Analiz.pdf', name: '5)Psikiyatrik Hastalıklar ve Genetik Analiz.pdf', pages: 78, fileId: '1QmjRjgp_i_9OIt-oZiXMWZX4BU6L7Gp1' } as SourceFile],
  },
  // 2026-11-26 Nikotin Bağımlılığı ve Tedavisi (k2-61): deste yok, okul PDF'i sanal desteyle bağlı (görüntü PDF; işaret OCR'lı kopyadan).
  'k2p-k2-61-nikotin-bagimliligi-ve-tedavisi': {
    title: 'Nikotin Bağımlılığı ve Tedavisi',
    decks: [],
    files: [{ path: 'Kurul 2/Aile Hekimliği /3)Nikotin Bağımlılığı ve Tedavisi.pdf', name: '3)Nikotin Bağımlılığı ve Tedavisi.pdf', pages: 52, fileId: '1OjideJ7C6l0hKiDyckO2RAcxbBKun9hr' } as SourceFile],
  },
  // 2026-11-26 Miyorelaksan İlaçlar (k2-60): deste yok, okul PDF'i sanal desteyle bağlı (okul Drive'ında dosya adı "İskelet Kası Gevşeticileri").
  'k2p-k2-60-miyorelaksan-ilaclar': {
    title: 'Miyorelaksan İlaçlar',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /13)İskelet Kası Gevşeticileri.pdf', name: '13)İskelet Kası Gevşeticileri.pdf', pages: 51, fileId: '1rBa9mdpxv-HUmD0Vq0r8HjybS-E5jXfD' } as SourceFile],
  },
  // 2026-12-06 Gastroenteritler (k3-02): deste yok, okul PDF'i sanal desteyle bağlı (Drive adı "1)Akut Gastrienteritler.pdf").
  'k3p-k3-02-gastroenteritler': {
    title: 'Gastroenteritler',
    decks: [],
    files: [{ path: 'Kurul 3/İç Hastalıkları/1)Akut Gastrienteritler.pdf', name: '1)Akut Gastrienteritler.pdf', pages: 25, fileId: '12qI7soXeNIuMz50VBplooYZX8LPVGUH7' } as SourceFile],
  },
  // 2026-12-06 Bakteriyel İshaller (k3-01): deste yok, okul PDF'i sanal desteyle bağlı.
  'k3p-k3-01-bakteriyel-ishaller': {
    title: 'Bakteriyel İshaller',
    decks: [],
    files: [{ path: 'Kurul 3/İç Hastalıkları/2)Bakteriyel İshaller.pdf', name: '2)Bakteriyel İshaller.pdf', pages: 65, fileId: '1jzbKpT0CkSq_t-57zF6iXppAzZvVXQPj' } as SourceFile],
  },
  // 2026-12-08 Ailesel Akdeniz Ateşi (k3-04): deste yok, okul PDF'i sanal desteyle bağlı.
  'k3p-k3-04-ailesel-akdeniz-atesi': {
    title: 'Ailesel Akdeniz Ateşi',
    decks: [],
    files: [{ path: 'Kurul 3/İç Hastalıkları/3)Ailesel Akdeniz Ateşi.pdf', name: '3)Ailesel Akdeniz Ateşi.pdf', pages: 33, fileId: '11auGjn-IImphMyMJZIy8esqoebRDXHBf' } as SourceFile],
  },
  // 2026-12-08 GİS Motilite Bozuklukları (k3-03): deste yok, okul PDF'i sanal desteyle bağlı.
  'k3p-k3-03-gis-motilite-bozukluklari': {
    title: 'GİS Motilite Bozuklukları',
    decks: [],
    files: [{ path: 'Kurul 3/İç Hastalıkları/4)GIS Motilite Bozuklukları.pdf', name: '4)GIS Motilite Bozuklukları.pdf', pages: 38, fileId: '1j7cYQ4_9oUbo_6d0CLJNUtcJMylu5SaA' } as SourceFile],
  },
  // 2026-12-09 Kurul 3 Tıbbi Farmakoloji (k3-05/06/31): deste yok, okul PDF'i sanal desteyle bağlı.
  'k3p-k3-05-sulfonamidler-trimetoprim-ve-kinolonlar': {
    title: 'Sülfonamidler, Trimetoprim ve Kinolonlar',
    decks: [],
    files: [{ path: 'Kurul 3/Tıbbi Farmakoloji/1)Sülfonamidler, Trimetoprim ve Kinolonlar.pdf', name: '1)Sülfonamidler, Trimetoprim ve Kinolonlar.pdf', pages: 37, fileId: '1SxJTlzVs6oCgQ_sCAh1s33fOWuEEdQOL' } as SourceFile],
  },
  'k3p-k3-06-antihelmintik-ilaclar': {
    title: 'Antihelmintik İlaçlar',
    decks: [],
    files: [{ path: 'Kurul 3/Tıbbi Farmakoloji/2)Antelmentik ilaçlar.pdf', name: '2)Antelmentik ilaçlar.pdf', pages: 40, fileId: '1-F7prQ83kAOrNbzHLhupVyxodTgj3aGQ' } as SourceFile],
  },
  'k3p-k3-31-antimikrobik-ajanlarin-klinik-kullanimi': {
    title: 'Antimikrobik Ajanların Klinik Kullanımı',
    decks: [],
    files: [{ path: 'Kurul 3/Tıbbi Farmakoloji/3)Antimikrobik Ajanların Klinik Kullanımı.pdf', name: '3)Antimikrobik Ajanların Klinik Kullanımı.pdf', pages: 58, fileId: '1F6vjuNs6m9GHroSdUK1rzfjHPNHQZ8BN' } as SourceFile],
  },
  // 2026-12-09 Kurul 3 İç Hastalıkları yalnız klinik mod dersleri (k3-09/10/11/15, V1 yok): okul PDF'i sanal desteyle bağlı.
  'k3p-k3-09-peptik-ulser': {
    title: 'Peptik Ülser',
    decks: [],
    files: [{ path: 'Kurul 3/İç Hastalıkları/5)Peptik Ülser.pdf', name: '5)Peptik Ülser.pdf', pages: 51, fileId: '1LOsn4fraQ1z1eivbZiWA4j1tvVBUvfEK' } as SourceFile],
  },
  'k3p-k3-10-sarilikli-hastaya-yaklasim': {
    title: 'Sarılıklı Hastaya Yaklaşım',
    decks: [],
    files: [{ path: 'Kurul 3/İç Hastalıkları/8)Sarılıklı Hastaya Yaklaşım.pdf', name: '8)Sarılıklı Hastaya Yaklaşım.pdf', pages: 51, fileId: '1kr3Vw6Sh0qIJi8ycqrP9f3rQxehDeRAY' } as SourceFile],
  },
  'k3p-k3-11-gis-kanamalari': {
    title: 'GİS Kanamaları (Üst ve Alt)',
    decks: [],
    files: [{ path: 'Kurul 3/İç Hastalıkları/6)GIS Kanamaları.pdf', name: '6)GIS Kanamaları.pdf', pages: 48, fileId: '1tSkHDNU9k7R4_WcPeSQPDdoYr9tPeuSa' } as SourceFile],
  },
  'k3p-k3-15-siroz-ve-komplikasyonlari': {
    title: 'Siroz ve Komplikasyonları',
    decks: [],
    files: [{ path: 'Kurul 3/İç Hastalıkları/7)Siroz ve komplikasyonları.pdf', name: '7)Siroz ve komplikasyonları.pdf', pages: 51, fileId: '1eprPE4gE9KbjW8oiOKaUHRn55Pk9Hncv' } as SourceFile],
  },
  'k3p-k3-18-dislipidemide-kullanilan-ilaclar': {
    title: 'Dislipidemide Kullanılan İlaçlar',
    decks: [],
    files: [{ path: 'Kurul 3/Tıbbi Farmakoloji/4)Dislipidemide Kullanılan İlaçlar.pdf', name: '4)Dislipidemide Kullanılan İlaçlar.pdf', pages: 73, fileId: '1TmS63XEZaUMqNDGXYcyZ2QcST3opoLfe' } as SourceFile],
  },
  'k3p-k3-19-antifungal-ilaclar': {
    title: 'Antifungal İlaçlar',
    decks: [],
    files: [{ path: 'Kurul 3/Tıbbi Farmakoloji/5)Antifungal Ajanlar.pdf', name: '5)Antifungal Ajanlar.pdf', pages: 52, fileId: '1bsi6sx9iUEGfldMUO89ogny25r9KB1Vy' } as SourceFile],
  },
  'k3p-k3-17-gis-hastaliklarinin-tedavisinde-kullanilan-ilaclar-1': {
    title: 'GİS Hastalıklarının Tedavisinde Kullanılan İlaçlar -1',
    decks: [],
    files: [{ path: 'Kurul 3/Tıbbi Farmakoloji/7)GİS-1.pdf', name: '7)GİS-1.pdf', pages: 53, fileId: '1QV790t2QkzuwI7Me1-QawmpcmUwjs0_K' } as SourceFile],
  },
  'k3p-k3-20-antiemetik-ilaclar': {
    title: 'Antiemetik ilaçlar',
    decks: [],
    files: [{ path: 'Kurul 3/Tıbbi Farmakoloji/6)Antiemetik İlaçlar.pdf', name: '6)Antiemetik İlaçlar.pdf', pages: 34, fileId: '16ICnq4YFckaO1hSvWQRhGiTqYZzGwSzE' } as SourceFile],
  },
  'k3p-k3-24-kolera': {
    title: 'Kolera',
    decks: [],
    files: [{ path: 'Kurul 3/Enfeksiyon Hastalıkları/1)Kolera.pdf', name: '1)Kolera.pdf', pages: 30, fileId: '1lI5I4tZDwlrcN5SnB3F4oNybN4sG9Zsn' } as SourceFile],
  },
  'k3p-k3-21-gis-hastaliklarinin-tedavisinde-kullanilan-ilaclar-2': {
    title: 'GİS Hastalıklarının Tedavisinde Kullanılan İlaçlar -2',
    decks: [],
    files: [{ path: 'Kurul 3/Tıbbi Farmakoloji/8)GİS-2.pdf', name: '8)GİS-2.pdf', pages: 37, fileId: '1I8tmyNcVEoLSZChkLtnnCc0McXWEUx0n' } as SourceFile],
  },
  'k2p-k2-63-antidepresan-ilaclar': {
    title: 'Antidepresan İlaçlar',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Farmakoloji /14)Antidepresanlar.pdf', name: '14)Antidepresanlar.pdf', pages: 29, fileId: '13NItV2CBpWk1CHYVBnwIsNHKBkf_A8D9' } as SourceFile],
  },
  // 2026-11-23 Davranış Genetiği (k2-52): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-52-davranis-genetigi': {
    title: 'Davranış Genetiği',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Genetik/3)DAVRANIŞ GENETİĞİ.pdf', name: '3)DAVRANIŞ GENETİĞİ.pdf', pages: 82, fileId: '1IJA6tZ2N3tUeHOTWHzhptfvEsLBOqErP' } as SourceFile],
  },
  // 2026-11-23 Nörodejeneratif Hastalıklar ve Genetiği (k2-53): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-53-norodejeneratif-hastaliklar-ve-genetigi': {
    title: 'Nörodejeneratif Hastalıklar ve Genetiği',
    decks: [],
    files: [{ path: 'Kurul 2/Tıbbi Genetik/4)NÖRODEJENERATİF HASTALIKLAR VE GENETİĞİ.pdf', name: '4)NÖRODEJENERATİF HASTALIKLAR VE GENETİĞİ.pdf', pages: 82, fileId: '1dADGsoaggdKRXe9dE_sadTkSN_EuG9Sl' } as SourceFile],
  },
  // 2026-11-23 Yaygın Anksiyete Bozukluğu (k2-54): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-54-yaygin-anksiyete-bozuklugu': {
    title: 'Yaygın Anksiyete Bozukluğu',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /17)YAB.pdf', name: '17)YAB.pdf', pages: 27, fileId: '1Ewx-pgpy2rOdSsxNXW_BVlG0Cq1OsPgf' } as SourceFile],
  },
  // 2026-11-23 Panik Bozukluk ve Agorafobi (k2-55): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-55-panik-bozukluk': {
    title: 'Panik Bozukluk ve Agorafobi',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /18)Panik Bozukluk.pdf', name: '18)Panik Bozukluk.pdf', pages: 25, fileId: '1-YvVTaNrim3w03b8R9a25ntU_4exnJTR' } as SourceFile],
  },
  // 2026-11-23 Fobik Bozukluklar (k2-56): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-56-fobik-bozukluklar': {
    title: 'Fobik Bozukluklar',
    decks: [],
    files: [{ path: 'Kurul 2/Psikiyatri /19)Fobik Bozukluklar.pdf', name: '19)Fobik Bozukluklar.pdf', pages: 22, fileId: '1mW5pwDslDq772Y9abi-SNd-g24-CY2Nt' } as SourceFile],
  },
  // 2026-11-24 Felçler (k2-32): deste yok, okul PDF'i sanal desteyle bağlı.
  'k2p-k2-32-felcler': {
    title: 'Felçler',
    decks: [],
    files: [{ path: 'Kurul 2/Nöroloji/10)Felçler.pdf', name: '10)Felçler.pdf', pages: 33, fileId: '1LIX6pai58SIlUvc6Hw9bUT8rVnI3zOMo' } as SourceFile],
  },
  'k1p-k1-70-tbg-sinav-kampi': {
    title: 'TBG Sınav Kampı',
    decks: [
      'k1p-k1-01-dismorfolojide-genetik-terminoloji-v2',
      'k1p-k1-10-kromozomal-hastaliklar-ve-genetik-danisma-v2',
      'k1p-k1-19-dogumsal-kadin-erkek-genital-gelisim-anomalileri-v2',
      'k1p-k1-31-urogenital-sistem-tumorlerinde-genetik-belirtecler-v2',
      'k1p-k1-35-prenatal-tani-yontemleri-v2',
      'k1p-k1-60-preimplantasyon-genetik-tani-pgt',
      // PDF çıkmış entegrasyonu (2026-10-21): abortus ve kalıtsal böbrek hastalıkları slaytları
      'k1p-k1-61-abortus-v2',
      'k1p-k1-44-vaskuler-ve-kistik-bobrek-hastaliklari-v2',
      'k1p-k1-27-uriner-sistem-tas-hastaliklari-fizyopatolojisi-v2',
      'k1p-k1-38-glomeruler-hastaliklar-nefritik-sendrom-v2',
      'k1p-k1-45-bobrek-tumorleri-v2',
    ],
  },
};
function sanalDeste(deckId: string, decks: Record<string, DeckSourceEntry>): DeckSourceEntry | undefined {
  const s = SANAL_DESTELER[deckId];
  if (!s) return undefined;
  if (s.files) return { title: s.title, files: s.files } as DeckSourceEntry;
  const files = s.decks.map((id) => decks[id]?.files?.[0]).filter((f): f is SourceFile => !!f);
  return files.length === s.decks.length ? { title: s.title, files } as DeckSourceEntry : undefined;
}

export function deckSourceEntry(deckId: string): DeckSourceEntry | undefined {
  const decks = deckSources().decks;
  return decks[deckId] || sanalDeste(deckId, decks);
}

export interface ResolvedDeckPdf {
  name: string;
  /** Üst klasör (ör. "Üroloji"): aynı adlı iki PDF'i ayırt etmek için */
  folder: string;
  /** Diskte yoksa null (sıra korunur: slaytlardaki dosya indeksi bu diziye bakar) */
  full: string | null;
  size: number;
  mtimeMs: number;
  fileId?: string;
  pages?: number;
}

/** Yalnız drive_root içinde: önce birebir göreli yol, sonra aynı ad anahtarı (Drive'da yeniden adlandırma). */
function resolveFile(f: SourceFile): string | null {
  const idx = index();
  const hit = idx.byRel.get(f.path.normalize('NFC'));
  if (hit && fs.existsSync(hit)) return hit;
  const k = nameKey(f.name);
  const same = idx.driveFiles.filter((d) => nameKey(d.rel) === k && path.dirname(d.rel) === path.dirname(f.path.normalize('NFC')));
  const pool = same.length ? same : idx.driveFiles.filter((d) => nameKey(d.rel) === k);
  return pool.length === 1 && fs.existsSync(pool[0].full) ? pool[0].full : null;
}

/**
 * Destenin PDF'leri, eşleme dosyasındaki sırayla (ilk eleman ana kaynak). İçerikle doğrulanmamış eşleşme yoktur:
 * eşleme dosyasında olmayan deste için boş döner (başlığa göre tahmin yapılmaz).
 */
export function resolveDeckPdfs(deckId: string): ResolvedDeckPdf[] {
  const arsiv = arsivPdf(deckId);
  if (arsiv) return [arsiv];
  const ozet = ozetPdf(deckId);
  if (ozet) return [ozet];
  const entry = deckSourceEntry(deckId);
  return (entry?.files || []).map((f) => {
    const full = resolveFile(f);
    let size = 0;
    let mtimeMs = 0;
    if (full) {
      try {
        const st = fs.statSync(full);
        size = st.size;
        mtimeMs = st.mtimeMs;
      } catch {
        /* yarışta silindi */
      }
    }
    return {
      name: f.name,
      folder: path.basename(path.dirname(f.path)).normalize('NFC').trim(),
      full: full && size ? full : null,
      size,
      mtimeMs,
      fileId: f.fileId,
      pages: f.pages,
    };
  });
}

/*
 * Son Prova özet PDF'leri (scripts/uretim/son_prova/pdf_kirp.mjs): partın konuşma metninde atıf yapılan slayt sayfaları,
 * kaynak derslerin PDF'lerinden kırpılıp tek PDF'te birleştirilir → data/son_prova/pdf/<partKey>.pdf (+ .json: ad, sayfa).
 * Deste kimliği "k<kurul>p-<partKey>" (ör. k1p-k1-81-son-prova-patoloji-1); eşleme dosyasına girmez.
 */
const OZET_DECK_RE = /^k\d+p-(k\d+-\d+-(?:son-prova|blok-ozet)-[a-z0-9-]+)$/; // blok özet (Patoloji 16–20 …) aynı hattan
const ARSIV_DECK_RE = /^k(\d+)p-(y25-k\d+-\d+-[a-z0-9-]+)$/;
const arsivPdfDir = () => fs.existsSync('/home/ubuntu/medsor/meds_database_25_26/pdf')
  ? '/home/ubuntu/medsor/meds_database_25_26/pdf'
  : path.resolve(process.cwd(), '..', 'meds_database_25_26', 'pdf');
const arsivHizalamaDir = () => path.resolve(process.cwd(), 'data', 'arsiv_25_26', 'sesli_anlatim', 'hizalama');
function arsivPdf(deckId: string): ResolvedDeckPdf | null {
  const m = ARSIV_DECK_RE.exec(deckId);
  if (!m) return null;
  const [, kurul, key] = m;
  const full = path.join(arsivPdfDir(), `kurul${kurul}`, `${key}.pdf`);
  let meta: { name?: string; pages?: number; fileId?: string } = {};
  try {
    const hz = JSON.parse(fs.readFileSync(path.join(arsivHizalamaDir(), `${key}.json`), 'utf8'));
    const f = hz?.dosyalar?.[0];
    if (f) meta = { name: f.name, pages: f.pages, fileId: f.fileId };
  } catch { /* yok */ }
  let size = 0;
  let mtimeMs = 0;
  try { const st = fs.statSync(full); size = st.size; mtimeMs = st.mtimeMs; } catch { /* henüz üretilmedi */ }
  return { name: meta.name || `${key}.pdf`, folder: `2025-2026 Kurul ${kurul}`, full: size ? full : null, size, mtimeMs, pages: meta.pages, fileId: meta.fileId };
}
const arsivDesteleri = (): string[] => {
  try {
    const out: string[] = [];
    for (let k = 2; k <= 6; k++) {
      const dir = path.join(arsivPdfDir(), `kurul${k}`);
      if (!fs.existsSync(dir)) continue;
      for (const f of fs.readdirSync(dir)) {
        if (/\.pdf$/.test(f)) out.push(`k${k}p-${f.replace(/\.pdf$/, '')}`);
      }
    }
    return out;
  } catch { return []; }
};
const ozetDir = () => path.resolve(process.cwd(), 'data', 'son_prova', 'pdf');
function ozetPdf(deckId: string): ResolvedDeckPdf | null {
  const m = OZET_DECK_RE.exec(deckId);
  if (!m) return null;
  const full = path.join(ozetDir(), `${m[1]}.pdf`);
  let meta: { name?: string; pages?: number } = {};
  try { meta = JSON.parse(fs.readFileSync(path.join(ozetDir(), `${m[1]}.json`), 'utf8')); } catch { /* yok */ }
  let size = 0;
  let mtimeMs = 0;
  try { const st = fs.statSync(full); size = st.size; mtimeMs = st.mtimeMs; } catch { /* henüz üretilmedi */ }
  return { name: meta.name || `${m[1]}.pdf`, folder: 'Son Prova', full: size ? full : null, size, mtimeMs, pages: meta.pages };
}
const ozetDesteleri = (): string[] => {
  try {
    return fs.readdirSync(ozetDir()).filter((f) => /\.pdf$/.test(f)).map((f) => {
      const key = f.replace(/\.pdf$/, '');
      return `k${/^k(\d+)-/.exec(key)?.[1] || '1'}p-${key}`;
    });
  } catch { return []; }
};

export type DeckPdfPublic = { name: string; folder: string; size: number; pages?: number; fileId?: string; available: boolean };
export const toPublic = (f: ResolvedDeckPdf): DeckPdfPublic => ({ name: f.name, folder: f.folder, size: f.size, pages: f.pages, fileId: f.fileId, available: !!f.full });

/** Tüm desteler için diskte açılabilen PDF listesi (Öğren kataloğundaki PDF düğmeleri için). */
export function deckPdfAvailability(): Record<string, DeckPdfPublic[]> {
  const out: Record<string, DeckPdfPublic[]> = {};
  for (const id of [...Object.keys(deckSources().decks), ...Object.keys(SANAL_DESTELER), ...ozetDesteleri(), ...arsivDesteleri()]) {
    const files = resolveDeckPdfs(id);
    if (files.some((f) => f.full)) out[id] = files.map(toPublic);
  }
  return out;
}
