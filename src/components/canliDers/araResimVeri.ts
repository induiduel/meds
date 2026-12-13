// Sesli ders "ara resim" (mekanizma resmi) katmanı — veri (kullanıcı kararı 2026-11-04; kurallar docs/ARA_RESIM_KURALLARI.md).
// Veri: src/data/ara_resim/<ders key>.json (küçük, derlemeye gömülür); SVG'ler statik: public/ara_resim/<key>/<svg>.
// Gösterim CdAraResim.tsx, dışa aktarım canliDersDisaAktar.ts (resim bağlı paragraf aralığının sonuna), çevrimdışı canliDersCevrimdisi.ts.
export interface AraResim {
  id: string; baslik: string; aciklama: string; adimlar?: string[];
  svg: string;
  /** isteğe bağlı Lottie animasyonu (public/ara_resim/<key>/<ad>.json); svg her zaman durağan yedek + dışa aktarım */
  lottie?: string;
  paragraf: number; bitis?: number; kaynak?: number[];
  /** yükleyicinin eklediği: verinin ders anahtarı (SVG klasörü) */
  dersKey?: string;
}
export interface AraResimDers { key: string; resimler: AraResim[] }

// Başarım (2026-12-14): eskiden bütün derslerin verisi `eager` içe aktarılıyordu (125 KB, her ders açılışında ayrıştırılıyordu).
// Artık dosya başına tembel parça: yalnız açılan dersin (varsa) birkaç KB'lik verisi iner. `cdDetayGetir` ders ayrıntısıyla
// PARALEL olarak `araResimYukle` çağırır; ayrıntı çözüldüğünde eşzamanlı `araResimleri(key)` dolu döner.
const YUKLEYICI = import.meta.glob('../../data/ara_resim/*.json', { import: 'default' }) as Record<string, () => Promise<AraResimDers>>;
const kisaKey = (k: string) => /^k\d-\d{2}/.exec(k)?.[0] || k;
const BOS: AraResim[] = [];
/** dosya adı (ders anahtarı) → yükleyici; dosya adı verideki `key` ile aynıdır */
const DOSYA = new Map<string, () => Promise<AraResimDers>>(Object.entries(YUKLEYICI).map(([yol, f]) => [yol.slice(yol.lastIndexOf('/') + 1, -5), f]));
function yukleyiciBul(key: string) {
  const tam = DOSYA.get(key);
  if (tam) return tam;
  // sürüm anahtarı (…-v2, …-klinik) → aynı ders numarasının verisi
  const kisa = kisaKey(key);
  if (kisa === key) return undefined;
  for (const [ad, f] of DOSYA) if (kisaKey(ad) === kisa) return f;
  return undefined;
}

const bellek = new Map<string, AraResim[]>();
const bekleyen = new Map<string, Promise<AraResim[]>>();
/** Dersin ara resimlerini yükler (verisi olmayan derste ağ isteği yok). Hata → boş liste, bir sonraki çağrıda yeniden denenir. */
export function araResimYukle(key: string | null | undefined): Promise<AraResim[]> {
  if (!key) return Promise.resolve(BOS);
  const b = bellek.get(key);
  if (b) return Promise.resolve(b);
  const f = yukleyiciBul(key);
  if (!f) { bellek.set(key, BOS); return Promise.resolve(BOS); }
  let p = bekleyen.get(key);
  if (!p) {
    p = f().then((d) => {
      // H588: yükleme hatası `undefined` ile çözülebilir → belleğe yazılmaz, sonraki çağrı yeniden dener
      if (!d) return BOS;
      const l = d?.resimler?.length ? d.resimler.map((r) => ({ ...r, dersKey: d.key })).sort((x, y) => x.paragraf - y.paragraf) : BOS;
      bellek.set(key, l);
      return l;
    }, () => BOS).finally(() => { bekleyen.delete(key); });
    bekleyen.set(key, p);
  }
  return p;
}
/** Dersin ara resimleri, paragraf sırasıyla (yüklenmediyse/yoksa boş dizi). Önce `araResimYukle` çözülmüş olmalı. */
export function araResimleri(key: string | null | undefined): AraResim[] {
  return (key && bellek.get(key)) || BOS;
}
export const araResimBitis = (r: AraResim) => r.bitis ?? r.paragraf;
/** SVG'nin site içi yolu (kök göreli) */
export const araResimYolu = (r: AraResim) => `/ara_resim/${encodeURIComponent(r.dersKey || '')}/${encodeURIComponent(r.svg)}`;
/** Etkin paragrafın resmi */
export const araResimBul = (liste: AraResim[], aktif: number) => liste.find((r) => aktif >= r.paragraf && aktif <= araResimBitis(r)) || null;
export const araResimLottieYolu = (r: AraResim) => r.lottie ? `/ara_resim/${encodeURIComponent(r.dersKey || '')}/${encodeURIComponent(r.lottie)}` : null;
