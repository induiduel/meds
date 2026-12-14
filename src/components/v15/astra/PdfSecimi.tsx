import React, { useCallback, useState } from 'react';
import { ChevronDown } from 'lucide-react';

type Tercih = 'otomatik' | 'orijinal' | 'alternatif';
const anahtar = 'medsor:astra:pdf';
const adlar = { otomatik: 'Derse göre', orijinal: 'Orijinal', alternatif: 'Alternatif' };

// Otomatik seçimde dersin önceki PDF ayarı korunur. Eksik dosya tercihi değiştirmez.
export function usePdfTercihi() {
  const [tercih, ayarla] = useState<Tercih>(() => {
    try {
      const deger = localStorage.getItem(anahtar);
      if (deger === 'orijinal' || deger === 'alternatif') return deger;
    } catch { /* Depolama kapalı */ }
    return 'otomatik';
  });
  const sec = useCallback((deger: Tercih) => {
    ayarla(deger);
    try { localStorage.setItem(anahtar, deger); } catch { /* Geçerli ekranda uygula */ }
  }, []);
  return { tercih, sec };
}

export function PdfTercihi() {
  const { tercih, sec } = usePdfTercihi();
  return <PdfSecimi deger={tercih} sec={sec} />;
}

export function PdfSecimi({ deger, sec, alternatifVar }: {
  deger: Tercih; sec: (deger: Tercih) => void; alternatifVar?: boolean;
}) {
  const liste = alternatifVar === undefined;
  const ipucu = liste ? 'Alternatif PDF bulunmayan derslerde orijinal açılır.'
    : alternatifVar ? 'PDF sürümünü değiştir' : 'Bu derste yalnızca orijinal PDF var.';
  return <label className="am-pdf-sec" title={ipucu}>
    <span aria-hidden><b>PDF</b><span>{adlar[deger]}</span><ChevronDown size={14} /></span>
    <select aria-label={liste ? 'Sesli derslerde PDF tercihi' : 'PDF sürümü'} value={deger}
      onChange={e => sec(e.target.value as Tercih)}>
      {liste && <option value="otomatik">Derse göre</option>}
      <option value="orijinal">Orijinal</option>
      <option value="alternatif" disabled={alternatifVar === false}>
        {alternatifVar === false ? 'Alternatif (bu derste yok)' : 'Alternatif'}
      </option>
    </select>
  </label>;
}
