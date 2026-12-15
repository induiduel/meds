import React, { useRef, useState } from 'react';
import { LayoutGrid, Printer, X } from 'lucide-react';
import { gorunurCikmislar, type AQ } from './kaynak';

const duzenler = [
  { id: 1, ad: 'Deneme', bilgi: 'A4 · Çoklu soru' },
  { id: 2, ad: 'Detaylı çözüm', bilgi: 'A4 · Şık analizi' },
  { id: 3, ad: 'Not alanı', bilgi: 'Yatay tablet · Tek soru' },
  { id: 4, ad: 'Hızlı tekrar', bilgi: 'Yatay tablet · Kartlar' },
] as const;

function aktar(q: AQ) {
  return {
    id: q.id, discipline: q.ders, topic: q.konu, examYear: q.year,
    stem: q.stem, options: q.options, correctAnswer: q.answer, explanation: q.explanation,
    sik_analizi: Object.fromEntries(q.options.filter(o => o.why).map(o => [o.key, o.why])),
  };
}

export function StitchSecimi({ secili, yukleniyor }: { secili: AQ[]; yukleniyor: boolean }) {
  const pencere = useRef<HTMLDialogElement>(null);
  const [hazir, setHazir] = useState(true);
  const [k3, setK3] = useState<ReturnType<typeof import('../../../lib/stitch').selectK3> | null>(null);
  const [mod, setMod] = useState<1 | 2 | 3 | 4>(1);
  const [hata, setHata] = useState('');
  const [basiliyor, setBasiliyor] = useState(false);
  const n = hazir ? k3?.length : secili.length;

  async function ac() {
    pencere.current?.showModal();
    setHata('');
    if (k3?.length) return;
    setK3(null);
    try {
      const [banka, { selectK3 }] = await Promise.all([gorunurCikmislar(), import('../../../lib/stitch')]);
      setK3(selectK3(banka));
    } catch {
      setK3([]);
    }
  }

  async function yazdir() {
    setBasiliyor(true);
    setHata('');
    try {
      const { printStitch } = await import('../../../lib/stitch');
      await printStitch(hazir ? k3 || [] : secili.map(aktar), mod, hazir ? 'Dönem 3 · Kurul 3' : 'Seçili sorular');
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Yazdırma penceresi açılamadı.');
    } finally {
      setBasiliyor(false);
    }
  }

  return <>
    <button type="button" className="v15-btn is-ghost sx15-stitch-ac" aria-haspopup="dialog" onClick={ac}>
      <LayoutGrid aria-hidden />Stitch PDF · Kurul 3 veya seçimim
    </button>
    <dialog ref={pencere} className="sx15-stitch" aria-labelledby="sx15-stitch-ad" onKeyDown={e => e.stopPropagation()}>
      <section className="sx15-b">
        <header>
          <h3 id="sx15-stitch-ad">Stitch PDF</h3>
          <button type="button" className="sx15-lnk" onClick={() => pencere.current?.close()} aria-label="Kapat"><X aria-hidden /></button>
        </header>
        <div className="sx15-seg" role="group" aria-label="Soru kaynağı">
          <button type="button" aria-pressed={hazir} className={hazir ? 'is-on' : ''} onClick={() => setHazir(true)}>Kurul 3 · {k3?.length ?? '…'}</button>
          <button type="button" aria-pressed={!hazir} className={!hazir ? 'is-on' : ''} onClick={() => setHazir(false)}>Seçimim · {secili.length}</button>
        </div>
        <p className="v15-cap" aria-live="polite">{hazir
          ? k3 === null ? 'Çıkmışlar yükleniyor…' : k3.length ? 'Dönem 3, Kurul 3 müfredatına göre sıralanmış çıkmışlar. Süzgeçler bu seçkiyi etkilemez.' : 'Seçki yüklenemedi. Pencereyi kapatıp yeniden dene.'
          : 'Sorular sekmesindeki seçimin kullanılır. Sayfa ve çözüm düzenini aşağıdaki şablon belirler.'}</p>
        <div className="sx15-tasarim" role="group" aria-label="Stitch düzeni">
          {duzenler.map(d => <button key={d.id} type="button" aria-pressed={mod === d.id}
            className={mod === d.id ? 'sx15-ts is-on' : 'sx15-ts'} onClick={() => setMod(d.id)}>
            <span><b>{d.ad}</b><small>{d.bilgi}</small></span>
          </button>)}
        </div>
        <p className="v15-cap">Yazdırma ekranında “PDF olarak kaydet” seçeneğini kullan. Renkleri korumak için arka plan grafiklerini aç.</p>
        {hata && <p role="alert" className="sx15-uyari">{hata}</p>}
        <button type="button" className="v15-btn" disabled={!n || basiliyor || (!hazir && yukleniyor)} onClick={yazdir}>
          <Printer aria-hidden />{basiliyor ? 'Hazırlanıyor…' : 'Yazdır / PDF kaydet'}
        </button>
      </section>
    </dialog>
  </>;
}
