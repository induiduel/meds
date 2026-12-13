#!/usr/bin/env python3
"""Tam hat aşama ölçüm defteri (kullanıcı kararı 2026-12-09): her ders × aşama için süre, hata, token.

  olcum.py basla <key> <asama>                       → başlangıç damgası
  olcum.py bitir <key> <asama> [--token N] [--hata N] [--tur N] [--model AD] [--not "..."]
  olcum.py rapor [<key>]                             → ders/aşama tablosu + toplamlar

token: alt ajan sonucundaki total_tokens; betik aşamasında 0 yazılır, ÖLÇÜLEMEDİYSE --token verilmez → "bilinmiyor" (0 değil; H827).
model: yazan/denetleyen modelin tam adı (Claude dışı ajanlarda zorunlu tut; kıyas ancak böyle yapılır). hata: kapının ilk koşudaki HATA sayısı (toplam onarım turu
--tur). Defter append-only JSONL: meds_temp/hat_olcum/asamalar.jsonl — analiz bu dosyadan yapılır.
"""
from __future__ import annotations
import sys as _sys
from pathlib import Path as _Path
_d = _Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
_sys.path.append(str(_d))
import kok as _kok  # noqa: E402

import argparse, json, time
from collections import defaultdict

DEFTER = _kok.MEDS.parent / "meds_temp" / "hat_olcum" / "asamalar.jsonl"


def yaz(k: dict) -> None:
    DEFTER.parent.mkdir(parents=True, exist_ok=True)
    with DEFTER.open("a", encoding="utf-8") as f:
        f.write(json.dumps(k, ensure_ascii=False) + "\n")


def oku() -> list[dict]:
    if not DEFTER.exists():
        return []
    return [json.loads(s) for s in DEFTER.read_text(encoding="utf-8").splitlines() if s.strip()]


def main() -> None:
    p = argparse.ArgumentParser()
    a = p.add_subparsers(dest="k", required=True)
    b = a.add_parser("basla"); b.add_argument("key"); b.add_argument("asama")
    t = a.add_parser("bitir"); t.add_argument("key"); t.add_argument("asama")
    t.add_argument("--token", type=int, default=None); t.add_argument("--hata", type=int, default=0); t.add_argument("--model", default="")
    t.add_argument("--tur", type=int, default=1); t.add_argument("--not", dest="not_", default="")
    r = a.add_parser("rapor"); r.add_argument("key", nargs="?")
    x = p.parse_args()
    if x.k == "basla":
        yaz({"olay": "basla", "key": x.key, "asama": x.asama, "t": time.time()})
    elif x.k == "bitir":
        bas = [k for k in oku() if k["olay"] == "basla" and k["key"] == x.key and k["asama"] == x.asama]
        sure = round(time.time() - bas[-1]["t"]) if bas else None
        yaz({"olay": "bitir", "key": x.key, "asama": x.asama, "t": time.time(), "sure_sn": sure,
             "token": x.token, "hata": x.hata, "tur": x.tur, "model": x.model, "not": x.not_})
        print(f"{x.key} {x.asama}: {sure}s token={'bilinmiyor' if x.token is None else x.token} hata={x.hata} tur={x.tur}" + (f" model={x.model}" if x.model else ""))
    else:
        top = defaultdict(lambda: [0, 0, 0])
        print(f"{'ders':<14}{'aşama':<22}{'süre(dk)':>9}{'token':>10}{'hata':>6}{'tur':>5}")
        for k in oku():
            if k["olay"] != "bitir" or (x.key and k["key"] != x.key):
                continue
            s = (k["sure_sn"] or 0)
            tk = k.get("token")
            print(f"{k['key']:<14}{k['asama']:<22}{s/60:>9.1f}{'?' if tk is None else tk:>10}{k['hata']:>6}{k['tur']:>5}  {k.get('model', '')}")
            for kk in (k["key"], "TOPLAM"):
                top[kk][0] += s; top[kk][1] += tk or 0; top[kk][2] += k["hata"]
        for kk, (s, tk, h) in top.items():
            print(f"{kk:<36}{s/60:>9.1f}{tk:>10}{h:>6}")


if __name__ == "__main__":
    main()
