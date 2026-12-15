"""Konuşma → baskıdaki kart. Geçici bağlantıların gerçek PDF kutularını kullan."""
import json
import re
import hashlib
import shutil

import pymupdf
from baglam_vurgu import kelimeler, icinde

ONCELIK = re.compile(r"\b(?:en\s+(?:iyi|sık|etkili|güçlü|önemli|özgül|duyarlı|güvenli|yaygın|fazla|yüksek|az)|ilk\s+(?:tercih|seçenek|basamak)|altın\s+standart)\w*\b", re.I)
IZ = "https://medsor.invalid/kart/"
# Tarayıcı yalnız yerel HTML basar. URI bir yer imi, ağ isteği yapılmaz.
BETIK = """
<script>
window.addEventListener("load", () => {
  const gorunur = x => {
    const r=x.getBoundingClientRect();
    return r.width>=28 && r.height>=28 && x.getClientRects().length &&
      getComputedStyle(x).visibility!=="hidden" && +getComputedStyle(x).opacity>0 &&
      (x.localName==="img" ? x.naturalWidth>0 && x.alt.trim() :
       x.getAttribute("aria-label").trim() && x.querySelector("path,circle,rect,polygon,ellipse,line,polyline"));
  };
  document.querySelectorAll("[data-iz],[data-spot]").forEach((el,i)=>{
    const a=document.createElement("a");
    const rol=el.getAttribute("data-karakter")||"";
    const resim=Array.from(el.querySelectorAll('svg[aria-label],img[alt]')).some(gorunur);
    const sayfa=el.closest("section.sayfa");
    const sorun=[];
    const spot=el.hasAttribute('data-spot');
    if(spot && (!sayfa?.classList.contains('spot-ozet') || el.hasAttribute('data-iz') ||
        !el.matches('article') || el.querySelector('u[data-cikmis]') ||
        sayfa.scrollHeight>sayfa.clientHeight+2 || sayfa.scrollWidth>sayfa.clientWidth+2))
      sorun.push("Spot ayrı özet sayfasında taşmadan, ses veya soru bağı olmadan yer almalı");
    if(rol && sayfa){
      const img=el.querySelector("img[alt]");
      if(!img || !gorunur(img) || Math.min(img.naturalWidth,img.naturalHeight)<256 ||
          Math.min(img.getBoundingClientRect().width,img.getBoundingClientRect().height)<110 ||
          !/^sahne_[0-9]+[.](png|jpg|jpeg|webp)$/i.test(img.getAttribute("src")||"") ||
          el.dataset.referans!=="ikili-2.jpeg")
        sorun.push("Karakter için ikili-2.jpeg referanslı özgün sahne_NN.png ve data-referans gerekli. SVG veya pafta kullanma.");
    }
    if(sayfa && (el.offsetHeight>834 || el.scrollWidth>el.clientWidth+2)){
      sorun.push("kart "+el.offsetWidth+"×"+el.offsetHeight+" px");
    }
    el.querySelectorAll("svg,img").forEach(g=>{
      const y=g.parentElement, st=getComputedStyle(y);
      if(!st.display.includes("flex") || st.flexDirection!=="row" || st.flexWrap!=="nowrap")return;
      for(const t of y.children){
        if(t!==g && t.textContent.trim().length>60 && t.getBoundingClientRect().width<100)
          sorun.push("çizim "+Math.round(g.getBoundingClientRect().width)+" px, metin "+Math.round(t.getBoundingClientRect().width)+" px. Yan yana düzende .yan-yana kullan veya metni alta al");
      }
    });
    const cizgi=Array.from(el.querySelectorAll("u[data-cikmis]"),u=>
      [u.dataset.cikmis,u.innerText.trim(),getComputedStyle(u).textDecorationLine.includes("underline")]);
    const veri=[i,spot?"spot:"+el.dataset.spot:el.dataset.iz,el.hasAttribute('data-bilgi'),rol,!!resim,cizgi,sorun];
    a.href="https://medsor.invalid/kart/"+encodeURIComponent(JSON.stringify(veri));
    if(getComputedStyle(el).position==='static') el.style.position="relative";
    a.style.cssText="position:absolute;inset:0;display:block;overflow:hidden;line-height:1px;font-size:1px;color:transparent";
    a.textContent=" ";
    el.appendChild(a);
  });
});
</script>"""


def referanslar(hedef, kaynak):
    """Paftaları yalnız görsel üretecek kişinin yerel klasörüne ilet."""
    hedef.mkdir(exist_ok=True)
    for i, f in enumerate(sorted(kaynak.glob("*.jpeg")), 1):
        if not f.is_file():
            continue
        g = hedef / f"ikili-{i}.jpeg"
        if not g.is_file() or hashlib.sha256(g.read_bytes()).digest() != hashlib.sha256(f.read_bytes()).digest():
            shutil.copyfile(f, g)
    shutil.copyfile(kaynak / "KARAKTER.md", hedef / "KARAKTER.md")


def sahne_dogrula(html, klasor, referans):
    """Referans kopyası ve tekrarlı sahne baskıya girmesin."""
    yollar = re.findall(r"""<img\b[^>]*?\bsrc=["'](sahne_\d+\.(?:png|jpe?g|webp))["']""", html, re.I)
    if not yollar:
        return
    def ozet(f):
        return hashlib.sha256(f.read_bytes()).digest()
    sabit = {ozet(f) for f in referans.glob("*.jpeg")}
    yerel = klasor / "referans" / "ikili-2.jpeg"
    if not yerel.is_file() or ozet(yerel) not in sabit:
        raise ValueError("Özgün karakter referansı eksik veya değişmiş")
    gorulen = set()
    for ad in yollar:
        f = klasor/ad
        if not f.is_file():
            raise ValueError("Sahne dosyası eksik: " + ad)
        damga = ozet(f)
        if damga in sabit or damga in gorulen:
            raise ValueError("Referans paftası veya tekrarlı sahne kullanılamaz: " + ad)
        gorulen.add(damga)


def gom(yol, beklenen):
    """Geçici bağlantıları temizle. Konumlar PDF özetiyle birlikte denetlenir."""
    from urllib.parse import unquote
    kutular, altlar = {}, []
    with pymupdf.open(yol) as doc:
        for s, pg in enumerate(doc, 1):
            for l in pg.get_links():
                uri = l.get("uri", "")
                if not uri.startswith(IZ):
                    continue
                i, iz, bilgi, rol, resim, *ek = json.loads(unquote(uri[len(IZ):]))
                if len(ek)>1 and ek[1]:
                    raise ValueError(f"s{s} {iz} baskı yerleşimi: " + "; ".join(ek[1]))
                for hedef, metin, gorunur in (ek[0] if ek else []):
                    altlar.append([s, iz, hedef, metin, gorunur])
                if i in kutular:
                    ilk = kutular[i][0]
                    if ilk == s:
                        raise ValueError(f"{iz} kartının s{s} üzerinde birden çok bağlantı kutusu var")
                    raise ValueError(f"{iz} kartı s{ilk} ve s{s} üzerinde bölündü. "
                                     "Görselin width ve flex değerini, kalan metin enini ve kart yüksekliğini denetle.")
                r = l["from"]
                w, h = pg.rect.width, pg.rect.height
                kutular[i] = [s, iz, bilgi, rol, resim, [round(v/a, 5) for v,a in zip(r,(w,h,w,h))]]
                pg.delete_link(l)
        if not kutular or len(kutular) != beklenen:
            raise ValueError(f"Baskıda {len(kutular)}/{beklenen} kart bulundu")
        satirlar = [kutular[i] for i in range(beklenen)]
        spot = [x for x in satirlar if x[1].startswith("spot:")]
        veri = json.dumps([x for x in satirlar if not x[1].startswith("spot:")], separators=(",", ":"))
        if spot:
            doc.xref_set_key(doc.pdf_catalog(), "MeDSorSpot", pymupdf.get_pdf_str(json.dumps(spot)))
        doc.xref_set_key(doc.pdf_catalog(), "MeDSorIz", pymupdf.get_pdf_str(veri))
        doc.xref_set_key(doc.pdf_catalog(), "MeDSorCizgi", pymupdf.get_pdf_str(json.dumps(altlar)))
        data = doc.tobytes(garbage=4, deflate=True)
    yol.write_bytes(data)


def soru_gorseli_gorunur(pg):
    """PDF üzerinde yalnız soluk zemin kalan, taşan veya boş rasterları kabul etme."""
    for image in pg.get_image_info():
        rect = pymupdf.Rect(image["bbox"]) & pg.rect
        if min(rect.width,rect.height,image["width"],image["height"]) < 28:
            continue
        pix = pg.get_pixmap(clip=rect,colorspace=pymupdf.csGRAY,alpha=False)
        values = sorted(pix.samples)
        if not values:
            continue
        # Az sayıdaki kenar pikseli veya beyaz fon tek başına içerik değildir.
        ink = [v for v in values if v < 245]
        if len(ink) >= len(values)*.05 and ink[-len(ink)//20] - ink[len(ink)//20] >= 38:
            return True
    return False


def gorsel_kontrol(kartlar, sayfa_sayisi, resimli_sorular=()):
    """Birleşik sahne tek görseldir. Karakterli her kart tek sahne taşır."""
    hatalar = []
    eksik = sorted(set(range(1, sayfa_sayisi + 1)) - {k[0] for k in kartlar if k[4]} - set(resimli_sorular))
    if eksik:
        hatalar.append(f"Özgün açıklamalı mini görsel eksik, sayfalar {eksik}")
    adet = sum(bool(k[3] and k[4]) for k in kartlar)
    if not 2 <= adet <= 10:
        hatalar.append(f"Karakterli sahne sayısı {adet}, ders başına 2–10 gerekli")
    return hatalar


def oku(doc):
    tur, veri = doc.xref_get_key(doc.pdf_catalog(), "MeDSorIz")
    return json.loads(veri) if tur == "string" else []


def spotlar(doc):
    tur, veri = doc.xref_get_key(doc.pdf_catalog(), "MeDSorSpot")
    return json.loads(veri) if tur == "string" else []


def spot_kontrol(spot, son, adet):
    """Tekrar kartları anlatımın özgün zaman bağını değiştirmez."""
    sayfalar = sorted({x[0] for x in spot})
    hatalar = []
    if not sayfalar or sayfalar != list(range(son-len(sayfalar)+1, son+1)):
        hatalar.append("Spot bilgileri son tekrardan sonra ve ilk sorunun hemen önüne koy")
    for s, iz, _, _, _, r in spot:
        no = iz.removeprefix("spot:").split()
        if not no or not all(t.isdecimal() and 1 <= int(t) <= adet for t in no):
            hatalar.append(f"s{s} geçersiz spot kaynağı {iz}")
        if not (0 <= r[0] < r[2] <= 1 and 0 <= r[1] < r[3] <= 1):
            hatalar.append(f"s{s} taşan spot kartı")
    return hatalar


def aralik(iz, P):
    """Daha önce plan() ile doğrulanan etiketi 1 tabanlı aralığa aç."""
    p, _, ar = iz.partition(".")
    a, _, b = ar.partition("-")
    return int(p), int(a or 1), int(b or a or len(P[int(p)-1]["cumleler"]))


def cozumler(doc):
    return {i+2 for i, pg in enumerate(doc) if re.match(r"^Soru \d+\s", pg.get_text())}

def plan(kartlar, C, cozum=()):
    """data-iz='3' tüm paragraf, '3.2-5' kapalı cümle aralığı. Atlamaya izin verme."""
    hedef, roller, hata = {}, set(), []
    once = (0, 0, 0)
    son = None
    for s, iz, bilgi, rol, resim, r in kartlar:
        if s in cozum and once[2] not in cozum:
            once = (0, 0, once[2])
        elif once[2] in cozum and s not in cozum:
            hata.append(f"s{s} soru bölümünden sonra anlatım")

        m = re.fullmatch(r"([1-9]\d*)(?:\.([1-9]\d*)(?:-([1-9]\d*))?)?", iz)
        if not m or int(m[1]) > len(C):
            hata.append(f"s{s} geçersiz paragraf {iz}")
            continue
        p = int(m[1])
        a, b = int(m[2] or 1), int(m[3] or m[2] or len(C[p-1]))
        if a > b or b > len(C[p-1]):
            hata.append(f"s{s} geçersiz aralık {iz}")
            continue
        if not (0 <= r[0] < r[2] <= 1 and 0 <= r[1] < r[3] <= 1):
            hata.append(f"s{s} sayfa dışında {iz}")
        if (p, a) <= once[:2] or s < once[2]:
            hata.append(f"s{s} anlatım sırası bozuk {iz}")
        if son and s == once[2]:
            if r[3] <= son[1] or (abs(r[1]-son[1]) < .025 and r[2] <= son[0]):
                hata.append(f"s{s} kart yerleşimi sesin tersine gidiyor {iz}")
        son = r
        once = (p, b, s)
        if rol:
            if not resim or set(rol.split()) - {"kadin", "erkek"}:
                hata.append(f"s{s} karakter için açıklamalı çizim gerekli")
            else:
                roller.update(rol.split())
        for j in range(a, b+1):
            if (p-1,j-1) in hedef:
                hata.append(f"s{s} tekrarlı cümle {p}.{j}")
            hedef[p-1, j-1] = (s, r)
            if not bilgi and ONCELIK.search(C[p-1][j-1]):
                hata.append(f"s{s} {p}.{j} üstünlük/tercih için bilgi kartı gerekli")
    eksik = [f"{p+1}.{j+1}" for p, grup in enumerate(C) for j in range(len(grup)) if (p,j) not in hedef]
    if eksik:
        hata.append("kartsız cümle " + ", ".join(eksik[:8]))
    if roller != {"kadin", "erkek"}:
        hata.append("ders genelinde kadın ve erkek referanslarıyla özgün sahne gerekli")
    return hedef, hata


def konum(tk, sy, alan):
    """Sadece onaylı bölgedeki sözcükler. Geçişte kartı koru, kelime uydurma."""
    w = kelimeler(tk, sy, [alan])
    if not w:
        return None
    satir = []
    for md in sy.maddeler:
        for r in md["satirlar"]:
            x, y, u, v = sy.n(r)
            if any(icinde(e[2:], (x,y,u,v)) for e in w):
                satir.append([max(alan[0], x), max(alan[1], y), min(alan[2], u), min(alan[3], v)])
    return {"t":"metin" if satir else "kelime", "l":satir, "w":w}

def sinav_cizgileri(doc, P):
    """Yıldız bazen bilginin hemen ardından gelen uyarı cümlesindedir."""
    tur, veri = doc.xref_get_key(doc.pdf_catalog(), "MeDSorCizgi")
    gereken = {f"{i}.{j}" for i,p in enumerate(P,1) for j,x in enumerate(p["cikmis"],1) if x}
    hata, kayit = [], []
    for s, iz, hedef, metin, gorunur in (json.loads(veri) if tur == "string" else []):
        p,a,b = aralik(iz,P)
        if hedef not in gereken:
            hata.append(f"s{s} {hedef} yinelenmiş veya doğrulanmış ★ yok")
            continue
        i,j = map(int,hedef.split("."))
        if i != p or not (a <= j <= b+1):
            hata.append(f"s{s} {hedef} yanlış anlatım kartında")
        if not gorunur or not metin or re.fullmatch(r"★|sınavda soruldu|çıkmış soru",metin,re.I):
            hata.append(f"s{s} {hedef} ölçülen bilginin altını çiz")
        gereken.remove(hedef)
        kayit.append([s,hedef,metin])
    hata.extend(f"{x} ölçülen bilginin altı çizilmemiş" for x in sorted(gereken))
    return kayit,hata
