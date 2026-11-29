#!/usr/bin/env python3
"""Not ajanı kapısı (H755) — meds_temp/not_ajani/<key>/not.json'u TALIMAT.md §4'e göre denetler. LLM yok.

  python3 scripts/uretim/not_ajani/dogrula.py <k2-xx>              → 0 HATA = çıkış 0
  python3 scripts/uretim/not_ajani/dogrula.py <k2-xx> --yayinla    → 0 HATA ise src/data/zengin_transkript/<key>.json'a yazar
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

_d = Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
sys.path.append(str(_d))
import kok as _kok  # noqa: E402

KOK = _kok.MEDS
PROJE = KOK.parent
TURLER = {"giris", "altbaslik", "madde", "aciklama", "liste", "sirali", "numarali", "tablo", "sinav", "ornek", "alinti", "terim"}
BIRLER = {"bir": 1, "iki": 2, "üç": 3, "dört": 4, "beş": 5, "altı": 6, "yedi": 7, "sekiz": 8, "dokuz": 9}
SAYI = {**{k: v for k, v in BIRLER.items() if k != "bir"}, "on": 10, **{f"on {k}": 10 + v for k, v in BIRLER.items()}, "yirmi": 20}
SAYI_RE = re.compile(r"(?<![\wçğıöşü-])(on (?:bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz)|yirmi|\d{1,2}|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on)\s+(?:[\wçğıöşü]+\s+){0,3}?"
                     r"(?:tane|tip|alt tip|tür|çeşit|grup|sınıf|aşama|evre|basamak|adım|özellik|neden|bulgu|ölçüt|kriter|madde|"
                     r"başlık|bileşen|yol|mekanizma|fayda|kural|bölüm|soru|belirti|etken|alt grup)", re.I)
DOLGU = re.compile(r"\b(bu derste|derste göreceğiz|şimdi (?:de )?geç|hocanın anlattığına göre|hoca (?:vurguladı|söyledi|anlattı)|"
                   r"slaytta görüyoruz|ele alacağız|göreceğiz|bakalım|dinleyelim)\b", re.I)
OKUNUS = re.compile(r"(?<![\wçğıöşü])(?:alfa|beta|gama|delta) (?:bir|iki|üç)\b|(?<![\wçğıöşü])[A-Z] (?:bir|iki|üç|dört|beş)\b|"
                    r"\byüzde (?:bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan|yüz|sıfır)\b|\bvirgül\b|\bbeş HT\b|\bnokta (?:bir|iki|üç|dört|beş)\b|\bbaşağrı", re.I)


def metinler(b: dict) -> list[str]:
    out = [b.get(k, "") for k in ("x", "bas", "ad", "tanim", "anahtar") if b.get(k)]
    out += b.get("ogeler") or []
    out += b.get("basliklar") or []
    for r in b.get("satirlar") or []:
        out += r
    return out


def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    yayinla = "--yayinla" in sys.argv
    if len(args) != 1:
        print(__doc__)
        return 2
    kisa = args[0]
    aday = sorted((PROJE / "meds_temp/not_ajani").glob(f"{kisa}-*"))
    if not aday:
        print(f"HATA: girdi paketi yok — önce hazirla.py {kisa}")
        return 2
    d = aday[0]
    girdi = json.loads((d / "girdi.json").read_text(encoding="utf-8"))
    try:
        n = json.loads((d / "not.json").read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        print(f"HATA not.json okunamadı: {e}")
        return 1
    H: list[str] = []
    U: list[str] = []
    if n.get("surum") != 2 or n.get("key") != girdi["key"]:
        H.append("surum 2 ve key girdiyle aynı olmalı")
    B = n.get("bolumler") or []
    if len(B) != girdi["bolum_sayisi"]:
        H.append(f"bölüm sayısı {len(B)} ≠ anlatım {girdi['bolum_sayisi']}")
    kapsanan: set[int] = set()
    son_p = -1
    cikmis = set(girdi["cikmis"])
    for bi, bol in enumerate(B, 1):
        yer = f"B{bi} «{bol.get('baslik', '')[:40]}»"
        bl = bol.get("bloklar") or []
        if not bol.get("baslik"):
            H.append(f"{yer}: başlık boş")
        if not any(b.get("t") == "altbaslik" for b in bl):
            H.append(f"{yer}: ara başlık (altbaslik) yok")
        akis = 0
        for k, b in enumerate(bl):
            t = b.get("t")
            ky = f"{yer} blok {k + 1} ({t})"
            if t not in TURLER:
                H.append(f"{ky}: bilinmeyen tür")
                continue
            p = b.get("p")
            if not isinstance(p, int) or not 0 <= p < girdi["paragraf_sayisi"]:
                H.append(f"{ky}: geçersiz p={p}")
            else:
                if p < son_p:
                    H.append(f"{ky}: p geri gidiyor ({son_p}→{p})")
                son_p = max(son_p, p)
                kapsanan.add(p)
            akis = 0 if t == "altbaslik" else akis + (t == "madde")
            if akis > 6:
                H.append(f"{ky}: ara başlıksız 6'dan çok madde")
                akis = -999
            for m in metinler(b):
                if not m.strip():
                    H.append(f"{ky}: boş metin")
                if (o := OKUNUS.search(m)):
                    H.append(f"{ky}: okunuş artığı «{o.group(0)}»")
                if (o := DOLGU.search(m)):
                    H.append(f"{ky}: konuşma dolgusu «{o.group(0)}»")
                if re.search(r"\*\*|__|==|(?<!\w)_\w", m):
                    H.append(f"{ky}: Markdown işareti metinde (** / __ / ==) — kalın kavram için anahtar alanı kullan")
                if (o := re.search(r"\bPDF\b|slayta göre|slaytta (?:yazan|geçen)|ders notunda|anlatımda geçen", m, re.I)):
                    H.append(f"{ky}: iç kaynak ifadesi «{o.group(0)}» — not öğretir, kaynağı anmaz")
                if re.search(r"\bH\d{3}\b|\[p\d+\]|\bp\d+ ?(?=[,.)]|$)(?<!p53)(?<!p16)", m) and not re.search(r"\bp(?:16|21|27|53|63|73)\b", m):
                    H.append(f"{ky}: iç etiket metinde")
            if t == "terim" and not (b.get("ad") and b.get("tanim")):
                H.append(f"{ky}: terim bloğu ad + tanim ister (x ile yazılan terim PDF'te boş basılır)")
            if t in ("madde", "giris", "aciklama", "sinav", "ornek", "altbaslik") and not (b.get("x") or "").strip():
                H.append(f"{ky}: metin (x) boş")
            if t == "madde" and len((b.get("x") or "").split()) > 45:
                H.append(f"{ky}: madde 45 sözcükten uzun")
            if t == "altbaslik" and (len((b.get("x") or "").split()) > 8 or (b.get("x") or "").rstrip().endswith(".")):
                H.append(f"{ky}: ara başlık ≤8 sözcük ve noktasız olmalı")
            if t in ("sirali", "numarali") and any(re.match(r"^\d+[.)]\s+\w", o) and not re.match(r"^\d+\.\s+(?:ve|ya da|kraniyal|kranial)\b", o) for o in b.get("ogeler") or []):
                H.append(f"{ky}: öğe kendi numarasıyla başlıyor (çift numara: «1 - 5. …»); kodu sona al: «… (grup 5)»")
            if t in ("liste", "sirali", "numarali") and len(b.get("ogeler") or []) < 2:
                H.append(f"{ky}: liste en az 2 öğe")
            _bas = re.sub(r"(?i)\b(?:derece|tip|evre|grade|sınıf|faz|tablo|şekil|DSM|ICD|kurul|dönem)\s*[-–]?\s*(?:\d+|[IVX]+)\b", "", b.get("bas") or "")
            if t in ("liste", "numarali") and (m := SAYI_RE.search(_bas)):
                s = m.group(1).lower()
                beklenen = int(s) if s.isdigit() else SAYI.get(s)
                if t == "liste":
                    H.append(f"{ky}: sayı duyuran sayım «{m.group(0)}» numarali olmalı")
                elif beklenen and beklenen != len(b["ogeler"]):
                    H.append(f"{ky}: duyurulan {beklenen} ≠ öğe {len(b['ogeler'])}")
            if t == "sinav":
                kay = b.get("kaynak") or ""
                if not kay.startswith("cikmis:") or kay[7:] not in cikmis:
                    H.append(f"{ky}: sinav bloğu doğrulanmış çıkmış kimliği olmadan")
            kay = b.get("kaynak") or ""
            if kay.startswith("pdf:s."):
                try:
                    if not 1 <= int(kay[6:]) <= girdi["pdf_sayfa"]:
                        H.append(f"{ky}: PDF sayfası yok ({kay})")
                except ValueError:
                    H.append(f"{ky}: kaynak biçimi ({kay})")
            if kay.startswith("not:") and kay[4:] not in set(girdi["ogrenci_birim"]):
                H.append(f"{ky}: öğrenci birimi A/B listesinde yok ({kay})")
    eksik = sorted(set(range(girdi["paragraf_sayisi"])) - kapsanan)
    if eksik:
        H.append(f"kapsanmayan paragraflar: {eksik}")
    # metin tekrar: aynı madde iki kez
    gor: dict[str, str] = {}
    for bi, bol in enumerate(B, 1):
        for b in bol.get("bloklar") or []:
            x = re.sub(r"\W+", " ", (b.get("x") or "").lower()).strip()
            if len(x) > 40:
                if x in gor:
                    H.append(f"B{bi}: tekrar eden blok «{x[:50]}»")
                gor[x] = "1"
    # ekran yazım kapısı (α 1, deri 6, 3.'sü, 17 pe…) — notun kendisi üzerinde
    tmp = d / "_kapi_kopya"
    tmp.mkdir(exist_ok=True)
    (tmp / f"{girdi['key']}.json").write_text(json.dumps(n, ensure_ascii=False), encoding="utf-8")
    r = subprocess.run(["npx", "--no-install", "tsx", str(KOK / "scripts/kapilar/ekran_yazim_kapisi.ts"), "--dizin", str(tmp)],
                       cwd=KOK, capture_output=True, text=True)
    for s in r.stdout.splitlines():
        if s.startswith("HATA"):
            H.append(f"yazım kapısı: {s}")
    if r.returncode not in (0, 1):
        H.append(f"yazım kapısı çalışmadı: {r.stderr[-300:]}")
    for h in H:
        print("HATA", h)
    for u in U:
        print("UYARI", u)
    print(f"not_ajani kapısı {girdi['key']}: {len(H)} HATA, {len(U)} UYARI")
    if H:
        return 1
    if yayinla:
        hedef = KOK / f"src/data/zengin_transkript/{girdi['key']}.json"
        hedef.write_text(json.dumps(n, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"yayınlandı → {hedef.relative_to(KOK)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
