#!/usr/bin/env python3
"""Latince ikili adların (cins + tür) okunuşu — Kurul 3+ EMA okunuşu (H821, 2026-12-13).

Kök neden: terim_okunus yalnız "güçlü yabancı iz" (ph, th, ch, w, x, ae…) taşıyan sözcüğü Latince okutuyordu. Tür adlarının
çoğu bu izi taşımaz (vulnificus, enterocolitica, jejuni, saginata, catarrhalis) → EMA onları Türkçe harf kuralıyla okuyordu
("c" = c sesi). Kısaltılmış cins (V. cholerae, E. coli) hiç açılmıyor, "vee." diye okunuyordu.

Kural (sözcük listesi değil, bağlam):
  1. Cins adı (CINS listesi ya da terim sözlüğünde Latince okunuşu olan büyük harfli ad) + ardından küçük harfli sözcük
     → ikisi de Latince okunur: cins sözlükten (yoksa kuraldan), tür HER ZAMAN Latince kuraldan (c+e/i → s, c → k,
     g+e/i → j, ünlü arası s → z, ae/oe → e, y → i, çift ünsüz teke). Türkçe ek (cholerae'nin) korunur.
  2. Kısaltılmış cins "V. cholerae" → dersin metninde aynı türle ya da aynı baş harfle geçen tam cins adına açılır
     ("Vibriyo kolere"); bulunamazsa tüm Kurul 3 metinlerinde aynı türle geçen cinse.
  3. Serotip "O157:H7" → iki nokta okunmaz.
Kullanım: latince_ad.py "metin" [--ders k3-01-…]    ·   from latince_ad import uygula
"""
from __future__ import annotations

import re
import sys
from functools import lru_cache
from pathlib import Path

_d = Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
if str(_d) not in sys.path:
    sys.path.append(str(_d))
import kok as _kok  # noqa: E402

sys.path.insert(0, str(_kok.SCRIPTS / "uretim" / "sesli_anlatim"))
import terim_okunus  # noqa: E402

METIN = _kok.MEDS / "data" / "sesli_anlatim" / "metin"

# Kurul 3 metinlerinde geçen mikroorganizma / parazit / mantar cinsleri (2026-12-13 taraması, elle ayıklandı) + sık yakınları
CINS = frozenset("""
Acinetobacter Aeromonas Amanita Ancylostoma Ascaris Aspergillus Bacillus Bacteroides Bordetella Borrelia Brucella Brugia
Burkholderia Campylobacter Candida Chlamydia Chlamydophila Citrobacter Clonorchis Clostridioides Clostridium Coccidioides
Corynebacterium Cryptococcus Cryptosporidium Cyclospora Diphyllobothrium Dipylidium Echinococcus Edwardsiella Entamoeba
Enterobacter Enterobius Enterococcus Escherichia Fasciola Fasciolopsis Giardia Haemophilus Helicobacter Heterophyes
Histoplasma Hymenolepis Klebsiella Legionella Leishmania Leptospira Listeria Loa Mansonella Metagonimus Moraxella Mycobacterium
Mycoplasma Necator Neisseria Nocardia Onchocerca Pasteurella Plasmodium Plesiomonas Pneumocystis Proteus Pseudomonas
Rickettsia Salmonella Sarcoptes Schistosoma Serratia Shigella Staphylococcus Stenotrophomonas Streptococcus Streptomyces
Strongyloides Taenia Toxocara Toxoplasma Treponema Trichomonas Trichostrongylus Trichuris Trypanosoma Vibrio Wuchereria Yersinia
""".split())

def _sozluk_cinsleri() -> dict[str, str]:
    """Türkçe Fonetik mikrobiyoloji sözlüğündeki cinsler (H822): listede olmayan her cins de tanınır."""
    import fonetik_on
    f = fonetik_on.YOL / "veri" / "terimler_mikrobiyoloji.tsv"
    if not f.exists():
        return {}
    out = {}
    for s in f.read_text(encoding="utf-8").splitlines():
        p = s.split("\t")
        if len(p) > 2 and p[2] in ("bakteri", "mantar", "parazit") and " " not in p[0]:
            out[p[0].capitalize()] = p[1]
    return out


CINS_OKUNUS = _sozluk_cinsleri()
CINS = CINS | frozenset(CINS_OKUNUS)

# tür yerine geçen Türkçe/İngilizce sözcükler: ardından gelse de tür sayılmaz ("Salmonella ishali", "Brucella gibi")
TUR_DEGIL = frozenset("gibi ve veya ile ise da de ki için ama yani tipi türü türleri cinsi grubu enfeksiyonu enfeksiyonunda "
                      "toksini toksinini ishali sp spp".split())

TUR = r"[a-z]{2,}"
EK = r"(?:['’][a-zçğıöşü]+)?"


def tur_oku(w: str, ek: str = "") -> str:
    """Tür adı → Türkçe okunuş. Sözlükte (terim_okunus.json) varsa o (yerleşik söyleyiş: aeruginoza, dizanteriye,
    tüberkülozis); yoksa Latince kuralı. Türkçe ek metindeki söyleyişe göre yazıldığı için (cholerae'nın = "kolera"nın)
    ekli "-ae" "-a" okunur."""
    D = terim_okunus.sozluk()
    if w.lower() in D and D[w.lower()].lower() != w.lower():
        return D[w.lower()].lower()
    if ek and w.endswith("ae"):
        return tur_oku(w[:-1])
    s = w.lower()
    on = "ae" if s.startswith("ae") else ""   # aeruginosa → "aeruginoza" (baştaki ae korunur)
    s = s[len(on):]
    s = re.sub(r"^pneu", "pnö", s)
    s = re.sub(r"^pseu", "psö", s)
    s = re.sub(r"(?<=[a-z])(?:ae|oe)(?=[a-z])", "e", s)   # parahaemolyticus → parahemolitikus
    s = re.sub(r"g(?=[eiy])", "j", s)                      # monocytogenes → monositojenes, fragilis → frajilis
    s = re.sub(r"(?<=[aeiouy])s(?=[aeiouy])", "z", s)       # aeruginosa → aeruginoza, granulosus → granulozus
    s = terim_okunus.latince(s)
    return on + s


def cins_oku(w: str) -> str:
    if w in CINS_OKUNUS:
        return CINS_OKUNUS[w]
    D = terim_okunus.sozluk()
    if w.lower() in D and not re.search(r"[A-Z]{2}", D[w.lower()]):
        o = D[w.lower()]
        return ("İ" if o[:1] in "iI" else o[:1].upper()) + o[1:]
    s = terim_okunus.latince(w.lower())
    s = re.sub(r"(?<=[^aeiouy])i(?=[aeou])", "iy", s)        # Vibrio → Vibriyo, Giardia → Giardiya, Listeria → Listeriya
    return ("İ" if s[:1] == "i" else s[:1].upper()) + s[1:]   # Türkçe büyük İ (Ixodes → İksodes)


@lru_cache(maxsize=256)
def _ders_metni(ders: str | None) -> str:
    if not ders:
        return ""
    f = METIN / f"{ders}.md"
    return f.read_text(encoding="utf-8") if f.exists() else ""


@lru_cache(maxsize=1)
def _tum_ikililer() -> dict[str, set[str]]:
    """tür → o türle geçen cinsler (tüm Kurul 3+ metinleri)."""
    out: dict[str, set[str]] = {}
    for f in METIN.glob("k[3-9]-*.md"):
        for g, t in re.findall(rf"\b([A-Z][a-z]+)\s+({TUR})\b", f.read_text(encoding="utf-8")):
            if g in CINS:
                out.setdefault(t, set()).add(g)
    return out


def _cins_ac(harf: str, tur: str, ders: str | None, once: str = "") -> str | None:
    """Kısaltılmış cinsin açılımı. Biyoloji yazım kuralı: kısaltma, metinde EN SON anılan aynı baş harfli cinse aittir
    ("Şigellanın dört türü vardır: S. sonnei…"). Sıra: aynı paragrafta önce geçen cins (yazımı ya da okunuşu) → dersin
    metninde aynı türle geçen cins → derste o harfle tek cins → tüm Kurul 3 metinlerinde aynı türle geçen tek cins."""
    son = None
    for g in CINS:
        if g[0] != harf:
            continue
        for ad in {g, cins_oku(g)}:
            i = once.rfind(ad)
            if i >= 0 and (son is None or i > son[0]):
                son = (i, g)
    if son:
        return son[1]
    m = _ders_metni(ders)
    ayni = [g for g in re.findall(rf"\b({harf}[a-z]+)\s+{re.escape(tur)}\b", m) if g in CINS]
    if ayni:
        return ayni[0]
    adaylar = {g for g in re.findall(rf"\b({harf}[a-z]+)\b", m) if g in CINS}
    if len(adaylar) == 1:
        return adaylar.pop()
    genel = {g for g in _tum_ikililer().get(tur, set()) if g.startswith(harf)}
    return genel.pop() if len(genel) == 1 else None


# Kesme işaretsiz Türkçe ek alan yabancı kökler (sözlük eşlemesi "Leishmaniasiste", "Shigelloz" biçimini yakalamaz):
# kök değişir, ek olduğu gibi kalır. Kurul 3 taraması 2026-12-13.
KOK_OKUNUS = [
    (re.compile(r"\b([Ll])eishmaniasis"), lambda m: ("L" if m.group(1) == "L" else "l") + "eyşmanyazis"),
    (re.compile(r"\b([Ll])eishmania"), lambda m: ("L" if m.group(1) == "L" else "l") + "eyşmanya"),
    (re.compile(r"\bShigell"), lambda m: "Şigell"),
    (re.compile(r"\bshigell"), lambda m: "şigell"),
    (re.compile(r"\bShiga\b"), lambda m: "Şiga"),
    (re.compile(r"\bHashomer"), lambda m: "Haşomer"),
    (re.compile(r"\b[Bb]iofeedback"), lambda m: "biyofidbek"),
]

_IKILI = re.compile(rf"\b([A-Z][a-z]+)(\s+)({TUR})({EK})(?![\wçğıöşü])")
_KISA = re.compile(rf"\b([A-Z])\.\s?([A-Z]?{TUR})({EK})(?![\wçğıöşü])")  # S. Typhi (serotip büyük harfli)
_SEROTIP = re.compile(r"\b([OHK])(\d{1,3}):([HK])(\d{1,2})\b")


def uygula(metin: str, ders: str | None = None) -> str:
    metin = _SEROTIP.sub(r"\1\2 \3\4", metin)
    for rx, f in KOK_OKUNUS:
        metin = rx.sub(f, metin)

    def kisa(m: re.Match) -> str:
        g = _cins_ac(m.group(1), m.group(2), ders, m.string[:m.start()])
        if not g or m.group(2) in TUR_DEGIL:
            return m.group(0)
        return f"{cins_oku(g)} {tur_oku(m.group(2), m.group(3))}{m.group(3).lstrip(chr(39) + '’')}"
    metin = _KISA.sub(kisa, metin)

    def ikili(m: re.Match) -> str:
        g, bosluk, t, ek = m.groups()
        if g not in CINS or t in TUR_DEGIL:
            return m.group(0)
        D = terim_okunus.sozluk()
        if f"{g} {t}".lower() in D:  # sözlükteki ikili ad (Türkçe Fonetik mikrobiyoloji) önce
            return D[f"{g} {t}".lower()] + bosluk[1:] + ek.lstrip("'’")
        return f"{cins_oku(g)}{bosluk}{tur_oku(t, ek)}{ek.lstrip(chr(39) + '’')}"
    metin = _IKILI.sub(ikili, metin)
    # tek başına geçen cins adı (Vibrio enfeksiyonu, Klebsiella'da): yalnız cins okunuşu
    return re.sub(rf"\b({'|'.join(sorted(CINS, key=len, reverse=True))})({EK})(?![\wçğıöşü])",
                  lambda m: cins_oku(m.group(1)) + m.group(2).lstrip("'’"), metin)


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("metin")
    ap.add_argument("--ders")
    a = ap.parse_args()
    print(uygula(a.metin, a.ders))
