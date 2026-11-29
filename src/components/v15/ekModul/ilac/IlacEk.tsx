import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, FileDown, Headphones, Network, Pause, Printer, Search, Stethoscope, Target } from 'lucide-react';
import { useV15Baslik } from '../../baslik';
import { EkMd, useSira } from '../ekOrtak';
import { Bag, CikmisSoru, Liste, Madde, Onem, type Ctx } from './IlacAtlasi';
import {
  ALANLAR, alanDeger, analizYukle, disMi, durumOku, iliskiYukle, katla, klinikYukle, reseptorYukle, temiz,
  type Alan, type AnalizSoru, type Ilac, type IlacIliski, type IlacRef, type KlinikSoru, type KlinikVeri,
} from './ilacVeri';

/**
 * İlaç atlası · ek bölümler (tembel yüklenir): çıkmış analisti (analiz), klinik vaka soruları (klinik), reseptör ve mekanizma (reseptor),
 * özelleştirilebilir PDF dışa aktarım (disa). Veri: analiz.json (ilac_analiz.py), klinik.json + reseptorler.json (ilac_atlasi.py).
 */
export default function IlacEk({ c, b, konu }: { c: Ctx; b: string; konu: string | null }) {
  if (b === 'analiz') return <Analiz c={c} />;
  if (b === 'klinik') return <Klinik key={konu || '-'} c={c} konu={konu} />;
  if (b === 'reseptor') return <Reseptorler key={konu || '-'} c={c} konu={konu} />;
  return <Disa c={c} />;
}

function useVeri<T>(f: () => Promise<T>): T | null | undefined {
  const [v, setV] = useState<T | null | undefined>(undefined);
  useEffect(() => { let canli = true; f().then((x) => canli && setV(x), () => canli && setV(null)); return () => { canli = false; }; }, [f]);
  return v;
}
const Bekle: React.FC<{ v: unknown }> = ({ v }) => (v === null ? <p className="ekm-bos v15-card">Veri yüklenemedi.</p> : <span className="v15-skel ekm-skel" aria-hidden />);

/** Tek klip "dinle" düğmesi (EMA); ses henüz üretilmediyse sessizce gizlenir */
const Dinle: React.FC<{ c: Ctx; klip: string; ad: string; etiket?: string }> = ({ c, klip, ad, etiket = 'Dinle' }) => {
  const s = useSira(c.m, [klip], undefined, () => ad);
  if (!s.sesVar) return null;
  return (
    <button type="button" className="ia-dinle" onClick={s.dugme} aria-label={`${ad}: ${s.caliyor ? 'duraklat' : 'dinle'}`}>
      {s.caliyor ? <Pause aria-hidden /> : <Headphones aria-hidden />} {s.caliyor ? 'Duraklat' : etiket}
      {s.klipAn.d > 0 && <small>{Math.floor(s.klipAn.t)}/{Math.floor(s.klipAn.d)} sn</small>}
    </button>
  );
};
const Cubuklar: React.FC<{ d: Record<string, number>; ad?: (k: string) => string; n?: number; renk?: string }> = ({ d, ad, n = 12, renk }) => {
  const l = Object.entries(d).slice(0, n);
  const en = Math.max(1, ...l.map(([, v]) => v));
  return (
    <ul className="ia-bar" role="list">{l.map(([k, v]) => (
      <li key={k}><span className="ia-bar-ad">{ad ? ad(k) : k}</span><span className="ia-cubuk" aria-hidden><i style={{ width: `${(v / en) * 100}%`, background: renk }} /></span><b>{v}</b></li>))}</ul>
  );
};
const dersAd = (c: Ctx, k: string) => c.v.dersler.find((d) => d.key === k)?.ad || k;

/* ——— çıkmış analisti ——— */
const Analiz: React.FC<{ c: Ctx }> = ({ c }) => {
  useV15Baslik({ baslik: 'Çıkmış analisti', alt: 'Kurul 2 farmakoloji çıkmışlarının dökümü', geri: c.yol() });
  const a = useVeri(analizYukle);
  const il = useVeri(iliskiYukle);
  const [ders, setDers] = useState('');
  const [tip, setTip] = useState('');
  const [sorulan, setSorulan] = useState('');
  const [q, setQ] = useState('');
  const [yalnizFarma, setYalnizFarma] = useState(true);
  const [ilacSira, setIlacSira] = useState<'n' | 'dogru' | 'cel' | 'klinik'>('n');
  const [acik, setAcik] = useState<string | null>(null);
  if (!a) return <div className="ekm ia"><Bekle v={a} /></div>;
  const o = a.ozet;
  const t = katla(q.trim());
  const liste = a.sorular.filter((s) => (!yalnizFarma || s.farma) && (!ders || s.d === ders) && (!tip || s.tip.includes(tip)) && (!sorulan || s.sorulan.includes(sorulan))
    && (!t || katla(s.k).includes(t) || s.il.some((x) => katla(c.ilac.get(x)?.ad || '').includes(t))));
  const ilaclar = Object.entries(a.ilac).filter(([id]) => c.ilac.has(id)).sort((x, y) => y[1][ilacSira] - x[1][ilacSira] || y[1].n - x[1].n).slice(0, 40);
  const pay = (n: number) => `%${Math.round((n / Math.max(1, o.toplam)) * 100)}`;
  const enSorulan = Object.entries(o.sorulan).slice(0, 3).map(([k]) => k);
  return (
    <div className="ekm ia">
      <ul className="ia-kpi" role="list">
        <li className="v15-card"><b>{o.toplam}</b><span>çözümlenen soru</span></li>
        <li className="v15-card"><b>{o.farma}</b><span>farmakoloji dersinden</span></li>
        <li className="v15-card"><b>{Object.keys(a.ilac).length}</b><span>ilaç soruda geçiyor</span></li>
        <li className="v15-card"><b>{o.klinik}</b><span>klinik vaka sorusu</span></li>
      </ul>
      <section className="ia-bolum v15-card is-t-sinav ia-icgoru">
        <h2><Target aria-hidden /> Analizin söylediği</h2>
        <ul className="ia-liste">
          <li>Soruların <b>{pay(o.tip['doğrudan bilgi'] || 0)}</b>'i doğrudan bilgi, <b>{pay(o.tip['öncüllü (I–IV)'] || 0)}</b>'i öncüllü (I–IV). Öncüllü soruda her önermenin doğruluğunu ayrı bilmek gerekir: ilaç kartlarındaki <b>ayırt edici</b> maddeleri tek tek çalış.</li>
          <li>En çok sorulan açılar: <b>{enSorulan.join(', ')}</b>. Kartta bu bölümleri öncele.</li>
          <li>Olumsuz kök ("değildir / yanlıştır") oranı <b>{pay(o.tip['olumsuz kök'] || 0)}</b>: yanlış bilgiyi tanımak için <b>karıştırılan ilaçlar</b> ve <b>karşılaştırma</b> ekranını kullan.</li>
          <li>Klinik vaka farmakoloji çıkmışlarında nadir ({o.klinik} soru); vaka kalıbına hazırlık için <Bag to={c.yol('klinik')}>Klinik sorular</Bag> bölümünü çöz.</li>
        </ul>
      </section>
      <div className="ia-izgara">
        <section className="ia-bolum v15-card"><h2>Soru tipi</h2><Cubuklar d={o.tip} renk="var(--t-sinav)" /></section>
        <section className="ia-bolum v15-card"><h2>Ne soruldu?</h2><Cubuklar d={o.sorulan} renk="var(--t-mek)" /></section>
        <section className="ia-bolum v15-card"><h2>Derslere göre</h2><Cubuklar d={o.ders} ad={(k) => dersAd(c, k)} n={20} renk="var(--t-kli)" /></section>
        <section className="ia-bolum v15-card"><h2>Yıllara göre</h2><Cubuklar d={Object.fromEntries(Object.entries(o.yil).sort((x, y) => y[0].localeCompare(x[0])))} n={14} renk="var(--t-cik)" /></section>
      </div>
      <section className="ia-bolum v15-card"><h2>En çok soru çıkan ilaç aileleri</h2>
        <Cubuklar d={o.aile} ad={(k) => c.aile.get(k)?.ad || k} n={15} renk="var(--t-kin)" /></section>

      <section className="ia-bolum v15-card">
        <h2>İlaç bazında döküm</h2>
        <div className="ia-sekme" role="tablist">{([['n', 'Toplam'], ['dogru', 'Doğru cevap olarak'], ['cel', 'Çeldirici olarak'], ['klinik', 'Klinik vakada']] as const).map(([k, ad]) => (
          <button key={k} type="button" role="tab" aria-selected={ilacSira === k} className={ilacSira === k ? 'is-acik' : ''} onClick={() => setIlacSira(k)}>{ad}</button>))}</div>
        <div className="ia-tablo-kap" role="region" aria-label="İlaç bazında çıkmış dökümü" tabIndex={0}>
          <table className="ia-tablo ia-tablo-sik">
            <thead><tr><th scope="col">İlaç</th><th scope="col">Soru</th><th scope="col">Doğru cevap</th><th scope="col">Çeldirici</th><th scope="col">Kökte</th><th scope="col">Hangi açıdan</th></tr></thead>
            <tbody>{ilaclar.map(([id, e]) => (
              <tr key={id}><th scope="row"><Bag to={c.yol('ilac', id)}>{c.ilac.get(id)!.ad}</Bag></th><td>{e.n}</td><td>{e.dogru}</td><td>{e.cel}</td><td>{e.kok}</td>
                <td>{Object.entries(e.sorulan).slice(0, 3).map(([k, v]) => `${k} (${v})`).join(' · ')}</td></tr>))}</tbody>
          </table>
        </div>
      </section>

      <section className="ia-arama v15-card">
        <h2 className="ia-h2-kucuk">Tüm sorular ({liste.length})</h2>
        <label className="ia-ara"><Search aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kökte ya da ilaçta ara" aria-label="Çıkmışlarda ara" /></label>
        <div className="ia-suzgec">
          <select value={ders} onChange={(e) => setDers(e.target.value)} aria-label="Ders"><option value="">Tüm dersler</option>{Object.keys(o.ders).map((k) => <option key={k} value={k}>{dersAd(c, k)}</option>)}</select>
          <select value={tip} onChange={(e) => setTip(e.target.value)} aria-label="Soru tipi"><option value="">Her tip</option>{Object.keys(o.tip).map((k) => <option key={k}>{k}</option>)}</select>
          <select value={sorulan} onChange={(e) => setSorulan(e.target.value)} aria-label="Ne soruldu"><option value="">Her açı</option>{Object.keys(o.sorulan).map((k) => <option key={k}>{k}</option>)}</select>
          <label className="ia-kutu"><input type="checkbox" checked={yalnizFarma} onChange={(e) => setYalnizFarma(e.target.checked)} /> Yalnız farmakoloji dersleri</label>
        </div>
      </section>
      <ul className="ia-soruliste" role="list">{liste.slice(0, 200).map((s) => (
        <AnalizSatir key={s.id} c={c} s={s} il={il || null} acik={acik === s.id} ac={() => setAcik(acik === s.id ? null : s.id)} />))}</ul>
      {liste.length > 200 && <p className="ekm-not">İlk 200 soru gösteriliyor; süzgeçle daralt.</p>}
    </div>
  );
};
const AnalizSatir: React.FC<{ c: Ctx; s: AnalizSoru; il: IlacIliski | null; acik: boolean; ac: () => void }> = ({ c, s, il, acik, ac }) => {
  const tam = il?.soru[s.id];
  return (
    <li className="ia-asatir v15-card">
      <button type="button" className="ia-asatir-bas" onClick={ac} aria-expanded={acik}>
        <span className="ia-asatir-ust"><small className="ia-ders">{dersAd(c, s.d)} · {s.s || 'Yılı belirsiz'}</small>
          <span className="ia-etiketler">{s.tip.map((x) => <span key={x} className="ia-etiket is-tip">{x}</span>)}{s.sorulan.map((x) => <span key={x} className="ia-etiket is-sor">{x}</span>)}</span></span>
        <span className="ia-asatir-kok">{s.k.split('\n')[0]}</span>
        <ChevronDown aria-hidden className="ia-asatir-ok" />
      </button>
      {(s.dogru_il.length > 0 || s.cel.length > 0 || s.kok_il.length > 0) && (
        <p className="ia-cipler ia-asatir-ilac">
          {s.dogru_il.map((x) => c.ilac.get(x) && <Bag key={x} to={c.yol('ilac', x)} className="ia-cip is-dogru">✓ {c.ilac.get(x)!.ad}</Bag>)}
          {s.kok_il.filter((x) => !s.dogru_il.includes(x)).map((x) => c.ilac.get(x) && <Bag key={x} to={c.yol('ilac', x)} className="ia-cip">{c.ilac.get(x)!.ad}</Bag>)}
          {s.cel.map((x) => c.ilac.get(x) && <Bag key={x} to={c.yol('ilac', x)} className="ia-cip is-cel">{c.ilac.get(x)!.ad}</Bag>)}
        </p>
      )}
      {acik && (tam ? <CikmisSoru c={c} q={tam} ders={dersAd(c, s.d)} /> : <p className="ia-soru-kok ia-pad">{s.k}{s.cevap && <><br /><b>Cevap: {s.cevap}</b></>}</p>)}
    </li>
  );
};

/* ——— klinik vaka soruları ——— */
const Klinik: React.FC<{ c: Ctx; konu: string | null }> = ({ c, konu }) => {
  const k = useVeri(klinikYukle);
  const ilac = konu ? c.ilac.get(konu) : undefined;
  const ders = konu && !ilac ? konu : null;
  useV15Baslik({ baslik: ilac ? `${ilac.ad} · klinik` : ders ? `${dersAd(c, ders)} · klinik` : 'Klinik sorular', alt: 'Vaka şeması, sesli giriş, çözümlü soru',
    geri: ilac ? c.yol('ilac', ilac.id) : konu ? c.yol('klinik') : c.yol() });
  if (!k) return <div className="ekm ia"><Bekle v={k} /></div>;
  if (ilac) return <KlinikIlacSayfa c={c} k={k} i={ilac} />;
  if (ders) {
    const g = k.giris[ders];
    const l = c.v.ilaclar.filter((i) => i.dersler.includes(ders) && k.ilac[i.id]?.sorular.length).sort((x, y) => y.onem - x.onem);
    return (
      <div className="ekm ia">
        {g && <section className="ia-bolum v15-card is-t-kli ia-kli-giris"><h2><Stethoscope aria-hidden /> {g.baslik}</h2><Dinle c={c} klip={g.klip} ad={g.baslik} etiket="Klinik girişi dinle" /><EkMd md={g.ekran} /></section>}
        <h2 className="ekm-h2">İlaçlar ({l.length})<span>Önce ilacın klinik girişini dinle, sonra vakaları çöz</span></h2>
        <ul className="ia-satirlar v15-card" role="list">{l.map((i) => (
          <li key={i.id}><Bag to={c.yol('klinik', i.id)} className="ia-satir"><span className="ia-satir-ad"><b>{i.ad}</b><small>{c.aile.get(i.aile)?.ad}</small></span>
            <span className="ia-satir-ayirt">{temiz(k.ilac[i.id].sema.bilinmeli[0] || '')}</span>
            <span className="ia-satir-rozet"><span className="ia-etiket is-kli">{k.ilac[i.id].sorular.length} vaka</span><Onem n={i.onem} /></span></Bag></li>))}</ul>
      </div>
    );
  }
  const say = (d: string) => c.v.ilaclar.filter((i) => i.dersler.includes(d)).reduce((t, i) => t + (k.ilac[i.id]?.sorular.length || 0), 0);
  const top = Object.values(k.ilac).reduce((t, x) => t + x.sorular.length, 0);
  return (
    <div className="ekm ia">
      <p className="ekm-giris v15-card"><Stethoscope aria-hidden /><span>Klinik soruda öykü değişir, <b>şema aynı kalır</b>: öykü → bulgu → soru odağı (tedavi seçimi, mekanizma, yan etki, antidot, kontrendikasyon).
        Her ilaç için vakada <b>verilen</b> ipuçlarını, <b>sorulan</b> bilgiyi ve <b>bilinmesi gerekenleri</b> çıkardık; toplam <b>{top}</b> çözümlü vaka.</span></p>
      <ul className="ia-satirlar v15-card" role="list">{c.v.dersler.filter((d) => say(d.key)).map((d) => (
        <li key={d.key}><Bag to={c.yol('klinik', d.key)} className="ia-satir"><span className="ia-satir-ad"><b>{d.ad}</b></span>
          <span className="ia-satir-ayirt">{k.giris[d.key]?.baslik || ''}</span><span className="ia-satir-rozet"><span className="ia-etiket is-kli">{say(d.key)} vaka</span></span></Bag></li>))}</ul>
      {!top && <p className="ekm-bos v15-card">Klinik vakalar hazırlanıyor.</p>}
    </div>
  );
};
const KlinikIlacSayfa: React.FC<{ c: Ctx; k: KlinikVeri; i: Ilac }> = ({ c, k, i }) => {
  const x = k.ilac[i.id];
  if (!x) return <div className="ekm ia"><p className="ekm-bos v15-card">Bu ilaç için klinik vaka yazılmadı (notta vaka kurulacak kadar bilgi yok).</p></div>;
  return (
    <div className="ekm ia">
      <section className="ia-bolum v15-card is-t-kli ia-kli-giris">
        <h2><Stethoscope aria-hidden /> {i.ad}: klinik taraf</h2>
        <Dinle c={c} klip={x.klip} ad={`${i.ad} klinik giriş`} etiket="Önce klinik girişi dinle" />
        <p>{x.giris_ses.join(' ')}</p>
      </section>
      <div className="ia-izgara ia-sema">
        <section className="ia-bolum v15-card"><h3>Vakada verilen ipuçları</h3><Liste d={x.sema.verilen} c={c} haric={i.id} /></section>
        <section className="ia-bolum v15-card"><h3>Vakada sorulan</h3><Liste d={x.sema.sorulan} c={c} haric={i.id} /></section>
        <section className="ia-bolum v15-card is-t-sinav ia-sema-bil"><h3><Target aria-hidden /> Bilinmesi gerekenler</h3><Liste d={x.sema.bilinmeli} c={c} haric={i.id} /></section>
      </div>
      {x.sorular.map((q, n) => <KlinikSoruKart key={q.id} c={c} q={q} n={n + 1} haric={i.id} />)}
      <Bag to={c.yol('ilac', i.id)} className="ia-git v15-card">{i.ad} kartına dön <ArrowRight aria-hidden /></Bag>
    </div>
  );
};
const KlinikSoruKart: React.FC<{ c: Ctx; q: KlinikSoru; n: number; haric: string }> = ({ c, q, n, haric }) => {
  const [sec, setSec] = useState<string | null>(null);
  const acik = sec !== null;
  return (
    <section className="ia-bolum ia-soru v15-card is-t-kli">
      <small className="ia-ders">Vaka {n}</small>
      <p className="ia-vaka">{q.vaka}</p>
      <p className="ia-soru-kok">{q.kok}</p>
      <ul className="ia-soru-sik" role="list">{Object.entries(q.secenekler).map(([h, t]) => (
        <li key={h}><button type="button" disabled={acik} onClick={() => setSec(h)} className={acik ? (h === q.dogru ? 'is-dogru' : h === sec ? 'is-yanlis' : '') : ''}><b>{h}</b> <span>{t}</span></button>
          {acik && q.siklar[h] && <p className="ia-soru-ack"><Madde s={q.siklar[h]} c={c} haric={haric} /></p>}</li>))}</ul>
      {!acik ? <button type="button" className="ia-mini" onClick={() => setSec('')}>Cevabı göster</button> : (
        <div className="ia-soru-son"><p>Doğru cevap <b>{q.dogru}</b>{sec && (sec === q.dogru ? ': doğru bildin.' : `: sen ${sec} dedin.`)} <Madde s={q.cozum} c={c} haric={haric} /></p>
          <Dinle c={c} klip={q.klip} ad={`Vaka ${n} çözümü`} etiket="Sesli çözüm" /></div>
      )}
    </section>
  );
};

/* ——— reseptör ve mekanizma ——— */
const RefCipler: React.FC<{ c: Ctx; l: IlacRef[] }> = ({ c, l }) => (
  <p className="ia-cipler">{l.map((x, n) => (x.id ? <Bag key={n} to={c.yol('ilac', x.id)} className="ia-cip">{x.ad}{x.rol && <small>{x.rol}</small>}</Bag> : <span key={n} className="ia-cip is-pasif">{x.ad}</span>))}</p>
);
const Reseptorler: React.FC<{ c: Ctx; konu: string | null }> = ({ c, konu }) => {
  const r = useVeri(reseptorYukle);
  const [kat, setKat] = useState('');
  const [q, setQ] = useState('');
  const sec = r && konu ? (r.reseptorler.find((x) => x.id === konu) || null) : null;
  const mek = r && konu?.startsWith('m:') ? r.mekanizmalar.find((x) => `m:${x.id}` === konu) || null : null;
  useV15Baslik({ baslik: sec?.ad || mek?.baslik || 'Reseptör ve mekanizma', alt: 'Hedefe göre kategorili farmakoloji', geri: konu ? c.yol('reseptor') : c.yol() });
  if (!r) return <div className="ekm ia"><Bekle v={r} /></div>;
  if (sec) {
    const k = r.kategoriler.find((x) => x.id === sec.kategori);
    return (
      <div className="ekm ia">
        <header className="ia-ilac-bas v15-card is-t-mek ia-res-bas">
          <div className="ia-yol"><Bag to={c.yol('reseptor')}>Reseptörler</Bag><span>· {k?.ad}{sec.alt ? ` · ${k?.alt?.find((a) => a.id === sec.alt)?.ad || sec.alt}` : ''}</span></div>
          <h1>{sec.ad}</h1>
          {sec.ikinci_haberci && <p className="ia-tekcumle">{sec.ikinci_haberci}</p>}
          <Dinle c={c} klip={sec.klip} ad={sec.ad} etiket="EMA ile dinle" />
        </header>
        {sec.sinav.length > 0 && <section className="ia-bolum v15-card ia-ayirt"><h2><Target aria-hidden /> Sınavda</h2><Liste d={sec.sinav} c={c} />{sec.karsilastir && <p className="ia-ezber">{temiz(sec.karsilastir)}</p>}</section>}
        <div className="ia-izgara">
          {sec.yer.length > 0 && <section className="ia-bolum v15-card"><h3>Bulunduğu yer</h3><Liste d={sec.yer} c={c} /></section>}
          {sec.endojen.length > 0 && <section className="ia-bolum v15-card"><h3>Endojen ligand</h3><p>{sec.endojen.join(', ')}</p></section>}
          {sec.uyarilinca.length > 0 && <section className="ia-bolum v15-card is-yesil"><h3>Uyarılınca</h3><Liste d={sec.uyarilinca} c={c} /></section>}
          {sec.bloke_edilince.length > 0 && <section className="ia-bolum v15-card is-kirmizi"><h3>Bloke edilince</h3><Liste d={sec.bloke_edilince} c={c} /></section>}
        </div>
        <div className="ia-izgara">
          {sec.agonistler.length > 0 && <section className="ia-bolum v15-card"><h3>Agonistler</h3><RefCipler c={c} l={sec.agonistler} /></section>}
          {sec.antagonistler.length > 0 && <section className="ia-bolum v15-card"><h3>{sec.kategori === 'enzim' || sec.kategori === 'tasiyici' ? 'İnhibitörler' : 'Antagonistler / blokörler'}</h3><RefCipler c={c} l={sec.antagonistler} /></section>}
          {sec.diger_ilaclar.length > 0 && <section className="ia-bolum v15-card"><h3>Diğer ilaçlar</h3><RefCipler c={c} l={sec.diger_ilaclar} /></section>}
        </div>
        {sec.ekran && <section className="ia-bolum v15-card"><h3>Özet not</h3><EkMd md={sec.ekran} /></section>}
      </div>
    );
  }
  if (mek) {
    return (
      <div className="ekm ia">
        <header className="ia-ilac-bas v15-card is-t-mek ia-res-bas"><div className="ia-yol"><Bag to={c.yol('reseptor')}>Reseptörler</Bag><span>· Mekanizma</span></div>
          <h1>{mek.baslik}</h1><Dinle c={c} klip={mek.klip} ad={mek.baslik} etiket="EMA ile dinle" /></header>
        <ol className="ia-adim v15-card">{mek.adimlar.map((x, n) => <li key={n}><Madde s={x} c={c} /></li>)}</ol>
        {mek.sinav.length > 0 && <section className="ia-bolum v15-card ia-ayirt"><h2><Target aria-hidden /> Sınavda</h2><Liste d={mek.sinav} c={c} /></section>}
        {mek.ilaclar.length > 0 && <section className="ia-bolum v15-card"><h3>İlgili ilaçlar</h3><RefCipler c={c} l={mek.ilaclar} /></section>}
        {mek.ekran && <section className="ia-bolum v15-card"><EkMd md={mek.ekran} /></section>}
      </div>
    );
  }
  const t = katla(q.trim());
  const l = r.reseptorler.filter((x) => (!kat || x.kategori === kat) && (!t || katla([x.ad, ...x.agonistler.map((y) => y.ad), ...x.antagonistler.map((y) => y.ad), ...x.diger_ilaclar.map((y) => y.ad)].join(' ')).includes(t)));
  return (
    <div className="ekm ia">
      <section className="ia-arama v15-card">
        <label className="ia-ara"><Search aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Reseptör ya da ilaç ara (ör. M3, beta-1, nalokson)" aria-label="Reseptör ara" /></label>
        <div className="ia-sekme ia-sekme-kay" role="tablist">
          <button type="button" role="tab" aria-selected={!kat} className={!kat ? 'is-acik' : ''} onClick={() => setKat('')}>Hepsi</button>
          {r.kategoriler.map((k) => <button key={k.id} type="button" role="tab" aria-selected={kat === k.id} className={kat === k.id ? 'is-acik' : ''} onClick={() => setKat(k.id)}>{k.ad}</button>)}
        </div>
      </section>
      {r.kategoriler.filter((k) => !kat || k.id === kat).map((k) => {
        const kl = l.filter((x) => x.kategori === k.id);
        if (!kl.length) return null;
        return (
          <section key={k.id} className="ia-ust">
            <h2 className="ekm-h2">{k.ad}<span>{k.ozet}</span></h2>
            <ul className="ia-res-izgara" role="list">{kl.map((x) => (
              <li key={x.id}><Bag to={c.yol('reseptor', x.id)} className="ia-res-kart v15-card">
                <b>{x.ad}</b>{x.alt && <small className="ia-etiket is-tip">{k.alt?.find((a) => a.id === x.alt)?.ad || x.alt}</small>}
                <span>{x.ikinci_haberci}</span>
                <span className="ia-res-say">{x.agonistler.length} agonist · {x.antagonistler.length} antagonist</span></Bag></li>))}</ul>
          </section>
        );
      })}
      {r.mekanizmalar.length > 0 && !t && (
        <section className="ia-ust"><h2 className="ekm-h2">Etki mekanizmaları<span>Adım adım; sınav noktalarıyla</span></h2>
          <ul className="ia-satirlar v15-card" role="list">{r.mekanizmalar.map((m) => (
            <li key={m.id}><Bag to={c.yol('reseptor', `m:${m.id}`)} className="ia-satir"><span className="ia-satir-ad"><b>{m.baslik}</b></span>
              <span className="ia-satir-ayirt">{m.ilaclar.slice(0, 6).map((x) => x.ad).join(', ')}</span><span className="ia-satir-rozet"><Network aria-hidden /> {m.adimlar.length} adım</span></Bag></li>))}</ul></section>
      )}
      {!r.reseptorler.length && <p className="ekm-bos v15-card">Reseptör bölümü hazırlanıyor.</p>}
    </div>
  );
};

/* ——— özelleştirilebilir PDF dışa aktarım ——— */
type Kapsam = 'hepsi' | 'onemli' | 'cikmis' | 'fav' | 'tekrar' | 'ders' | 'aile';
type Duzen = 'kart' | 'tablo' | 'liste';
interface DisaAyar {
  kapsam: Kapsam; ders: string; aile: string; sira: 'aile' | 'ad' | 'onem'; duzen: Duzen; alanlar: Alan[];
  baslik: string; kapak: boolean; icindekiler: boolean; dis: boolean; cikmis: boolean; klinik: 'yok' | 'alti' | 'sonda'; tablolar: boolean;
  reseptor: boolean; yon: 'dikey' | 'yatay'; boy: 'kucuk' | 'orta' | 'buyuk'; sutun: 1 | 2; sayfaBasi: boolean; renk: boolean;
}
const AYAR_KEY = 'medsoru_ilac_disa_v1';
const VARSAYILAN: DisaAyar = {
  kapsam: 'onemli', ders: '', aile: '', sira: 'aile', duzen: 'kart', alanlar: ['sinav_puf', 'ayirt_edici', 'mekanizma', 'endikasyonlar', 'kontrendikasyonlar', 'yan_etkiler', 'antagonistler'],
  baslik: 'Farmakoloji İlaç Atlası', kapak: true, icindekiler: true, dis: true, cikmis: false, klinik: 'yok', tablolar: false, reseptor: false,
  yon: 'dikey', boy: 'orta', sutun: 1, sayfaBasi: false, renk: true,
};
const ayarOku = (): DisaAyar => { try { return { ...VARSAYILAN, ...JSON.parse(localStorage.getItem(AYAR_KEY) || '{}') }; } catch { return VARSAYILAN; } };
const HAZIR: { ad: string; a: Partial<DisaAyar> }[] = [
  { ad: 'Sınav öncesi özet', a: { kapsam: 'onemli', duzen: 'liste', alanlar: ['sinav_puf', 'ayirt_edici'], boy: 'kucuk', sutun: 2, cikmis: false, klinik: 'yok' } },
  { ad: 'Tam ilaç kartları', a: { kapsam: 'hepsi', duzen: 'kart', alanlar: ALANLAR.map((x) => x.k), sutun: 1, cikmis: true, klinik: 'yok' } },
  { ad: 'Karşılaştırma tablosu', a: { duzen: 'tablo', alanlar: ['ayirt_edici', 'mekanizma', 'endikasyonlar', 'yan_etkiler'], yon: 'yatay', boy: 'kucuk' } },
  { ad: 'Klinik soru kitapçığı', a: { duzen: 'liste', alanlar: ['tek_cumle'], klinik: 'sonda', kapsam: 'onemli' } },
];
const Disa: React.FC<{ c: Ctx }> = ({ c }) => {
  useV15Baslik({ baslik: 'PDF oluştur', alt: 'Her aşaması seçilebilir dışa aktarım', geri: c.yol() });
  const [a, setA] = useState<DisaAyar>(ayarOku);
  const k = useVeri(klinikYukle);
  const r = useVeri(reseptorYukle);
  const yaz = (y: Partial<DisaAyar>) => setA((x) => { const z = { ...x, ...y }; try { localStorage.setItem(AYAR_KEY, JSON.stringify(z)); } catch { /* kota */ } return z; });
  const d = durumOku();
  const ilaclar = useMemo(() => {
    let l = c.v.ilaclar.filter((i) => ({ hepsi: true, onemli: i.onem === 3, cikmis: i.cikmis.length > 0, fav: !!d.fav[i.id], tekrar: !!d.tekrar[i.id], ders: !a.ders || i.dersler.includes(a.ders), aile: !a.aile || i.aile === a.aile } as Record<Kapsam, boolean>)[a.kapsam]);
    if (a.sira === 'ad') l = [...l].sort((x, y) => x.ad.localeCompare(y.ad, 'tr'));
    if (a.sira === 'onem') l = [...l].sort((x, y) => y.onem - x.onem || y.cikmis.length - x.cikmis.length);
    return l;
  }, [c, a.kapsam, a.ders, a.aile, a.sira, d.fav, d.tekrar]);
  const alanDegis = (x: Alan) => yaz({ alanlar: a.alanlar.includes(x) ? a.alanlar.filter((y) => y !== x) : ALANLAR.map((z) => z.k).filter((z) => z === x || a.alanlar.includes(z)) });
  const filtre = (l: string[]) => (a.dis ? l : l.filter((x) => !disMi(x)));
  const gruplar = useMemo(() => {
    const g = new Map<string, Ilac[]>();
    ilaclar.forEach((i) => { const key = a.sira === 'aile' ? i.aile : '_'; g.set(key, [...(g.get(key) || []), i]); });
    return [...g.entries()];
  }, [ilaclar, a.sira]);
  const klinikSorular = a.klinik !== 'yok' && k ? ilaclar.flatMap((i) => (k.ilac[i.id]?.sorular || []).map((q) => ({ i, q }))) : [];
  // Önizleme, sayfanın stilleriyle gizli bir iframe'e kopyalanıp oradan yazdırılır: site kabuğu PDF'e girmez, boş sayfa oluşmaz
  const yazdir = () => {
    const kaynak = document.querySelector('.ia-baski');
    if (!kaynak) return;
    document.getElementById('ia-disa-cerceve')?.remove();
    const f = document.createElement('iframe');
    f.id = 'ia-disa-cerceve';
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0;';
    document.body.appendChild(f);
    const w = f.contentWindow, doc = f.contentDocument;
    if (!w || !doc) return;
    const stiller = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((x) => x.outerHTML).join('');
    doc.open();
    doc.write(`<!doctype html><html lang="tr" data-theme="light"><head><meta charset="utf-8"><title>${a.baslik.replace(/[<>&]/g, '')}</title>${stiller}
      <style>@page { size: A4 ${a.yon === 'yatay' ? 'landscape' : 'portrait'}; margin: 14mm 12mm; } html, body { background: #fff !important; margin: 0; }</style></head>
      <body class="ia-baski-govde">${kaynak.outerHTML}</body></html>`);
    doc.close();
    const bas = () => { w.focus(); w.print(); };
    // stiller yüklensin; en geç 1,5 sn
    let oldu = false;
    const tek = () => { if (!oldu) { oldu = true; bas(); } };
    f.onload = tek;
    window.setTimeout(tek, 1500);
  };
  const Kutu: React.FC<{ k: keyof DisaAyar; ad: string }> = ({ k: kk, ad }) => (
    <label className="ia-kutu"><input type="checkbox" checked={!!a[kk]} onChange={(e) => yaz({ [kk]: e.target.checked } as Partial<DisaAyar>)} /> {ad}</label>
  );
  const Secim = <K extends keyof DisaAyar,>({ k: kk, ad, ops }: { k: K; ad: string; ops: [DisaAyar[K], string][] }) => (
    <fieldset className="ia-segment"><legend>{ad}</legend>{ops.map(([v, t]) => (
      <button key={String(v)} type="button" aria-pressed={a[kk] === v} className={a[kk] === v ? 'is-acik' : ''} onClick={() => yaz({ [kk]: v } as Partial<DisaAyar>)}>{t}</button>))}</fieldset>
  );
  const AlanGovde: React.FC<{ i: Ilac; k: Alan }> = ({ i, k: kk }) => { const l = filtre(alanDeger(i, kk)); return l.length > 1 ? <ul>{l.map((x, n) => <li key={n}>{temiz(x)}{disMi(x) && ' ⁽ᵈ⁾'}</li>)}</ul> : l[0] ? <span>{temiz(l[0])}</span> : <span className="ia-yok">—</span>; };
  return (
    <div className="ekm ia ia-disa">
      <section className="ia-bolum v15-card ia-yazdirma-yok ia-disa-panel">
        <h2><FileDown aria-hidden /> Dışa aktarım ayarları</h2>
        <p className="ia-cipler"><small className="ia-ders">Hazır şablon:</small>{HAZIR.map((h) => <button key={h.ad} type="button" className="ia-cip is-sablon" onClick={() => yaz(h.a)}>{h.ad}</button>)}</p>
        <details open><summary>1 · Kapsam: hangi ilaçlar <small>{ilaclar.length} ilaç</small></summary>
          <Secim k="kapsam" ad="İlaçlar" ops={[['onemli', '★★★'], ['cikmis', 'Çıkmışta sorulan'], ['hepsi', 'Tümü'], ['ders', 'Bir ders'], ['aile', 'Bir aile'], ['fav', 'Favoriler'], ['tekrar', 'Tekrar listem']]} />
          {a.kapsam === 'ders' && <select value={a.ders} onChange={(e) => yaz({ ders: e.target.value })} aria-label="Ders"><option value="">Ders seç</option>{c.v.dersler.map((x) => <option key={x.key} value={x.key}>{x.ad}</option>)}</select>}
          {a.kapsam === 'aile' && <select value={a.aile} onChange={(e) => yaz({ aile: e.target.value })} aria-label="Aile"><option value="">Aile seç</option>{c.v.aileler.map((x) => <option key={x.id} value={x.id}>{x.ad}</option>)}</select>}
          <Secim k="sira" ad="Sıralama" ops={[['aile', 'Aileye göre'], ['onem', 'Öneme göre'], ['ad', 'A–Z']]} />
        </details>
        <details open><summary>2 · İçerik: hangi bilgiler <small>{a.alanlar.length} alan</small></summary>
          <p className="ia-cipler">{ALANLAR.map((x) => <button key={x.k} type="button" aria-pressed={a.alanlar.includes(x.k)} className={`ia-cip ${a.alanlar.includes(x.k) ? 'is-acik' : ''}`} onClick={() => alanDegis(x.k)}>{x.ad}</button>)}</p>
          <div className="ia-kutular"><Kutu k="dis" ad="Dış kaynak maddeleri (⁽ᵈ⁾ işaretli)" /><Kutu k="cikmis" ad="Çıkmış özetleri" /><Kutu k="tablolar" ad="Notlardaki hazır tablolar" /><Kutu k="reseptor" ad="Reseptör özetleri" /></div>
          <Secim k="klinik" ad="Klinik vaka soruları" ops={[['yok', 'Ekleme'], ['alti', 'İlacın altında'], ['sonda', 'Sonda, cevap anahtarıyla']]} />
        </details>
        <details open><summary>3 · Düzen ve görünüm</summary>
          <Secim k="duzen" ad="Düzen" ops={[['kart', 'İlaç kartı'], ['liste', 'Kompakt liste'], ['tablo', 'Tablo']]} />
          <Secim k="sutun" ad="Sütun" ops={[[1, 'Tek'], [2, 'İki']]} />
          <Secim k="boy" ad="Yazı boyu" ops={[['kucuk', 'Küçük'], ['orta', 'Orta'], ['buyuk', 'Büyük']]} />
          <Secim k="yon" ad="Sayfa" ops={[['dikey', 'Dikey'], ['yatay', 'Yatay']]} />
          <div className="ia-kutular"><Kutu k="kapak" ad="Kapak sayfası" /><Kutu k="icindekiler" ad="İçindekiler" /><Kutu k="sayfaBasi" ad="Her aile yeni sayfada" /><Kutu k="renk" ad="Renkli bölüm şeritleri" /></div>
          <label className="ia-alan">Başlık <input value={a.baslik} onChange={(e) => yaz({ baslik: e.target.value })} /></label>
        </details>
        <div className="ia-satirdugme"><button type="button" className="is-ana" onClick={yazdir} disabled={!ilaclar.length}><Printer aria-hidden /> PDF olarak kaydet / yazdır</button>
          <button type="button" onClick={() => { try { localStorage.removeItem(AYAR_KEY); } catch { /* yok */ } setA(VARSAYILAN); }}>Ayarları sıfırla</button></div>
        <p className="ekm-not">Yazdırma penceresinde hedef olarak "PDF olarak kaydet"i seç. Aşağıdaki önizleme çıktının aynısıdır.</p>
      </section>

      <article className={`ia-baski is-${a.boy} is-sutun-${a.sutun} is-${a.duzen}${a.renk ? ' is-renk' : ''}${a.sayfaBasi ? ' is-sayfabasi' : ''}`} aria-label="Baskı önizlemesi">
        {a.kapak && (
          <header className="ia-baski-kapak"><small>MeDSor · Kurul 2 · Sesli derslere ek modül</small><h1>{a.baslik}</h1>
            <p>{ilaclar.length} ilaç · {new Set(ilaclar.map((i) => i.aile)).size} aile · {a.alanlar.length} bilgi alanı</p>
            <p className="ia-baski-not">İlaç adları Kurul 2 farmakoloji ders notlarındandır. ⁽ᵈ⁾ işaretli maddeler ders notunda yoktur, genel tıp/TUS kaynağından eklenmiştir.</p></header>
        )}
        {a.icindekiler && a.sira === 'aile' && (
          <nav className="ia-baski-icindekiler"><h2>İçindekiler</h2><ol>{gruplar.map(([g, l]) => <li key={g}>{c.aile.get(g)?.ad} <small>({l.length})</small></li>)}</ol></nav>
        )}
        {a.duzen === 'tablo' ? gruplar.map(([g, l]) => (
          <section key={g} className="ia-baski-grup">{a.sira === 'aile' && <h2>{c.aile.get(g)?.ad}</h2>}
            <table className="ia-baski-tablo"><thead><tr><th>İlaç</th>{a.alanlar.map((x) => <th key={x}>{ALANLAR.find((y) => y.k === x)?.ad}</th>)}</tr></thead>
              <tbody>{l.map((i) => <tr key={i.id}><th>{i.ad}{i.onem === 3 && ' ★'}</th>{a.alanlar.map((x) => <td key={x}><AlanGovde i={i} k={x} /></td>)}</tr>)}</tbody></table></section>
        )) : gruplar.map(([g, l]) => (
          <section key={g} className="ia-baski-grup">{a.sira === 'aile' && <h2>{c.aile.get(g)?.ad}<small>{c.aile.get(g)?.ust}</small></h2>}
            <div className="ia-baski-akis">{l.map((i) => (
              <div key={i.id} className="ia-baski-ilac">
                <h3>{i.ad}{i.onem === 3 && <span> ★★★</span>}{i.alt_grup && <small>{i.alt_grup}</small>}</h3>
                {a.alanlar.map((x) => { const v = filtre(alanDeger(i, x)); if (!v.length) return null; const ad = ALANLAR.find((y) => y.k === x)?.ad;
                  return a.duzen === 'liste' ? <p key={x} className={`ia-baski-alan is-${x}`}><b>{ad}:</b> {v.map(temiz).join(' · ')}</p>
                    : <div key={x} className={`ia-baski-alan is-${x}`}><b>{ad}</b><AlanGovde i={i} k={x} /></div>; })}
                {a.cikmis && i.cikmis.length > 0 && <p className="ia-baski-alan is-cikmis"><b>Çıkmış:</b> {i.cikmis.map((q) => `${q.yil}: ${q.ozet} (${q.cevap})`).join(' · ')}</p>}
                {a.klinik === 'alti' && k?.ilac[i.id]?.sorular.map((q, n) => (
                  <div key={q.id} className="ia-baski-vaka"><b>Vaka {n + 1}.</b> {q.vaka} {q.kok}<ol type="A">{Object.values(q.secenekler).map((t, m) => <li key={m}>{t}</li>)}</ol>
                    <small>Cevap {q.dogru}: {temiz(q.cozum)}</small></div>))}
              </div>))}</div>
          </section>
        ))}
        {a.tablolar && (
          <section className="ia-baski-grup is-yeni"><h2>Notlardaki karşılaştırma tabloları</h2>
            {c.v.tablolar.filter((t) => ilaclar.some((i) => i.dersler.includes(t.ders))).map((t) => (
              <div key={t.id}><h3>{t.baslik}</h3><table className="ia-baski-tablo"><thead><tr>{t.sutunlar.map((s, n) => <th key={n}>{s}</th>)}</tr></thead>
                <tbody>{t.satirlar.map((rr, n) => <tr key={n}>{rr.map((h, m) => <td key={m}>{temiz(h)}</td>)}</tr>)}</tbody></table></div>))}
          </section>
        )}
        {a.reseptor && r && r.reseptorler.length > 0 && (
          <section className="ia-baski-grup is-yeni"><h2>Reseptör özetleri</h2>
            <table className="ia-baski-tablo"><thead><tr><th>Reseptör</th><th>İkinci haberci</th><th>Uyarılınca</th><th>Agonist</th><th>Antagonist</th></tr></thead>
              <tbody>{r.reseptorler.map((x) => <tr key={x.id}><th>{x.ad}</th><td>{x.ikinci_haberci}</td><td>{x.uyarilinca.map(temiz).join(', ')}</td>
                <td>{x.agonistler.map((y) => y.ad).join(', ')}</td><td>{x.antagonistler.map((y) => y.ad).join(', ')}</td></tr>)}</tbody></table></section>
        )}
        {a.klinik === 'sonda' && klinikSorular.length > 0 && (
          <section className="ia-baski-grup is-yeni"><h2>Klinik vaka soruları</h2>
            <ol className="ia-baski-sorular">{klinikSorular.map(({ i, q }) => (
              <li key={q.id}><small>{i.ad}</small> {q.vaka} <b>{q.kok}</b><ol type="A">{Object.values(q.secenekler).map((t, m) => <li key={m}>{t}</li>)}</ol></li>))}</ol>
            <h2 className="is-yeni">Cevap anahtarı ve çözümler</h2>
            <ol className="ia-baski-anahtar">{klinikSorular.map(({ q }) => <li key={q.id}><b>{q.dogru}</b> — {temiz(q.cozum)}</li>)}</ol>
          </section>
        )}
      </article>
    </div>
  );
};
