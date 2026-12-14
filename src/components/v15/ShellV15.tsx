import { Microscope } from 'lucide-react';
import { menudeGorunur } from '../../services/siteAyar';
import { deney } from './astra/deney';
import { Palet } from './astra/Palet';
import { YanMenuDugmesi } from './astra/YanMenuDugmesi';
import React, { useEffect, useState } from 'react';
import { v16Ikonlu } from '../v16/Ikon';
import { guvenliLazy } from '../../utils/guvenliLazy';
import { useSiteAyar } from '../../services/siteAyar';
import { createPortal } from 'react-dom';
import { CdYanKapsul } from '../canliDers/CdYanKapsul';
import {
  Bell,
  House,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Database,
  FileDown,
  FileText,
  LayoutGrid,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings2,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  Timer,
  Trophy,
  UserRound,
} from 'lucide-react';
import { linkClick, navigateTo, pathFor, ROUTE_TITLES, type AppRoute } from '../../router';
import { icKonum } from '../../siteHaritasi';
import type { AppUser } from '../../services/auth';
import { pwaService } from '../../services/pwaService';
import { offlineDatabaseService } from '../../services/offlineDatabaseService';
import { userNotificationService } from '../../services/userNotificationService';
import { aktifKurul, sinavaKalanGun } from '../../services/kurulTakvimi';
import { prefetchRoute } from '../../routePrefetch';
import { useReviewCounts } from '../../hooks/useReviewCounts';
import { useAppFullscreen } from '../../utils/fullscreen';
import { OfflineStatusBadge } from '../pwa/OfflineStatusBadge';
import ArkaPlanGosterge from './ArkaPlanGosterge';
import { GuncellemeSimgesi } from '../system/UpdatePrompt';
import { Sheet } from '../ui/Sheet';
import { AccountMenu } from '../shell/AccountMenu';
import type { SideNavProps } from '../shell/SideNav';
import type { TopBarProps } from '../shell/TopBar';
import type { TabBarProps } from '../shell/TabBar';
import { NAV_ITEMS, initialsOf, openSearch } from '../shell/navModel';
import { usePhone, useSearchShortcut, useSideCollapse } from '../shell/shellHooks';
import { TOP_SLOT_ID } from '../v12/ShellV12';
import { V15_SECTIONS, menuGrubuOf, menuGruplari, sectionOf, type V15Section } from './navV15';
import { TumSayfalarV15, type Arac } from './TumSayfalarV15';
import { useV15BaslikOku } from './baslik';
import { kapsulAc, kronometreAc } from './kronometreOlay';
import { Target } from 'lucide-react';
import { IpadGeriHap, useIpadPencere } from '../shell/ipadPencere';
import { MENU_SAYFALARI, geriGit, geriHedefe, kokMu, sekmeOf, sekmeyeGit, useGezinmeKaydi } from './gezinme';
import '../../styles/v15/tokens.css';
import '../../styles/v15/shell.css';
import '../../styles/v16/temel.css';
import '../../styles/v16/sesli.css';
import '../../styles/v16/soru.css';
const V16Ev = v16Ikonlu(House, 'ev');
const V16Izgara = v16Ikonlu(LayoutGrid, 'izgara');
import '../../styles/v16/sayfalar.css';
import '../../styles/v15/editoryal.css';
import '../../styles/v15/klinik.css';

// Tıp Asistanı gizli (yalnız medsor_asistan_goster=1): kapalıyken paneli ve stilini hiç indirme. Panel sabit konumlu
// bir düğme (as15-fab) çizdiği için tembel yükleme düzen kayması yapmaz; fallback boş.
const AsistanPanelTembel = guvenliLazy(() => import('../asistan/AsistanPanel'));
// Arama paleti yalnız ⌘K / arama düğmesiyle açılır: açılış zincirine girmesin (2026-11-17, ~25 ikon + arama zekâsı).
const SearchPaletteTembel = guvenliLazy(() => import('../search/SearchPalette').then((m) => ({ default: m.SearchPalette })));
const SearchPalette: React.FC<React.ComponentProps<typeof SearchPaletteTembel>> = (p) => (
  <React.Suspense fallback={null}><SearchPaletteTembel {...p} /></React.Suspense>
);
const asistanGorunur = () => { try { return localStorage.getItem('medsor_asistan_goster') === '1'; } catch { return false; } };
function AsistanPanel() {
  if (!asistanGorunur()) return null;
  return <React.Suspense fallback={null}><AsistanPanelTembel /></React.Suspense>;
}

/**
 * v15 kabuğu (tasarım sistemi v15 › Kabuk). Kesme noktaları: <600 alt sekme çubuğu, 600–1023 76 px ikonlu ray,
 * ≥1024 236 px yan menü (kurul kartı, arama, bölümler, etkin bölümün alt sayfaları, profil, kullanıcı kartı).
 * Üst bar sade: başlık + alt satır; tablette üstünde konum satırı ve kurul çipi, PC'de ⌘K arama alanı.
 * Etkin öge yalnız vurgu rengiyle belirtilir; dokunma hedefi ≥44 px. Renkler yalnız palet token'ı (utils/palettes.ts).
 * Sayfalar kendi araçlarını #s12-top-slot yuvasına koyar (TopBarSlotV12).
 */

/** v15 yazı tipleri (Plus Jakarta Sans, Newsreader, Roboto) yalnız v15 seçiliyken bir kez yüklenir */
const FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,600&family=Roboto:wght@400;500;700&display=swap';
const useV15Fonts = () => {
  useEffect(() => {
    if (document.getElementById('v15-fonts')) return;
    const l = document.createElement('link');
    l.id = 'v15-fonts';
    l.rel = 'stylesheet';
    l.href = FONT_HREF;
    document.head.appendChild(l);
  }, []);
};

const buzz = () => {
  try {
    navigator.vibrate?.(6);
  } catch {
    /* yok */
  }
};

const useUnread = () => {
  const [unread, setUnread] = useState(0);
  useEffect(() => userNotificationService.subscribe((list) => setUnread(list.filter((n) => !n.read).length)), []);
  return unread;
};

const useMedia = (q: string) => {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
};

/** Bölüm rozetleri: Ders çalış'ta vadesi gelen tekrar (Öğren hata defteri) */
const useBadges = (): Partial<Record<V15Section['id'], number>> => {
  const review = useReviewCounts();
  return { dersler: review.total.due > 0 ? review.total.due : undefined };
};

/** Takvimdeki aktif kurul ve sınava kalan gün (gün değişince yenilenir) */
const useKurul = () => {
  const [k, setK] = useState(() => ({ kurul: aktifKurul(), kalan: sinavaKalanGun() }));
  useEffect(() => {
    const t = window.setInterval(() => setK({ kurul: aktifKurul(), kalan: sinavaKalanGun() }), 30 * 60_000);
    return () => window.clearInterval(t);
  }, []);
  return k;
};
const kalanYazi = (n: number) => (n > 0 ? `sınava ${n} gün` : n === 0 ? 'sınav bugün' : 'sınav bitti');

const Avatar: React.FC<{ user: AppUser | null; size?: number }> = ({ user, size = 32 }) => (
  <span className="v15-av" style={{ '--v15-av': `${size}px` } as React.CSSProperties} aria-hidden="true">
    {user?.photoURL ? <img src={user.photoURL} alt="" /> : user ? initialsOf(user) : <UserRound />}
  </span>
);

const Badge: React.FC<{ n?: number; label: string; title?: string }> = ({ n, label, title }) =>
  n ? (
    <span className="v15-badge" title={title}>
      <span aria-hidden="true">{n > 99 ? '99+' : n}</span>
      <span className="sr-only">, {n} {label}</span>
    </span>
  ) : null;

const Mark: React.FC = () => (
  <span className="v15-mark" aria-hidden="true">
    <Stethoscope strokeWidth={2.2} />
  </span>
);

/* =============================================================================
 * Yan menü (≥1024) ve ray (600–1023)
 * ============================================================================= */
/** Odak ekranı: sesli ders ve açık Öğren destesi kendi üst/alt çubuklarını çizer; kabuk üst bar ve sekmeleri çizmez */
const odakEkrani = (active: string) => {
  const yol = icKonum().pathname;
  return (active === 'canli_ders' && yol.startsWith('/canliders/')) || (active === 'learn' && /^\/ogren\/[^/]+/.test(yol));
};

/** Kompakt araçlar (Menü ızgarasının üst sırası): tam ekran, kronometre gibi işlevler sayfa değil, tek dokunuş */
function useAraclar(kapat: () => void, ek: { onPdf?: () => void; onOffline?: () => void } = {}): Arac[] {
  const [appFs, toggleAppFs] = useAppFullscreen();
  const [queued, setQueued] = useState(() => offlineDatabaseService.getState().queuedActionsCount);
  const [canInstall, setCanInstall] = useState(pwaService.getState().canInstall);
  useEffect(() => offlineDatabaseService.subscribe((st) => setQueued(st.queuedActionsCount)), []);
  useEffect(() => pwaService.subscribe((st) => setCanInstall(st.canInstall)), []);
  const yap = (f: () => void) => () => { kapat(); f(); };
  return [
    { id: 'ara', ad: 'Ara', icon: Search, tikla: yap(openSearch) },
    { id: 'kronometre', ad: 'Kronometre', icon: Timer, tikla: yap(kronometreAc) },
    { id: 'kapsul', ad: 'Odak', icon: Target, tikla: yap(kapsulAc) },
    { id: 'tam', ad: appFs ? 'Çık' : 'Tam ekran', icon: appFs ? Minimize2 : Maximize2, on: appFs, tikla: yap(() => toggleAppFs()) },
    ...(ek.onPdf ? [{ id: 'kitapcik', ad: 'Kitapçık', icon: FileText, tikla: yap(ek.onPdf) }] : []),
    ...(ek.onOffline ? [{ id: 'cevrimdisi', ad: 'İndirilen', icon: Database, tikla: yap(ek.onOffline) }] : []),
    { id: 'kuyruk', ad: 'Kuyruk', icon: CloudUpload, rozet: queued, tikla: yap(() => window.dispatchEvent(new Event('medsoru:pending'))) },
    { id: 'denetci', ad: 'Sorunlar', icon: Stethoscope, tikla: yap(() => window.dispatchEvent(new Event('medsoru:denetci'))) },
    ...(canInstall ? [{ id: 'yukle', ad: 'Yükle', icon: Smartphone, tikla: yap(() => pwaService.promptInstall()) }] : []),
  ];
}

const AC_KEY = 'medsoru_v15_menu_acik';
const acikOku = (): string[] | null => { try { return JSON.parse(localStorage.getItem(AC_KEY) || 'null'); } catch { return null; } };

export const SideNavV15: React.FC<SideNavProps> = (props) => {
  return <SideNavV15Ic {...props} />;
};
const SideNavV15Ic: React.FC<SideNavProps> = ({ active, onGo, isAdmin, user }) => {
  const [railMenu, setRailMenu] = useState(false);
  useEffect(() => setRailMenu(false), [active]);
  const railAraclar = useAraclar(() => setRailMenu(false));
  // Site ayarı değişince menü yeniden süzülür (services/siteAyar)
  const siteAyarSurum = useSiteAyar();
  const gruplar = React.useMemo(() => menuGruplari(isAdmin), [isAdmin, siteAyarSurum]);
  const aktifGrup = menuGrubuOf(active, gruplar);
  const [acik, setAcik] = useState<string[]>(() => acikOku() || []);
  const [appFs, toggleAppFs] = useAppFullscreen();
  const grupAcik = (id: string) => acik.includes(id) || (id === aktifGrup && !acik.includes(`-${id}`));
  const grupDegis = (id: string) => setAcik((a) => {
    const n = grupAcik(id) ? a.filter((x) => x !== id).concat(id === aktifGrup ? [`-${id}`] : []) : a.filter((x) => x !== `-${id}`).concat(id);
    try { localStorage.setItem(AC_KEY, JSON.stringify(n)); } catch { /* yok */ }
    return n;
  });
  const { collapsed, setCollapsed } = useSideCollapse();
  const wide = useMedia('(min-width: 1024px)');
  const full = wide && !collapsed && !deney;
  const here = sectionOf(active);
  const badges = useBadges();
  const { kurul, kalan } = useKurul();

  const link = (id: AppRoute, children: React.ReactNode, cls: string, title?: string) => (
    <a
      key={id}
      href={pathFor(id)}
      onClick={linkClick(() => onGo(id))}
      onPointerEnter={() => prefetchRoute(id)}
      onFocus={() => prefetchRoute(id)}
      aria-current={active === id ? 'page' : undefined}
      className={cls}
      title={title}
    >
      {children}
    </a>
  );

  if (!full) {
    return (
      <nav id={deney ? 'am-yan-menu' : undefined} aria-label="Ana menü" className="v15-side is-rail print:hidden">
        {link('today', deney ? <Microscope aria-hidden /> : <Mark />, 'v15-rail-mark', 'MeDSor · Bugün')}
        <div className="v15-rail-list">
          {V15_SECTIONS.filter((s) => s.id !== 'eglence' || s.items.length).map((s) => {
            const hedef = deney && s.id === 'dersler' && menudeGorunur('canli_ders') ? 'canli_ders' : s.hub;
            const Icon = s.icon;
            const on = here?.id === s.id;
            return (
              <a
                key={s.id}
                href={pathFor(hedef)}
                onClick={linkClick(() => onGo(hedef))}
                onPointerEnter={() => prefetchRoute(hedef)}
                aria-current={on ? 'page' : undefined}
                className="v15-rail-btn"
                title={s.label}
              >
                <span className="v15-rail-ic">
                  <Icon strokeWidth={on ? 2.1 : 1.8} aria-hidden="true" />
                  {badges[s.id] ? <i className="v15-dot" aria-hidden="true" /> : null}
                </span>
                <span className="v15-rail-l">{s.short}</span>
              </a>
            );
          })}
        </div>
        <button type="button" className="v15-rail-btn" onClick={() => setRailMenu(true)} aria-haspopup="dialog" aria-expanded={railMenu} title="Bütün sayfalar ve araçlar">
          <span className="v15-rail-ic"><V16Izgara aria-hidden="true" /></span>
          <span className="v15-rail-l">Menü</span>
        </button>
        <span className="v15-grow" />
        {deney && <YanMenuDugmesi menude />}
        <Sheet open={railMenu} onClose={() => setRailMenu(false)} title="Menü">
          <TumSayfalarV15 active={active} onGo={(r) => { setRailMenu(false); onGo(r); }} isAdmin={isAdmin} araclar={railAraclar} />
        </Sheet>
        {wide && !deney && (
          <button type="button" className="v15-rail-btn" onClick={() => setCollapsed(() => false)} aria-label="Menüyü genişlet" title="Menüyü genişlet">
            <PanelLeftOpen aria-hidden="true" />
          </button>
        )}
        {link('settings', <Avatar user={user} size={32} />, 'v15-rail-me', 'Profil ve ayarlar')}
      </nav>
    );
  }

  return (
    <nav aria-label="Ana menü" className="v15-side is-full print:hidden">
      <div className="v15-side-head">
        {link('today', <><Mark /><span className="v15-word">MeDSor</span></>, 'v15-brand', 'Bugün')}
        <button type="button" className="v15-ib" onClick={() => setCollapsed(() => true)} aria-label="Menüyü daralt" title="Menüyü daralt">
          <PanelLeftClose aria-hidden="true" />
        </button>
      </div>

      {link(
        'sinav_plani',
        <>
          <span className="v15-kurul-t">
            <b>Kurul {kurul.kurul}</b>
            <span>{kalanYazi(kalan)}</span>
          </span>
          <ChevronRight className="v15-chev" aria-hidden="true" />
        </>,
        'v15-kurul',
        `${kurul.ad} · sınav planı`,
      )}

      <button type="button" className="v15-find" onClick={openSearch} aria-label="Ara (Ctrl+K)">
        <Search aria-hidden="true" />
        <span>Ara</span>
        <kbd>⌘K</kbd>
      </button>

      <div className="v15-side-scroll">
        <ul className="v15-nav" role="list">
          <li>{link('today', <><V16Ev strokeWidth={active === 'today' ? 2.1 : 1.8} aria-hidden="true" /><span className="v15-nav-t">Bugün</span></>, 'v15-nav-a')}</li>
          {gruplar.map((g) => {
            const Icon = g.icon;
            const on = aktifGrup === g.id;
            const ac = grupAcik(g.id);
            const rozet = (badges as Record<string, number | undefined>)[g.id];
            return (
              <li key={g.id}>
                <button type="button" className="v15-nav-a v15-grp-b" aria-expanded={ac} aria-current={on ? 'true' : undefined} onClick={() => grupDegis(g.id)}>
                  <Icon strokeWidth={on ? 2.1 : 1.8} aria-hidden="true" />
                  <span className="v15-nav-t">{g.label}</span>
                  <Badge n={rozet} label="tekrarı gelen hata" title={`Öğren hata defterinde bugün tekrarı gelen ${rozet} soru var — Öğren > Tekrar`} />
                  <ChevronRight className="v15-grp-ok" aria-hidden="true" />
                </button>
                {ac && (
                  <ul className="v15-sub" role="list" aria-label={`${g.label} sayfaları`}>
                    {g.hub && <li>{link(g.hub, <span className="v15-nav-t">{g.label} merkezi</span>, 'v15-sub-a')}</li>}
                    {g.items.map((it) => (
                      <li key={it.id}>{link(it.id, <span className="v15-nav-t">{it.label}</span>, 'v15-sub-a', it.hint)}</li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="v15-side-foot">
        <CdYanKapsul />
        <div className="v15-side-araclar" role="group" aria-label="Araçlar">
          <button type="button" onClick={kronometreAc} title="Kronometre" aria-label="Kronometre"><Timer aria-hidden="true" /></button>
          <button type="button" onClick={() => toggleAppFs()} title={appFs ? 'Tam ekrandan çık' : 'Tam ekran'} aria-label={appFs ? 'Tam ekrandan çık' : 'Tam ekran'}>{appFs ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}</button>
          <button type="button" onClick={() => window.dispatchEvent(new Event('medsoru:pending'))} title="Gönderim kuyruğu" aria-label="Gönderim kuyruğu"><CloudUpload aria-hidden="true" /></button>
          {link('settings', <Settings2 aria-hidden="true" />, '', 'Ayarlar')}
        </div>
        <div className="v15-me">
          <Avatar user={user} size={34} />
          <span className="v15-me-t">
            <b>{user?.displayName || user?.email?.split('@')[0] || 'Misafir'}</b>
            <span>Kurul {kurul.kurul}</span>
          </span>
          {link('settings', <Settings2 aria-hidden="true" />, 'v15-ib', 'Ayarlar')}
        </div>
      </div>
    </nav>
  );
};

/* =============================================================================
 * Üst bar
 * ============================================================================= */
export const TopBarV15: React.FC<TopBarProps> = ({ active, onGo, user, isAdmin, searchQuery = '', onSearch, onOpenOffline, actions }) => {
  const phone = usePhone();
  const [appFs, toggleAppFs, exitAppFs] = useAppFullscreen();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [canInstall, setCanInstall] = useState(pwaService.getState().canInstall);
  const unread = useUnread();
  const { kurul, kalan } = useKurul();
  useV15Fonts();

  useEffect(() => pwaService.subscribe((s) => setCanInstall(s.canInstall)), []);
  useEffect(() => setMenu(false), [active]);
  useSearchShortcut(() => setSearch(true));

  useGezinmeKaydi(active);
  const sec = sectionOf(active);
  const sayfa = useV15BaslikOku();
  const geriVar = !!sayfa?.geri || !kokMu(active);
  // Odak ekranı: sesli ders açıkken kendi üst barını kullanır (tasarım sistemi v15 › Kabuk)
  const odak = odakEkrani(active);
  // iPad pencere kipi: sistem düğmeleri geri tuşunu kapatır → algı, alt hap, başlık-geri, klavye/kenar yedekleri
  useIpadPencere();
  const geri = () => (sayfa?.geri ? geriHedefe(sayfa.geri) : geriGit(active));
  // H431: odak ekranı kök sınıfı (durum çubuğu payı shell.css'te .v15-odak .sh-main)
  useEffect(() => {
    document.documentElement.classList.toggle('v15-odak', odak);
    return () => document.documentElement.classList.remove('v15-odak');
  }, [odak]);
  const title = sayfa?.baslik || (active === 'today' ? greeting(user) : ROUTE_TITLES[active]);
  const sub =
    sayfa?.alt ??
    (active === 'today'
      ? `${new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })} · Kurul ${kurul.kurul} ${kalanYazi(kalan)}`
      : undefined);
  const crumb = sec && sec.id !== 'bugun' && active !== sec.hub ? sec : undefined;

  if (odak) {
    return (
      <>
        <IpadGeriHap goster />
        {search && <SearchPalette initialQuery={searchQuery} onClose={() => setSearch(false)} onOpenResults={(q, focusId, hit) => onSearch?.(q, focusId, hit)} onGo={onGo} />}
      </>
    );
  }

  return (
    <>
    <IpadGeriHap goster={geriVar} etiket={crumb?.label} />
    <header className="v15-top print:hidden">
      {deney && <YanMenuDugmesi />}
      {geriVar && (
        <button type="button" className="v15-ib v15-back" onClick={geri} aria-label="Geri" title="Geri (Esc, ⌘[)">
          <ChevronLeft aria-hidden="true" />
        </button>
      )}
      <button type="button" className={`v15-top-av${geriVar ? ' is-hidden' : ''}`} onClick={() => setMenu((v) => !v)} aria-haspopup="dialog" aria-expanded={menu} aria-label="Hesap ve araçlar">
        <Avatar user={user} size={32} />
        {unread > 0 && <i className="v15-dot" aria-hidden="true" />}
      </button>
      <div className="v15-top-t">
        {crumb && (
          <a className="v15-crumb" href={pathFor(crumb.hub)} onClick={linkClick(() => onGo(crumb.hub))}>
            {crumb.label}
            <ChevronRight aria-hidden="true" />
          </a>
        )}
        {geriVar ? (
          <button type="button" className="v15-top-h is-geri" onClick={geri} title="Geri dön">{title}</button>
        ) : (
          <p className="v15-top-h">{title}</p>
        )}
        {sub && <p className="v15-top-sub">{sub}</p>}
      </div>
      <div id={TOP_SLOT_ID} className="v15-top-slot" />
      <div className="v15-top-tools">
        {deney && <Palet />}
        <OfflineStatusBadge onClick={() => onOpenOffline?.()} isAdmin={isAdmin} className="v15-ofb" />
        <ArkaPlanGosterge />
        <AsistanPanel />
        <GuncellemeSimgesi className="v15-ib" />
        <button type="button" className="v15-search" onClick={() => setSearch(true)} aria-label="Ara ( / ya da Ctrl+K )">
          <Search aria-hidden="true" />
          <span className="v15-search-l">Ders, soru, terim ara</span>
          <kbd className="v15-search-k">⌘K</kbd>
        </button>
        <a className="v15-chip v15-only-tab" href={pathFor('sinav_plani')} onClick={linkClick(() => onGo('sinav_plani'))} title={`${kurul.ad} · ${kalanYazi(kalan)}`}>
          Kurul {kurul.kurul}
          <ChevronRight aria-hidden="true" />
        </a>
        {/* H169: telefonda üst çubukta kurul göstergesi/değiştirme yolu yoktu; kompakt "K2" çipi aynı yere (sınav planı ›
            kurul seçici) götürür */}
        <a className="v15-chip v15-chip-k v15-only-phone" href={pathFor('sinav_plani')} onClick={linkClick(() => onGo('sinav_plani'))}
          aria-label={`Kurul ${kurul.kurul}, ${kalanYazi(kalan)} · kurul değiştir`} title={`${kurul.ad} · ${kalanYazi(kalan)}`}>
          K{kurul.kurul}
        </a>
        {canInstall && (
          <button type="button" className="v15-ib v15-not-phone" onClick={() => pwaService.promptInstall()} aria-label="Uygulamayı cihaza yükle" title="Uygulamayı cihaza yükle">
            <Smartphone aria-hidden="true" />
          </button>
        )}
        <button type="button" className="v15-ib" onClick={() => toggleAppFs()} aria-label={appFs ? 'Tam ekrandan çık' : 'Tam ekran'} title={appFs ? 'Tam ekrandan çık' : 'Tam ekran'}>
          {appFs ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
        </button>
        <button type="button" className="v15-ib" onClick={() => onGo('bildirimler')} aria-label={unread ? `Bildirimler, ${unread} okunmamış` : 'Bildirimler'} title="Bildirimler">
          <Bell aria-hidden="true" />
          {unread > 0 && <i className="v15-dot" aria-hidden="true" />}
        </button>
        <div className="v15-acct">
          <button type="button" className="v15-acct-btn v15-not-phone" onClick={() => setMenu((v) => !v)} aria-haspopup="dialog" aria-expanded={menu} aria-label="Hesap ve araçlar">
            <Avatar user={user} size={32} />
          </button>
          <AccountMenu
            open={menu}
            onClose={() => setMenu(false)}
            user={user}
            phone={phone}
            actions={{
              ...actions,
              onNotifications: () => onGo('bildirimler'),
              onInstall: canInstall ? () => pwaService.promptInstall() : undefined,
            }}
          />
        </div>
      </div>

      {search && (
        <SearchPalette
          initialQuery={searchQuery}
          onClose={() => setSearch(false)}
          onOpenResults={(q, focusId, hit) => onSearch?.(q, focusId, hit)}
          onGo={onGo}
        />
      )}
      {appFs &&
        createPortal(
          <button type="button" className="s12-fs-exit v15-fs-exit print:hidden" onClick={exitAppFs} aria-label="Tam ekrandan çık" title="Tam ekrandan çık (Esc)">
            <Minimize2 aria-hidden="true" />
            <span>Tam ekrandan çık</span>
          </button>,
          document.body,
        )}
    </header>
    </>
  );
};

const greeting = (user: AppUser | null) => {
  const h = new Date().getHours();
  const w = h < 5 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar';
  const ad = (user?.displayName || '').trim().split(/\s+/)[0];
  return ad ? `${w}, ${ad}` : w;
};

/* =============================================================================
 * Alt sekme çubuğu (<600)
 * ============================================================================= */
export const TabBarV15: React.FC<TabBarProps> = ({ active, onGo, isAdmin, onPdf, onOffline }) => {
  const sekme = sekmeOf(active);
  const badges = useBadges();
  const [menu, setMenu] = useState(false);
  const araclar = useAraclar(() => setMenu(false), { onPdf, onOffline });
  useEffect(() => setMenu(false), [active]);
  // Tanıtım turu "Daha" sayfasını açıp kapatır (WelcomeTour → medsoru:more): v15'te Menü
  useEffect(() => {
    const on = (e: Event) => setMenu(!!(e as CustomEvent<{ open?: boolean }>).detail?.open);
    window.addEventListener('medsoru:more', on);
    return () => window.removeEventListener('medsoru:more', on);
  }, []);

  const go = (r: AppRoute) => {
    setMenu(false);
    onGo(r);
  };
  // Odak ekranı (sesli ders, açık deste): alt sekme yerine dersin kendi çubuğu durur
  if (odakEkrani(active)) return null;

  return (
    <>
      <nav aria-label="Alt gezinme" className={`v15-tabs ms-hide-on-kb print:hidden`}>
        {V15_SECTIONS.filter((s) => s.id !== 'kaynaklar' && s.id !== 'eglence').map((s) => {
          const hedef = deney && s.id === 'dersler' && menudeGorunur('canli_ders') ? 'canli_ders' : s.hub;
          const Icon = s.icon;
          const on = sekme === s.id;
          return (
            <a
              key={s.id}
              href={pathFor(hedef)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                buzz();
                setMenu(false);
                if (hedef !== s.hub) onGo(hedef); else sekmeyeGit(s, active, onGo);
              }}
              aria-current={on ? 'page' : undefined}
              className="v15-tab"
            >
              <span className="v15-tab-pill">
                <Icon strokeWidth={on ? 2.1 : 1.8} aria-hidden="true" />
                {badges[s.id] ? <i className="v15-dot" aria-hidden="true" /> : null}
              </span>
              <span className="v15-tab-l">{s.short}</span>
            </a>
          );
        })}
        <button type="button" className="v15-tab" aria-current={sekme === 'menu' || menu ? 'page' : undefined} aria-haspopup="dialog" aria-expanded={menu}
          onClick={() => { buzz(); setMenu((v) => !v); }}>
          <span className="v15-tab-pill"><V16Izgara strokeWidth={sekme === 'menu' ? 2.1 : 1.8} aria-hidden="true" /></span>
          <span className="v15-tab-l">Menü</span>
        </button>
      </nav>

      <Sheet open={menu} onClose={() => setMenu(false)} title="Menü">
        <TumSayfalarV15 active={active} onGo={go} isAdmin={isAdmin} araclar={araclar} />
      </Sheet>
    </>
  );
};
