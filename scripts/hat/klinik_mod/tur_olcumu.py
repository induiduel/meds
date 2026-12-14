"""Elle seçilen yerel Codex günlüğünde tur maliyeti. İçerik yazdırmaz, ağ kullanmaz."""
import argparse
import json
from collections import Counter, defaultdict
from pathlib import Path


def rapor(satirlar):
    turlar = defaultdict(Counter)
    once = (0, 0, 0)
    tur = 0
    for satir in satirlar:
        if '"event_msg"' not in satir:
            continue
        try:
            kayit = json.loads(satir)
        except json.JSONDecodeError:
            continue  # açık günlükte son satır henüz tamamlanmamış olabilir
        if kayit.get("type") != "event_msg":
            continue
        p = kayit["payload"]
        if p.get("type") == "task_started":
            tur += 1
        if p.get("type") != "token_count":
            continue
        toplam = (p.get("info") or {}).get("total_token_usage")
        if not toplam:
            continue
        simdi = tuple(toplam[k] for k in ("input_tokens", "cached_input_tokens", "output_tokens"))
        g, h, c = (x-y for x, y in zip(simdi, once))
        once = simdi
        if not (g or c):
            continue
        if min(g-h, h, c) < 0:
            raise ValueError("Sayaç tutarsız. Her oturum dosyasını ayrı ölç.")
        r = turlar[tur]
        r.update(cagri=1, yeni=g-h, onbellek=h, cikti=c)
        if g-h > r["en_buyuk_girdi"]:
            r["en_buyuk_girdi"] = g-h
            r["sira"] = r["cagri"]
    return dict(turlar)


def ozet(ana, yardimcilar=()):
    """Toplam girdide önbellek zaten var. Çağrı başına tekrar ve kaynağı ayır."""
    def topla(satirlar):
        d = sum((Counter({k:r[k] for k in ("cagri","yeni","onbellek","cikti")})
                 for r in satirlar),Counter())
        return {k:d[k] for k in ("cagri","yeni","onbellek","cikti")}
    a, b = topla([ana]), topla(yardimcilar)
    t = topla([a,b])
    return dict(yeni_ve_cikti=t["yeni"]+t["cikti"], ana=a, yardimcilar=b, toplam=t,
                token=t["yeni"]+t["onbellek"]+t["cikti"],
                ana_tekrar=round(a["onbellek"]/max(1,a["cagri"])),
                ana_payi=round(100*a["onbellek"]/max(1,t["onbellek"]),1))


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("oturum", type=Path)
    a.add_argument("--tur", type=int)
    a.add_argument("--yardimci", action="append",type=Path,default=[],help="Bu işe ayrılmış yardımcı oturumun tüm turları")
    a.add_argument("--asama", nargs=2, action="append", default=[], metavar=("KOD","DOSYA"),
                   help="Yalnız bu aşamaya ayrılmış yardımcı oturumu. Örnek: --asama K5 denetci.jsonl")
    a.add_argument("--json", action="store_true")
    args = a.parse_args()
    args.yardimci += [Path(yol) for _,yol in args.asama]
    yollar = [p.resolve() for p in [args.oturum,*args.yardimci]]
    if len(set(yollar)) != len(yollar):
        a.error("Aynı oturumu iki defa sayma.")
    if args.yardimci and args.tur is None:
        a.error("Yardımcıları tek bir ana turla ölçmek için --tur N ver.")
    with args.oturum.open(encoding="utf-8") as f:
        veri = rapor(f)
    sec = veri if args.tur is None else {n:r for n,r in veri.items() if n == args.tur}
    if not sec:
        a.error("Bu tur için ölçüm bulunamadı.")
    alt = []
    gruplar = defaultdict(list)
    kodlar = {Path(yol):kod for kod,yol in args.asama}
    for f in args.yardimci:
        with f.open(encoding="utf-8") as stream:
            satirlar = list(rapor(stream).values())
            if not satirlar:
                a.error(f"Ölçüm yok: {f.name}")
            alt.extend(satirlar)
            gruplar[kodlar.get(f, "diger")].extend(satirlar)
    for n, r in sec.items():
        d = ozet(r,alt)
        d["asamalar"] = {kod:ozet(Counter(),satir)["toplam"] for kod,satir in gruplar.items()}
        if args.json:
            print(json.dumps(dict(tur=n, **d)))
            continue
        print(f"yeni+çıktı {d['yeni_ve_cikti']} · önbellek dahil {d['token']} · ana çağrı başına önbellek {d['ana_tekrar']} · önbellekte ana payı %{d['ana_payi']}")
        print(f"tur {n} · {r['cagri']} çağrı · yeni {r['yeni']} · önbellek {r['onbellek']} · çıktı {r['cikti']} · en büyük yeni girdi {r['en_buyuk_girdi']} (çağrı {r['sira']})")
