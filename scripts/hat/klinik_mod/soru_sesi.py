"""Onaylı çıkmışların yalnız kök ve seçeneklerini dersin EMA sesiyle oku."""
import hashlib
import json
import re
import sys
from pathlib import Path

d = Path(__file__).resolve().parent
while not (d / "kok.py").exists() and d != d.parent:
    d = d.parent
sys.path[:0] = [str(d), str(Path(__file__).resolve().parent),
                str(d/"uretim/sesli_anlatim"), str(d/"uretim/ses_ortak")]
import kok
import soru_sayfasi
import klinik


def sorular(key):
    k = key.removesuffix("-klinik")
    if not re.fullmatch(r"k\d+-\d{2}-.+-klinik", key):
        raise ValueError(key)
    a = k.split("-")
    work = klinik.kd("-".join(a[:2]))
    v2 = json.loads((work/"konusma_v2.json").read_text())
    if key != v2["anahtar"]:
        raise ValueError("Sürüm uyuşmuyor")
    bilgi = json.loads((work/"bilgi.json").read_text())
    qs = soru_sayfasi.secim(v2, bilgi)
    ids = list(dict.fromkeys(i for b in v2["bolumler"] for p in b["paragraflar"]
                             for c in p["cumleler"] for i in c.get("cikmis") or []))
    if len(ids) != len(qs):
        raise ValueError("Sesli soruların sayısı PDF ile uyuşmuyor")
    for i, q in zip(ids, qs):
        ad = hashlib.sha256(i.encode()).hexdigest()[:20]
        f = kok.MEDS/"data/sesli_anlatim/alt_pdf"/f"{key}.soru-{ad}.mp3"
        sec = [f"{harf} şıkkı, {m}" for harf,m in zip(["A","Be","Ce","De","E","Fe","Ge"],q["sec"],strict=False)]
        if len(sec)!=len(q["sec"]):
            raise ValueError(i)
        yield f, [re.sub(r"\*\*","",x) for x in [q["kok"],*sec]]


if __name__ == "__main__":
    import ema_isci as E
    import torch
    import ses_klip
    if not E.GPU or not torch.cuda.is_available():
        raise SystemExit(75)
    tts = None
    for key in sys.argv[1:]:
        E.uzun_kisaltma_ayarla(key)
        for f, cumleler in sorular(key):
            if tts is None:
                tts = E.model_yukle()
            mp3, zaman, sure, notlar = ses_klip.seslendir(tts, cumleler, okunus=E.tts_metni, kbps=80)
            if len(zaman)!=len(cumleler) or any(b<=a for a,b in zaman):
                raise ValueError(f)
            ses_klip.atomik_yaz(f, mp3)
            print(f.name, sure, notlar, flush=True)
