/**
 * Sesli ders bölüm gezgini (2026-12-14, H837): dersin iskeleti ekranda sürekli görünür.
 *  - Geniş alanda (≥1180 px) ders gövdesinin solunda sütun: bölümler, süreleri, hangisi bitti, okunan bölümün içindeki ilerleme.
 *  - Dar alanda/telefonda aynı liste üst bardaki "Bölüm 1 / 7" düğmesinden çekmece olarak açılır.
 * Oynatıcı durumuna yalnız seçicilerle abone olur (yüzde/dakika/2'lik dilim): çalarken kare başına yeniden çizilmez.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { Check, ListTree, PanelLeftClose } from 'lucide-react';
import { Sheet } from '../ui/Sheet';
import { cdAtla, cdBolumBaslari, cdDurum, cdOynat, fmtSure, useCd, type CdDetay } from './canliDersStore';
import '../../styles/v15/sesli-gezgin.css';

interface Bolum { i: number; ad: string; bas: number; son: number }

function useBolumler(detay: CdDetay): Bolum[] {
  const zs = useCd((s) => (s.key === detay.key ? s.zs : -1));
  const dur = useCd((s) => (s.key === detay.key ? s.dur : 0));
  return useMemo(() => {
    const bas = zs >= 0 ? cdBolumBaslari() : [];
    const tam = dur > 0 && bas.length === detay.bolumler.length;
    return detay.bolumler.map((b, i) => ({
      i, ad: b.baslik || `Bölüm ${i + 1}`,
      bas: tam ? bas[i] : NaN, son: tam ? (i + 1 < bas.length ? bas[i + 1] : dur) : NaN,
    }));
  }, [detay, zs, dur]);
}

const dk = (sn: number) => `${Math.max(1, Math.round(sn / 60))} dk`;

/** Dersin genel durumu: yüzde + kalan süre (seçili hıza göre) */
function Genel({ detay }: { detay: CdDetay }) {
  const yuzde = useCd((s) => (s.key === detay.key && s.dur > 0 ? Math.min(100, Math.floor((s.t / s.dur) * 100)) : 0));
  const kalan = useCd((s) => (s.key === detay.key && s.dur > 0 ? Math.ceil((s.dur - s.t) / 60 / (s.rate || 1)) : -1));
  return (
    <div className="cdg-genel">
      <div className="cdg-genel-yazi"><b>%{yuzde}</b><span>{kalan > 0 ? `${kalan} dk kaldı` : kalan === 0 ? 'bitti' : ''}</span></div>
      <div className="cdg-genel-cubuk" role="progressbar" aria-label="Ders ilerlemesi" aria-valuemin={0} aria-valuemax={100} aria-valuenow={yuzde}><i style={{ width: `${yuzde}%` }} /></div>
    </div>
  );
}

export function CdBolumListe({ detay, onSec }: { detay: CdDetay; onSec?: () => void }) {
  const bolumler = useBolumler(detay);
  const aktif = useCd((s) => (s.key === detay.key ? s.bolum : -1));
  // okunan bölümün içindeki ilerleme, 50 dilime yuvarlanır (≈ saniyede bir çizim, kare başına değil)
  const dilim = useCd((s) => {
    const b = s.key === detay.key ? bolumler[s.bolum] : undefined;
    if (!b || !(b.son > b.bas)) return 0;
    return Math.round(Math.min(1, Math.max(0, (s.t - b.bas) / (b.son - b.bas))) * 50);
  });
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('.is-on');
    const kap = ref.current;
    if (!el || !kap) return;
    // yalnız liste kutusu kayar (scrollIntoView sayfayı da kaydırabilir)
    const ust = el.offsetTop - kap.offsetTop;
    if (ust < kap.scrollTop || ust + el.offsetHeight > kap.scrollTop + kap.clientHeight) kap.scrollTop = Math.max(0, ust - 12);
  }, [aktif]);
  const git = (b: Bolum) => {
    if (!Number.isFinite(b.bas)) return;
    if (cdDurum().key === detay.key) cdAtla(b.bas);
    else cdOynat(detay, undefined, { t: b.bas, oynat: false });
    onSec?.();
  };
  return (
    <ol className="cdg-liste" ref={ref}>
      {bolumler.map((b) => {
        const on = b.i === aktif;
        const bitti = aktif >= 0 && b.i < aktif;
        const sureVar = Number.isFinite(b.bas);
        return (
          <li key={b.i}>
            <button type="button" className={`cdg-oge${on ? ' is-on' : ''}${bitti ? ' is-bitti' : ''}`} aria-current={on ? 'true' : undefined}
              disabled={!sureVar} onClick={() => git(b)} title={sureVar ? `${b.ad} · ${fmtSure(b.bas)}'den başlar` : b.ad}>
              <span className="cdg-no" aria-hidden>{bitti ? <Check /> : b.i + 1}</span>
              <span className="cdg-ad">{b.ad}{bitti ? <span className="cdg-gizli"> (dinlendi)</span> : null}</span>
              {sureVar && <span className="cdg-sure">{dk(b.son - b.bas)}</span>}
              {on && <i className="cdg-ilerleme" aria-hidden><i style={{ width: `${dilim * 2}%` }} /></i>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Geniş alanda ders gövdesinin solundaki sütun */
export function CdBolumRay({ detay, onKapat }: { detay: CdDetay; onKapat: () => void }) {
  const dur = useCd((s) => (s.key === detay.key ? s.dur : 0));
  return (
    <aside className="cdg-ray" aria-label="Bölümler">
      <header className="cdg-bas">
        <div><b>Bölümler</b><small>{detay.bolumler.length} bölüm{dur > 0 ? ` · ${dk(dur)}` : ''}</small></div>
        <button type="button" className="cdg-kapat" onClick={onKapat} aria-label="Bölüm sütununu gizle" title="Bölüm sütununu gizle"><PanelLeftClose aria-hidden /></button>
      </header>
      <Genel detay={detay} />
      <CdBolumListe detay={detay} />
    </aside>
  );
}

/** Üst bardaki düğme: "Bölüm 1 / 7" — sütunu açar/kapatır (dar alanda çekmece) */
export function CdBolumDugme({ detay, acik, onClick }: { detay: CdDetay; acik: boolean; onClick: () => void }) {
  const b = useCd((s) => (s.key === detay.key ? s.bolum : -1));
  return (
    <button type="button" className={`cdg-dugme${acik ? ' is-on' : ''}`} aria-expanded={acik} onClick={onClick} title="Bölümleri göster">
      <ListTree aria-hidden />{b >= 0 ? `Bölüm ${b + 1} / ${detay.bolumler.length}` : `${detay.bolumler.length} bölüm`}
    </button>
  );
}

export function CdBolumCekmece({ detay, acik, onKapat }: { detay: CdDetay; acik: boolean; onKapat: () => void }) {
  return (
    <Sheet open={acik} onClose={onKapat} title="Bölümler" subtitle={detay.baslik} width={440}>
      <div className="cdg-cekmece"><Genel detay={detay} /><CdBolumListe detay={detay} onSec={onKapat} /></div>
    </Sheet>
  );
}
