/**
 * İlaç atlası · ortak yazdırma motoru (her sayfa, her bölüm ve PDF oluşturucu bunu kullanır).
 *
 * Neden ayrı motor: site renkleri CSS dosyasından değil JS ile satır içi gelir (utils/appearance.ts) → yazdırma çerçevesinde
 * belirteçler tanımsızdı; ayrıca tüm sayfa stillerini (~40 dosya) kopyalamak ağır ve karanlık temayı da taşıyordu.
 * Burada: (1) yalnız `.ia`/`.ekm` kuralları süzülüp önbelleğe alınır, (2) sabit açık baskı paleti verilir,
 * (3) baskı kipi açılıp React'in katlı listeleri/cevapları açması beklenir, (4) gizli iframe'den yazdırılır, sonra silinir.
 */
import { baskiModu } from './ilacVeri';

let cssOnbellek: string | null = null;
const ILGILI = /(^|[\s,>+~(])\.(ia|ekm|v15-card)\b|\.ia-|\.ekm-/;

function kuralSuz(kurallar: CSSRuleList): string {
  let out = '';
  for (const r of Array.from(kurallar)) {
    if (r instanceof CSSStyleRule) {
      if (ILGILI.test(r.selectorText)) out += r.cssText;
    } else if ('cssRules' in r && (r as CSSGroupingRule).cssRules) {
      const ic = kuralSuz((r as CSSGroupingRule).cssRules);
      if (!ic) continue;
      const bas = r.cssText.slice(0, r.cssText.indexOf('{'));
      out += `${bas}{${ic}}`;
    } else if (r instanceof CSSFontFaceRule) {
      out += r.cssText;
    }
  }
  return out;
}

/** Sayfadaki stillerden yalnız atlası ilgilendiren kurallar (bir kez hesaplanır; ~40 dosya yerine birkaç yüz kural) */
function ilgiliCss(): string {
  if (cssOnbellek) return cssOnbellek;
  let css = '';
  for (const s of Array.from(document.styleSheets)) {
    try { css += kuralSuz(s.cssRules); } catch { /* başka kökenden stil: atla */ }
  }
  cssOnbellek = css;
  return css;
}

/** Sabit açık baskı paleti: ekran teması (karanlık dahil) ne olursa olsun kâğıtta okunur, renk kodları korunur */
const PALET = `:root,html{--color-ink:#14181f;--color-ink-2:#3a4450;--color-ink-3:#66717d;--color-line:#d6dce2;--color-line-soft:#e6eaee;
--color-field:#f1f3f5;--color-surface:#fff;--color-canvas:#fff;--color-white:#fff;--color-accent:#2f6f62;--color-accent-soft:#e3efeb;
--color-on-accent:#fff;--color-ok:#2e7d4f;--color-ok-soft:#e3f2e8;--color-bad:#b23b3b;--color-bad-soft:#f8e4e4;--color-warn:#a8701a;
--color-warn-soft:#fbefd8;--color-ai:#6a4fb3;--color-ai-soft:#ece7f8;--color-clinic:#2a6aa8;--color-clinic-soft:#e3eef8;color-scheme:light}`;

const baskiCss = (yon: 'dikey' | 'yatay') => `${PALET}
@page{size:A4 ${yon === 'yatay' ? 'landscape' : 'portrait'};margin:13mm 11mm}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact;animation:none!important;transition:none!important}
html,body{background:#fff!important;color:var(--color-ink);margin:0;font:10.5pt/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.ia-pdf-ust{display:flex;justify-content:space-between;gap:12px;font-size:8pt;color:#66717d;border-bottom:1px solid #d6dce2;padding-bottom:4px;margin-bottom:10px}
.ekm{max-width:none!important;padding:0!important;gap:12px!important}
.v15-card{box-shadow:none!important;background:#fff!important;border:1px solid #d6dce2}
.ia-bolum,.ia-satirlar>li,.ia-soru,.ia-aile-kutu,.ia-res-kart,.ia-baski-ilac,tr,.ia-hizli li,.ia-dugum{break-inside:avoid}
.ia-bant,h1,h2,h3{break-after:avoid}
.ia-tablo-kap{overflow:visible!important;border:0!important}.ia-tablo{min-width:0!important;font-size:9pt}
.ia-tablo thead th,.ia-tablo tbody th,.ia-kartnav{position:static!important}
.ia-satir-ayirt{-webkit-line-clamp:unset!important;display:block!important}
.ia-ilacbag{text-decoration:none!important;color:inherit!important}
.ia-baski{box-shadow:none!important;padding:0!important;border-radius:0!important}
.ia-baski-kapak{min-height:80vh}`;

const kac = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] as string));
// arka plandaki sekmede rAF durur: zaman aşımıyla yine de ilerle (React baskı kipini işlesin diye kısa bekleme)
const ikiKare = () => new Promise<void>((ok) => { const t = setTimeout(ok, 80); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); ok(); })); });

/** Ekrana özgü öğeleri temizler; cevap/şık düğmeleri metin olarak kalır */
function temizle(kopya: HTMLElement) {
  kopya.querySelectorAll('details').forEach((d) => d.setAttribute('open', ''));
  kopya.querySelectorAll('.ia-soru-sik button, .ia-test-sec button').forEach((b) => {
    const d = document.createElement('div');
    d.className = b.className;
    while (b.firstChild) d.appendChild(b.firstChild);
    b.replaceWith(d);
  });
  kopya.querySelectorAll('.ia-yazdirma-yok, .ia-kartnav, .ia-isaret, .ia-dinle, .ia-oynat, .ia-dahafazla, .ia-arama, .ia-pdf, .ia-bant-pdf, .ia-fav, .ia-oncesonra, .ia-sonfav, .ia-modlar, button, input, select, audio').forEach((e) => e.remove());
}

let suruyor = false;
/**
 * `kaynak` (ya da bir seçici) içeriğini yazdırır. `hazirla` verilirse baskı kipi açıkken çağrılır (ör. PDF oluşturucuda tam liste).
 * Tarayıcının yazdırma penceresi açılır; hedef "PDF olarak kaydet" seçilince dosya iner.
 */
export async function yazdir(kaynak: Element | string | null, baslik: string, opt: { yon?: 'dikey' | 'yatay'; ust?: boolean } = {}) {
  if (suruyor) return;
  suruyor = true;
  try {
    baskiModu(true);
    await ikiKare();
    await ikiKare();
    const el = typeof kaynak === 'string' ? document.querySelector(kaynak) : kaynak;
    if (!el) return;
    const kopya = el.cloneNode(true) as HTMLElement;
    baskiModu(false);
    temizle(kopya);
    document.getElementById('ia-pdf-cerceve')?.remove();
    const f = document.createElement('iframe');
    f.id = 'ia-pdf-cerceve';
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:794px;height:10px;border:0;opacity:0;pointer-events:none;';
    document.body.appendChild(f);
    const w = f.contentWindow, doc = f.contentDocument;
    if (!w || !doc) return;
    const tarih = new Date().toLocaleDateString('tr-TR');
    doc.open();
    doc.write(`<!doctype html><html lang="tr" data-theme="light"><head><meta charset="utf-8"><title>${kac(baslik)}</title>
<style>${ilgiliCss()}${baskiCss(opt.yon || 'dikey')}</style></head><body>
${opt.ust === false ? '' : `<div class="ia-pdf-ust"><span>MeDSor · Farmakoloji İlaç Atlası</span><span>${kac(baslik)} · ${tarih}</span></div>`}
${kopya.outerHTML}</body></html>`);
    doc.close();
    await (doc.fonts?.ready ?? Promise.resolve());
    await new Promise((ok) => setTimeout(ok, 120));
    const sil = () => setTimeout(() => f.remove(), 1000);
    w.addEventListener('afterprint', sil, { once: true });
    w.focus();
    w.print();
  } finally {
    baskiModu(false);
    suruyor = false;
  }
}
