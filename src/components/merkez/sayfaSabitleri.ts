/**
 * Sayfa görünürlüğünün derleme varsayılanları (bağımlılıksız; services/siteAyar.ts ile merkezModel arasında döngü olmasın).
 * Panel ayarı (Yönetim › Site › Görünürlük) bunların üstüne çalışma anında yazar.
 */
import type { AppRoute } from '../../router';

/** Gizlenenler (2026-10-27, kullanıcı kararı): menüden/merkezden kalkar, öğrenci adresle girse Bugün'e yönlenir; yönetici açabilir.
 *  Soru ekle (ana ekran) sınav günü açılır; Kurul 1 check-up/kamp, olası sorular, soru havuzu, kurul kampı, son prova, sınav spotları, ders özetleri. */
export const GIZLI_SAYFALAR = new Set<AppRoute>([
  'quick_add', 'genetik_checkup', 'patoloji_checkup', 'olasi_sorular', 'questions', 'matrix',
  'kamp', 'son_prova', 'spots', 'summaries',
  'guncellemeler', // 2026-12-03 kullanıcı kararı: güncelleme notları yalnız yöneticiye
]);

/** Öğrenciye kapatılan sayfalar (2026-10-21, kullanıcı kararı): yalnız yönetici adresle açabilir */
export const KAPALI_SAYFALAR = new Set<AppRoute>([
  'sinav_calisma', 'alternatif_cozucu', 'notes',
  'basarimlar', 'hucrem', // 2026-12-14 kullanıcı kararı: Başarımlar ve Hücrem arşivlendi (menüde yok, bağlantı verilmez)
  // 2026-12-14 kullanıcı kararı: Başvuru bölümü (merkez + Sözlük, Hastalıklar, Sağlık Bakanlığı, Kazanımlar), Ders özeti ve Notlarım arşivlendi
  'hub_kaynaklar', 'glossary', 'diseases', 'health_ministry', 'kazanimlar', 'ders_ozeti', 'notlarim',
]);
