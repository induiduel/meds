#!/usr/bin/env python3
"""İlaç atlası klinik vakaları kapısı: kaynak/k2-XX.klinik.json → 0 HATA olmadan klinik.json yayına girmez.

Denetler (her vaka): yapı (5 farklı şık, doğru şık seçeneklerde, vaka/kök/çözüm dolu), şık açıklaması (scripts/sik_aciklama.py:
her şık 2–3 cümle, 20–55 kelime, geçiştirme yok), Türkçe üslup (scripts/turkce_uslup.py: ekran + ses metinleri), ses metni (rakam,
parantez, simge, 22 kelimeyi aşan cümle, yasak sözcükler), ilaç adı sızıntısı yok (doğru ilaç adı vakada geçmez, soru ilacı soruyorsa).
Kullanım: python3 scripts/uretim/ek_modul/ilac_klinik_kapi.py [--ders k2-XX] [--ozet] [--json çıktı.json]
"""
from __future__ import annotations
import sys as _sys
from pathlib import Path as _Path
_d = _Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
if str(_d) not in _sys.path:
    _sys.path.append(str(_d))
import kok as _kok  # noqa: E402
import collections, json, re, sys
sys.path.insert(0, str(_kok.SCRIPTS))
import sik_aciklama  # noqa: E402
import turkce_uslup  # noqa: E402

KAYNAK = _kok.PROJE / "meds_temp/ek_modul/farmakoloji-ilaclari/kaynak"
YASAK_SES = re.compile(r"\b(pdf|slayt|hoca\w*|şık\w*|şıkk\w*|sınavda çıkar\w*|çeldirici\w*)\b", re.I)
GENEL = re.compile(r"(Bu (nedenle|yüzden|seçenek|şık|ifade)|Vakadaki|Vakaya|Dolayısıyla|Sonuç olarak|Bu durumda)\b", re.I)
SIMGE = re.compile(r"[0-9()\[\]%/°+=<>→*]")


def ses_denetle(cumleler: list[str], yer: str) -> list[str]:
    e = []
    for n, c in enumerate(cumleler, 1):
        if SIMGE.search(c):
            e.append(f"{yer}[{n}]: seste rakam/simge: {SIMGE.findall(c)[:4]}")
        if len(c.split()) > 22:
            e.append(f"{yer}[{n}]: seste {len(c.split())} kelimelik cümle (en çok 22)")
        if YASAK_SES.search(c):
            e.append(f"{yer}[{n}]: seste yasak sözcük '{YASAK_SES.search(c).group(0)}'")
    return e


def bol(s: str) -> list[str]:
    return [x for x in re.split(r"(?<=[.!?])\s+", (s or "").strip()) if x]


def main() -> int:
    a = sys.argv[1:]
    ders = a[a.index("--ders") + 1] if "--ders" in a else None
    hatalar: list[tuple[str, str]] = []
    vaka = 0
    dolgu: dict[str, collections.Counter] = collections.defaultdict(collections.Counter)
    for p in sorted(KAYNAK.glob("k2-*.klinik.json")):
        if not re.fullmatch(r"k2-\d+\.klinik\.json", p.name) or (ders and not p.name.startswith(ders + ".")):
            continue
        d = json.loads(p.read_text())
        key = d["ders"]
        g = d.get("giris") or {}
        H = lambda yer, m: hatalar.append((key, f"{yer}: {m}" if not m.startswith(yer) else m))  # noqa: E731
        for m in ses_denetle(g.get("ses") or [], "giris.ses"):
            H("giris", m)
        for m in turkce_uslup.denetle(g.get("ekran", ""), "giris.ekran"):
            H("giris", m)
        for ad, x in (d.get("ilaclar") or {}).items():
            for m in ses_denetle(x.get("giris_ses") or [], f"{ad}.giris_ses"):
                H(ad, m)
            for n, q in enumerate(x.get("sorular") or [], 1):
                vaka += 1
                yer = f"{ad} #{n}"
                sec = q.get("secenekler") or {}
                if sorted(sec) != list("ABCDE"):
                    H(yer, f"şık harfleri {sorted(sec)}")
                if len({v.strip().lower() for v in sec.values()}) != len(sec):
                    H(yer, "aynı metinli iki şık")
                if q.get("dogru") not in sec:
                    H(yer, "doğru şık seçeneklerde yok")
                for k in ("vaka", "kok", "cozum", "ses_cozum"):
                    if not (q.get(k) or "").strip():
                        H(yer, f"{k} boş")
                for h in sec:
                    for c in bol((q.get("siklar") or {}).get(h, "")):
                        # yalnız genel kapanış cümleleri (ilaç tanım cümlesi aynı ilaç şık olunca meşru olarak tekrarlanır)
                        if len(c.split()) >= 5 and GENEL.match(c.strip()):
                            dolgu[key][c.strip()] += 1
                    for m in sik_aciklama.denetle((q.get("siklar") or {}).get(h, ""), f"{yer} şık {h}"):
                        H(yer, m)
                for k in ("vaka", "kok", "cozum"):
                    for m in turkce_uslup.denetle(q.get(k, ""), f"{yer} {k}"):
                        H(yer, m)
                for m in ses_denetle(bol(q.get("ses_cozum", "")), f"{yer} ses_cozum"):
                    H(yer, m)
                dogru = (sec.get(q.get("dogru"), "") or "").strip()
                if 4 <= len(dogru) <= 40 and re.search(r"\b" + re.escape(dogru.lower()) + r"\b", (q.get("vaka", "") + " " + q.get("kok", "")).lower()):
                    H(yer, f"doğru cevap '{dogru}' vaka/kökte geçiyor (cevap sızıntısı)")
    # Kalıp dolgu: kelime sınırını tutturmak için çok şıkka aynen eklenen cümle (ör. "Bu nedenle vakadaki ilaç … seçilmez.") öğretmez
    for key, sayac in dolgu.items():
        for cumle, n in sayac.items():
            if n >= 4:
                hatalar.append((key, f"kalıp dolgu: aynı cümle {n} şık açıklamasında — şıka özgü yaz: '{cumle[:70]}'"))
    tur = collections.Counter(re.sub(r"^.*?: ", "", m).split(" — ")[0].split("(")[0].strip()[:48] for _, m in hatalar)
    print(f"{vaka} vaka denetlendi · {len(hatalar)} HATA")
    for k, n in tur.most_common(15):
        print(f"  {n:5d} × {k}")
    if "--ozet" not in a:
        for key, m in hatalar[:60]:
            print(f"HATA {key} {m}")
    if "--json" in a:
        out = collections.defaultdict(list)
        for key, m in hatalar:
            out[key].append(m)
        _Path(a[a.index("--json") + 1]).write_text(json.dumps(out, ensure_ascii=False, indent=1))
    return 1 if hatalar else 0


if __name__ == "__main__":
    sys.exit(main())
