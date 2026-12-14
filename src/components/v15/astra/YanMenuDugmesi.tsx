import React, { useSyncExternalStore } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

const anahtar = 'medsor:astra:menu-gizli';
const dinleyenler = new Set<() => void>();
function abone(fn: () => void) {
  dinleyenler.add(fn);
  return () => { dinleyenler.delete(fn); };
}
function ilkDurum() {
  try { return sessionStorage.getItem(anahtar) !== '1'; } catch { return true; }
}
let acik = ilkDurum();

export function YanMenuDugmesi({ menude = false }: { menude?: boolean }) {
  const gorunur = useSyncExternalStore(abone, () => acik, () => true);
  const ad = gorunur ? 'Sol menüyü kapat' : 'Sol menüyü göster';
  const Ikon = gorunur ? PanelLeftClose : PanelLeftOpen;
  function degistir() {
    acik = !gorunur;
    try { sessionStorage.setItem(anahtar, acik ? '0' : '1'); } catch { /* Sekme depolaması kapalı */ }
    dinleyenler.forEach(fn => fn());
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(
      acik ? '#am-yan-menu .am-menu-kapat' : '.am-menu-dugme[aria-expanded=false]'
    )?.focus({ preventScroll: true }));
  }
  return <button type="button" className={menude ? 'v15-rail-btn am-menu-kapat' : 'am-menu-dugme'}
    title={ad} aria-label={ad} aria-expanded={gorunur} aria-controls="am-yan-menu" onClick={degistir}>
    <Ikon aria-hidden size={20} />
    {menude && <span className="v15-rail-l">Kapat</span>}
  </button>;
}
