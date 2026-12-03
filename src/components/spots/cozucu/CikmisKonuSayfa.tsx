/**
 * Soru çözücü › Yalnız çıkmışlar (/soru-cozucu?cikmis=1): seçili kurulun dersleri (branş) ve her dersin konuları,
 * yalnız çıkmış soru sayılarıyla. "Dersin tüm çıkmışları" branş paketini (TUM_KOD), konu satırı o konunun çıkmışlarını
 * sesli çözücüde açar (mod 'cikmis': süzgeç SoruCozucu'da, x.tur === 'cikmis'). Örnek/benzer soru gösterilmez.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, History, Layers, Play } from 'lucide-react';
import { guvenliLazy } from '../../../utils/guvenliLazy';
import { BRANSLAR, type Brans } from '../brans';
import { KONU_ONEK, TUM_KOD, cozucuDizinYukle, ozet, useIlerleme, type CDizin } from './cozucuVeri';
import { cozucuyaGit } from '../spotsYol';
import { BaslangicGeri } from '../../ui/Baslangic';
import { KurulBos, kurulKimlikten } from '../../kurul/KurulSuzgec';
import { KurulSecici, kurulIcerikVar, useSeciliKurul } from '../../kurul/KurulSecici';
import '../../../styles/soru-cozucu.css';

const SoruCozucu = guvenliLazy(() => import('./SoruCozucu'));
const sadeAd = (ad: string) => ad.replace(/^Kurul \d+ /, '');
const sayi = (n: number) => n.toLocaleString('tr-TR');

export const CikmisKonuSayfa: React.FC = () => {
  const kurul = useSeciliKurul();
  const branslar = useMemo(() => BRANSLAR.filter((b) => kurulKimlikten(b.id) === kurul), [kurul]);
  const [dizinler, setDizinler] = useState<Partial<Record<Brans, CDizin>> | null>(null);
  const [acikBrans, setAcikBrans] = useState<Brans | null>(null);
  const [cozucu, setCozucu] = useState<{ brans: Brans; kod: string } | null>(null);

  useEffect(() => {
    let canli = true;
    setDizinler(null);
    Promise.all(branslar.map((b) => cozucuDizinYukle(b.id).then((d) => [b.id, d] as const).catch(() => [b.id, null] as const)))
      .then((r) => { if (canli) setDizinler(Object.fromEntries(r.filter(([, d]) => d)) as Partial<Record<Brans, CDizin>>); });
    return () => { canli = false; };
  }, [branslar]);

  /** yalnız çıkmışı olan dersler/konular; setlere bölünmüş konu tek satır (setler KONU_ONEK paketinde birleşir) */
  const dersler = useMemo(() => {
    if (!dizinler) return null;
    return branslar.flatMap((b) => {
      const birlesik = new Map<string, { kod: string; no: number; baslik: string; cikmis: number; ses: boolean }>();
      for (const d of dizinler[b.id]?.dersler || []) {
        if (!(d.cikmis || 0)) continue;
        const k = String(d.no);
        const v = birlesik.get(k);
        if (v) { v.cikmis += d.cikmis || 0; v.ses = v.ses && d.ses; }
        else birlesik.set(k, { kod: `${KONU_ONEK}${b.id}/${k}`, no: d.no, baslik: d.baslik, cikmis: d.cikmis || 0, ses: d.ses });
      }
      const konular = [...birlesik.values()];
      const toplam = konular.reduce((t, d) => t + (d.cikmis || 0), 0);
      return toplam ? [{ b, konular, toplam }] : [];
    }).sort((x, y) => y.toplam - x.toplam);
  }, [dizinler, branslar]);

  const ilerleme = useIlerleme();
  const genel = dersler?.reduce((t, d) => t + d.toplam, 0) ?? 0;

  return (
    <div className="scs ckz">
      <h1 className="sr-only">Soru çözücü · Yalnız çıkmışlar</h1>
      <BaslangicGeri etiket="Soru çözücü" onClick={() => cozucuyaGit()} />
      <header className="scs-head">
        <div className="scs-head-t">
          <h2><History aria-hidden />Yalnız çıkmış sorular</h2>
          {dersler && <span className="scs-count">{dersler.length} ders · {sayi(genel)} çıkmış soru</span>}
        </div>
        <p className="scs-desc">Önceki yılların sınavlarında sorulmuş sorular, ders ders ve konu konu. Sesli asistan her seçeneğin nedenini açıklar.</p>
      </header>
      <KurulSecici secili={kurul} yol={(k) => `/sorular/soru-cozucu/kurul${k}?cikmis=1`} icerik={(k) => kurulIcerikVar('soru_cozucu', k)} />

      {!dersler ? <p className="scs-bos">Yükleniyor…</p> : !dersler.length ? <KurulBos kurul={kurul} ne="çıkmış sorulu ders" /> : (
        <ul className="ckz-dersler">
          {dersler.map(({ b, konular, toplam }) => {
            const acik = acikBrans === b.id;
            return (
              <li key={b.id} className={`ckz-ders${acik ? ' is-acik' : ''}`}>
                <div className="ckz-ders-ust">
                  <button type="button" className="ckz-ders-b" aria-expanded={acik} onClick={() => setAcikBrans(acik ? null : b.id)}>
                    <span className="ckz-ders-ad"><b>{sadeAd(b.tam)}</b><small>{konular.length} konu · {sayi(toplam)} çıkmış</small></span>
                    <ChevronDown className="ckz-ok" aria-hidden />
                  </button>
                  <button type="button" className="ckz-tum" onClick={() => setCozucu({ brans: b.id, kod: TUM_KOD })}
                    aria-label={`${sadeAd(b.tam)}: tüm ${toplam} çıkmışı çöz`}>
                    <Layers aria-hidden /><span>Tümünü çöz</span>
                  </button>
                </div>
                {acik && (
                  <ul className="scs-liste is-satir ckz-konular">
                    {konular.map((d) => { const o = ozet(ilerleme[d.kod], d.cikmis); return (
                      <li key={d.kod} className={`scs-row${o.tamam ? ' is-tamam' : ''}`}>
                        <button type="button" className="scs-row-b" onClick={() => setCozucu({ brans: b.id, kod: d.kod })}
                          aria-label={`${d.no}. ${d.baslik}: ${d.cikmis} çıkmış soruyu çöz`}>
                          <span className="scs-no">{d.no}</span>
                          <span className="scs-ad"><b>{d.baslik}</b><small>{o.cozulen ? `${Math.min(o.cozulen, d.cikmis)}/${d.cikmis} çıkmış çözüldü · ${o.d} ilk denemede doğru` : `${d.cikmis} çıkmış soru`}{d.ses ? '' : ' · ses hazırlanıyor'}</small></span>
                          <span className="scs-durum"><Play aria-hidden />Çöz</span>
                        </button>
                      </li>
                    ); })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {cozucu && (
        <React.Suspense fallback={null}>
          <SoruCozucu key={`${cozucu.brans}-${cozucu.kod}`} brans={cozucu.brans} kod={cozucu.kod} mod="cikmis" onClose={() => setCozucu(null)} />
        </React.Suspense>
      )}
    </div>
  );
};

export default CikmisKonuSayfa;
