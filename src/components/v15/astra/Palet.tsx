import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Check, Palette, X } from 'lucide-react';
import { useAppearance } from '../../../utils/appearance';
import { findAccent, findPalette, ozelVurgu, palettesFor, type ThemeMode } from '../../../utils/palettes';

const gruplar: Record<ThemeMode, string> = { light:'Açık', sepia:'Sepya', dark:'Koyu' };

export function Palet() {
  const pencere = useRef<HTMLDialogElement>(null);
  const { mode, palette, accent, accents, customAccents, set } = useAppearance();
  const palet = findPalette(mode, palette);
  function secimiGoster() {
    const liste = pencere.current?.querySelector<HTMLElement>('.am-ornekler');
    const secili = liste?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (liste && secili && liste.scrollHeight > liste.clientHeight) {
      liste.scrollTop += secili.getBoundingClientRect().top - liste.getBoundingClientRect().top - (liste.clientHeight - secili.offsetHeight) / 2;
    }
  }
  useLayoutEffect(secimiGoster, [mode]);
  const ad = gruplar[mode] + ' · ' + palet.name;
  const geri = new URL(location.href);
  geri.searchParams.set('astra', '0');

  return <>
    <button type="button" className="am-palet" aria-haspopup="dialog" aria-label={`Tema seç, ${ad}`}
      onClick={() => { pencere.current?.showModal(); secimiGoster(); }}>
      <Palette size={17} aria-hidden /><span>{ad}</span>
    </button>
    {createPortal(<dialog className="am-temalar" ref={pencere} aria-label="Renk paletleri"
      onKeyDown={e => e.stopPropagation()} onClick={e => { if (e.target === pencere.current) pencere.current.close(); }}>
      <div>
        <header>
          <div><strong>Renk paletleri</strong><p aria-live="polite">{ad}</p></div>
          <button aria-label="Kapat" onClick={() => pencere.current?.close()}><X size={20} /></button>
        </header>
        <div className="am-gruplar" role="group" aria-label="Palet grubu">
          {(Object.keys(gruplar) as ThemeMode[]).map(g =>
            <button key={g} aria-pressed={mode === g} onClick={() => set({ mode:g }, true)}>{gruplar[g]}</button>)}
        </div>
        <div className="am-ornekler" role="group" aria-label={gruplar[mode] + ' paletleri'}>
          {palettesFor(mode).map(p => {
            const key = mode + ':' + p.id;
            const custom = customAccents?.[key];
            const vurgu = custom ? ozelVurgu(custom, p.vars, mode) : findAccent(p, accents?.[key]);
            const renkler = {
              '--am-surface':p.vars.canvas, '--am-low':p.vars.white, '--am-ink':p.vars.ink,
              '--am-primary':vurgu?.accent ?? p.vars.accent,
            } as React.CSSProperties;
            return <button key={key} data-palet={key} aria-pressed={p === palet} title={p.hint}
              onClick={() => set({ palette:p.id }, true)}>
              <i aria-hidden className="am-ornek" style={renkler}><i /></i>
              <span>{p.name}</span>{p === palet && <Check size={17} aria-hidden />}
            </button>;
          })}
        </div>
        {palet.accents && <div className="am-vurgular" role="group" aria-label="Vurgu rengi">
          <b>Vurgu rengi</b>
          {palet.accents.map(a => <button key={a.id} aria-label={a.name} title={a.name}
            aria-pressed={a.id === accent} onClick={() => set({ accent:a.id })}>
            <i style={{ background:a.accent, color:a.on }}>{a.id === accent && <Check size={16} />}</i>
          </button>)}
        </div>}
        <footer>
          <a href={geri.href}>Klasik tasarıma dön</a>
          <button onClick={() => pencere.current?.close()}>Bitti</button>
        </footer>
      </div>
    </dialog>, document.body)}
  </>;
}
