"""Elle çağrılan klinik aşamalar. Model, yayın, GPU ya da zamanlayıcı çalıştırmaz."""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import klinik as KL


def birlestir(a):
    """Bir parçayı değiştirmek için tüm ders HTML'ini yeniden yazdırma."""
    girdiler = sorted(a.glob("girdi_*.md"))
    if not girdiler:
        raise ValueError("Önce tasarim adımı gerekli.")
    bas = '<!doctype html><html lang="tr"><meta charset="utf-8"><link rel="stylesheet" href="astra-stil/tablet.css"><body>'
    metin = [bas]
    for g in girdiler:
        f = a / (g.stem.replace("girdi_", "kart_") + ".html")
        if not f.is_file():
            raise ValueError(f"Eksik parça {f}")
        t = f.read_text(encoding="utf-8")
        if re.search(r"<(?:html|body|head)\b",t,re.I) or not re.search(r"<section\b",t,re.I):
            raise ValueError(f"{f} yalnız section blokları içermeli")
        metin.append(t)
    out = a / "birlesik.html"
    out.write_text("\n".join([*metin,"</body></html>"]),encoding="utf-8")
    return out


def adim(k, tur, html=None):
    if not re.fullmatch(r"k[0-9]+-\d+(?:-ag-[a-z0-9]{2,12})?", k):
        raise ValueError(f"Ders anahtarı geçersiz: {k}")
    K = KL.kd(k)
    K.mkdir(exist_ok=True, parents=True)
    A = K / "alt_pdf"
    if tur == "tasarim":
        r = json.loads((K / "kapi_rapor.json").read_text(encoding="utf-8"))
        v = json.loads((K / "konusma_v2.json").read_text(encoding="utf-8"))
        if r.get("hata") != 0 or r.get("metin") != KL._metin_sha(v):
            raise ValueError("Önce güncel anlatım kapısını tamamla.")
    if tur == "baski" and html is None and any(A.glob("kart_*.html")):
        html = birlestir(A)
    h = Path(__file__).resolve().parent
    def komut(betik, islem, *ek):
        return [sys.executable, str(h / (betik + ".py")), islem, k, *ek]
    def klinik(islem):
        return komut("klinik", islem)
    def pdf(islem, *ek):
        return komut("alt_pdf", islem, *ek)
    asamalar = {
        "hazirla": ([klinik("hazirla")], "parca_NN.girdi.md → parca_NN.md"),
        "anlatim": ([klinik("birlestir_kapi")], "denetim_girdi.md → bağımsız denetçi"),
        "tasarim": ([klinik("denetim"), pdf("hazirla")], "alt_pdf/girdi_NN.md → kart_NN.html"),
        "baski": ([pdf("bas", str(html or A / "ders.html")), pdf("kapi")],
                  "alt_pdf/denetim_girdi.md → bağımsız denetçi"),
    }
    komutlar, sonra = asamalar[tur]
    gunluk = K / f"adim_{tur}.log"
    with gunluk.open("w", encoding="utf-8") as f:
        for cmd in komutlar:
            rc = subprocess.run(cmd, stdout=f, stderr=subprocess.STDOUT).returncode
            if rc:
                break
    satir = gunluk.read_text(encoding="utf-8",errors="replace").splitlines()
    uyari = sum("UYARI" in x for x in satir)
    if rc:
        tani = next((x for x in satir if x.strip().startswith(("HATA", "DENETİM", "KALIR"))),
                    satir[-1] if satir else str(rc))
        print(f"DUR · {tur} · {tani[:150]} · {gunluk}")
        if (K / "onarim.md").exists() and tur in ("anlatim","tasarim"):
            print("Onarım", K / "onarim.md")
        return rc
    ek = ""
    if tur == "anlatim":
        rapor = json.loads((K / "kapi_rapor.json").read_text(encoding="utf-8"))
        ek = f" · kapsam {len(rapor.get('kapsam_satir',[]))}"
        uyari = sum("UYARI" in l for l in (K/"birlesim_kapi.log").read_text(encoding="utf-8").splitlines())
    if tur in ("hazirla", "tasarim"):
        n = len(json.loads((K / "plan.json").read_text(encoding="utf-8"))["parcalar"]) if tur == "hazirla" else len(list(A.glob("girdi_*.md")))
        ek = f" · {n} parça"
    if tur == "baski":
        r = json.loads((A / "kapi_rapor.json").read_text(encoding="utf-8"))
        ek = f" · {r['sayfa']} sayfa · {r['kart']} kart · takip %{100*r['takip_oran']:.1f}"
    print(f"{tur} ✓ · uyarı satırı {uyari}{ek} · {K} · {sonra}")
    return 0


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("tur",choices=("hazirla","anlatim","tasarim","baski"))
    a.add_argument("ders")
    a.add_argument("--html",type=Path)
    o = a.parse_args()
    if o.html and o.tur != "baski":
        a.error("--html yalnız baskı adımında kullanılır")
    try:
        raise SystemExit(adim(o.ders,o.tur,o.html))
    except (OSError, ValueError) as exc:
        a.error(str(exc))
