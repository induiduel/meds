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


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("oturum", type=Path)
    a.add_argument("--tur", type=int)
    args = a.parse_args()
    with args.oturum.open(encoding="utf-8") as f:
        veri = rapor(f)
    sec = veri if args.tur is None else {n:r for n,r in veri.items() if n == args.tur}
    if not sec:
        a.error("Bu tur için ölçüm bulunamadı.")
    for n, r in sec.items():
        print(f"tur {n} · {r['cagri']} çağrı · yeni {r['yeni']} · önbellek {r['onbellek']} · çıktı {r['cikti']} · en büyük yeni girdi {r['en_buyuk_girdi']} (çağrı {r['sira']})")
