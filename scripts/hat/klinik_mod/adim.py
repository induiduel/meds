"""Elle çağrılan klinik aşamalar. Model, yayın, GPU ya da zamanlayıcı çalıştırmaz."""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import astra_v2
import klinik as KL
import yalin as Y
import gorsel_arsivi as GA
import time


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
        t = astra_v2.sayfalar(f.read_text(encoding="utf-8"))
        if re.search(r"<(?:html|body|head)\b",t,re.I) or not re.search(r"<section\b",t,re.I):
            raise ValueError(f"{f} yalnız section blokları içermeli")
        metin.append(Y.kartlar(t))
    out = a / "birlesik.html"
    out.write_text("\n".join([*metin,"</body></html>"]),encoding="utf-8")
    return out


def adim(k, tur, html=None, palet="astra"):
    if not re.fullmatch(r"k[0-9]+-\d+(?:-ag-[a-z0-9]{2,12})?", k):
        raise ValueError(f"Ders anahtarı geçersiz: {k}")
    K = KL.kd(k)
    if tur == "kontrol":
        # K6 öncesi doğrulama ve onaylı görsel dizini. Ses, yayın ve model çağrısı yok.
        import hashlib
        karar, eksik = KL._denetim_oku(k)
        if eksik or karar.get("karar") != "GEÇER":
            raise ValueError(eksik[0] if eksik else "Metin denetimi KALIR")
        rapor = Y.oku(K/"kapi_rapor.json")
        if rapor.get("hata") != 0 or rapor.get("metin") != karar["metin"]:
            raise ValueError("Güncel metin kapısı gerekli.")
        A = K/"alt_pdf"
        r, j = Y.oku(A/"kapi_rapor.json"), Y.oku(A/"denetim.json")
        pdf = hashlib.sha1((A/"modern.pdf").read_bytes()).hexdigest()
        P = Y.paragraflar(Y.oku(K/"konusma_v2.json"))
        ses = hashlib.sha1(json.dumps([p["cumleler"] for p in P],ensure_ascii=False).encode()).hexdigest()[:12]
        if (r.get("hata") != 0 or not r.get("kart") or r.get("yatay") is not True
                or pdf != r.get("pdfSha") or ses != r.get("v2Sha")
                or j.get("pdf") != pdf[:12] or j.get("karar") != "GEÇER" or not isinstance(j.get("bulgular"),list)):
            raise ValueError("Güncel kartlı PDF kapısı ve bağımsız denetim gerekli.")
        if Y.oku(K/"plan.json").get("sablon")=="stitch-1" and not r.get("sunumSha"):
            raise ValueError("Güncel Stitch baskısı ve görsel denetimi gerekli.")
        GA.ogretim_kontrol(r,j)
        GA.onayla(KL.PROJE/"meds_database_v2"/"modern_pdf_gorseller",A)
        print(f"{k} · metin ve PDF kapıları ile denetimleri GEÇER · sonraki K6")
        return 0
    if tur == "ozet":
        gunluk = K / "adimlar.jsonl"
        if not gunluk.exists():
            raise ValueError("Henüz aşama kaydı yok.")
        son = {}
        for satir in gunluk.read_text(encoding="utf-8").splitlines():
            r = json.loads(satir)
            if r["asama"] == "hazirla":
                son.clear()
            son.setdefault(r["asama"], []).append(r)
        if not son:
            raise ValueError("Aşama kaydı boş.")
        kod = r["kod"]
        for ad, turlar in son.items():
            r = turlar[-1]
            print(f"{ad} · tur {len(turlar)} · kod {r['kod']} · uyarı {r['uyari']} · {r['sonuc']}")
        return kod
    K.mkdir(exist_ok=True, parents=True)
    A = K / "alt_pdf"
    if tur == "tasarim":
        r = json.loads((K / "kapi_rapor.json").read_text(encoding="utf-8"))
        v = json.loads((K / "konusma_v2.json").read_text(encoding="utf-8"))
        if r.get("hata") != 0 or r.get("metin") != KL._metin_sha(v):
            raise ValueError("Önce güncel anlatım kapısını tamamla.")
    if tur == "palet":
        html = html or (A/"birlesik.html" if (A/"birlesik.html").exists() else A/"ders.html")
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
        "palet": ([pdf("bas",str(html),"--palet",palet,"--kopya")], "Yerel renk kopyası hazır"),
        "baski": ([pdf("bas", str(html or A / "ders.html"),"--palet",palet), pdf("kapi")],
                  "alt_pdf/denetim_girdi.md → bağımsız denetçi"),
    }
    komutlar, sonra = asamalar[tur]
    if tur == "tasarim" and k.startswith("k3-"):
        sonra += " + dersin tümünden ayrı spot.html"
    basla = time.monotonic()
    gunluk = K / f"adim_{tur}.log"
    with gunluk.open("w", encoding="utf-8") as f:
        for cmd in komutlar:
            rc = subprocess.run(cmd, stdout=f, stderr=subprocess.STDOUT).returncode
            if rc:
                break
    satir = gunluk.read_text(encoding="utf-8",errors="replace").splitlines()
    uyari = sum("UYARI" in x for x in satir)
    def kaydet(ozet):
        with (K/"adimlar.jsonl").open("a", encoding="utf-8") as f:
            f.write(json.dumps(dict(asama=tur, zaman=int(time.time()), sure=round(time.monotonic()-basla,2),
                                    kod=rc, uyari=uyari, sonuc=ozet[:180]),ensure_ascii=False)+"\n")
    if rc:
        tani = next((x for x in satir if x.strip().startswith(("HATA", "DENETİM", "KALIR"))),
                    satir[-1] if satir else str(rc))
        kaydet(tani)
        print(f"DUR · {tur} · {tani[:150]} · {gunluk}")
        if (K / "onarim.md").exists() and tur in ("anlatim","tasarim"):
            print("Onarım", K / "onarim.md")
        return rc
    ek = ""
    if tur == "palet":
        sonra = satir[-1]
    if tur == "anlatim":
        rapor = json.loads((K / "kapi_rapor.json").read_text(encoding="utf-8"))
        ek = f" · kapsam {len(rapor.get('kapsam_satir',[]))}"
        uyari = sum("UYARI" in l for l in (K/"birlesim_kapi.log").read_text(encoding="utf-8").splitlines())
    if tur in ("hazirla", "tasarim"):
        n = len(json.loads((K / "plan.json").read_text(encoding="utf-8"))["parcalar"]) if tur == "hazirla" else len(list(A.glob("girdi_*.md")))
        ek = f" · {n} parça"
        if tur == "hazirla":
            hoca = Y.oku(K/"plan.json").get("hoca",{})
            if hoca.get("eslesmeyen") or hoca.get("tavan"):
                ek += " · K1 öncesi dokum_kalan.md kontrolü"
    if tur == "baski":
        r = json.loads((A / "kapi_rapor.json").read_text(encoding="utf-8"))
        ek = f" · {r['sayfa']} sayfa · {r['kart']} kart · takip %{100*r['takip_oran']:.1f}"
        if r.get("sunumSha"):
            ayrac = [s for _,kod,s,_ in r["gecisler"] if kod in ("20","21")]
            serit = [s for _,kod,s,_ in r["gecisler"] if kod=="13"]
            ek += f" · kapak 1 · İçindekiler 2 · ara kapaklar {ayrac} · şeritler {serit}"
        else:
            ek += " · eski baskı, Stitch geçişleri denetlenmedi"
        if r.get("spot_sayfalari"):
            ek += f" · spot sayfaları {r['spot_sayfalari']}"
    if tur in ("anlatim","baski"):
        kisa = (A if tur == "baski" else K)/"yeniden_incele.md"
        if kisa.exists():
            sonra += f" · aynı denetçi için {kisa.name}"
    kaydet(ek + " · " + sonra)
    print(f"{tur} ✓ · uyarı satırı {uyari}{ek} · {K} · {sonra}")
    return 0


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("tur",choices=("hazirla","anlatim","tasarim","baski","palet","ozet","kontrol"))
    a.add_argument("ders")
    a.add_argument("--html",type=Path)
    a.add_argument("--palet",help="astra | mor | mor-beyaz-pembe | palet.json")
    o = a.parse_args()
    if (o.html or o.palet) and o.tur not in ("baski","palet"):
        a.error("--html ve --palet yalnız baski veya palet adımında kullanılır")
    try:
        raise SystemExit(adim(o.ders,o.tur,o.html,o.palet or ("mor-beyaz-pembe" if o.tur=="palet" else "astra")))
    except (OSError, ValueError) as exc:
        a.error(str(exc))
