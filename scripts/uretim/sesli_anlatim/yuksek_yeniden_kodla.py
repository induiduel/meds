#!/usr/bin/env python3
"""Klipli EMA derslerinin tam sesini kayıpsız PCM kliplerinden 128 kbps ile yeniden kodlar (H797, 2026-12-09).

Eski tam ses 64 kbps idi; MP3'ü yeniden kodlamak kalite getirmez, bu yüzden YALNIZ kayıpsız kaynağı (ses/<key>/.klip/*.pcm)
olan varyantlar işlenir. Birleştirme `ema_isci.sentezle_klip` ile aynıdır (paragraf + ARA_SN, bölüm başında BOLUM_ONCE_SN);
bölüm başları eski zamanlamadan çıkarılır. Yeni zamanlama eskisinden > 0,15 sn saparsa varyant atlanır (kelime/çizim zamanları
korunur). LLM yok, GPU yok.

Kullanım: yuksek_yeniden_kodla.py [--yaz] [--key <k>]  → çıktı meds_temp/ses_128/sonuc.json (Oracle kayit.json güncellemesi için)
"""
import argparse
import json
import os
import sys
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = ""
sys.path.insert(0, str(Path(__file__).resolve().parent))
import ema_isci as E  # noqa: E402

_d = Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
sys.path.insert(0, str(_d))
import kok as _kok  # noqa: E402

import numpy as np  # noqa: E402

KBPS = 128
SA = _kok.MEDS / "data" / "sesli_anlatim"
CIKTI = _kok.PROJE / "meds_temp" / "ses_128"


def kur(key: str, v: dict) -> tuple[bytes, list, float] | str:
    d = SA / "ses" / key
    pcm = [np.frombuffer((d / ".klip" / f"{h}.pcm").read_bytes(), dtype="<i2") for h in v["klipler"]]
    eski = v.get("zamanlama") or []
    if len(eski) != len(pcm):
        return "zamanlama/klip sayısı tutmuyor"
    SR, ara, bol = E.SR, int(round(E.ARA_SN * E.SR)), int(round(E.BOLUM_ONCE_SN * E.SR))
    parcalar, baslar, t = [], [], 0
    for i, x in enumerate(pcm):
        if i > 0:
            bosluk = eski[i][0] - eski[i - 1][0] - (len(pcm[i - 1]) + ara) / SR
            if bosluk > E.BOLUM_ONCE_SN / 2:
                parcalar.append(np.zeros(bol, dtype="<i2"))
                t += bol
        baslar.append(t)
        parcalar += [x, np.zeros(ara, dtype="<i2")]
        t += len(x) + ara
    tum = np.concatenate(parcalar)
    mp3 = E.mp3_kodla(tum.tobytes(), kbps=KBPS)
    gercek = len(mp3) * 8 / (KBPS * 1000)
    k = gercek / (len(tum) / SR)
    bas = [b / SR * k for b in baslar]
    zam = [[round(b, 3), round(bas[i + 1] if i + 1 < len(bas) else gercek, 3)] for i, b in enumerate(bas)]
    sapma = max(abs(a[0] - b[0]) for a, b in zip(zam, eski))
    if sapma > 0.15 or abs(gercek - eski[-1][1]) > 0.3:
        return f"zamanlama sapıyor ({sapma:.2f} sn)"
    return mp3, zam, gercek


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--yaz", action="store_true")
    ap.add_argument("--key")
    ap.add_argument("--onek", help="yalnız bu önekle başlayan dersler (ör. k3-)")
    ap.add_argument("--kayit", help="kayıt defteri (varsayılan yerel; canlı için Oracle'dan çekilen kopya)")
    a = ap.parse_args()
    kayit = json.loads(Path(a.kayit or SA / "kayit.json").read_text())
    sonuc, atla = [], []
    for key, vs in kayit.items():
        if (a.key and key != a.key) or (a.onek and not key.startswith(a.onek)):
            continue
        for v in vs:
            f = SA / "ses" / key / f"{v['id']}.mp3"
            if not v.get("klipler"):
                continue
            if not f.exists() or not all((SA / "ses" / key / ".klip" / f"{h}.pcm").exists() for h in v["klipler"]):
                atla.append(f"{key}/{v['id']}: yerelde ses ya da klip yok"); continue
            if f.stat().st_size != v.get("bayt"):
                atla.append(f"{key}/{v['id']}: yerel ses kayıttan farklı (önce eşitle)"); continue
            r = kur(key, v)
            if isinstance(r, str):
                atla.append(f"{key}/{v['id']}: {r}"); continue
            mp3, zam, gercek = r
            if a.yaz:
                tmp = f.with_suffix(".yarim")
                tmp.write_bytes(mp3)
                tmp.replace(f)
            sonuc.append({"key": key, "id": v["id"], "bayt": len(mp3), "eskiBayt": v["bayt"], "zamanlama": zam})
            print(f"{key}/{v['id']}: {v['bayt'] // 1024} → {len(mp3) // 1024} KB, {gercek / 60:.1f} dk", flush=True)
    CIKTI.mkdir(parents=True, exist_ok=True)
    (CIKTI / "sonuc.json").write_text(json.dumps({"yazildi": a.yaz, "sonuc": sonuc, "atlanan": atla}, ensure_ascii=False))
    print(f"\n{len(sonuc)} ses {'yazıldı' if a.yaz else 'sınandı'}, {len(atla)} atlandı")
    for x in atla:
        print("  ATLA", x)
    return 0


if __name__ == "__main__":
    sys.exit(main())
