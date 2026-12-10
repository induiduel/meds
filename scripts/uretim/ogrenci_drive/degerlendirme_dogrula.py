#!/usr/bin/env python3
"""Ders değerlendirme paketi kapısı (orijinal PDF + öğrenci notu + hoca sesi, kural 21; 2026-10-27).

  .venv-ocr/bin/python scripts/uretim/ogrenci_drive/degerlendirme_dogrula.py <ders> --pdf ORIJINAL.pdf

HATA:  öğrenci notu / bilgi atomu kanıtı slaytta birebir yok · çıkmış soru bankada yok ya da elle doğrulanmamış ·
       çıkmış kanıtı slaytta yok · slaytta geçen kısaltmanın sözlükte açılımı yok · hoca vurgusunda zaman/sayfa eksik
UYARI: sayfasında hiç bilgi paketi olmayan slayt (kapak hariç)
LLM yok; yalnız metin karşılaştırması.
"""
from __future__ import annotations
# Konum-bağımsız kök (2026-11-16): sabit parents[N] yerine scripts/kok.py (dosya taşınsa da doğru).
import sys as _sys
from pathlib import Path as _Path
_d = _Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
if str(_d) not in _sys.path:
    _sys.path.append(str(_d))
import kok as _kok  # noqa: E402

import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path

import pymupdf

sys.path.insert(0, str(_kok.SCRIPTS / "uretim" / "sesli_anlatim"))
import kisaltma_sozlugu as KS  # noqa: E402  (kısaltma adayı kuralı tek kaynak)

MEDS = _kok.MEDS
DEPO = MEDS.parent / "meds_database_v2" / "ders_bilgi"


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKC", s).replace("İ", "i").replace("I", "ı").lower()
    s = re.sub(r"[«»“”\"'’→•–—\uf000-\uf8ff\u25aa-\u25ff\u2190-\u21ff\u27f0-\u27ff\u2794-\u27bf✓]", " ", s)  # madde imi + ok glifleri (H495) yok sayılır
    s = re.sub(r"\s*([/(),:])\s*", r"\1", s)  # "Gpi/ SNr" = "Gpi/SNr"
    return re.sub(r"\s+", " ", s).strip()


def bilinmeyen_kisaltma(pdf: str) -> list[str]:
    """Slaytlarda geçip kısaltma sözlüğünde olmayan kısaltmalar (kapı + E0 ön taraması aynı kod)."""
    eksik: list[str] = []
    kis = json.loads((MEDS / "src/data/kisaltma_sozluk.json").read_text(encoding="utf-8"))
    for s, sf in enumerate(pymupdf.open(pdf), 1):
        metin = sf.get_text()
        ilk = re.sub(r"\s+", "", metin.strip().split("\n", 1)[0]).upper()  # harf aralıklı başlık ("KAYN AKLAR") da yakalanır (H515)
        if re.match(r"\s*(Kaynaklar|Kaynakça|Kaynak|References)\b", metin) or ilk.startswith(("KAYNAK", "REFERENCES", "OKUMALISTESI")):
            continue  # kaynakça sayfası: yazar baş harfleri (MG, DS) kısaltma değildir (H510)
        # H515: tasarım PDF'lerinde harf aralıklı başlıklar ("Y A N I TL A R", "DS M - 5 - T R") kısaltma gibi görünür;
        # ardışık ≥4 kısa büyük harf parçası (1–2 harf, araya "-" girebilir) tek başlık sayılır ve adaylardan çıkarılır.
        metin_k = re.sub(r"(?:(?<!\S)[A-ZÇĞİÖŞÜ]{1,2}(?:\s+-)?\s+){3,}[A-ZÇĞİÖŞÜ]{1,5}(?!\S)", " ", metin)
        # Aynı neden: harf aralığı düzensiz de olabilir ("YAN ITLAR", "ALEKS IT IMI") → TAMAMI büyük harf olan satırlar
        # (başlık/üst yazı) aday taramasından çıkarılır; kısaltma satır içinde küçük harfli metinle birlikte aranır.
        metin_k = "\n".join(l for l in metin_k.split("\n") if re.search(r"[a-zçğıöşü]", l))
        # Karyotip yazımı ("46,XX", "47,XXY") kısaltma değildir (H543 eki, k2-26 s84).
        metin_k = re.sub(r"\b\d{2},\s*[XY]{1,4}\b", " ", metin_k)
        # Atıf satırındaki yazar baş harfleri ("Yates GP, Feldman MD.") kısaltma değildir (H510 ile aynı kök).
        metin_k = re.sub(r"\b[A-ZÇĞİÖŞÜ][a-zçğıöşü]+(?:-[A-ZÇĞİÖŞÜ][a-zçğıöşü]+)? [A-ZÇĞİÖŞÜ]{1,3}(?=[,.;])", " ", metin_k)
        # Slayt altındaki kaynak satırı ("Guan B, et al. BMJ Open. 2023;13:e075049.") dergi adı taşır, ders kısaltması değildir (H548).
        metin_k = "\n".join(l for l in metin_k.split("\n") if not (re.search(r"\bet al\b", l) and re.search(r"\b(?:19|20)\d{2}\s*;\s*\d+", l)))
        for k in set(re.findall(r"(?<![\wçğıöşü])([A-ZÇĞİÖŞÜ]{2,5})(?![\wçğıöşü])", metin_k)):
            if k not in kis and KS.kisaltma_mi(k):
                eksik.append(f"s{s}: kısaltma '{k}' sözlükte yok")
    return eksik


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("ders")
    ap.add_argument("--pdf", required=True)
    ap.add_argument("--kisaltma-on", action="store_true", help="E0 ön taraması: yalnız sözlükte olmayan slayt kısaltmaları (paket gerekmez; H807)")
    ap.add_argument("--duzelt", action="store_true", help="mekanik onarım: başlıkla örtüşen maddeyi başa al (H648), paketi yaz, sonra denetle (H807)")
    a = ap.parse_args()
    if a.kisaltma_on:
        eksik = bilinmeyen_kisaltma(a.pdf)
        for x in eksik:
            print("HATA ", x)
        print(f"{a.ders}: {len(eksik)} kısaltma sözlükte yok (src/data/kisaltma_sozluk.json — yazar değil ana oturum ekler)")
        return 1 if eksik else 0
    pyol = DEPO / a.ders / "degerlendirme" / "paket.json"
    paket = json.loads(pyol.read_text(encoding="utf-8"))
    if a.duzelt:
        sys.path.insert(0, str(MEDS / "scripts" / "uretim" / "ders_analizi"))
        from uret import _kelime_govde as _kg  # noqa: E402
        n = 0
        for b in paket["bilgi_paketleri"]:
            m = b.get("maddeler") or []
            if not (b.get("baslik") and m) or len(_kg(b["baslik"]) & _kg(m[0])) >= 2:
                continue
            i = next((j for j, x in enumerate(m) if len(_kg(b["baslik"]) & _kg(x)) >= 2), None)
            if i:
                m.insert(0, m.pop(i))
                n += 1
                print(f"DÜZELTİLDİ {b.get('id')}: madde {i + 1} başa alındı → {m[0][:70]}")
        if n:
            pyol.write_text(json.dumps(paket, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    # H543: bazı PDF'lerde içi boş madde imi (Wingdings "o") pymupdf metninde satır başında "o" harfi olarak gelir
    # ("oMZ %62", "oPPP2R2B geni"); pdftotext'te yok. Satır başındaki bu imi büyük harf/rakam/% öncesinde siler.
    # Kanıt da aynı temizlikten geçer (simetrik): eski kanıtlar imi "oLIS1" diye taşıyabilir (k2-08).
    _imsiz = lambda t: re.sub(r"(?:(?<=\s)|^)o(?=[A-ZÇĞİÖŞÜ0-9%])", "", t)  # noqa: E731
    sayfa = {i + 1: norm(_imsiz(p.get_text())) for i, p in enumerate(pymupdf.open(a.pdf))}
    hata, uyari = [], []

    def slaytta(s: int, metin: str) -> bool:
        return norm(_imsiz(metin)) in sayfa.get(s, "")

    for n in paket["ogrenci_notlari"]:
        if n.get("resim") and not n["hedef"]:
            continue  # metni olmayan resim sayfası: açıklama "not" alanında
        if not slaytta(n["s"], n["hedef"]):
            hata.append(f"öğrenci notu s{n['s']}: hedef slaytta yok → {n['hedef'][:60]}")
    for at in paket["atomik_bilgi_envanteri"]["atomlar"]:
        if at.get("gorsel") and len(sayfa.get(at["s"], "")) < 60:
            continue  # metni olmayan görsel sayfa: kanıt görüntüden okunmuş (ders işçisi gorsel_kanit)
        if not slaytta(at["s"], at["kanit"]):
            hata.append(f"atom {at['id']}: kanıt s{at['s']}'de yok → {at['kanit'][:60]}")

    banka = json.loads(_kok.CIKMIS.read_text(encoding="utf-8"))
    banka = {q["id"] for q in (banka if isinstance(banka, list) else banka["questions"])}
    ck = json.loads((MEDS / paket["cikmis"]["kaynak"]).read_text(encoding="utf-8"))
    for q in ck["q"]:
        if q["id"] not in banka:
            hata.append(f"çıkmış {q['id']}: bankada yok")
        if not q.get("kaynak"):
            hata.append(f"çıkmış {q['id']}: ham sınav belgesindeki yeri (kaynak) yazılmamış (H83)")
        if not q.get("dogrulandi") or not q.get("s"):
            hata.append(f"çıkmış {q['id']}: elle doğrulanmamış / slayt yok")
        elif q.get("kanit_goruntu") and len(sayfa.get(q["s"], "")) < 60:
            continue  # metni olmayan görsel sayfa (atom kuralının eşi, H547): kanıt görüntüden okunmuş, kanit_goruntu'da yazılı
        elif not slaytta(q["s"], q["kanit"].split(" (")[0].split(" → ")[0]):
            hata.append(f"çıkmış {q['id']}: kanıt s{q['s']}'de yok")
    for at in paket["atomik_bilgi_envanteri"]["atomlar"]:
        for i in at.get("cikmis", []):
            if i not in banka:
                hata.append(f"atom {at['id']}: çıkmış {i} bankada yok")

    hata += bilinmeyen_kisaltma(a.pdf)
    for v in paket.get("hoca_vurgulari", []):
        if not (v.get("t") is not None and v.get("s") and v.get("alinti")):
            hata.append(f"hoca vurgusu eksik alan: {v}")
        elif v.get("konu") and not slaytta(v["s"], v["konu"]):
            hata.append(f"hoca vurgusu s{v['s']}: konu slaytta yok → {v['konu'][:60]}")
    # H648 (2026-11-24): kazanım metni bilgi paketinin İLK maddesinden türetilir ve ders analizi kapısı başlıkla ≥2 ortak
    # kök ister; bu kural burada denetlenmiyordu → hata ancak çıkmış analizi aşamasında, E1 yazarı gittikten sonra çıkıyordu.
    sys.path.insert(0, str(MEDS / "scripts" / "uretim" / "ders_analizi"))
    from uret import _kelime_govde  # noqa: E402  (ders analizi kapısıyla aynı kök çıkarımı)
    # Yalnız ders analizi henüz üretilmemiş (E1'deki yeni) derste HATA; analizi kapıdan geçmiş eski derste UYARI (geriye dönük kırma yok).
    _hedef = hata if not list((MEDS / "src/data/ders_analizi").glob(f"{a.ders}*.json")) else uyari
    for b in paket["bilgi_paketleri"]:
        m = b.get("maddeler") or []
        if b.get("baslik") and m and len(_kelime_govde(b["baslik"]) & _kelime_govde(m[0])) < 2:
            _hedef.append(f"bilgi paketi {b.get('id')}: başlık ilk maddeyle örtüşmüyor (kazanım metni ilk maddeden türer, ≥2 ortak kök; H648)"
                          f" → {b['baslik'][:40]} ← {m[0][:40]}")
    kapsanan = {s for b in paket["bilgi_paketleri"] for s in b["s"]}
    for s in sayfa:
        if s > 1 and s not in kapsanan:
            uyari.append(f"s{s}: bilgi paketi yok")

    for x in hata:
        print("HATA ", x)
    for x in uyari:
        print("UYARI", x)
    print(f"{a.ders}: {len(hata)} HATA · {len(uyari)} UYARI")
    return 1 if hata else 0


if __name__ == "__main__":
    sys.exit(main())
