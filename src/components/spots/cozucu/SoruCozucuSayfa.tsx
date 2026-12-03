import { icKonum, icUrl, kanonik } from '../../../siteHaritasi';
import { guvenliLazy } from '../../../utils/guvenliLazy';
import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Clock, Headphones, History, Play, RotateCcw, Shuffle } from 'lucide-react';
import { kurulKimlikten } from '../../kurul/KurulSuzgec';
import { cozucuDizinYukle, ilerlemeYaz, ozet, setAdi, turOzet, turSay, useIlerleme, type CDizin, type SoruTurSecim } from './cozucuVeri';
import { KonuDugmeleri, KonuSureEtiketi } from '../../takip/KonuTakip';
import { bransTanim, type Brans } from '../brans';
import { getCozucuSureGruplari, dk } from '../sure/spotsSureVeri';
import { SpotsSureDiyalog } from '../sure/SpotsSureDiyalog';
import { useSpotCozucuStats, fmtSureDk } from '../../../services/spotCozucuIstatistik';
import { navigateTo, pathFor } from '../../../router';
import '../../../styles/soru-cozucu.css';
import '../../../styles/v15/cozucu.css';
import { useAppearance } from '../../../utils/appearance';
import { useV15Baslik } from '../../v15/baslik';
import CihazdaIsaret from '../../cevrimdisi/CihazdaIsaret';

/**
 * Soru çözücü (/soru-cozucu?brans=…, başlangıç ekranında branş seçildikten sonra): ders/set listesi + ilerleme. Ders
 * seçilince tam ekran çözücü açılır (&ders=<kod>&coz=1; yanlışların tekrarı &coz=yanlis, çıkmışlar &coz=cikmis, örnekler &coz=ornek).
 * Soru türü seçici (?tur=karisik|ornek|cikmis): listedeki sayıları ve derse dokununca açılan kipi belirler.
 */
const SoruCozucu = guvenliLazy(() => import('./SoruCozucu'));

const urlOku = (k: string) => { try { return new URLSearchParams(icKonum().search).get(k); } catch { return null; } };
const urlYaz = (p: Record<string, string | null>) => {
  try {
    const u = icUrl();
    Object.entries(p).forEach(([k, v]) => (v === null ? u.searchParams.delete(k) : u.searchParams.set(k, v)));
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  } catch { /* yok */ }
};
type Tur = SoruTurSecim;
const TURLER: { id: Tur; ad: string }[] = [{ id: 'karisik', ad: 'Karışık' }, { id: 'ornek', ad: 'Örnek sorular' }, { id: 'cikmis', ad: 'Çıkmışlar' }];
const katla = (s: string) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');

export const SoruCozucuSayfa: React.FC<{ brans?: Brans }> = ({ brans = 'patoloji' }) => {
  const bt = bransTanim(brans);
  useV15Baslik(useAppearance().v15 ? { baslik: 'Soru çözücü', alt: bt.tam } : null);
  const [dizin, setDizin] = useState<CDizin | null>(null);
  const [hata, setHata] = useState(false);
  const [ara, setAra] = useState('');
  const [sureAcik, setSureAcik] = useState(() => location.hash === '#sureler');
  const [acik, setAcik] = useState<{ kod: string; mod?: 'yanlis' | 'cikmis' | 'ornek' } | null>(() => {
    const k = urlOku('ders'); const c = urlOku('coz');
    return k && c ? { kod: k, mod: c === 'yanlis' || c === 'cikmis' || c === 'ornek' ? c : undefined } : null;
  });
  const [tur, setTurHam] = useState<Tur>(() => { const t = urlOku('tur'); return t === 'ornek' || t === 'cikmis' ? t : 'karisik'; });
  const setTur = (t: Tur) => { setTurHam(t); urlYaz({ tur: t === 'karisik' ? null : t }); };
  const ilerleme = useIlerleme();
  const stats = useSpotCozucuStats();
  const cozucuSureGruplari = useMemo(() => getCozucuSureGruplari(), [ilerleme]);

  useEffect(() => {
    const f = () => { if (location.hash === '#sureler') setSureAcik(true); };
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);

  useEffect(() => { setDizin(null); setHata(false); cozucuDizinYukle(brans).then(setDizin).catch(() => setHata(true)); }, [brans]);

  const ac = (kod: string, mod?: 'yanlis' | 'cikmis' | 'ornek') => { setAcik({ kod, mod }); urlYaz({ ders: kod, coz: mod || '1' }); };
  const kapat = () => { setAcik(null); urlYaz({ coz: null }); };

  const genel = useMemo(() => {
    const t = { d: 0, d2: 0, y: 0, toplam: 0 };
    dizin?.dersler.forEach((d) => { const o = turOzet(ilerleme[d.kod], brans, d, tur); t.d += o.d; t.d2 += o.d2; t.y += o.y; t.toplam += o.toplam; });
    return t;
  }, [dizin, ilerleme, brans, tur]);
  const dersler = useMemo(() => {
    const q = katla(ara.trim());
    return (dizin?.dersler || []).filter((d) => turSay(d, tur) > 0 && (!q || katla(`${d.no} ${d.baslik}`).includes(q)));
  }, [dizin, ara, tur]);
  const turToplam = (t: Tur) => (dizin?.dersler || []).reduce((n, d) => n + turSay(d, t), 0);
  const turMod = tur === 'karisik' ? undefined : tur;

  if (hata) return <p className="scs-bos">Soru çözücü yüklenemedi.</p>;
  if (!dizin) return <p className="scs-bos">Yükleniyor…</p>;
  if (!dizin.dersler.length) return <p className="scs-bos">{bt.ad} soru çözücüsü hazırlanıyor.</p>;
  const yuzde = (n: number) => `${genel.toplam ? (n / genel.toplam) * 100 : 0}%`;
  const cozulen = genel.d + genel.d2 + genel.y;

  const dersSay = new Set(dizin.dersler.map((d) => d.no)).size;
  // Kaldığın yer: en son çalışılan, bitmemiş ders
  const son = dizin.dersler
    .filter((d) => turSay(d, tur) > 0)
    .map((d) => ({ d, p: ilerleme[d.kod], o: turOzet(ilerleme[d.kod], brans, d, tur) }))
    .filter((x) => x.p && x.o.cozulen > 0 && !x.o.tamam)
    .sort((a, b) => String(b.p!.at || '').localeCompare(String(a.p!.at || '')))[0];

  return (
    <div className="scs">
      <header className="scs-head">
        <div className="scs-head-t">
          <h2><Headphones aria-hidden />{bt.ad} · Sesli soru çözücü</h2>
          <span className="scs-count">{dersSay} ders · {genel.toplam.toLocaleString('tr-TR')} soru</span>
        </div>
        <p className="scs-desc"><span className="scs-kaynak">Sorular: {bt.cozucuNot}.</span></p>
        <div className="scs-prog" aria-label={`${cozulen} / ${genel.toplam} soru çözüldü`}>
          <div className="scs-cubuk" aria-hidden><i className="is-d" style={{ width: yuzde(genel.d) }} /><i className="is-d2" style={{ width: yuzde(genel.d2) }} /><i className="is-y" style={{ width: yuzde(genel.y) }} /></div>
          <small>
            <b>{cozulen}</b> / {genel.toplam} çözüldü
            {cozulen > 0 && (
              <>
                {' '}· <span className="is-d">{genel.d} ilk denemede doğru (%{Math.round((genel.d / cozulen) * 100)})</span>
                {' '}· <span className="is-d2">{genel.d2} yardımla</span>
                {' '}· <span className="is-y">{genel.y} çözümü dinlendi</span>
                {stats.cozucuSureSn > 0 && <> · <b className="scs-sure"><Clock aria-hidden style={{ width: 14, height: 14, verticalAlign: '-2px', marginRight: 3 }} />{fmtSureDk(stats.cozucuSureSn)} çözüldü</b></>}
              </>
            )}
          </small>
        </div>
      </header>

      {son && (
        <button type="button" className="scs-devam" onClick={() => ac(son.d.kod, turMod)}>
          <span className="scs-devam-ic" aria-hidden><Play /></span>
          <span className="scs-devam-t"><small>Kaldığın yerden devam</small><b>{son.d.no}. {son.d.baslik}{setAdi(son.d) ? ` · ${setAdi(son.d)}` : ''}</b></span>
          <span className="scs-devam-n">{son.o.cozulen}/{son.o.toplam}</span>
        </button>
      )}

      <div className="scs-tur" role="group" aria-label="Soru türü">
        {TURLER.map((t) => {
          const n = turToplam(t.id);
          return (
            <button key={t.id} type="button" className={`scs-tur-b${tur === t.id ? ' is-secili' : ''}`} aria-pressed={tur === t.id} disabled={!n} onClick={() => setTur(t.id)}>
              {t.id === 'cikmis' ? <History aria-hidden /> : t.id === 'ornek' ? <BookOpen aria-hidden /> : <Shuffle aria-hidden />}
              <span>{t.ad}</span><small>{n.toLocaleString('tr-TR')}</small>
            </button>
          );
        })}
      </div>
      {tur === 'cikmis' && (
        <button type="button" className="scs-tur-link" onClick={() => navigateTo(kanonik(`/soru-cozucu?cikmis=1&kurul=${kurulKimlikten(brans)}`))}>
          <History aria-hidden />Tüm derslerin çıkmışları, konu konu ve setlere bölünmeden
        </button>
      )}

      <div className="scs-arac">
        <div className="scs-ara">
          <input type="search" value={ara} onChange={(e) => setAra(e.target.value)} placeholder={`Ders ara (ör. ${bt.araOrnek})`} aria-label="Ders ara" />
        </div>
        <button type="button" className="scs-btn-sure" onClick={() => setSureAcik(true)} title="Tüm branşların ve derslerin soru çözümü süreleri">
          <Clock aria-hidden />
          <span>Süreler</span>
        </button>
        {/* Alternatif çözücü öğrenciye kapatıldı (2026-10-21, merkezModel.KAPALI_SAYFALAR); düğmesi kaldırıldı */}
      </div>

      <ul className="scs-liste is-satir">
        {dersler.map((d) => {
          const p = ilerleme[d.kod];
          const o = turOzet(p, brans, d, tur);
          const y = o.d2 + o.y;
          const w = (n: number) => `${(Math.min(n, o.toplam) / (o.toplam || 1)) * 100}%`;
          const devam = !o.tamam && o.cozulen > 0;
          return (
            <li key={d.kod} className={`scs-row${o.tamam ? ' is-tamam' : ''}`}>
              <button type="button" className="scs-row-b" onClick={() => ac(d.kod, turMod)}
                aria-label={`${d.no}. ${d.baslik}${setAdi(d) ? `, ${setAdi(d)}` : ''}: ${o.tamam ? 'yeniden çöz' : devam ? `devam et, ${o.cozulen}/${o.toplam}` : 'çözmeye başla'}`}>
                <span className="scs-no">{d.no}</span>
                <span className="scs-ad">
                  <b>{d.baslik}</b>
                  <small>
                    {setAdi(d) ? `${setAdi(d)} · ` : ''}{tur === 'karisik' ? `${d.soru} soru` : `${turSay(d, tur)} ${tur === 'cikmis' ? 'çıkmış' : 'örnek'} soru`}{tur === 'karisik' && d.sure ? ` · ~${dk(d.sure)} dk` : ''}
                    {o.cozulen ? ` · ${o.d}/${o.cozulen} ilk denemede doğru` : ''}{d.ses ? '' : ' · ses hazırlanıyor'}
                  </small>
                  {o.cozulen > 0 && <span className="scs-cubuk" aria-hidden><i className="is-d" style={{ width: w(o.d) }} /><i className="is-d2" style={{ width: w(o.d2) }} /><i className="is-y" style={{ width: w(o.y) }} /></span>}
                </span>
                <span className={`scs-durum${devam ? ' is-devam' : ''}`}>{o.tamam ? <><Check aria-hidden />Bitti</> : devam ? <>Devam</> : <><Play aria-hidden />Başla</>}</span>
              </button>
              <div className="scs-row-ek">
                {/* konuyu sayfada seçili türden başka bir türde aç (satırın kendisi seçili türü açar) */}
                <span className="scs-row-tur" role="group" aria-label={`${d.no}. ${d.baslik}: başka türde çöz`}>
                  {TURLER.filter((t) => t.id !== tur && turSay(d, t.id) > 0 && (t.id === 'karisik' || turSay(d, t.id) < d.soru)).map((t) => (
                    <button key={t.id} type="button" onClick={() => ac(d.kod, t.id === 'karisik' ? undefined : t.id)}>
                      {t.id === 'cikmis' ? <History aria-hidden /> : t.id === 'ornek' ? <BookOpen aria-hidden /> : <Shuffle aria-hidden />}
                      {t.id === 'karisik' ? 'Karışık' : t.id === 'cikmis' ? 'Çıkmışlar' : 'Örnekler'} · {turSay(d, t.id)}
                    </button>
                  ))}
                </span>
                {y > 0 && <button type="button" onClick={() => ac(d.kod, 'yanlis')}><RotateCcw aria-hidden />{tur === 'cikmis' ? 'Çıkmış yanlışlarım' : tur === 'ornek' ? 'Örnek yanlışlarım' : 'Yanlışlarım'} · {y}</button>}
                <span className="scs-row-takip">
                  <CihazdaIsaret paket={`cozucu:${brans}:${d.kod}`} />
                  <KonuSureEtiketi modul="cozucu" konu={`${brans}/${d.kod}`} />
                  <KonuDugmeleri kucuk modul="cozucu" konu={`${brans}/${d.kod}`} ad={`${d.no}. ${d.baslik}${setAdi(d) ? `, ${setAdi(d)}` : ''}`} turetilen={o.tamam}
                    onTekrar={() => { ilerlemeYaz(d.kod, null); ac(d.kod); }} />
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      {!dersler.length && <p className="scs-bos">“{ara}” ile eşleşen ders yok.</p>}

      {sureAcik && (
        <SpotsSureDiyalog
          takipModul="cozucu"
          baslik="Sesli soru çözücü süreleri"
          gruplar={cozucuSureGruplari}
          onKapat={() => {
            setSureAcik(false);
            if (location.hash === '#sureler') {
              history.replaceState(history.state, '', location.pathname + location.search);
            }
          }}
          onDersAc={(b, k) => {
            if (b !== brans) {
              const u = icUrl();
              u.searchParams.set('brans', b);
              u.searchParams.set('ders', k);
              u.searchParams.set('coz', '1');
              history.pushState(history.state, '', u.pathname + u.search + u.hash);
              window.dispatchEvent(new PopStateEvent('popstate'));
            } else {
              ac(k);
            }
          }}
          birimAd="set"
          not="Süreler EMA seslendirmesine göredir. Soru kökü, seçenekler, ipucu, eleme ve detaylı çözüm açıklamalarını içerir."
        />
      )}

      {acik && (
        <React.Suspense fallback={null}>
          <SoruCozucu key={`${brans}-${acik.kod}-${acik.mod || ''}-${turMod || ''}`} brans={brans} kod={acik.kod} mod={acik.mod} yanlisTur={acik.mod === 'yanlis' ? turMod : undefined} onClose={kapat} onDersDegis={(k) => urlYaz({ ders: k, coz: '1' })} />
        </React.Suspense>
      )}
    </div>
  );
};

export default SoruCozucuSayfa;
