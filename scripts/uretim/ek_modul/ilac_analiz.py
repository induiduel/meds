#!/usr/bin/env python3
"""Farmakoloji ilaç atlası · çıkmış ve klinik soru analizi (LLM'siz, kural tabanlı).

Girdi : src/data/ek_moduller/farmakoloji-ilaclari/ilaclar.json (+ iliski.json) — önce ilac_atlasi.py
        src/data/k2cikmisara/k2-*.json (tüm Kurul 2 çıkmışları: kök, şıklar, doğru cevap)
Çıktı : src/data/ek_moduller/farmakoloji-ilaclari/analiz.json
  sorular[]  her soru: ders, sınav, soru tipi (öncül / olumsuz kök / klinik vaka / eşleştirme / doğrudan),
             ne sorulduğu (mekanizma, yan etki, tedavi seçimi…), geçen ilaçlar, doğru şıktaki ilaç, çeldirici ilaçlar, kavramlar
  ilac{}     ilaç başına: soru sayısı, doğru cevap / çeldirici olma, hangi açıdan soruldu, klinik vaka sayısı
  ozet{}     ders, yıl, tip ve "ne soruldu" dağılımı
Klinik vaka ölçütü: kökte yaş ("… yaşında"), başvuru ("acil servise / polikliniğe başvuran") ya da öykü kalıbı.
Kullanım: python3 scripts/uretim/ek_modul/ilac_analiz.py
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
sys.path.insert(0, str(_Path(__file__).resolve().parent))
from ilac_atlasi import katla  # noqa: E402

KOK = _kok.MEDS
VERI = KOK / "src/data/ek_moduller/farmakoloji-ilaclari"
CIKARA = KOK / "src/data/k2cikmisara"
FARMA = {"k2-07", "k2-09", "k2-21", "k2-25", "k2-33", "k2-39", "k2-41", "k2-46", "k2-47", "k2-48", "k2-51", "k2-58", "k2-60", "k2-63"}

KLINIK = re.compile(r"\d+\s*(ya[şs]ında|ya[şs]ındaki|ayl[ıi]k|g[üu]nl[üu]k)|ba[şs]vur|[öo]yk[üu]s[üu]|şikayetiyle|getirilen|yat[ıi]r[ıi]lan|ameliyat edilecek|reçete edil", re.I)
ONCUL = re.compile(r"(^|\n)\s*I\.\s", re.M)
OLUMSUZ = re.compile(r"de[ğg]ildir|yanl[ıi][şs]t[ıi]r|olamaz|beklenmez|hari[çc]|bulunmaz|g[öo]r[üu]lmez|kullan[ıi]lmaz", re.I)
ESLE = re.compile(r"e[şs]le[şs]tir", re.I)
SORULAN = {
    "mekanizma": r"mekanizma|etkisini.{0,30}(g[öo]sterir|yapar)|resept[öo]r|inhibe|bloke|blok[eö]r|agonist|antagonist|kanal",
    "yan etki / toksisite": r"yan etki|advers|toksi|zehirlen|komplikasyon|istenmeyen",
    "tedavi seçimi / endikasyon": r"tedavi|tercih|endikasyon|ilk se[çc]enek|verilmelidir|kullan[ıi]l[ıi]r|kullan[ıi]lan",
    "kontrendikasyon": r"kontrendike|verilmemeli|ka[çc][ıi]n[ıi]lmal",
    "farmakokinetik": r"yar[ıi] [öo]m[üu]r|metabol|at[ıi]l[ıi]m|eliminasyon|biyoyararlan|emilim|da[ğg][ıi]l[ıi]m|MAK|katsay|pKa|prodrug|[öo]n ila[çc]",
    "antidot / geri çevirme": r"antidot|antagoniz|geri [çc]evir|reversal|tersine",
    "etkileşim": r"etkile[şs]im|birlikte kullan",
    "farmakolojik etki": r"etkisi|etkileri|neden olur|yol a[çc]ar|art[ıi]r[ıi]r|azalt[ıi]r",
}
SORULAN_RE = {k: re.compile(v, re.I) for k, v in SORULAN.items()}


def main() -> int:
    v = json.loads((VERI / "ilaclar.json").read_text())
    ilaclar = {i["id"]: i for i in v["ilaclar"]}
    adla: dict[str, str] = {}
    for i in v["ilaclar"]:
        for a in [i["ad"], *i["diger_adlar"]]:
            k = katla(a).strip()
            if len(k) >= 5:
                adla.setdefault(k, i["id"])
    desen = re.compile(r"(?<![a-z0-9])(" + "|".join(re.escape(a) for a in sorted(adla, key=len, reverse=True)) + ")")
    kavram = {katla(k["ad"]).strip(): k["id"] for k in v["kavramlar"] if len(k["ad"]) >= 5}
    kdesen = re.compile(r"(?<![a-z0-9])(" + "|".join(re.escape(a) for a in sorted(kavram, key=len, reverse=True)) + ")") if kavram else None
    bul = lambda t: sorted({adla[m.group(1)] for m in desen.finditer(katla(t))})  # noqa: E731
    sorular, gor = [], set()
    for p in sorted(CIKARA.glob("k2-*.json")):
        key = "-".join(p.stem.split("-")[:2])
        for q in json.loads(p.read_text()).get("sorular") or []:
            kok_ = q.get("soru", "")
            imza = katla(kok_)[:160]
            if imza in gor:  # aynı soru iki dosyada (ör. k2-07'nin iki notu)
                continue
            gor.add(imza)
            sec = {h: str(t) for h, t in (q.get("secenekler") or {}).items()}
            dogru = q.get("dogru", "")
            tum = bul(kok_ + " " + " ".join(sec.values()))
            if key not in FARMA and not tum:
                continue  # farmakoloji dışı dersin ilaçsız sorusu analize girmez
            dogru_il = bul(sec.get(dogru, ""))
            cel = sorted(set(bul(" ".join(t for h, t in sec.items() if h != dogru))) - set(dogru_il))
            tip = [ad for ad, ok in (("klinik vaka", KLINIK.search(kok_)), ("öncüllü (I–IV)", ONCUL.search(kok_)), ("olumsuz kök", OLUMSUZ.search(kok_)),
                                     ("eşleştirme", ESLE.search(kok_))) if ok] or ["doğrudan bilgi"]
            sorulan = [k for k, r in SORULAN_RE.items() if r.search(kok_)] or ["tanım / sınıflama"]
            kv = sorted({kavram[m.group(1)] for m in kdesen.finditer(katla(kok_ + " " + sec.get(dogru, "")))}) if kdesen else []
            sorular.append({"id": f"{p.stem}#{q.get('no')}", "d": key, "s": q.get("sinav", ""), "tip": tip, "sorulan": sorulan,
                            "il": sorted(set(tum) | set(kok_il := bul(kok_))), "kok_il": kok_il, "dogru_il": dogru_il, "cel": cel, "kv": kv,
                            "k": kok_[:400], "farma": key in FARMA})
    # k2cikmisara'da olmayan farmakoloji çıkmışları (yalnız kök + cevap metni; ör. k2-25, k2-60)
    for p in sorted((KOK / "data/sesli_anlatim/cikmis_konum").glob("k2-*.json")):
        key = "-".join(p.stem.split("-")[:2])
        if key not in FARMA:
            continue
        for q in json.loads(p.read_text()).get("q") or []:
            kok_ = q.get("kok", "")
            imza = katla(kok_)[:160]
            if imza in gor:
                continue
            gor.add(imza)
            dogru_il, kok_il = bul(q.get("cevap", "")), bul(kok_)
            tip = [ad for ad, ok in (("klinik vaka", KLINIK.search(kok_)), ("öncüllü (I–IV)", ONCUL.search(kok_)), ("olumsuz kök", OLUMSUZ.search(kok_)),
                                     ("eşleştirme", ESLE.search(kok_))) if ok] or ["doğrudan bilgi"]
            sorular.append({"id": q["id"], "d": key, "s": q.get("yil", ""), "tip": tip, "sorulan": [k for k, r in SORULAN_RE.items() if r.search(kok_)] or ["tanım / sınıflama"],
                            "il": sorted(set(dogru_il) | set(kok_il)), "kok_il": kok_il, "dogru_il": dogru_il, "cel": [], "kv": [], "k": kok_[:400], "farma": True,
                            "cevap": q.get("cevap", "")})
    ilac: dict[str, dict] = {}
    for s in sorular:
        for iid in s["il"]:
            e = ilac.setdefault(iid, {"n": 0, "dogru": 0, "cel": 0, "kok": 0, "klinik": 0, "sorulan": collections.Counter(), "sorular": []})
            e["n"] += 1
            e["dogru"] += iid in s["dogru_il"]
            e["cel"] += iid in s["cel"]
            e["kok"] += iid in s["kok_il"]
            e["klinik"] += "klinik vaka" in s["tip"]
            e["sorulan"].update(s["sorulan"])
            e["sorular"].append(s["id"])
    for e in ilac.values():
        e["sorulan"] = dict(e["sorulan"].most_common())
    say = lambda f: dict(collections.Counter(x for s in sorular for x in f(s)).most_common())  # noqa: E731
    yil = lambda s: [re.sub(r"\s*(Kurul|Final|Büt).*$", "", s["s"]).strip() or "Yılı belirsiz"]  # noqa: E731
    aile = collections.Counter(ilaclar[i]["aile"] for s in sorular for i in s["il"] if i in ilaclar)
    ozet = {"toplam": len(sorular), "farma": sum(s["farma"] for s in sorular), "klinik": sum("klinik vaka" in s["tip"] for s in sorular),
            "tip": say(lambda s: s["tip"]), "sorulan": say(lambda s: s["sorulan"]), "ders": say(lambda s: [s["d"]]), "yil": say(yil),
            "aile": dict(aile.most_common())}
    (VERI / "analiz.json").write_text(json.dumps({"ozet": ozet, "sorular": sorular, "ilac": ilac}, ensure_ascii=False, separators=(",", ":")))
    print(f"{ozet['toplam']} soru ({ozet['farma']} farmakoloji dersinden) · {ozet['klinik']} klinik vaka · {len(ilac)} ilaç soruda geçiyor")
    print("tip:", ozet["tip"]); print("sorulan:", ozet["sorulan"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
