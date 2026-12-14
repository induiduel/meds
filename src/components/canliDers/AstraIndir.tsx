import React from 'react';
import { Download, Check, X } from 'lucide-react';
import {
  useCdCevrimdisi,
  cdCevrimdisiIndir,
  cdCevrimdisiIptal,
} from './canliDersCevrimdisi';

export default function AstraIndir({ ders }: { ders: string }) {
  const { kayit, is } = useCdCevrimdisi(ders);
  const suruyor = is && !is.hata;
  return (
    <div className="as-indir">
      <button
        disabled={!!kayit && !suruyor}
        onClick={() =>
          suruyor ? cdCevrimdisiIptal(ders) : void cdCevrimdisiIndir(ders)
        }
      >
        {suruyor ? (
          <>
            <X size={15} /> %{Math.round(is.oran * 100)} · İptal
          </>
        ) : kayit ? (
          <>
            <Check size={15} /> Cihazda
          </>
        ) : (
          <>
            <Download size={15} /> Çevrimdışı dinle
          </>
        )}
      </button>
      {is?.hata && <small role="alert">{is.hata}</small>}
    </div>
  );
}
