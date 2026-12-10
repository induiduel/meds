import React from 'react';
import { SayfaBasligi, Hata, Yukleniyor, VeriTablosu, useAdminSorgu } from '../kit';
import type { SayfaProps } from '../menu';
import Dagitim from './Dagitim';
import { bolumeKaydir } from './ortak/bolumKaydir';

/** Site › Sürüm (salt okunur): guncelleme_notu.json, derlenen sürüm (dist/surum.json), dağıtım damgası, sürüm günlüğü. Uç: GET /api/admin/site/surum */
type G = { surum: number; tarih: string; commit?: string; baslik: string; ogrenci?: { eklenen?: string[]; degisen?: string[]; duzeltilen?: string[] } };
type D = { zaman: string; commit: string; onceki: string | null; onem: number; sessiz: boolean; commitler: { kisa: string; baslik: string }[] };
type Y = { not: any; derleme: any; dagitim: any; gecmis: G[]; gecmisUretildi: string | null; dagitimlar?: D[] };

// H422: Sürüm notu + Dağıtım bilgisi tek sayfa (kanonik site/surum; sistem/dagitim → ?bolum=dagitim)
export default function SiteSurum(_p: SayfaProps) {
  const { veri: v, hata, yenile } = useAdminSorgu<Y>('/api/admin/site/surum');
  React.useEffect(() => bolumeKaydir('dagitim', !!v), [v]);
  if (hata && !v) return <><SayfaBasligi baslik="Sürüm ve dağıtım" /><Hata hata={hata} yenile={yenile} /></>;
  if (!v) return <><SayfaBasligi baslik="Sürüm ve dağıtım" /><Yukleniyor /></>;
  const n = v.not || {};
  return (
    <>
      <SayfaBasligi baslik="Sürüm ve dağıtım" aciklama="Salt okunur. Sessiz dağıtımlar dahil her dağıtım ve kapsadığı commit'ler aşağıda. Üstte öğrenciye görünen sürüm notu, altta canlı dağıtım ve commit bilgisi. Güncelleme notu commit/dağıtımda elle güncellenir (kural 13: onem +1)." />
      <h2 style={{ margin: '0 0 8px' }}>Öğrenciye görünen sürüm notu</h2>
      <div className="m16-izgara-2">
        <section className="m16-kart">
          <h2>Güncelleme notu · önem {n.onem ?? '–'}</h2>
          <b>{n.baslik || '—'}</b>
          <ul>{(n.maddeler || []).map((m: string, i: number) => <li key={i}>{m}</li>)}</ul>
          {(['eklenen', 'degisen', 'duzeltilen', 'silinen'] as const).filter((k) => n[k]?.length).map((k) => (
            <div key={k}><small style={{ color: 'var(--color-ink-3)' }}>{k}</small><ul>{n[k].map((m: string, i: number) => <li key={i}>{m}</li>)}</ul></div>
          ))}
        </section>
        <section className="m16-kart">
          <h2>Bu sunucu</h2>
          <dl className="m16-satirlar">
            <dt>Derlenen önem</dt><dd>{v.derleme?.onem ?? '–'}</dd>
            <dt>Derleme damgası</dt><dd>{v.derleme?.surum ?? '–'}</dd>
            <dt>Dağıtım commit</dt><dd>{v.dagitim?.commit ? String(v.dagitim.commit).slice(0, 10) : '–'}</dd>
            <dt>Dağıtım zamanı</dt><dd>{v.dagitim?.zaman || v.dagitim?.tarih || '–'}</dd>
            <dt>Günlük üretildi</dt><dd>{v.gecmisUretildi ? new Date(v.gecmisUretildi).toLocaleString('tr-TR') : '–'}</dd>
          </dl>
        </section>
      </div>
      <h2 style={{ margin: '16px 0 8px' }}>Dağıtımlar (sessiz dahil)</h2>
      {(v.dagitimlar || []).length ? (
        <VeriTablosu<D>
          kimlik="site-surum-dagitimlar"
          ogeler={v.dagitimlar || []}
          satirKimligi={(g) => `${g.commit}-${g.zaman}`}
          adresteDurum={false}
          sutunlar={[
            { anahtar: 'zaman', baslik: 'Zaman', genislik: '150px', sirala: true, deger: (g) => g.zaman, hucre: (g) => new Date(g.zaman).toLocaleString('tr-TR') },
            { anahtar: 'tur', baslik: 'Tür', genislik: '90px', deger: (g) => (g.sessiz ? 'sessiz' : `önem ${g.onem}`), hucre: (g) => (g.sessiz ? 'sessiz' : `önem ${g.onem}`) },
            { anahtar: 'commit', baslik: 'Commit', genislik: '90px', hucre: (g) => <code>{g.commit.slice(0, 8)}</code> },
            { anahtar: 'commitler', baslik: 'Değişiklikler', genislik: 'minmax(280px,4fr)', deger: (g) => g.commitler.map((c) => c.baslik).join(' '),
              hucre: (g) => <details><summary>{g.commitler.length} commit · {g.commitler[0]?.baslik || '—'}</summary><ul>{g.commitler.map((c) => <li key={c.kisa}><code>{c.kisa}</code> {c.baslik}</li>)}</ul></details> },
          ]}
        />
      ) : <p style={{ color: 'var(--color-ink-3)' }}>Henüz dağıtım kaydı yok (kayıt 2026-12-10'dan sonraki dağıtımlarla başlar).</p>}
      <h2 style={{ margin: '16px 0 8px' }}>Sürüm notu geçmişi</h2>
      <VeriTablosu<G>
        kimlik="site-surum-gecmis"
        ogeler={v.gecmis}
        satirKimligi={(g) => `${g.surum}-${g.tarih}`}
        adresteDurum={false}
        sutunlar={[
          { anahtar: 'surum', baslik: 'Sürüm', genislik: '72px', sirala: true, deger: (g) => g.surum },
          { anahtar: 'tarih', baslik: 'Tarih', genislik: '150px', sirala: true, deger: (g) => g.tarih, hucre: (g) => new Date(g.tarih).toLocaleString('tr-TR') },
          { anahtar: 'commit', baslik: 'Commit', genislik: '90px', hucre: (g) => <code>{g.commit || ''}</code> },
          { anahtar: 'baslik', baslik: 'Başlık', genislik: 'minmax(240px,3fr)', deger: (g) => `${g.baslik} ${(g.ogrenci?.eklenen || []).join(' ')}`,
            hucre: (g) => <span title={[...(g.ogrenci?.eklenen || []), ...(g.ogrenci?.duzeltilen || [])].join('\n')}>{g.baslik}</span> },
        ]}
      />
      <section id="dagitim" style={{ marginTop: 24, scrollMarginTop: 72 }}><Dagitim gomulu /></section>
    </>
  );
}
