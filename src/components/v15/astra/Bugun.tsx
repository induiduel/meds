import React from 'react';
import { Flame, Headphones, Play, Timer } from 'lucide-react';
import { linkClick, navigateTo, pathFor, type AppRoute } from '../../../router';
import { menudeGorunur } from '../../../services/siteAyar';
import { TopBarSlotV12 } from '../../v12/ShellV12';
import { kronometreAc } from '../kronometreOlay';
import { saatYaz } from '../dersVeri';
import { useSonDers } from './SonDers';

type Satir = { id: string; title: string; tag: string; sub: string; icon: React.ElementType; href: string; go: () => void };
type Kisayol = { id: AppRoute; label: string; icon: React.ElementType };
type Props = {
  kurul: number; baslik: string; plan: string; hedef: { pct: number; label: string } | null;
  seri: number; krono: string; satirlar: Satir[]; kisayollar: Kisayol[]; onGo: (r: AppRoute) => void;
};
export default function Bugun({ kurul, baslik, plan, hedef, seri, krono, satirlar, kisayollar, onGo }: Props) {
  const { son, toplam, biten } = useSonDers(kurul);
  const oran = toplam ? Math.round(biten * 100 / toplam) : 0;
  const sesli = menudeGorunur('canli_ders');
  const ders = sesli && son ? pathFor('canli_ders', son.d.key) : pathFor('canli_ders');
  const akis = [...satirlar];
  if (sesli) akis.unshift({
    id: 'sesli', tag: 'Sesli ders', icon: Headphones, href: ders, go: () => navigateTo(ders),
    title: son?.d.baslik || 'Sesli ders seç',
    sub: son ? [saatYaz(son.t || 0), saatYaz(son.sure)].join(' / ') : `Kurul ${kurul} · ${toplam} ders`,
  });
  for (const [id, tag, title, sub] of [
    ['hub_sorular', 'Soru', 'Test oluştur', 'Ders, soru sayısı ve kip seç'],
    ['hub_kamplar', 'Sınav', 'Sınava hazırlan', baslik],
  ] as const) {
    if (akis.length < 3 && menudeGorunur(id)) akis.push({ id, tag, title, sub, icon: id === 'hub_sorular' ? kisayollar[1].icon : kisayollar[3].icon, href: pathFor(id), go: () => onGo(id) });
  }
  const ilk = akis[0];
  return <div className="am-bugun">
    <TopBarSlotV12><span className="am-seri"><Flame size={16} />Seri · {seri} gün</span></TopBarSlotV12>
    <div className="am-plan">
      <section>
        <div className="am-sat"><span>Bugünün planı</span>{hedef && <small>%{hedef.pct} {hedef.label}</small>}</div>
        <h1>{plan || baslik}</h1>
        <progress aria-label={hedef?.label || 'Tamamlanan dersler'} max="100" value={hedef?.pct ?? oran} />
        <p>{son && sesli ? `Kaldığın ders · ${son.d.baslik} (${saatYaz(son.t || 0)})` : 'Çalışmaya başladığında kaldığın yeri burada görebilirsin.'}</p>
        <div className="am-sat">
          {ilk && <a className="am-ana" href={ilk.href} onClick={linkClick(ilk.go)}><Play size={16} />{son && sesli ? 'Kaldığın yerden sürdür' : ilk.title}</a>}
          <a href={pathFor('hub_sorular')} onClick={linkClick(() => onGo('hub_sorular'))}>Soru bankasına geç</a>
        </div>
      </section>
      <section className="am-hedef">
        <div><span>Kurul {kurul} hedefi</span><h2>{biten} / {toplam} ders bitti</h2>
          <p>{baslik}</p><button onClick={kronometreAc}><Timer size={16} /> Kronometre · {krono}</button></div>
        <div className="am-halka" style={{ '--ilerleme': oran + '%' } as React.CSSProperties}>
          <b>%{oran}<small>Tamamlandı</small></b>
        </div>
      </section>
    </div>
    <section>
      <div className="am-sat"><h2>Bugünkü akış <small>{akis.length} görev</small></h2>
        <a href={pathFor('hub_dersler')} onClick={linkClick(() => onGo('hub_dersler'))}>Tüm dersleri gör</a></div>
      <div className="am-akis">{akis.map(x => <a key={x.id} href={x.href} onClick={linkClick(x.go)}>
        <span className="am-sat"><x.icon aria-hidden /><small>{x.tag}</small></span>
        <strong>{x.title}</strong><span>{x.sub}</span>
        <b>{x.id === 'sesli' ? 'Dinle' : x.tag === 'Soru' ? 'Çöz' : 'Aç'}</b>
      </a>)}</div>
    </section>
    <nav aria-label="Hızlı başla">{kisayollar.map(({ id, icon: Icon, label }, i) => menudeGorunur(id) &&
      <a key={id} href={pathFor(id)} onClick={linkClick(() => onGo(id))}><Icon aria-hidden />
        <span><strong>{label}</strong>{['Sesli dersler', 'Sesli soru çözücü', 'Eğlence', 'Kurul ' + kurul][i]}</span>
      </a>)}</nav>
  </div>;
}
