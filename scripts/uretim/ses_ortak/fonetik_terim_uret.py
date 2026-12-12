#!/usr/bin/env python3
"""Mikroorganizma / hastalık / ilaç adları → Türkçe Fonetik sözlüğü (H822, 2026-12-13). SES ÜRETMEZ, LLM/ağ yok.

Kaynak listeler `terim_listeleri/` (elle derlenir; MeDSor metninde geçsin geçmesin):
  bakteri.txt, mantar.txt, parazit.txt  "Cins tür" satırları → okunuş latince_ad kuralıyla (cins + tür Latince)
  virus.tsv, hastalik.tsv               yazım<TAB>okunuş (elle)
  ilac.txt (+ ilac_istisna.tsv)         İngilizce INN → Türkçe INN söyleyişi (ciprofloxacin → siprofloksasin)
Çıktı: ~/Türkçe Fonetik/veri/terimler_mikrobiyoloji.tsv (tr_fonetik `terimler*.tsv` olarak kendiliğinden yükler).
Ardından `fonetik_sozluk.py aktar` medsor'a (terim_okunus_trf.json) taşır; latince_ad cins listesini de bu dosyadan okur.

Kullanım:  fonetik_terim_uret.py            # üret + özet
           fonetik_terim_uret.py --goster ciprofloxacin "Vibrio vulnificus"
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fonetik_on  # noqa: E402
import latince_ad  # noqa: E402

LISTE = Path(__file__).resolve().parent / "terim_listeleri"
CIKTI = fonetik_on.YOL / "veri" / "terimler_mikrobiyoloji.tsv"


def _satirlar(ad: str):
    for s in (LISTE / ad).read_text(encoding="utf-8").splitlines():
        s = s.strip()
        if s and not s.startswith("#"):
            yield s


def ilac_oku(w: str) -> str:
    """İngilizce INN → Türkçe INN söyleyişi."""
    s = w.lower().replace("-", " ")
    for a, b in (("ph", "f"), ("th", "t"), ("ch", "k"), ("qu", "k"), ("x", "ks"), ("y", "i"), ("ae", "e"), ("w", "v")):
        s = s.replace(a, b)
    s = re.sub(r"c(?=[eiy])", "s", s)
    s = s.replace("c", "k")
    s = re.sub(r"([bcdfgklmnprstvz])\1", r"\1", s)        # penicillin → penisilin
    s = re.sub(r"(?<=[^aeiou])e\b", "", s)                  # -ine/-ide/-ate/-one/-ole sondaki e okunmaz
    s = re.sub(r"\bu", "u", s)
    return s


def uret() -> list[tuple[str, str, str]]:
    latince_ad.CINS_OKUNUS.clear()  # önceki çıktıyı okuyup kendini kopyalamasın (bayat okunuş kalıyordu)
    out: dict[str, tuple[str, str]] = {}
    for dosya, tur in (("bakteri.txt", "bakteri"), ("mantar.txt", "mantar"), ("parazit.txt", "parazit"),
                       ("bakteri_genis.txt", "bakteri"), ("mantar_genis.txt", "mantar"), ("parazit_genis.txt", "parazit")):
        if not (LISTE / dosya).exists():
            continue
        for s in _satirlar(dosya):
            p = s.split()
            g = latince_ad.cins_oku(p[0])
            out.setdefault(p[0].lower(), (g, tur))
            if len(p) > 1:
                out[s.lower()] = (f"{g} {latince_ad.tur_oku(p[1])}", tur)
    for dosya, tur in (("virus_genis.tsv", "virus"), ("hastalik_genis.tsv", "hastalik"), ("eponim_genis.tsv", "eponim"),
                       ("latince_genis.tsv", "latince"), ("virus.tsv", "virus"), ("hastalik.tsv", "hastalik"), ("eponim.tsv", "eponim"), ("ilac_istisna_genis.tsv", "ilac"), ("ilac_istisna.tsv", "ilac"), ("istisna_etken.tsv", ""), ("istisna.tsv", "")):
        if not (LISTE / dosya).exists():
            continue
        for s in _satirlar(dosya):
            if s.count("\t") != 1:
                print("atlandı (biçim):", dosya, s[:60]); continue
            a, o = s.split("\t")
            if tur in ("hastalik", "latince"):  # eponim değil: büyük harf okunuşa taşınmaz (Posteriyor → posteriyor)
                o = o.replace("İ", "i").replace("I", "ı").lower()
            out[a.lower()] = (o, tur or (out.get(a.lower()) or ("", "bakteri"))[1])
    for s in [x for d in ("ilac.txt", "ilac_genis.txt") if (LISTE / d).exists() for x in _satirlar(d)]:
        for w in s.split():
            out.setdefault(w.lower(), (ilac_oku(w), "ilac"))
    return [(a, o, t) for a, (o, t) in sorted(out.items()) if _gecerli(a, o, t)
            and (a != o.lower() or t in ("bakteri", "mantar", "parazit"))]


# Türkçe metinde sözcük olarak geçen yazımlar: sözlüğe girerse Türkçe cümleyi bozar (duran, ham, sever…)
TURKCE_SOZCUK = frozenset("duran ham sever ender ober eck kuru orf ana ara bal kan son tam".split())
_HARF = str.maketrans("cçğıöşüjyw", "kcgiosuciv")


def _kural_okunusu(a: str) -> str:
    """tr_fonetik Latince kural motorunun okunuşu: sözlük aynısını verirse girdi gereksizdir ve kuralın büyük harf/ek
    uyumunu bozar (Carcinomanın → karsinomun; H822 kök neden)."""
    sys.path.insert(0, str(fonetik_on.YOL))
    from tr_fonetik.latince import oner
    return " ".join(oner(w)[0] for w in a.split())


_KISA: set[str] | None = None


def _kisaltma_mi(a: str) -> bool:
    global _KISA
    if _KISA is None:
        fonetik_on._kur()
        _KISA = {k.upper().replace("-", " ") for k in (fonetik_on._n.sz.kisaltmalar if fonetik_on._n else {})}
    return a.upper() in _KISA or a.split()[0].upper() in _KISA and len(a.split()[0]) <= 5


def _gecerli(a: str, o: str, t: str) -> bool:
    """Okunuş değil çeviri olanları (psoriasis → sedef), kısaltmaları (gcs), Türkçe sözcükleri, tr_fonetik kuralının
    zaten verdiği okunuşları ve harf+vitamin biçimini (tr_fonetik "vitamin de" kuralı) ayıklar."""
    if re.fullmatch(r"vitamin [a-z]\d*", a):
        return False
    if t != "virus" and (re.search(r"\d", a) or _kisaltma_mi(a)):
        return False                            # CURB 65, ELISA: kısaltma katmanının işi (büyük harf eponim değil)
    if t in ("hastalik", "latince") and _kural_okunusu(a).lower() == o.lower():
        return False
    if a in TURKCE_SOZCUK or re.fullmatch(r"[^aeıioöuü ]{2,5}", a) and not re.match(r"h\dn\d", a):
        return False
    if t in ("hastalik", "latince"):
        y = re.sub(r"(ph|th|ch|ae|oe)", lambda m: m.group(0)[0], a.lower()).translate(_HARF)
        k = o.lower().translate(_HARF)
        if y[:3] != k[:3] and y[:2] != k[:2]:
            return False                        # çeviri: yazım okunmuyor, başka sözcük söyleniyor
        if t != "eponim" and re.sub(r"a$", "", y) == k:
            return False                        # lipoma → lipom: yazılı biçim zaten okunur
    return True


def main() -> None:
    if "--goster" in sys.argv:
        for w in sys.argv[sys.argv.index("--goster") + 1:]:
            p = w.split()
            print(w, "→", ilac_oku(w) if len(p) == 1 and w.islower() else
                  " ".join([latince_ad.cins_oku(p[0])] + [latince_ad.tur_oku(x) for x in p[1:]]))
        return
    kayit = uret()
    satir = ["# ÜRETİLİR: medsor scripts/uretim/ses_ortak/fonetik_terim_uret.py (kaynak listeler terim_listeleri/). Elle düzenleme orada.",
             "yazim\tokunus\ttur\tkaynak\tdurum"]
    satir += [f"{a}\t{o}\t{t}\tmedsor:mikrobiyoloji\ttaslak" for a, o, t in kayit]
    CIKTI.write_text("\n".join(satir) + "\n", encoding="utf-8")
    say: dict[str, int] = {}
    for _, _, t in kayit:
        say[t] = say.get(t, 0) + 1
    print(f"{CIKTI}: {len(kayit)} terim", say)


if __name__ == "__main__":
    main()
