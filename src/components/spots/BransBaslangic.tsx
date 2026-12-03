/**
 * Soru çözücü ve En önemliler sayfalarının sade başlangıç ekranları (branş seçilmeden önce).
 * Branş satırına dokununca ?brans=<id> eklenir (geri tuşu buraya döner); "Kaldığın yerden devam" son çalışılan yere götürür.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, BookOpen, Clock, Eraser, Headphones, HelpCircle, History, Lightbulb, Shuffle, Star } from 'lucide-react';
import { navigateTo } from '../../router';
import { icKonum, icUrl, kanonik } from '../../siteHaritasi';
import { Baslangic, type BaslangicSatir } from '../ui/Baslangic';
import { BRANSLAR, bransTanim, type Brans } from './brans';
import { cozucuDizinYukle, ozet, setAdi, turOzet, turSay, useIlerleme, type CDizin, type SoruTurSecim } from './cozucu/cozucuVeri';
import { ONEM_SON_KEY, dizinYukle as onemDizinYukle, useOgrenilen, type Dizin } from './onem/onemVeri';
import { useSpotCozucuStats } from '../../services/spotCozucuIstatistik';
import { getAsistanSureGruplari, getCozucuSureGruplari } from './sure/spotsSureVeri';
import { SpotsSureDiyalog } from './sure/SpotsSureDiyalog';
import { SpotCozucuIstatistikModal } from './stats/SpotCozucuIstatistikModal';
import { cozucuyaGit, onemeGit } from './spotsYol';
import { KurulBos, kurulKimlikten } from '../kurul/KurulSuzgec';
import { KurulSecici, kurulIcerikVar, useSeciliKurul } from '../kurul/KurulSecici';
import '../../styles/soru-cozucu.css';

/** Seçili kurulun branşları (Kurul 1: önek yok; Kurul 2+: k2noroloji). Adreste kurul yoksa seçicinin vurguladığı
 * varsayılan kurul kullanılır: vurgu ile liste aynı kurulu gösterir (eski hata: Kurul 2 vurgulu, liste süzgeçsizdi). */
const kurulBranslari = (k: number) => BRANSLAR.filter((b) => kurulKimlikten(b.id) === k);
/** Kurul zaten seçili: "Kurul 2 Tıbbi Genetik" → "Tıbbi Genetik" */
const sadeAd = (ad: string) => ad.replace(/^Kurul \d+ /, '');
/** Başlanmış dersler önce (ilerlemeye göre), sonra büyükten küçüğe */
const sirala = <T extends { pay?: number; n: number }>(a: T[]) =>
  [...a].sort((x, y) => (+((y.pay || 0) > 0) - +((x.pay || 0) > 0)) || ((y.pay || 0) > 0 ? (y.pay || 0) - (x.pay || 0) : 0) || y.n - x.n);

const sayi = (n: number) => n.toLocaleString('tr-TR');
const yuzde = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

/** Tüm branşların dizinlerini paralel yükler (her biri birkaç KB) */
const useDizinler = <T,>(yukle: (b: Brans) => Promise<T>) => {
  const [d, setD] = useState<Partial<Record<Brans, T>> | null>(null);
  useEffect(() => {
    let canli = true;
    Promise.all(BRANSLAR.map((b) => yukle(b.id).then((x) => [b.id, x] as const).catch(() => [b.id, null] as const)))
      .then((r) => { if (canli) setD(Object.fromEntries(r.filter(([, x]) => x)) as Partial<Record<Brans, T>>); });
    return () => { canli = false; };
  }, [yukle]);
  return d;
};

/* ── Soru çözücü ─────────────────────────────────────────────────────── */
type Tur = SoruTurSecim;
const TURLER: { id: Tur; ad: string; ikon: typeof Shuffle }[] = [
  { id: 'karisik', ad: 'Karışık', ikon: Shuffle }, { id: 'ornek', ad: 'Örnek sorular', ikon: BookOpen }, { id: 'cikmis', ad: 'Çıkmışlar', ikon: History },
];

export const CozucuBaslangic: React.FC = () => {
  const dizinler = useDizinler<CDizin>(cozucuDizinYukle);
  const ilerleme = useIlerleme();
  const stats = useSpotCozucuStats();
  const [sure, setSure] = useState(false);
  const [istatistik, setIstatistik] = useState(false);
  const kurul = useSeciliKurul();
  const branslar = useMemo(() => kurulBranslari(kurul), [kurul]);
  // seçim adreste (?tur=): yenilemede ve geri dönüşte korunur
  const [tur, setTurHam] = useState<Tur>(() => {
    try { const t = new URLSearchParams(icKonum().search).get('tur'); return t === 'ornek' || t === 'cikmis' ? t : 'karisik'; } catch { return 'karisik'; }
  });
  const setTur = (t: Tur) => {
    setTurHam(t);
    try {
      const u = icUrl();
      if (t === 'karisik') u.searchParams.delete('tur'); else u.searchParams.set('tur', t);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch { /* yok */ }
  };

  const satirlar = useMemo<BaslangicSatir[] | null>(() => {
    if (!dizinler) return null;
    return sirala(branslar.flatMap((b) => {
      const dz = dizinler[b.id];
      if (!dz?.dersler.length) return [];
      const turN = dz.dersler.reduce((n, d) => n + turSay(d, tur), 0);
      if (!turN) return [];
      let toplam = 0, cozulen = 0;
      for (const d of dz.dersler) { const o = turOzet(ilerleme[d.kod], b.id, d, tur); toplam += o.toplam; cozulen += Math.min(o.toplam, o.cozulen); }
      const konu = new Set(dz.dersler.map((d) => d.no)).size;
      return [{
        id: b.id,
        n: toplam,
        ad: sadeAd(b.tam),
        alt: `${konu} konu · ${tur === 'karisik' ? `${sayi(toplam)} soru` : `${sayi(turN)} ${tur === 'cikmis' ? 'çıkmış' : 'örnek'} soru`}${cozulen ? ` · ${sayi(cozulen)} çözüldü` : ''}`,
        pay: toplam ? cozulen / toplam : 0,
        durum: cozulen ? `%${yuzde(cozulen, toplam)}` : undefined,
        onSec: () => cozucuyaGit({ brans: b.id, tur: tur === 'karisik' ? null : tur }),
      }];
    }));
  }, [dizinler, ilerleme, branslar, tur]);
  const turToplam = (t: Tur) => branslar.reduce((n, b) => n + (dizinler?.[b.id]?.dersler || []).reduce((m, d) => m + turSay(d, t), 0), 0);

  const toplam = useMemo(() => {
    if (!dizinler) return null;
    let soru = 0;
    for (const b of branslar) for (const d of dizinler[b.id]?.dersler || []) soru += turSay(d, tur);
    return soru;
  }, [dizinler, branslar, tur]);

  const son = stats.lastCozucu;
  const sonDers = son ? dizinler?.[son.brans]?.dersler.find((d) => d.kod === son.kod) : undefined;
  // seçilen tür: son dersin o türden sorusu yoksa ya da o türü bittiyse kart çıkmaz; sayı o türün ilerlemesi
  const sonTur = son && sonDers ? turOzet(ilerleme[sonDers.kod], son.brans, sonDers, tur) : null;
  const devam = son && kurulKimlikten(son.brans) === kurul && (!dizinler || sonDers) && !(sonTur && (sonTur.tamam || !sonTur.toplam))
    ? {
        etiket: `Kaldığın yerden devam · ${bransTanim(son.brans).ad}${tur === 'cikmis' ? ' · çıkmışlar' : tur === 'ornek' ? ' · örnek sorular' : ''}`,
        ad: `${son.dersNo}. ${son.baslik}${sonDers && setAdi(sonDers) ? ` · ${setAdi(sonDers)}` : ''}`,
        sag: tur !== 'karisik' && sonTur ? `${sonTur.cozulen}/${sonTur.toplam}` : son.toplamSoru ? `${Math.min(son.soruNo, son.toplamSoru)}/${son.toplamSoru}` : undefined,
        onClick: () => cozucuyaGit({ brans: son.brans, ders: son.kod, coz: tur === 'karisik' ? '1' : tur, tur: tur === 'karisik' ? null : tur }),
      }
    : null;

  return (
    <>
      <Baslangic
        ikon={Headphones}
        baslik="Soru çözücü"
        aciklama="Soruyu sesli dinle, cevapla; her seçeneğin nedenini ders sunumundan öğren."
        ozet={toplam !== null ? <><b>{satirlar?.length ?? 0}</b> ders · <b>{sayi(toplam)}</b> {tur === 'cikmis' ? 'çıkmış ' : tur === 'ornek' ? 'örnek ' : ''}soru{stats.cozulenSoru > 0 && <> · <b>%{stats.dogrulukOrani}</b> doğru</>}</> : undefined}
        devam={devam}
        listeAd={`Kurul ${kurul} dersleri`}
        satirlar={satirlar}
        ust={
          <>
            <KurulSecici secili={kurul} yol={(k) => `/sorular/soru-cozucu/kurul${k}`} icerik={(k) => kurulIcerikVar('soru_cozucu', k)} />
            {dizinler && (
              <div className="scs-tur" role="group" aria-label="Soru türü">
                {TURLER.map((t) => {
                  const n = turToplam(t.id);
                  return (
                    <button key={t.id} type="button" className={`scs-tur-b${tur === t.id ? ' is-secili' : ''}`} aria-pressed={tur === t.id} disabled={!n} onClick={() => setTur(t.id)}>
                      <t.ikon aria-hidden /><span>{t.ad}</span><small>{sayi(n)}</small>
                    </button>
                  );
                })}
              </div>
            )}
            {tur === 'cikmis' && (
              <button type="button" className="scs-tur-link" onClick={() => navigateTo(kanonik(`/soru-cozucu?kurul=${kurul}&cikmis=1`))}>
                <History aria-hidden />Tüm derslerin çıkmışları, konu konu ve setlere bölünmeden
              </button>
            )}
          </>
        }
        bos={<KurulBos kurul={kurul} ne="soru çözücü dersi" />}
        alt={
          <>
            <details className="bs-nasil">
              <summary><span className="bs-link"><HelpCircle aria-hidden />Nasıl çalışır?</span></summary>
              <ul className="bs-adim">
                <li><Lightbulb aria-hidden /><span><b>İpucu:</b> cevabı söylemeden neyi düşünmen gerektiğini hatırlatır.</span></li>
                <li><Eraser aria-hidden /><span><b>Bir yanlışı ele:</b> bir yanlış seçeneği nedeniyle açıklayıp eler.</span></li>
                <li><Headphones aria-hidden /><span><b>Çözümü dinle:</b> tüm seçenekleri tek tek açıklar, doğru cevabı ve nedenini söyler.</span></li>
              </ul>
            </details>
            <button type="button" className="bs-link" onClick={() => navigateTo(kanonik(`/soru-cozucu?kurul=${kurul}&cikmis=1`))}><History aria-hidden />Yalnız çıkmışlar</button>
            <button type="button" className="bs-link" onClick={() => setSure(true)}><Clock aria-hidden />Süreler</button>
            <button type="button" className="bs-link" onClick={() => setIstatistik(true)}><BarChart3 aria-hidden />İstatistikler</button>
          </>
        }
      />
      {sure && (
        <SpotsSureDiyalog
          takipModul="cozucu"
          baslik="Soru çözücü süreleri"
          gruplar={getCozucuSureGruplari()}
          onKapat={() => setSure(false)}
          onDersAc={(b, k) => { setSure(false); cozucuyaGit({ brans: b, ders: k, coz: '1' }); }}
          birimAd="set"
          not="Süreler EMA seslendirmesine göredir. Soru kökü, seçenekler, ipucu, eleme ve detaylı çözüm açıklamalarını içerir."
        />
      )}
      {istatistik && <SpotCozucuIstatistikModal onClose={() => setIstatistik(false)} onBransSec={(b) => { setIstatistik(false); cozucuyaGit({ brans: b }); }} />}
    </>
  );
};

/* ── En önemliler ───────────────────────────────────────────────────── */
export interface OnemSon { brans: Brans; kod: string; baslik: string; no?: number }
const onemSonOku = (): OnemSon | null => {
  try { const v = JSON.parse(localStorage.getItem(ONEM_SON_KEY) || 'null'); return v && v.brans && v.kod ? v : null; } catch { return null; }
};

const kodOfId = (id: string) => id.slice(0, id.lastIndexOf('-'));

export const OnemBaslangic: React.FC = () => {
  const dizinler = useDizinler<Dizin>(onemDizinYukle);
  const ogr = useOgrenilen();
  const [sure, setSure] = useState(false);
  const son0 = useMemo(onemSonOku, []);
  const kurul = useSeciliKurul();
  const branslar = useMemo(() => kurulBranslari(kurul), [kurul]);
  const son = son0 && kurulKimlikten(son0.brans) === kurul ? son0 : null;

  const ogrKod = useMemo(() => {
    const r: Record<string, number> = {};
    for (const id of ogr) { const k = kodOfId(id); r[k] = (r[k] || 0) + 1; }
    return r;
  }, [ogr]);

  const satirlar = useMemo<BaslangicSatir[] | null>(() => {
    if (!dizinler) return null;
    return sirala(branslar.flatMap((b) => {
      const dz = dizinler[b.id];
      if (!dz?.dersler.length) return [];
      const madde = dz.dersler.reduce((t, d) => t + d.madde, 0);
      const o = dz.dersler.reduce((t, d) => t + Math.min(d.madde, ogrKod[d.kod] || 0), 0);
      return [{
        id: b.id,
        n: madde,
        ad: sadeAd(b.tam),
        alt: `${dz.dersler.length} konu · ${sayi(madde)} madde${o ? ` · ${sayi(o)} öğrenildi` : ''}`,
        pay: madde ? o / madde : 0,
        durum: o ? `%${yuzde(o, madde)}` : undefined,
        onSec: () => onemeGit({ brans: b.id }),
      }];
    }));
  }, [dizinler, ogrKod, branslar]);

  const toplam = useMemo(() => (dizinler ? branslar.reduce((t, b) => t + (dizinler[b.id]?.dersler.reduce((s, d) => s + d.madde, 0) || 0), 0) : null), [dizinler, branslar]);
  const devam = son
    ? {
        etiket: `Kaldığın yerden devam · ${bransTanim(son.brans).ad}`,
        ad: son.no ? `${son.no}. ${son.baslik}` : son.baslik,
        onClick: () => onemeGit({ brans: son.brans, ders: son.kod }),
      }
    : null;

  return (
    <>
      <Baslangic
        ikon={Star}
        baslik="En önemliler"
        aciklama="Her konunun sınavda en çok sorulan bilgileri, önem sırasıyla."
        ozet={toplam !== null ? <><b>{sayi(toplam)}</b> madde · <b>{sayi(ogr.size)}</b> öğrenildi</> : undefined}
        devam={devam}
        listeAd={`Kurul ${kurul} dersleri`}
        satirlar={satirlar}
        ust={<KurulSecici secili={kurul} yol={(k) => `/kamplar/kurul${k}/en-onemliler`} icerik={(k) => kurulIcerikVar('en_onemliler', k)} />}
        bos={<KurulBos kurul={kurul} ne="önem listesi" />}
        alt={<button type="button" className="bs-link" onClick={() => setSure(true)}><Clock aria-hidden />Sesli asistan süreleri</button>}
      />
      {sure && (
        <SpotsSureDiyalog
          takipModul="onem"
          baslik="Sesli sınav asistanı ders süreleri"
          gruplar={getAsistanSureGruplari()}
          onKapat={() => setSure(false)}
          onDersAc={(b, k) => { setSure(false); onemeGit({ brans: b, ders: k, asistan: '1' }); }}
        />
      )}
    </>
  );
};
