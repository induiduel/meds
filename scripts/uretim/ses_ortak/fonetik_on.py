#!/usr/bin/env python3
"""Türkçe Fonetik (tr_fonetik) ön katmanı — ses_metin.hazirla'nın İLK adımı (2026-12-12).

Kullanıcının `~/Türkçe Fonetik` kütüphanesinden YALNIZ sayısal/yapısal aşamalar alınır:
  sitogenetik (Xq13, 5q-), Yunan harfi (α → alfa), sayı + birim (500 mL, 12.000/mm³, 92/dk → "dakikada doksan iki"),
  tansiyon (130/85 mmHg), oran (3:1), aralık (2-3), yüzde, ondalık, karşılaştırma (>1,5 mg/dL), tarih, saat, iyon (Ca2+).
Kısaltma ve terim aşamaları (tr_fonetik `_sozcukler`) ALINMAZ: kısaltma okunuşu kurul yoluna göre medsor'un kararıdır
(Kurul 2 "uu dee pee", Kurul 3 "Udepe", H803) ve ses_metin'deki sırada kalır.

Neden: önceki hatta birim ve bölü ham kalıyordu ("130/85 mmHg", "12.000/mm³", "mL" motorda harf harf/atlanıyordu).

Kütüphane yolu: `TR_FONETIK_YOLU` (varsayılan ~/Türkçe Fonetik). Kapatma: `MEDS_TR_FONETIK=0`.
Kütüphane bulunamazsa sessiz düşüş YOK: günlüğe uyarı yazılır, metin ön katmansız devam eder.
"""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

YOL = Path(os.environ.get("TR_FONETIK_YOLU") or Path.home() / "Türkçe Fonetik")
ACIK = os.environ.get("MEDS_TR_FONETIK", "1") != "0"
# okunuşu belirleyen kütüphane dosyaları (ses_metin.SOZLUK_SURUM karmasına katılır)
DOSYALAR = [YOL / "tr_fonetik" / f for f in ("normalizer.py", "sayilar.py", "birimler.py", "harfler.py")] + [YOL / "veri" / "birimler.tsv"]

_P_DEGER = re.compile(r"(?<![\wÇĞİÖŞÜçğıöşü])[pP]\s*[<>=≤≥]\s*\d+(?:[.,]\d+)?")
_ARALIK_ORAN = re.compile(r"\d+\s*[-–]\s*\d+\s*/\s*\d+")
_ROMA_SIRA = re.compile(r"(?<![\wÇĞİÖŞÜçğıöşü.-])(II|III|IV|VI|VII|VIII|IX|XI|XII)\.(?=\s+[a-zçğıöşü])")
_n = None
_hata: str | None = None


def _kur():
    global _n, _hata
    if _n is not None or _hata is not None:
        return _n
    try:
        if str(YOL) not in sys.path:
            sys.path.append(str(YOL))
        from tr_fonetik import Normallestirici  # noqa: PLC0415
        _n = Normallestirici("ema")
    except Exception as e:  # noqa: BLE001
        _hata = f"{type(e).__name__}: {e}"
        try:
            import gunluk  # noqa: PLC0415
            gunluk.olay("fonetik_on", "uyari", "tr_fonetik yüklenemedi; ön katmansız devam", yol=str(YOL), hata=_hata)
        except Exception:  # noqa: BLE001
            print(f"[fonetik_on] uyarı: tr_fonetik yüklenemedi ({_hata})", file=sys.stderr)
    return _n


def durum() -> str:
    if not ACIK:
        return "kapalı (MEDS_TR_FONETIK=0)"
    return "açık" if _kur() else f"yüklenemedi: {_hata}"


def uygula(metin: str) -> str:
    """Sayı/birim/sitogenetik/Yunan okunuşu. Koruma işaretleri (U+E000/E001) çıkarılır: medsor kendi yer tutucularını
    aynı özel kullanım bölgesinde kullandığı için çıktıda bırakılmaz."""
    if not ACIK or not metin:
        return metin
    n = _kur()
    if n is None:
        return metin
    n.kararlar = []
    korunan: list[str] = []

    def _sakla(m):  # istatistik değeri (p<0.05) medsor kararıyla yazımıyla kalır
        korunan.append(m.group(0))
        return f"\uE002{len(korunan) - 1}\uE003"
    t = _P_DEGER.sub(_sakla, metin)
    t = re.sub(r"(?<=[A-Za-zÇĞİÖŞÜçğıöşü])(?=[<>≤≥]\s*\d)", " ", t)  # "QT>450 ms" → "QT 450…'den büyük" ("QTdört yüz" bitişmez, H828)
    t = _ARALIK_ORAN.sub(_sakla, t)  # "3-4/1" (aralık/oran karışık) tr_fonetik'te "üç-birde dört" oluyordu
    t = re.sub(r"(?<=\d)\s*[–—]\s*(?=%?\d)", "-", t)  # uzun tireli aralık (1–2 gün) kısa tireyle aynı okunur
    t = n._roma(n._sayisal(n._yunan(n._sitogenetik(t))))  # _roma: bağlamlı Roma rakamı (faktör V, tip IV, evre III)
    from tr_fonetik.sayilar import roma_coz, sira  # noqa: PLC0415
    t = _ROMA_SIRA.sub(lambda m: sira(roma_coz(m.group(1))), t)  # "IV. sinir" → "dördüncü sinir"
    t = re.sub("[\uE000\uE001]", "", t)
    t = re.sub("\uE002(\\d+)\uE003", lambda m: korunan[int(m.group(1))], t)
    t = re.sub(r"(?<=\S)-(?=[\s,.;:)]|$)", "", t)  # "kü kolu-" (5q- delesyon imi) okunmaz
    return re.sub(r"[ \t]{2,}", " ", t).strip()


if __name__ == "__main__":
    print(f"[tr_fonetik {durum()} · {YOL}]")
    print(uygula(" ".join(sys.argv[1:])))


# ---------------------------------------------------------------- Kurul 3+ kısaltma açılımı (H819, kullanıcı kararı 2026-12-12)
# Kaynak: terim_okunus_trf.json "kisaltma_k3" (fonetik_sozluk.py aktar). Ek uyumu tr_fonetik'in kendi kuralıyla
# (SpO2'si → "oksijen satürasyonu", PaO2'yi → "…basıncını", TA'da → "tansiyon arteriyelde").
# Roma rakamı olabilen yazım (IV) bağlamında açılmaz: "tip IV", "evre IV", "DSM-IV", "IV. sinir" sayı kalır.
_ROMA_ONU = re.compile(r"(?:tip|evre|faz|sınıf|derece|grade|faktör|kategori|grup|kompleks|sinir|ünite|bölüm|seviye|düzey|"
                       r"kafa çifti|kuşak|nesil|tür|sınıflama|DSM)[\s-]*$", re.IGNORECASE)
_ROMA_YAZIM = {"IV", "İV", "iv", "VI", "II"}
_K3_DISI = {"Ca"}  # patolojide "meme Ca" = karsinom; kalsiyum iyonu (Ca2+) sayısal aşamada okunur
_k3: dict | None = None
_k3_rx = None


def _k3_yukle():
    global _k3, _k3_rx
    if _k3 is None:
        import kok  # noqa: PLC0415  (ses_metin yolu kurar)
        yol = kok.MEDS / "data/sesli_anlatim/okunus/terim_okunus_trf.json"
        _k3 = {k: v for k, v in (json.loads(yol.read_text(encoding="utf-8")).get("kisaltma_k3", {}) if yol.exists() else {}).items()
               if k not in _K3_DISI}
        if _k3:
            alt = "|".join(re.escape(k) for k in sorted(_k3, key=len, reverse=True))
            _k3_rx = re.compile(rf"(?<![\wÇĞİÖŞÜçğıöşü'’./-])({alt})(?:['’]([a-zçğıöşü]+))?(?![\wÇĞİÖŞÜçğıöşü'’]|-\w)")
    return _k3


def kisaltma_k3(metin: str) -> str:
    if not ACIK or not metin or not _k3_yukle():
        return metin
    n = _kur()

    def f(m):
        yazim, ek = m.group(1), m.group(2)
        if yazim in _ROMA_YAZIM and (_ROMA_ONU.search(metin[:m.start()]) or metin[m.end():m.end() + 1] == "."):
            return m.group(0)
        ok = _k3[yazim]
        if not ek:
            return ok
        if n is None:
            return f"{ok}{ek}"
        from tr_fonetik import gaz  # noqa: PLC0415
        ok, ek = gaz.iyelik_kirp(ok, ek)
        return n._ekli(ok, ek) if ek else ok
    return _k3_rx.sub(f, metin)
