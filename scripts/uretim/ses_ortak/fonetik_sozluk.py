#!/usr/bin/env python3
"""Türkçe Fonetik ↔ medsor okunuş sözlüğü sentezi (2026-12-12, H819). SES ÜRETMEZ, LLM/ağ yok.

Yön 1 — tr_fonetik → medsor (`aktar`): `data/sesli_anlatim/okunus/terim_okunus_trf.json` üretilir.
  terim        tr_fonetik'te olup medsor `terim_okunus.json`'da OLMAYAN terimler (yazımı = okunuşu olanlar ve medsor
               kaynaklılar atlanır). `terim_okunus.sozluk()` bunu medsor sözlüğünün ALTINA yükler: medsor her zaman kazanır.
  kisaltma_k3  tr_fonetik'te sözcük/açılım okunan (TA → tansiyon arteriyel, ARDS → ards, SpO2 → oksijen satürasyonu)
               ve medsor'da kararı olmayan kısaltmalar. YALNIZ Kurul 3+ yolunda uygulanır (kullanıcı kararı 2026-12-12:
               klinik yıllarda açılımla; Kurul 1–2 olduğu gibi). İngilizce harf adlı okunuşlar ("si ti", "bi pi") alınmaz
               (EMA İngilizce harf adlarında sistematik hata yapıyor — tr_fonetik ölçümü); kullanıcı kararı olanlar hariç.
Yön 2 — medsor → tr_fonetik: tr_fonetik deposundaki `araclar/medsor_aktar.py` (terim_okunus.json + KELIME + KELIME_K3).

Kullanım:  fonetik_sozluk.py aktar        # dosyayı yeniden üretir, özet yazar
           fonetik_sozluk.py kiyas        # iki sözlüğün çakışan okunuşları (elle karar için)
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fonetik_on  # noqa: E402
import ses_metin as S  # noqa: E402

CIKTI = S.terim_okunus.SOZLUK_TRF
# EMA'da yalnız İngilizce okunan harf adları (tr_fonetik harfler.INGILIZCE): bunlarla kurulan okunuş alınmaz
_ING = {"si", "ti", "bi", "pi", "di", "ey", "ay", "vi", "yu", "eyç", "key", "ci", "cey", "i"}
# kullanıcı kararıyla İngilizce harf adıyla okunanlar (tr_fonetik docs/DENETIM_2026-12-12.md)
_ING_IZINLI = {"PCR", "SSRI", "SSRİ", "MI", "Mİ"}


def _trf():
    fonetik_on._kur()
    if fonetik_on._n is None:
        sys.exit(f"tr_fonetik yüklenemedi: {fonetik_on._hata} ({fonetik_on.YOL})")
    return fonetik_on._n.sz


def _yazim_okunus_ayni(a: str, b: str) -> bool:
    return re.sub(r"\s+", " ", a.lower()).strip() == re.sub(r"\s+", " ", b.lower()).strip()


def terimler(sz) -> dict[str, str]:
    med = json.loads(S.terim_okunus.SOZLUK.read_text(encoding="utf-8"))
    medsor = {a.lower() for v in med.values() if isinstance(v, dict) for a in v}
    out = {}
    for k, t in sorted(sz.terimler.items()):
        if k in medsor or not t.okunuslar or t.kaynak == "medsor" or _yazim_okunus_ayni(k, t.okunuslar[0]):
            continue
        o = t.okunuslar[0]
        # İngilizce yazım = Türkçe ad + yönelme eki: "dopamine benzer" (dopamin'e) → "dopamin" eki düşürürdü
        if _yazim_okunus_ayni(k[:-1], o) and k[-1:] in "ea":
            continue
        if any(p in _ING for p in o.lower().split()):  # "dj" → "di cey": EMA İngilizce harf adı
            continue
        out[k] = o
    return out


def kisaltmalar_k3(sz) -> dict[str, str]:
    medsor = set(S.modul_okunus.KELIME) | set(S.KELIME_K3)
    out = {}
    for a, k in sorted(sz.kisaltmalar.items()):
        if a in medsor or k.tip not in ("kelime", "acilim") or not k.okunuslar:
            continue
        if a.islower() and "." not in a:  # po, iv, bid: Türkçe metindeki hece/parça ile çakışır ("a po el bir" → "ağızdan")
            continue
        o = k.okunuslar[0]
        if "{" in o or (a not in _ING_IZINLI and any(p in _ING for p in o.split())):
            continue
        out[a] = o
    return out


def aktar() -> None:
    sz = _trf()
    veri = {
        "_aciklama": "ÜRETİLİR (scripts/uretim/ses_ortak/fonetik_sozluk.py aktar) — elle düzenlenmez. Kaynak: ~/Türkçe Fonetik. "
                     "terim: medsor terim_okunus.json'da olmayan terimler (medsor kazanır). kisaltma_k3: yalnız Kurul 3+ "
                     "yolunda sözcük/açılım okunan kısaltmalar (medsor kararı olanlar hariç).",
        "terim": terimler(sz),
        "kisaltma_k3": kisaltmalar_k3(sz),
    }
    CIKTI.write_text(json.dumps(veri, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{CIKTI}: terim {len(veri['terim'])}, kisaltma_k3 {len(veri['kisaltma_k3'])}")


def kiyas() -> None:
    sz = _trf()
    med = json.loads(S.terim_okunus.SOZLUK.read_text(encoding="utf-8"))
    n = 0
    for v in med.values():
        if not isinstance(v, dict):
            continue
        for a, o in v.items():
            t = sz.terimler.get(a.lower())
            if t and t.okunuslar and not _yazim_okunus_ayni(o, t.okunuslar[0]):
                n += 1
                print(f"{a!r:32} medsor={o!r:28} tr_fonetik={t.okunuslar[0]!r} [{t.kaynak}/{t.durum}]")
    print(f"{n} çakışma")


if __name__ == "__main__":
    {"aktar": aktar, "kiyas": kiyas}.get((sys.argv[1:] or ["?"])[0], lambda: print(__doc__))()
