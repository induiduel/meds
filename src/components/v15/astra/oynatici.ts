import { useLayoutEffect, useSyncExternalStore } from 'react';

// Stüdyo ve uygulama düzeyindeki ses çubuğu aynı bölüm çekmecesini açar.
// Ders değişince veya klasik görünüme dönünce bağlantıyı kaldır.
type Studyo = { ders: string; bolumler: () => void };
let etkin: Studyo | null = null;
const dinleyenler = new Set<() => void>();
function abone(fn: () => void) {
  dinleyenler.add(fn);
  return () => { dinleyenler.delete(fn); };
}
function bildir(deger: Studyo | null) {
  etkin = deger;
  dinleyenler.forEach(fn => fn());
}
export function useStudyoBagla(ders: string, bolumler?: () => void) {
  useLayoutEffect(() => {
    if (!bolumler) return;
    const bag = { ders, bolumler };
    bildir(bag);
    return () => { if (etkin === bag) bildir(null); };
  }, [ders, bolumler]);
}
export function useStudyo() {
  return useSyncExternalStore(abone, () => etkin, () => null);
}
