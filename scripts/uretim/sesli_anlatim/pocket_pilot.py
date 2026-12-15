#!/usr/bin/env python3
"""Pocket TTS Turkish pilot — bir dersin ALTERNATİF sesini üretir (mevcut EMA kliplerine dokunmaz).

Amaç (kullanıcı kararı 2026-12-09): EMA'dan daha doğal, az da olsa duygu aktaran, tek CPU çekirdeğinde
çalışan Pocket TTS Turkish'i (wite-tech/pocket-tts-turkish, 110M, CC-BY-4.0 ağırlık) gerçek bir Kurul 3
dersinde denemek. Çıktı, mevcut klipli ders deposuna (data/sesli_anlatim/ses/<key>/.klip/*.pcm + kayit.json)
YENİ bir varyant olarak eklenir; varsayılan ses DEĞİŞMEZ, eski klipler silinmez.

Kullanım (Pocket venv'i ile, GPU yok):
  CUDA_VISIBLE_DEVICES="" HF_HOME=~/.local/share/meds-pocket/hf \
    ~/.local/share/meds-pocket/venv/bin/python scripts/uretim/sesli_anlatim/pocket_pilot.py \
      --key k3-01-bakteriyel-ishaller --voice male_1 --emotion sakin --kaydet

  --limit N   yalnız ilk N paragrafı üret (kaydetmez; hızlı deneme)
  --dry       hiçbir dosyaya yazma, yalnız rapor
  --kaydet    tam üretimden sonra kayit.json'a alternatif varyant ekle

Tasarım notları:
  - Paragraf bölme TS `metinParagraflari` ile birebir aynıdır (63 paragraf, 18 bölüm başı).
  - Klipli ders yolu: paragraf başına 24 kHz mono s16le PCM, içerik adresli `.klip/<sha1>.pcm`.
  - Karma `klip_ozeti` gibidir ama Pocket sürümünü/voiceni/duygu+telaffuz sözlüğünü de içerir; EMA klipleriyle çakışmaz.
  - Birleştirme ve zamanlama EMA'nın `sentezle_klip` yoluyla aynı: bölüm başı 0,6 sn, paragraf arası 0,6 sn,
    tek MP3 kodlaması, zamanlar kodlayıcı dolgusuna göre ölçeklenir.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

# Konum-bağımsız kök (2026-11-16 kuralı): sabit parents[N] yerine scripts/kok.py
_d = Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
if str(_d) not in sys.path:
    sys.path.append(str(_d))
import kok as _kok  # noqa: E402

import numpy as np  # noqa: E402

MEDS = _kok.MEDS
KOK = MEDS / "data" / "sesli_anlatim"
SR = 24000
KBPS = 128  # H797 (2026-12-09): yüksek kalite 128 kbps (eski 64); düşük kopya dusuk_bit.py 32 kbps
ARA_SN = 0.6
BOLUM_ONCE_SN = 0.6
HEDEF_RMS = 0.075
TEPE = 0.94
SURUM = "pocket-tts-v1"

# Dersin kısaltmaları: harf dizisi yerine Türkçe açılım (Pocket harf dizilerini duraklayarak okuyor;
# ölçüm 2026-12-09: "ETEC" → "ET, EC"; açılım en anlaşılır yol). Özel durumlar aşağıda.
ABBR = {
    "ALP": "alkalen fosfataz",
    "ALT": "alanin aminotransferaz",
    "AST": "aspartat aminotransferaz",
    "CMV": "sitomegalovirüs",
    "CRP": "ce reaktif protein",
    "EAEC": "entero agregatif eşerişya koli",
    "EHEC": "entero hemorajik eşerişya koli",
    "EIA": "enzim immünoassay",
    "EIEC": "entero invaziv eşerişya koli",
    "EPEC": "entero patojenik eşerişya koli",
    "ETEC": "entero toksijenik eşerişya koli",
    "GM1": "gangliozid em bir",
    "HIV": "insan bağışıklık yetmezliği virüsü",
    "HLA-B27": "insan lökosit antijeni be yirmi yedi",
    "HÜS": "hüs",
    "IgA": "immünoglobulin A",
    "LDH": "laktat dehidrogenaz",
    "LT": "ısıya dayanıksız toksin",
    "NAAT": "nükleik asit amplifikasyon testi",
    "NaCl": "sodyum klorür",
    "ORS": "oral rehidrasyon solüsyonu",
    "PCR": "polimeraz zincir reaksiyonu",
    "PPI": "proton pompa inhibitörü",
    "SGLT1": "sodyum glukoz kotransporter bir",
    "ST": "ısıya dayanıklı toksin",
    "STEC": "şiga toksin üreten eşerişya koli",
    "TCBS": "tiosülfat sitrat safra sükroz agar",
    "TCV": "tifo aşısı",
    "XDR": "aşırı dirençli",
    "cAMP": "siklik adenozin monofosfat",
    "cGMP": "siklik guanozin monofosfat",
}

# Ders metninde geçen, genel sözlükte olmayan özel adlar/serovarlar.
EK = {
    "guillain-barré": "Gilen Bare",
    "Guillain-Barré": "Gilen Bare",
    "guillain barre": "Gilen Bare",
    "barré": "Bare",
    "choleraesuis": "koleraesuis",
    "Choleraesuis": "koleraesuis",
    "paratyphi": "paratifi",
    "Paratyphi": "paratifi",
    "typhimurium": "tifimuryum",
    "Typhimurium": "tifimuryum",
    "enteritidis": "enteritidis",
    "Enteritidis": "enteritidis",
    "pullorum": "pullorum",
    "Pullorum": "pullorum",
    "dublin": "dublin",
    "Dublin": "dublin",
    "peyer": "Peyer",
    "Peyer": "Peyer",
    "widal": "Vidal",
    "Widal": "Vidal",
    "shiga": "Şiga",
    "Shiga": "Şiga",
    "shigelloz": "şigelloz",
    "Shigelloz": "şigelloz",
    "shigella": "şigella",
    "Shigella": "şigella",
    "immünsüpresyon": "immün süpresyon",
    "immünsüprese": "immün süprese",
    "enterohemorajik": "entero hemorajik",
    "enteroinvaziv": "entero invaziv",
    "enteropatojenik": "entero patojenik",
    "enterotoksijenik": "entero toksijenik",
    "enteroagregatif": "entero agregatif",
    "ringer": "Ringır",
    "Ringer": "Ringır",
}


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def md_oku(key: str) -> str:
    f = KOK / "metin" / f"{key}.md"
    if not f.exists():
        raise SystemExit(f"metin yok: {f}")
    return f.read_text(encoding="utf-8")


def paragraflar(md: str) -> list[dict]:
    """TS metinParagraflari ile birebir: # başlık atlanır, @@ bölüm başı, boş satır paragraf bitirir."""
    out: list[dict] = []
    buf: list[str] = []
    bolum = True
    baslik = ""

    def bitir():
        nonlocal bolum
        t = "\n".join(buf)
        t = re.sub(r"[ \t]+", " ", t).strip()
        if t:
            out.append({"t": t, "bolumBasi": bolum, "bolumBaslik": baslik})
            bolum = False
        buf.clear()

    for satir in md.splitlines():
        if satir.startswith("# "):
            continue
        if satir.startswith("@@"):
            bitir()
            bolum = True
            baslik = satir[2:].strip()
            continue
        if not satir.strip():
            bitir()
        else:
            buf.append(satir.strip())
    bitir()
    return out


def telaffuz_sozlugu(md: str) -> dict[str, str]:
    src = json.loads((KOK / "okunus" / "terim_okunus.json").read_text(encoding="utf-8"))
    flat: dict[str, str] = {}
    for sec in ("eponim", "latince", "ingilizce", "ticari_ad"):
        for k, v in (src.get(sec) or {}).items():
            if isinstance(v, str):
                flat[k.lower()] = v
    dusuk = md.lower()
    pron = {k: v for k, v in flat.items()
            if re.search(r"(?<![a-zçğıöşü])" + re.escape(k) + r"(?![a-zçğıöşü])", dusuk)}
    pron.update(EK)
    pron.update({k: v for k, v in ABBR.items() if k in md})
    return pron


def ses_temizle(x: np.ndarray) -> np.ndarray:
    """EMA işçisindeki `ses_temizle` ile aynı: DC sıfır, konuşma RMS'i hedefe, tepe yumuşak, 12 ms geçiş."""
    if not len(x):
        return x
    x = x - float(np.mean(x))
    a = np.abs(x)
    konusma = x[a > 0.02]
    if len(konusma) > SR // 4:
        rms = float(np.sqrt(np.mean(konusma ** 2)))
        if rms > 1e-4:
            x = x * float(np.clip(HEDEF_RMS / rms, 0.5, 2.0))
    t = float(np.abs(x).max())
    if t > TEPE:
        x = np.tanh(x / TEPE) * TEPE
    n = min(int(0.012 * SR), len(x) // 2)
    if n > 0:
        r = np.linspace(0.0, 1.0, n, dtype=np.float32)
        x[:n] *= r
        x[-n:] *= r[::-1]
    return x.astype(np.float32)


def xing_at(mp3: bytes) -> bytes:
    """İlk kare Xing/Info ise atar (EMA işçisiyle aynı)."""
    if len(mp3) < 4 or mp3[0] != 0xFF or (mp3[1] & 0xE0) != 0xE0:
        return mp3
    surum = (mp3[1] >> 3) & 3
    br_idx = (mp3[2] >> 4) & 0xF
    sr_idx = (mp3[2] >> 2) & 3
    dolgu = (mp3[2] >> 1) & 1
    br_m1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
    br_m2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
    sr_tab = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}
    if surum == 1 or sr_idx == 3 or br_idx in (0, 15):
        return mp3
    br = (br_m1 if surum == 3 else br_m2)[br_idx] * 1000
    sr = sr_tab[surum][sr_idx]
    boy = (144 if surum == 3 else 72) * br // sr + dolgu
    if b"Xing" in mp3[:boy] or b"Info" in mp3[:boy]:
        return mp3[boy:]
    return mp3


def mp3_kodla(pcm16: bytes) -> bytes:
    import lameenc

    enc = lameenc.Encoder()
    enc.set_bit_rate(KBPS)
    enc.set_in_sample_rate(SR)
    enc.set_channels(1)
    enc.set_quality(2)
    return xing_at(bytes(enc.encode(pcm16) + enc.flush()))


def klip_ozeti(metin: str, voice: str, emotion: str, sozluk_hash: str) -> str:
    return hashlib.sha1(
        f"{SURUM}|voice={voice}|emo={emotion}|sr{SR}|dict={sozluk_hash}\n{metin}".encode("utf-8")
    ).hexdigest()


def metin_hash(md: str) -> str:
    h = 2166136261
    for ch in md:
        h = ((h ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return f"{h:08x}"


def sure_sn(dosya: Path) -> float:
    try:
        out = subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(dosya)],
            text=True, timeout=30,
        )
        return float(out.strip())
    except Exception:
        return 0.0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--key", required=True)
    ap.add_argument("--voice", default="male_1")
    ap.add_argument("--emotion", default="sakin")
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--threads", type=int, default=1)
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--kaydet", action="store_true")
    a = ap.parse_args()

    # GPU yok (kural 10): Pocket CPU'da; CUDA_VISIBLE_DEVICES dışarıda da boşaltılır.
    os.environ.setdefault("CUDA_VISIBLE_DEVICES", "")
    import torch

    torch.set_num_threads(max(1, a.threads))

    md = md_oku(a.key)
    paras = paragraflar(md)
    pron = telaffuz_sozlugu(md)
    sozluk_hash = hashlib.sha1(json.dumps(pron, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()
    if a.limit:
        paras = paras[: a.limit]
    log(f"{a.key}: {len(paras)} paragraf, {len(pron)} telaffuz, voice={a.voice}, emotion={a.emotion}")

    from pocket_tts_turkish import TurkishTTS

    t0 = time.time()
    tts = TurkishTTS.from_pretrained(device="cpu", pronunciations=pron)
    log(f"model hazır ({time.time() - t0:.0f} sn)")

    klip_dir = KOK / "ses" / a.key / ".klip"
    if not a.dry:
        klip_dir.mkdir(parents=True, exist_ok=True)

    ozetler: list[str] = []
    pcm_list: list[bytes] = []
    for i, p in enumerate(paras):
        h = klip_ozeti(p["t"], a.voice, a.emotion, sozluk_hash)
        ozetler.append(h)
        f = klip_dir / f"{h}.pcm"
        if f.exists():
            pcm = f.read_bytes()
            log(f"  {i + 1}/{len(paras)}: hazır klip yeniden kullanıldı")
        else:
            t1 = time.time()
            ses = tts.generate(p["t"], voice=a.voice, emotion=a.emotion, seed=a.seed, sentence_gap_ms=120)
            ses = ses_temizle(np.asarray(ses, dtype=np.float32))
            pcm = (np.clip(ses, -1.0, 1.0) * 32767).astype("<i2").tobytes()
            if not a.dry:
                tmp = f.with_suffix(".tmp")
                tmp.write_bytes(pcm)
                tmp.replace(f)
            log(f"  {i + 1}/{len(paras)}: {len(pcm) / 2 / SR:.1f} sn ses, {time.time() - t1:.0f} sn")
        pcm_list.append(pcm)

    if a.limit and len(paras) < len(paragraflar(md)):
        log("kısmi üretim: kayıt yapılmaz")
        return 0

    # Birleştir (EMA sentezle_klip ile aynı): bölüm başı 0,6 sn, paragraf arası 0,6 sn
    sessiz = lambda sn: np.zeros(int(round(sn * SR)), dtype="<i2")  # noqa: E731
    parcalar, baslar, t = [], [], 0
    for i, p in enumerate(paras):
        if p["bolumBasi"] and i > 0:
            z = sessiz(BOLUM_ONCE_SN)
            parcalar.append(z)
            t += len(z)
        x = np.frombuffer(pcm_list[i], dtype="<i2")
        baslar.append(t)
        z = sessiz(ARA_SN)
        parcalar += [x, z]
        t += len(x) + len(z)
    tum = np.concatenate(parcalar)
    mp3 = mp3_kodla(tum.tobytes())

    vid = f"pocket-yerel-{re.sub(r'[^a-z0-9]+', '-', a.voice.lower()).strip('-')}-{int(time.time())}"
    hedef = KOK / "ses" / a.key / f"{vid}.mp3"
    if not a.dry:
        hedef.parent.mkdir(parents=True, exist_ok=True)
        hedef.write_bytes(mp3)
    dur = sure_sn(hedef) if not a.dry else len(tum) / SR
    if not dur:
        dur = len(tum) / SR
    k_olcek = dur / (len(tum) / SR) if dur else 1.0
    bas_sn = [b / SR * k_olcek for b in baslar]
    zamanlama = [[round(b, 3), round(bas_sn[i + 1] if i + 1 < len(bas_sn) else dur, 3)]
                 for i, b in enumerate(bas_sn)]
    log(f"birleşti: {dur / 60:.1f} dk, {len(mp3) / 1048576:.1f} MB, {len(paras)} paragraf → {hedef}")

    if a.dry:
        log("dry: kayit.json'a yazılmadı")
        return 0

    v = {
        "id": vid,
        "saglayici": "pocket-yerel",
        "ses": a.voice,
        "model": "pocket-tts-tr",
        "etiket": f"Pocket TTS Turkish · bu PC (yerel) · {a.voice} ({a.emotion})",
        "ucretli": False,
        "sureSn": round(dur),
        "bayt": len(mp3),
        "parca": len(paras),
        "metinHash": metin_hash(md),
        "olusturuldu": time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime()),
        "zamanlama": zamanlama,
        "zamanlamaKaynak": "olcum",
        "klipler": ozetler,
    }
    kayit_yolu = KOK / "kayit.json"
    kayit = json.loads(kayit_yolu.read_text(encoding="utf-8"))
    kayit.setdefault(a.key, []).append(v)  # varsayılan YAPILMAZ (listenin başına eklenmez)
    yedek = kayit_yolu.with_name(f"kayit.json.pocket-yedek-{int(time.time())}")
    yedek.write_text(kayit_yolu.read_text(encoding="utf-8"), encoding="utf-8")
    tmp = kayit_yolu.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(kayit, ensure_ascii=False, indent=1), encoding="utf-8")
    tmp.replace(kayit_yolu)
    log(f"kayit.json'a alternatif eklendi (varsayılan değişmedi): {vid}")
    log(f"yedek: {yedek}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
