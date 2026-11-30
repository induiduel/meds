#!/usr/bin/env python3
"""Not ajanı — girdi paketi (read-once). LLM/ağ yok; yalnız betik. (kullanıcı kararı 2026-11-29, H755)

Ajan bir dersin okuyucu notunu (dışa aktarılan PDF/Word) yazmadan önce BU paketi bir kez okur; ham dosyaları tekrar tekrar açmaz.
Paket: (1) sesli anlatım metni, bölüm + paragraf numarasıyla (p = zengin transkriptteki p), (2) ders PDF'inin sayfa metni,
(3) geçmiş yıl öğrenci önem birimleri (A/B, kanıtlı), (4) doğrulanmış çıkmış soru konumları, (5) terim/kısaltma katmanı.

  python3 scripts/uretim/not_ajani/hazirla.py <k2-xx>   → meds_temp/not_ajani/<key>/girdi.md (+ girdi.json)
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

_d = Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
sys.path.append(str(_d))
import kok as _kok  # noqa: E402

KOK = _kok.MEDS
PROJE = KOK.parent


def ders_anahtari(kisa: str) -> str:
    adaylar = sorted((KOK / "data/sesli_anlatim/metin").glob(f"{kisa}-*.md"))
    # dışa aktarıcının okuduğu model (zengin transkript) hangi anahtardaysa o; "-v2" gibi sürüm kopyası değil
    zt = {p.stem for p in (KOK / "src/data/zengin_transkript").glob(f"{kisa}-*.json")}
    adaylar = [a for a in adaylar if a.stem in zt] or adaylar
    if not adaylar:
        sys.exit(f"HATA: {kisa} için sesli anlatım metni yok")
    return adaylar[0].stem


def bolumler(md: str) -> list[dict]:
    """zengin_transkript.py ile AYNI bölme: boş satırla blok, '@@' bölüm başlığı, p yalnız boş olmayan paragrafta artar."""
    out: list[dict] = []
    baslik, p = "", -1
    for blok in re.split(r"\n\s*\n", md):
        sat = [s for s in blok.strip().splitlines() if s.strip()]
        if not sat:
            continue
        if sat[0].startswith("# ") and not baslik:
            baslik = sat.pop(0)[2:].strip()
        if sat and sat[0].startswith("@@"):
            out.append({"baslik": sat.pop(0)[2:].strip(), "paragraflar": []})
        if not sat:
            continue
        if not out:
            out.append({"baslik": baslik, "paragraflar": []})
        p += 1
        out[-1]["paragraflar"].append({"p": p, "metin": " ".join(sat)})
    return out


# Elle doğrulanmış ders → PDF eşlemesi (geçen yılın numaraları farklı; içerik okunarak eşlendi, H759)
ELLE_PDF = {"k2-13": "y25-k2-64-omurga-tumorleri.pdf", "k2-14": "y25-k2-14-beyin-tumorleri.pdf",
            "k2-56": "y25-k2-55-panik-bozukluk.pdf",
            "k2-64": "y25-k2-13-spinal-travmalar.pdf"}  # k2-56 fobiler = panik PDF s.21-38


def pdf_yolu(key: str) -> Path | None:
    """Önce tam ad, sonra ders kodu öneki (dosya adı başlıkla değişmiş olabilir: k2-03 "hasar-bicimleri")."""
    kisa = "-".join(key.split("-")[:2])
    if kisa in ELLE_PDF:
        for y in [PROJE / "meds_database_v2/pdf/kurul2", PROJE / "meds_database_25_26/pdf/kurul2"]:
            if (y / ELLE_PDF[kisa]).exists():
                return y / ELLE_PDF[kisa]
    for y in [PROJE / "meds_database_v2/pdf/kurul2", PROJE / "meds_database_25_26/pdf/kurul2"]:
        for ad in (f"{key}.pdf", f"y25-{key}.pdf"):
            if (y / ad).exists():
                return y / ad
        # Yedek: aynı kodlu dosya ancak konu sözcükleri örtüşürse (geçen yılın numaraları farklı: y25-k2-13 = spinal travma,
        # 2026 k2-13 = omurga tümörü — H759). Örtüşme yoksa PDF yok sayılır; yanlış PDF hiç PDF olmamasından kötüdür.
        konu = set(key.split("-")[2:]) - {"ve", "ile", "v2"}
        for desen in (f"{kisa}-*.pdf", f"y25-{kisa}-*.pdf"):
            for aday in sorted(y.glob(desen)):
                ad = set(aday.stem.split("-")[2:] if not aday.stem.startswith("y25-") else aday.stem.split("-")[3:])
                if len(konu & ad) >= max(1, len(konu) // 3):
                    return aday
    return None


def pdf_sayfalari(yol: Path) -> list[str]:
    r = subprocess.run(["pdftotext", "-layout", str(yol), "-"], capture_output=True, text=True)
    return [re.sub(r"[ \t]+", " ", s).strip() for s in r.stdout.split("\f")]


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    kisa = sys.argv[1]
    key = ders_anahtari(kisa)
    md = (KOK / f"data/sesli_anlatim/metin/{key}.md").read_text(encoding="utf-8")
    B = bolumler(md)
    pdf = pdf_yolu(key)
    sayfalar = pdf_sayfalari(pdf) if pdf else []
    onem_yol = KOK / f"src/data/ogrenci_onem/{kisa}.json"
    onem = json.loads(onem_yol.read_text(encoding="utf-8")) if onem_yol.exists() else {}
    birimler = [b for b in onem.get("birimler", []) if b.get("oncelik") in ("A", "B")]
    ck_yol = KOK / f"data/sesli_anlatim/cikmis_konum/{key}.json"
    cikmis = [q for q in (json.loads(ck_yol.read_text(encoding="utf-8")).get("q", []) if ck_yol.exists() else []) if q.get("dogrulandi")]
    terim_yol = KOK / f"data/sesli_anlatim/terim/{key}.json"
    terim = json.loads(terim_yol.read_text(encoding="utf-8")) if terim_yol.exists() else {}

    hedef = PROJE / "meds_temp/not_ajani" / key
    hedef.mkdir(parents=True, exist_ok=True)
    L = [f"# GİRDİ PAKETİ — {key}", "", f"PDF: {pdf.name if pdf else 'YOK'} ({len(sayfalar)} sayfa) · öğrenci A/B birimi: {len(birimler)} · doğrulanmış çıkmış: {len(cikmis)}", ""]
    L += ["## 1. SESLİ ANLATIM (bölüm → [p] paragraf). Okunuş biçimindedir; notta yazılı biçime çevrilir.", ""]
    for i, b in enumerate(B, 1):
        L.append(f"### Bölüm {i}: {b['baslik']}")
        L += [f"[p{x['p']}] {x['metin']}" for x in b["paragraflar"]]
        L.append("")
    L += ["## 2. DERS PDF'İ (sayfa metni; yazım, terim ve sayıların ASIL kaynağı)", ""]
    for i, s in enumerate(sayfalar, 1):
        if s:
            L += [f"--- s.{i} ---", s, ""]
    L += ["## 3. GEÇMİŞ YIL ÖĞRENCİ ÖNEM BİRİMLERİ (yalnız A/B; slaytta karşılığı yoksa KULLANILMAZ)", ""]
    for b in birimler:
        L.append(f"- [{b['id']} · {b['oncelik']} · s.{b.get('sayfa')}] {b.get('baslik','')}: {re.sub(r'\s+', ' ', b.get('metin',''))[:400]}")
    L += ["", "## 4. DOĞRULANMIŞ ÇIKMIŞ SORULAR (yalnız bunlar 'sinav' bloğuna girer)", ""]
    for q in cikmis:
        L.append(f"- [{q['id']} · {q.get('yil')} · p{q.get('p')}] {q.get('kok')} → Cevap: {q.get('cevap')}")
    L += ["", "## 5. TERİM / KISALTMA KATMANI", ""]
    gorulen: set[str] = set()
    for sayfa in (terim.get("d") or {}).values():  # {dosya: {sayfa: {t: [{t, a, k}]}}}
        for kayit in sayfa.values():
            for t in kayit.get("t", []):
                if t.get("t") and t["t"] not in gorulen:
                    gorulen.add(t["t"])
                    L.append(f"- {t['t']} ({t.get('k', '')}): {t.get('a', '')}")
    (hedef / "girdi.md").write_text("\n".join(L), encoding="utf-8")
    ders_adi = next((l[2:].strip() for l in md.splitlines() if l.startswith("# ")), key)
    (hedef / "girdi.json").write_text(json.dumps({"key": key, "ders_adi": ders_adi, "pdf": pdf.name if pdf else None, "paragraf_sayisi": sum(len(b["paragraflar"]) for b in B),
        "bolum_sayisi": len(B), "bolum_basliklari": [b["baslik"] for b in B], "pdf_sayfa": len(sayfalar),
        "ogrenci_birim": [b["id"] for b in birimler], "cikmis": [q["id"] for q in cikmis]}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{hedef / 'girdi.md'} — {len(B)} bölüm, {sum(len(b['paragraflar']) for b in B)} paragraf, {len(sayfalar)} PDF sayfası, {len(birimler)} öğrenci birimi, {len(cikmis)} çıkmış")
    return 0


if __name__ == "__main__":
    sys.exit(main())
