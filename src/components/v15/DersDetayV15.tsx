import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookA, Check, CircleHelp, ClipboardList, Download, Headphones, Layers, Lightbulb, Play, RotateCcw, MessageCircle, Stethoscope, Table2, ListOrdered, HelpCircle, WalletCards, Award, Megaphone } from 'lucide-react';
import { linkClick, navigateTo, parseLocation, pathFor } from '../../router';
import { useAppearance } from '../../utils/appearance';
import { cdDetayGetir, cdKayitliKonum, cdSesUrl, cdTercihVaryant, fmtMb, useCdDersSesSurumu, type CdDetay } from '../canliDers/canliDersStore';
import { ChevronRight } from 'lucide-react';
import { ListeEkleDugme } from '../canliDers/CanliDersListem';
import { deney } from './astra/deney';
import SurumSecV15 from './SurumSecV15';
import { cdBransKisa } from '../canliDers/canliDersKategori';
import { bittiMi, sesliKonuId, useTakip } from '../../services/calismaTakip';
import { useV15Baslik } from './baslik';
import { KlinikDizin } from './klinik/KlinikDizin';
import { bransYolu, dersBransi, dersKurulu, dersSurumleri, hocaYaz, merkezYolu, saatYaz, sureDk, useDersListesi } from './dersVeri';
import { Halka } from './Halka';
import { dersAraCozucu, dersCozucu, dersHocaCozucu } from '../canliDers/dersCozucu';
import DersIcerikV15 from './DersIcerikV15';
import DersIstatV15 from './DersIstatV15';
import DersPdfEkranV15 from './DersPdfEkranV15';
import { DI_BOLUMLER, dersIcerikGetir, hocaSoruSayisi, type DiBolum, type DiPaket } from './dersIcerik';
import IcerikKapaliV15 from './IcerikKapaliV15';
import HocaVurguV15 from './HocaVurguV15';
import { hocaVurguVar } from './hocaVurgu';
import { icerikGizli, useSiteAyar } from '../../services/siteAyar';
import { SifirlaDugme, useCdKonumSurum } from '../canliDers/CdIlerlemeTemizle';
import { SesliMetinAktarDugme } from '../canliDers/CanliDersAktarPencere';
import '../../styles/v15/dersler.css';

/**
 * v15 · Ders ayrıntısı (tasarım sistemi v15 › B03). Adres /dersler/ders/kurulN/<dersKey> (iç /ders/<key>).
 * Kaldığın yer kartı (halka, bölüm, sürdür / MP3 indir) → "Bu dersin içerikleri" (sesli ders, Öğren destesi, çıkmış
 * sorular) → Bölümler zaman çizelgesi (her bölüm sesli derste o paragrafı açar). PC'de bölümler sağ sütunda.
 * Yalnız gerçek veri: içeriği olmayan satır çizilmez. v15 dışında sesli derse yönlenir.
 */
const anahtarOku = () => {
  const { route, param } = parseLocation();
  return route === 'ders_detay' ? param || '' : '';
};

const GRUP_KEY = 'medsoru_dd15_grup_v2'; // v2: varsayılan kapalı (eski açık tercihleri sayılmaz)
const ICERIK_GRUP: { id: string; ad: string; idler: string[]; varsayilan: boolean }[] = [
  { id: 'calis', ad: 'Dinle ve çalış', idler: ['sesli', 'vurgu', 'deste', 'pdf'], varsayilan: false },
  { id: 'soru', ad: 'Soru çöz', idler: ['cikmis', 'cozucu', 'sorular', 'hoca', 'hocacozucu', 'hocaara', 'quiz'], varsayilan: false },
  { id: 'bilgi', ad: 'Bilgi kartları', idler: ['terimler', 'hastaliklar', 'bilgiler', 'listeler', 'tablolar', 'kartlar'], varsayilan: false },
];

export default function DersDetayV15() {
  const { v15 } = useAppearance();
  const [key, setKey] = useState(anahtarOku);
  useEffect(() => {
    const f = () => setKey(anahtarOku());
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);
  useEffect(() => {
    if (!v15 && key) navigateTo(pathFor('canli_ders', key));
  }, [v15, key]);

  const [bolumAd, setBolumAd] = useState(() => new URLSearchParams(window.location.search).get('b') || '');
  useEffect(() => {
    const f = () => setBolumAd(new URLSearchParams(window.location.search).get('b') || '');
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);
  const [paket, setPaket] = useState<DiPaket | null>(null);
  useEffect(() => {
    setPaket(null);
    let etkin = true;
    if (key) dersIcerikGetir(key).then(p => { if (etkin) setPaket(p); }).catch(() => undefined);
    return () => { etkin = false; };
  }, [key]);
  useSiteAyar();
  const liste0 = useDersListesi();
  const { dersler, hepsi } = liste0;
  const ozet = useMemo(() => (hepsi || dersler)?.find((d) => d.key === key) || null, [dersler, hepsi, key]);
  const [detay, setDetay] = useState<CdDetay | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    let canli = true;
    setDetay(null);
    setHata(null);
    cdDetayGetir(key).then(
      (d) => canli && setDetay(d),
      (e) => canli && setHata(e?.message || 'Ders açılamadı.'),
    );
    return () => {
      canli = false;
    };
  }, [key]);

  const [desteSlayt, setDesteSlayt] = useState<number | null>(null);
  const desteId = detay?.desteId || ozet?.desteId;
  useEffect(() => {
    if (!desteId) return;
    let canli = true;
    import('../../data/deckStore')
      .then((m) => m.loadDeckCatalog())
      .then((c) => canli && setDesteSlayt(c.find((d) => d.id === desteId)?.slideCount ?? null))
      .catch(() => undefined);
    return () => {
      canli = false;
    };
  }, [desteId]);

  const takip = useTakip();
  const bitti = key ? bittiMi(takip.k[`sesli:${sesliKonuId(key)}`]) : false;
  const konumSurum = useCdKonumSurum();
  const konum = useMemo(() => (key ? cdKayitliKonum(key) : null), [key, konumSurum]);

  const seciliSes = useCdDersSesSurumu(key || '');
  const varyant = useMemo(() => {
    const vs = detay?.varyantlar || ozet?.varyantlar || [];
    return vs.find((v) => v.id === seciliSes) || vs.find((v) => v.id === konum?.vid) || cdTercihVaryant(vs) || vs[0];
  }, [detay, ozet, konum, seciliSes]);
  const surumler = useMemo(() => (key ? dersSurumleri(key, liste0) : []), [key, liste0]);
  const aktifSurum = surumler.find((s) => s.key === key && (!s.vid || s.vid === varyant?.id)) || null;
  const sure = varyant?.sureSn || ozet?.varsayilan?.sureSn || 0;
  const t = konum?.t ?? null;
  const pct = bitti ? 100 : t != null && sure ? Math.min(99, Math.round((t / sure) * 100)) : 0;

  // Bölümler: başlangıç saniyesi = bölümün ilk paragrafının ses zamanlaması
  const bolumler = useMemo(() => {
    if (!detay) return [];
    const z = varyant?.zamanlama;
    return detay.bolumler
      .map((b) => {
        const p = b.paragraflar[0]?.i;
        const bas = p != null && z?.[p] && Number.isFinite(z[p][0]) ? z[p][0] : null;
        return { baslik: b.baslik || 'Bölüm', p, bas };
      })
      .filter((b) => b.p != null);
  }, [detay, varyant]);
  const simdiki = useMemo(() => {
    if (bitti) return bolumler.length;
    if (t == null) return -1;
    let k = -1;
    bolumler.forEach((b, i) => {
      if (b.bas != null && b.bas <= t) k = i;
    });
    return k;
  }, [bolumler, t, bitti]);

  // Bölüm listesi kaldığın bölüme kayar (yalnız listenin kendi içinde; sayfa kaymaz)
  const tlRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const ol = tlRef.current;
    const li = ol?.querySelector<HTMLElement>('li.is-now');
    if (ol && li) ol.scrollTop = Math.max(0, li.offsetTop - ol.clientHeight / 2 + li.offsetHeight / 2);
  }, [simdiki, bolumler.length]);

  const brans = ozet ? dersBransi(ozet) : detay?.brans || '';
  const kurul = ozet ? dersKurulu(ozet) : detay?.kurul || 1;
  const no = ozet?.no ?? detay?.no;
  const baslik = ozet?.baslik || detay?.baslik || 'Ders';
  const hoca = hocaYaz(ozet?.hoca || detay?.hoca);
  const bolumOzet = [bolumler.length ? `${bolumler.length} bölüm` : '', sureDk(sure)].filter(Boolean).join(' · ');
  useV15Baslik({
    baslik,
    alt: bolumAd ? (bolumAd === 'pdf' ? 'Ders PDF\'i' : bolumAd === 'vurgu' ? 'Hocanın vurguladıkları' : DI_BOLUMLER.find((b) => b.id === bolumAd)?.ad || '') : deney ? [brans && cdBransKisa(brans), bolumOzet].filter(Boolean).join(' · ') : [brans && cdBransKisa(brans), no != null ? `Ders ${no}` : '', hoca].filter(Boolean).join(' · '),
    geri: bolumAd ? `${pathFor('ders_detay', key)}` : deney ? `/dersler/canliders/kurul${kurul}` : brans ? bransYolu(kurul, brans) : merkezYolu(kurul),
  });

  const [grupAcik, setGrupAcik] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem(GRUP_KEY) || '{}'); } catch { return {}; } });
  const grupYaz = (id: string, ac: boolean) => setGrupAcik((g) => { if (g[id] === ac) return g; const n = { ...g, [id]: ac }; try { localStorage.setItem(GRUP_KEY, JSON.stringify(n)); } catch { /* yok */ } return n; });
  if (!key) return <p className="dd15-bos v15-card">Ders bulunamadı.</p>;
  if (icerikGizli('sesli', key)) return <IcerikKapaliV15 ne="Bu ders" geri={{ yol: '/dersler', etiket: 'Derslere dön' }} />;
  if (bolumAd === 'pdf') return <DersPdfEkranV15 dersKey={key} />;
  if (bolumAd === 'vurgu') return <HocaVurguV15 dersKey={key} desteId={detay?.desteId || ozet?.desteId} />;
  const altSayfa = DI_BOLUMLER.find((b) => b.id === bolumAd);
  if (altSayfa && icerikGizli('paket', key.replace(/-v\d+$/, ''))) return <IcerikKapaliV15 ne="Bu içerik bölümü" geri={{ yol: pathFor('ders_detay', key), etiket: 'Derse dön' }} />;
  if (altSayfa) return <DersIcerikV15 dersKey={key} bolum={altSayfa.id} />;
  const dinle = pathFor('canli_ders', key);
  const cikmis = detay?.cikmisKonum || [];
  const yillar = [...new Set(cikmis.map((c) => Number(c.yil)).filter((y) => y > 1990))].sort();
  const pdfVar = !!(detay?.pdf || ozet?.pdf);

  const icerik: { id: string; tone: string; icon: React.ElementType; t: string; s: string; url: string; k?: string }[] = [
    { id: 'sesli', tone: '', icon: Headphones, t: 'Sesli ders', s: [sureDk(sure), pdfVar ? 'PDF + akan metin' : 'akan metin'].filter(Boolean).join(' · '), url: dinle, k: sureDk(sure) || 'akan metin' },
  ];
  if (hocaVurguVar(key))
    icerik.push({ id: 'vurgu', tone: 'is-b', icon: Megaphone, t: 'Hocanın vurguladıkları', s: 'Hocanın "sınavda sorarım, önemli, bilin" dediği yerler · işaretleyebilirsin', url: `${pathFor('ders_detay', key)}?b=vurgu`, k: 'sorulur · önemli · bilin' });
  if (desteId)
    icerik.push({ id: 'deste', tone: 'is-c', icon: Layers, t: 'Öğren destesi', s: desteSlayt ? `${desteSlayt} slayt · adım adım, mini sorularla` : 'Adım adım, mini sorularla', url: `/dersler/interaktif/${encodeURIComponent(desteId)}`, k: desteSlayt ? `${desteSlayt} slayt` : 'adım adım' });
  if (cikmis.length)
    icerik.push({
      id: 'cikmis', tone: 'is-ok', icon: CircleHelp, t: 'Çıkmış sorular',
      s: `${cikmis.length} soru${yillar.length ? ` · ${yillar[0]}${yillar.length > 1 ? `–${yillar[yillar.length - 1]}` : ''}` : ''} · derste geçtiği yerde işaretli`,
      url: `${dinle}?p=${cikmis[0].p}`, k: `${cikmis.length} soru`,
    });

  const coz = dersCozucu(paket?.baslik, key) || dersCozucu(baslik, key);
  if (coz)
    icerik.push({ id: 'cozucu', tone: 'is-ok', icon: HelpCircle, t: 'Sesli soru çözücü', s: `${coz.soru ? coz.soru + ' soru · ' : ''}kaynak gösteren sesli çözüm · derse girmeden önce de, sonra da`, url: coz.url, k: coz.soru ? `${coz.soru} soru` : 'sesli çözüm' });
  const hocaCoz = dersHocaCozucu(paket?.baslik, key) || dersHocaCozucu(baslik, key);
  if (hocaCoz)
    icerik.push({ id: 'hocacozucu', tone: 'is-c', icon: Award, t: 'Sesli hoca çözücü', s: `${hocaCoz.soru} soru · hocanın üslubunda, sesli çözüm`, url: hocaCoz.url, k: `${hocaCoz.soru} soru` });
  const araCoz = dersAraCozucu(paket?.baslik, key) || dersAraCozucu(baslik, key);
  if (araCoz)
    icerik.push({ id: 'hocaara', tone: 'is-c', icon: Award, t: 'Hocanın sorabileceği sorular', s: `${araCoz.soru} soru · sesli derste slayt aralarında çözülenler, ders dışında da`, url: araCoz.url, k: `${araCoz.soru} soru` });
  if (paket) {
    const say: Record<DiBolum, [number, string, React.ElementType, string]> = {
      terimler: [paket.terimler.length + paket.kisaltmalar.length, 'terim ve kısaltma · tanımlarıyla', BookA, 'is-ok'],
      hastaliklar: [paket.hastaliklar.length, 'hastalık ve kavram · başlık başlık', Stethoscope, 'is-c'],
      bilgiler: [paket.onemli.length + paket.spotlar.length + paket.bilgiler.length, 'önemli nokta ve sınav spotu', Lightbulb, ''],
      listeler: [paket.listeler.length, 'sıralama ve liste · sıra türüyle', ListOrdered, 'is-ok'],
      quiz: [paket.quiz.length, 'mini soru · anında geri bildirim', HelpCircle, 'is-c'],
      tablolar: [paket.tablolar.length, 'tablo ve karşılaştırma', Table2, 'is-c'],
      sorular: [-1, 'müfredata sadık örnek soru · anında geri bildirim', ClipboardList, 'is-ok'],
      hoca: [hocaSoruSayisi(key), 'hoca üslubu soru · şık şık açıklama', Award, 'is-c'],
      kartlar: [paket.kartlar.length, 'hatırlatma kartı', WalletCards, ''],
    };
    for (const b of DI_BOLUMLER) {
      const [n, a, ic, tone] = say[b.id];
      if (n === 0) continue;
      icerik.push({ id: b.id, tone, icon: ic, t: b.ad, s: n > 0 ? `${n} ${a}` : a, url: `${pathFor('ders_detay', key)}?b=${b.id}`, k: n > 0 ? `${n} ${a.split(' · ')[0].split(' ve ')[0]}` : 'örnek soru' });
    }
    if (paket.spotlar.some((x) => x.adim)) icerik.push({ id: 'pdf', tone: 'is-c', icon: Download, t: 'Ders PDF\'i', s: 'slayt sırasıyla anlatım + her adımın özeti · slayt boyutunda', url: `${pathFor('ders_detay', key)}?b=pdf`, k: 'anlatım + özet' });
  }

  const sifirla = <div className="dd15-sifirla"><SifirlaDugme dersKey={key} baslik={baslik} konumVar={!!konum} sinif="v15-btn is-ghost" /></div>;
  const metinAktar = <SesliMetinAktarDugme dersKey={key} detay={detay || undefined}
    sinif={deney ? 'v15-btn is-ghost am-aktar' : 'v15-btn is-ghost dd15-dl'} etiket="Ders metnini dışa aktar" yalnizIkon={!deney} />;
  const durum = bitti ? 'Bu dersi bitirdin' : t != null ? `Kaldığın yer: ${saatYaz(t)}` : 'Henüz başlamadın';
  const durumAlt =
    bolumler.length && simdiki >= 0 && simdiki < bolumler.length
      ? `${bolumler[simdiki].baslik} · ${simdiki + 1}/${bolumler.length} bölüm`
      : bolumler.length
        ? `${bolumler.length} bölüm${sure ? ` · ${sureDk(sure)}` : ''}`
        : sureDk(sure);

  return (
    <div className={deney ? "dd15 am-detay" : "dd15"}>
      <h1 className="sr-only">{baslik}</h1>
      <div className="dd15-in">
        <div className="dd15-main">
          <section className="dd15-resume v15-card" aria-label="Kaldığın yer">
            <div className="dd15-resume-h">
              <Halka pct={pct} boyut={56} etiket={bitti ? 'Bitti' : `%${pct} dinlendi`} />
              <span className="dd15-resume-t">
                <b>{durum}</b>
                <span>{durumAlt}{deney && !bitti && t == null && varyant && ' · İlk dinleme hazır'}</span>
              </span>
            </div>
            {surumler.length > 1 && (
              <div className="dd15-surum-satir">
                <span>Sürüm</span>
                <SurumSecV15 surumler={surumler} aktif={aktifSurum} sinif="dd15-surum" />
              </div>
            )}
            <div className="dd15-resume-a">
              <a className="v15-btn dd15-cta" href={dinle} onClick={linkClick(() => navigateTo(dinle))}>
                {bitti ? <RotateCcw aria-hidden /> : <Play aria-hidden />}
                {bitti ? 'Yeniden dinle' : t != null ? 'Sesli dersi sürdür' : 'Sesli dersi başlat'}
              </a>
              {varyant && (
                <a className="v15-btn is-ghost dd15-dl" href={cdSesUrl(key, varyant.id, true)} download aria-label={`MP3 indir${varyant.bayt ? ` (${fmtMb(varyant.bayt)})` : ''}`} title={`MP3 indir${varyant.bayt ? ` · ${fmtMb(varyant.bayt)}` : ''}`}>
                  <Download aria-hidden />
                </a>
              )}
              {deney && <ListeEkleDugme dersKey={key} baslik={baslik} />}
              {!deney && metinAktar}
            </div>
            {!deney && sifirla}
          </section>

          <DersIstatV15 islemler={deney ? sifirla : undefined} dersKey={key} desteId={desteId} cozucuUrl={coz?.url} cikmisN={cikmis.length} miniN={paket?.quiz.length || 0}
            acik={grupAcik.istat ?? false} onToggle={(a) => grupYaz('istat', a)} />

          {/* H677: açılır kutulu gruplar yerine her zaman görünen klinik dizin; numaralar gruplar boyunca sürer */}
          <section className="dd15-icerik kl-dizinler-tek" aria-labelledby="dd15-ic-h">
            <h2 id="dd15-ic-h" className="sr-only">Bu dersin içerikleri</h2>
            {(() => {
              let no = 1;
              const gruplar = ICERIK_GRUP.map((g) => ({ g, L: g.idler.map((id) => icerik.find((x) => x.id === id)).filter(Boolean) as typeof icerik })).filter((x) => x.L.length);
              const harf = 'ABCDEFG';
              const yorumUrl = `/topluluk?yorum=ders:${key.replace(/-v\d+$/, '')}`;
              if (deney) return <>
                {ICERIK_GRUP.map(g => {
                  const satirlar = [...(gruplar.find(x => x.g.id === g.id)?.L ?? [])];
                  if (g.id === 'soru') satirlar.push({ id:'yorum', t:'Yorumlar', s:'Bu ders hakkında arkadaşlarınla yazış', url:yorumUrl, icon:MessageCircle, tone:'is-c' });
                  if (!satirlar.length) return null;
                  const ad = g.id === 'soru' ? 'Soru çöz ve topluluk' : g.ad;
                  return <section className="am-mod" key={g.id} aria-label={ad}>
                    <h2>{ad}<small>{satirlar.length} {g.id === 'calis' ? 'mod' : 'alan'}</small></h2>
                    {satirlar.map(({id,t,s,k,url,icon:Ikon,tone}) => <a key={id} href={url} onClick={linkClick(() => navigateTo(url))}>
                      <span className={tone}><Ikon size={20} aria-hidden /></span>
                      <div><b>{t}</b><p>{k && s.startsWith(k + ' · ') ? s.slice(k.length + 3) : s}</p></div>
                      {k && <small>{k}</small>}<ChevronRight size={18} aria-hidden />
                    </a>)}
                  </section>;
                })}
                {metinAktar}
              </>;
              return (
                <>
                  {gruplar.map(({ g, L }, gi) => {
                    const bas = no;
                    no += L.length;
                    return <KlinikDizin key={g.id} harf={harf[gi]} baslik={g.ad} baslangic={bas} ogeler={L.map((x) => ({ id: x.id, ad: x.t, ne: x.k && x.s?.startsWith(`${x.k} · `) ? x.s.slice(x.k.length + 3) : x.s, url: x.url, ikon: x.icon, meta: x.k }))} />;
                  })}
                  <KlinikDizin harf={harf[gruplar.length]} baslik="Topluluk" baslangic={no} ogeler={[{ id: 'yorum', ad: 'Yorumlar', ne: 'Bu ders hakkında arkadaşlarınla yazış', url: yorumUrl, ikon: MessageCircle }]} />
                </>
              );
            })()}
          </section>
        </div>

        <section className="dd15-side" aria-labelledby="dd15-b-h">
          <h2 id="dd15-b-h" className="v15-h2 dd15-h">{deney && <ListOrdered size={20} aria-hidden />}Bölümler{deney && bolumOzet && <small>{bolumOzet}</small>}</h2>
          {detay ? (
            bolumler.length ? (
              <ol ref={tlRef} className="dd15-tl v15-card" role="list">
                {bolumler.map((b, i) => {
                  const st = i < simdiki ? 'is-ok' : i === (deney && simdiki < 0 ? 0 : simdiki) ? 'is-now' : '';
                  const url = `${dinle}?p=${b.p}`;
                  return (
                    <li key={i} className={st}>
                      <a href={url} onClick={linkClick(() => navigateTo(url))} aria-current={st === 'is-now' ? 'step' : undefined}>
                        <span className="dd15-tl-n" aria-hidden>{i < simdiki ? <Check /> : i + 1}</span>
                        <span className="dd15-tl-t">
                          <b>{b.baslik}</b>
                          {b.bas != null && <span>{saatYaz(b.bas)}</span>}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="dd15-bos v15-card">Bu derste bölüm başlığı yok.</p>
            )
          ) : hata ? (
            <p className="dd15-bos v15-card">{hata}</p>
          ) : (
            <span className="v15-skel dd15-skel" aria-hidden />
          )}
        </section>
      </div>
    </div>
  );
}
