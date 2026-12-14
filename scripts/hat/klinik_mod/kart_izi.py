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
  document.querySelectorAll("[data-iz]").forEach((el,i)=>{
    const a=document.createElement("a");
    const rol=el.getAttribute("data-karakter")||"";
    const resim=el.querySelector('svg[aria-label],img[alt]');
    const cizgi=Array.from(el.querySelectorAll("u[data-cikmis]"),u=>
      [u.dataset.cikmis,u.innerText.trim(),getComputedStyle(u).textDecorationLine.includes("underline")]);
    const veri=[i,el.dataset.iz,el.hasAttribute('data-bilgi'),rol,!!resim,cizgi];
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
                for hedef, metin, gorunur in (ek[0] if ek else []):
                    altlar.append([s, iz, hedef, metin, gorunur])
                if i in kutular:
                    raise ValueError(f"{iz} kartı iki sayfaya taşmış")
                r = l["from"]
                w, h = pg.rect.width, pg.rect.height
                kutular[i] = [s, iz, bilgi, rol, resim, [round(v/a, 5) for v,a in zip(r,(w,h,w,h))]]
                pg.delete_link(l)
        if not kutular or len(kutular) != beklenen:
            raise ValueError(f"Baskıda {len(kutular)}/{beklenen} kart bulundu")
        veri = json.dumps([kutular[i] for i in range(beklenen)], separators=(",", ":"))
        doc.xref_set_key(doc.pdf_catalog(), "MeDSorIz", pymupdf.get_pdf_str(veri))
        doc.xref_set_key(doc.pdf_catalog(), "MeDSorCizgi", pymupdf.get_pdf_str(json.dumps(altlar)))
        data = doc.tobytes(garbage=4, deflate=True)
    yol.write_bytes(data)


def oku(doc):
    tur, veri = doc.xref_get_key(doc.pdf_catalog(), "MeDSorIz")
    return json.loads(veri) if tur == "string" else []


def aralik(iz, P):
    """Daha önce plan() ile doğrulanan etiketi 1 tabanlı aralığa aç."""
    p, _, ar = iz.partition(".")
    a, _, b = ar.partition("-")
    return int(p), int(a or 1), int(b or a or len(P[int(p)-1]["cumleler"]))


def plan(kartlar, C):
    """data-iz='3' tüm paragraf, '3.2-5' kapalı cümle aralığı. Atlamaya izin verme."""
    hedef, roller, hata = {}, set(), []
    once = (0, 0, 0)
    son = None
    for s, iz, bilgi, rol, resim, r in kartlar:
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
