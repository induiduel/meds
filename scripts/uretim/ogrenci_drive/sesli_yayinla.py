#!/usr/bin/env python3
"""Elle üretilen Kurul 2+ sesli dersi canlıya ekler/günceller (KURUL2_DERS_STANDARDI §2 aşama 8; LLM yok).

Girdi: konusma_v2 çalışma klasörü (konusma_v2.json + --turet çıktıları konusma_metni.md, konusma_sayfalari.json,
konusma_capalari.json). Yapılanlar (yayinla._canli_ders_ekle ile aynı sözleşme):
  1. v2 → data/sesli_anlatim/v2/<key>.json (anahtar) + vurgu/<key>.json (konusma_v2.vurgu_turet) — yerel + Oracle
  2. POST /api/sesli-anlatim/ders-ekle (metin, sayfalar, capalar, deckId, dosya) → metin değiştiyse EMA işi kuyruğa
Kullanım:
  python3 scripts/uretim/ogrenci_drive/sesli_yayinla.py --key <key> --no N --baslik "…" --v2 <klasör> --deck <deckId> \\
      --pdf-yol "Kurul 2/…/x.pdf" --pdf-ad "x.pdf" --sayfa 62 --file-id <drive id> [--api http://127.0.0.1:3310]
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
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

MEDS = _kok.MEDS
sys.path.insert(0, str(MEDS / "scripts" / "uretim" / "sesli_anlatim"))
import konusma_v2 as KV  # noqa: E402

ORACLE = "medsor-oracle"
ORACLE_KOK = "/home/ubuntu/medsor/meds/data/sesli_anlatim"


def gizli() -> str:
    for s in (MEDS / ".env").read_text(encoding="utf-8").splitlines():
        if s.startswith("MEDS_PANEL_SECRET="):
            return s.split("=", 1)[1].strip()
    raise SystemExit("MEDS_PANEL_SECRET yok")


def main() -> int:
    ap = argparse.ArgumentParser()
    for a in ("key", "no", "baslik", "v2", "deck", "pdf-yol", "pdf-ad", "sayfa"):
        ap.add_argument(f"--{a}", required=True)
    # V1 kaydında Drive kimliği olmayabilir (ör. k2-07 farmakoloji): boşsa dosya kaydına yazılmaz
    ap.add_argument("--file-id", default="")
    ap.add_argument("--api", default="http://127.0.0.1:3310")
    # --yerel (2026-12-06, k3-02): yalnız yerel sunucuya ekler (Oracle'a scp yok; yayın dagit.sh ile sonra). Varsayılan davranış aynı.
    ap.add_argument("--yerel", action="store_true")
    # dış ajan sürümü (AGENTS kural 24): anahtar <ders>-ag-<etiket>; sunucu üstüne yazmayı 409 ile reddeder, dersi yalniz-yonetici açar
    ap.add_argument("--ajan", default="")
    a = ap.parse_args()
    if a.ajan and not a.key.endswith(f"-ag-{a.ajan}"):
        raise SystemExit(f"--ajan {a.ajan}: anahtar <ders>-ag-{a.ajan} olmalı ({a.key})")
    V, k = Path(a.v2), a.key
    v2 = json.loads((V / "konusma_v2.json").read_text(encoding="utf-8"))
    v2["anahtar"] = k
    yerel = MEDS / "data" / "sesli_anlatim"
    for alt, veri in (("v2", v2), ("vurgu", KV.vurgu_turet(v2))):
        p = yerel / alt / f"{k}.json"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(veri, ensure_ascii=False, indent=1 if alt == "v2" else None), encoding="utf-8")
        if a.yerel:
            continue
        subprocess.run(["scp", "-q", str(p), f"{ORACLE}:/tmp/{alt}_{k}.json"], check=True)
        subprocess.run(["ssh", ORACLE, f"sudo cp /tmp/{alt}_{k}.json {ORACLE_KOK}/{alt}/{k}.json"], check=True)
    metin = (V / "konusma_metni.md").read_text(encoding="utf-8")
    capa = V / "konusma_capalari.json"
    govde = {"key": k, "no": int(a.no), "baslik": a.baslik, "metin": metin,
             "sayfalar": json.loads((V / "konusma_sayfalari.json").read_text(encoding="utf-8")),
             "capalar": json.loads(capa.read_text(encoding="utf-8")) if capa.exists() else None,
             "deckId": a.deck,
             "dosya": {"path": a.pdf_yol, "name": a.pdf_ad, "pages": int(a.sayfa), **({"fileId": a.file_id} if a.file_id else {})}}
    if a.ajan:
        govde["ajan"] = a.ajan
    req = urllib.request.Request(f"{a.api}/api/sesli-anlatim/ders-ekle", json.dumps(govde).encode(),
                                 {"Content-Type": "application/json", "x-panel-secret": gizli()})
    with urllib.request.urlopen(req, timeout=60) as r:
        print(r.read().decode())
    (yerel / "metin" / f"{k}.md").write_text(metin, encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
