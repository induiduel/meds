import { useDersListesi, useIlerleme, dersKurulu } from '../dersVeri';

export function useSonDers(kurul: number) {
  const { dersler, hepsi } = useDersListesi();
  const ilerleme = useIlerleme();
  const liste = (dersler || []).filter(d => dersKurulu(d) === kurul);
  const son = (hepsi || []).map(d => ({ d, ...ilerleme(d) }))
    .filter(x => x.t != null).sort((a, b) => b.at - a.at)[0];
  return { son, toplam: liste.length, biten: liste.filter(d => ilerleme(d).bitti).length };
}
