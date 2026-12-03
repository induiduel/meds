/**
 * Soru çözücü › Yalnız çıkmışlar (/soru-cozucu?cikmis=1): seçili kurulun dersleri (branş) ve her dersin konuları,
 * yalnız çıkmış soru sayılarıyla. "Tümünü çöz" branş paketini (TUM_KOD:<branş>), konu satırı o konunun tüm setlerini
 * (KONU_ONEK<branş>/<no>) sesli çözücüde açar (mod 'cikmis': süzgeç SoruCozucu'da, x.tur === 'cikmis'; 'yanlis': o paketin
 * yanlış/yardımlı çözülenleri — pakete yalnız çıkmış sonucu yazıldığından yine yalnız çıkmışlar). İlerleme paket anahtarında.
 * Açık çözücü adreste (?cd=<paket>&cm=cikmis|yanlis&cb=<branş>; ders/coz DEĞİL: branşsız ?ders= ExamSpotsView'da patoloji
 * sayfasını açar): yenilemede yeniden açılır.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, History, Layers, Play, RotateCcw } from 'lucide-react';
import { guvenliLazy } from '../../../utils/guvenliLazy';
import { icKonum, icUrl } from '../../../siteHaritasi';
import { BRANSLAR, bransOku, type Brans } from '../brans';
import { KONU_ONEK, TUM_KOD, cozucuDizinYukle, ilerlemeYaz, ozet, useIlerleme, type CDizin } from './cozucuVeri';
import { cozucuyaGit } from '../spotsYol';
import { BaslangicGeri } from '../../ui/Baslangic';
import { KurulBos, kurulKimlikten } from '../../kurul/KurulSuzgec';
import { KurulSecici, kurulIcerikVar, useSeciliKurul } from '../../kurul/KurulSecici';
import '../../../styles/soru-cozucu.css';

const SoruCozucu = guvenliLazy(() => import('./SoruCozucu'));
const sadeAd = (ad: string) => ad.replace(/^Kurul \d+ /, '');
const sayi = (n: number) => n.toLocaleString('tr-TR');
const katla = (s: string) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const tumKod = (b: Brans) => `${TUM_KOD}:${b}`;

type Mod = 'cikmis' | 'yanlis';
interface Acik { brans: Brans; kod: string; mod: Mod }
const urlOku = (): Acik | null => {
  try {
    const sp = new URLSearchParams(icKonum().search);
    const kod = sp.get('cd'); const cb = sp.get('cb'); const c = sp.get('cm');
    return kod && cb && (c === 'cikmis' || c === 'yanlis') ? { brans: bransOku(cb), kod, mod: c } : null;
  } catch { return null; }
};
const urlYaz = (a: Acik | null) => {
  try {
    const u = icUrl();
    if (a) { u.searchParams.set('cd', a.kod); u.searchParams.set('cm', a.mod); u.searchParams.set('cb', a.brans); }
    else ['cd', 'cm', 'cb'].forEach((k) => u.searchParams.delete(k));
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  } catch { /* yok */ }
};

type Ozet = ReturnType<typeof ozet>;
/** ilk denemede doğru / yardımla / çözümü dinlendi çubuğu */
const Cubuk: React.FC<{ o: Ozet; toplam: number }> = ({ o, toplam }) => {
  if (!o.cozulen) return null;
  const w = (n: number) => `${(Math.min(n, toplam) / toplam) * 100}%`;
  return <span className="scs-cubuk" aria-hidden><i className="is-d" style={{ width: w(o.d) }} /><i className="is-d2" style={{ width: w(o.d2) }} /><i className="is-y" style={{ width: w(o.y) }} /></span>;
};
const ozetMetin = (o: Ozet, toplam: number) =>
  o.cozulen ? `${Math.min(o.cozulen, toplam)}/${toplam} çözüldü · ${o.d} ilk denemede doğru` : `${toplam} çıkmış soru`;

export const CikmisKonuSayfa: React.FC = () => {
  const kurul = useSeciliKurul();
  const branslar = useMemo(() => BRANSLAR.filter((b) => kurulKimlikten(b.id) === kurul), [kurul]);
  const [dizinler, setDizinler] = useState<Partial<Record<Brans, CDizin>> | null>(null);
  const [acikBrans, setAcikBrans] = useState<Brans | null>(null);
  const [ara, setAra] = useState('');
  const [cozucu, setCozucuHam] = useState<Acik | null>(urlOku);
  const setCozucu = (a: Acik | null) => { setCozucuHam(a); urlYaz(a); };
  const ilerleme = useIlerleme();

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
      const toplam = konular.reduce((t, d) => t + d.cikmis, 0);
      return toplam ? [{ b, konular, toplam }] : [];
    }).sort((x, y) => y.toplam - x.toplam);
  }, [dizinler, branslar]);

  const q = katla(ara.trim());
  const gorunen = useMemo(() => (dersler || []).flatMap((x) => {
    if (!q) return [x];
    const konular = x.konular.filter((d) => katla(`${d.no} ${d.baslik}`).includes(q));
    return konular.length ? [{ ...x, konular }] : [];
  }), [dersler, q]);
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
      {!!dersler?.length && (
        <div className="scs-ara ckz-ara">
          <input type="search" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Konu ara" aria-label="Konu ara" />
        </div>
      )}

      {!dersler ? <p className="scs-bos">Yükleniyor…</p> : !dersler.length ? <KurulBos kurul={kurul} ne="çıkmış sorulu ders" /> : !gorunen.length ? <p className="scs-bos">“{ara}” ile eşleşen konu yok.</p> : (
        <ul className="ckz-dersler">
          {gorunen.map(({ b, konular, toplam }) => {
            const acik = !!q || acikBrans === b.id;
            const tk = tumKod(b.id);
            const ot = ozet(ilerleme[tk], toplam);
            return (
              <li key={b.id} className={`ckz-ders${acik ? ' is-acik' : ''}`}>
                <div className="ckz-ders-ust">
                  <button type="button" className="ckz-ders-b" aria-expanded={acik} onClick={() => setAcikBrans(acikBrans === b.id ? null : b.id)}>
                    <span className="ckz-ders-ad">
                      <b>{sadeAd(b.tam)}</b>
                      <small>{konular.length} konu · {ot.cozulen ? `Tümü: ${ozetMetin(ot, toplam)}` : `${sayi(toplam)} çıkmış`}</small>
                      <Cubuk o={ot} toplam={toplam} />
                    </span>
                    <ChevronDown className="ckz-ok" aria-hidden />
                  </button>
                  <button type="button" className="ckz-tum" onClick={() => setCozucu({ brans: b.id, kod: tk, mod: 'cikmis' })}
                    aria-label={`${sadeAd(b.tam)}: tüm ${toplam} çıkmışı çöz`}>
                    {ot.tamam ? <Check aria-hidden /> : <Layers aria-hidden />}<span>{ot.tamam ? 'Tümü bitti' : ot.cozulen ? 'Tümüne devam' : 'Tümünü çöz'}</span>
                  </button>
                </div>
                {acik && ot.cozulen > 0 && (
                  <div className="scs-row-ek ckz-tum-ek">
                    {ot.d2 + ot.y > 0 && <button type="button" onClick={() => setCozucu({ brans: b.id, kod: tk, mod: 'yanlis' })}><RotateCcw aria-hidden />Tümündeki yanlışlarım · {ot.d2 + ot.y}</button>}
                    <button type="button" onClick={() => ilerlemeYaz(tk, null)}>Tümünü sıfırla</button>
                  </div>
                )}
                {acik && (
                  <ul className="scs-liste is-satir ckz-konular">
                    {konular.map((d) => {
                      const o = ozet(ilerleme[d.kod], d.cikmis);
                      const devam = !o.tamam && o.cozulen > 0;
                      const y = o.d2 + o.y;
                      return (
                        <li key={d.kod} className={`scs-row${o.tamam ? ' is-tamam' : ''}`}>
                          <button type="button" className="scs-row-b" onClick={() => setCozucu({ brans: b.id, kod: d.kod, mod: 'cikmis' })}
                            aria-label={`${d.no}. ${d.baslik}: ${o.tamam ? 'yeniden çöz' : devam ? `devam et, ${o.cozulen}/${d.cikmis}` : `${d.cikmis} çıkmış soruyu çöz`}`}>
                            <span className="scs-no">{d.no}</span>
                            <span className="scs-ad">
                              <b>{d.baslik}</b>
                              <small>{ozetMetin(o, d.cikmis)}{d.ses ? '' : ' · ses hazırlanıyor'}</small>
                              <Cubuk o={o} toplam={d.cikmis} />
                            </span>
                            <span className={`scs-durum${devam ? ' is-devam' : ''}`}>{o.tamam ? <><Check aria-hidden />Bitti</> : devam ? <>Devam</> : <><Play aria-hidden />Başla</>}</span>
                          </button>
                          {o.cozulen > 0 && (
                            <div className="scs-row-ek">
                              {y > 0 && <button type="button" onClick={() => setCozucu({ brans: b.id, kod: d.kod, mod: 'yanlis' })}><RotateCcw aria-hidden />Yanlışlarım · {y}</button>}
                              <button type="button" onClick={() => ilerlemeYaz(d.kod, null)}>Sıfırla</button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {cozucu && (
        <React.Suspense fallback={null}>
          <SoruCozucu key={`${cozucu.brans}-${cozucu.kod}-${cozucu.mod}`} brans={cozucu.brans} kod={cozucu.kod} mod={cozucu.mod} onClose={() => setCozucu(null)} />
        </React.Suspense>
      )}
    </div>
  );
};

export default CikmisKonuSayfa;
