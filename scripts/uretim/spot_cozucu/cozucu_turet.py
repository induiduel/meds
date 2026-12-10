#!/usr/bin/env python3
"""Sesli çözücü (cozucu_ders) iskeletini örnek soru dosyasından TÜRETİR — LLM yok (H810, 2026-12-10).

Neden: çözücü yazarı örnek sorudaki kök/şık/açıklamayı yeniden yazıyordu (ders başına ~1,1M ağırlıklı token, 51–215 kapı
hatası). Kök, şıklar, doğru harf, zorluk, sayfa, şık açıklaması ve çözüm metni örnek soru dosyasında zaten kapıdan geçmiş
durumda; okunuş (`ses`) ortak betikten (`ses_ortak/ses_metin.hazirla`) gelir. Yazara yalnız `ipucu` + `kontrol` ve kapının
işaretlediği alanlar kalır.

  python3 scripts/uretim/spot_cozucu/cozucu_turet.py <brans> <kod> <ders anahtarı> [--cikti <yol>] [--zorla]
      → meds_temp/spot_cozucu/<brans>/cozucu_ders/<kod>.json   (ipucu.metin = "<DOLDUR>", kontrol.durum = "<DOLDUR>")
  Var olan dosyada dolu `ipucu`/`kontrol` ve yazarın elle düzelttiği alanlar korunur (yalnız eksik soru eklenir); --zorla baştan kurar.
  Yazar girdisi: <çıktı>.ipucu_girdi (yalnız ref + kök + şıklar + doğru + çözüm; tam dosya okutulmaz). Yazar TEK dosya yazar:
      {"<ref>": {"ipucu": "<tek cümle>", "kontrol": "tamam" | "duzeltildi: <not>"}, …}
  python3 … cozucu_turet.py <brans> <kod> <ders> --ipucu <yazarın dosyası>   → ipucu.metin/ses + kontrol kayıtlara işlenir
  Sonra: cozucu_ders_dogrula.py <çıktı> → kalan HATA'lar yazar brifidir (yalnız o alanlar).
"""
from __future__ import annotations
import sys as _sys
from pathlib import Path as _Path
_d = _Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
_sys.path.append(str(_d))
import kok as _kok  # noqa: E402

import argparse, json, re  # noqa: E402

_sys.path.insert(0, str(_kok.SCRIPTS / "uretim" / "ses_ortak"))
_sys.path.insert(0, str(_Path(__file__).resolve().parent))
import ses_metin  # noqa: E402
import cozucu_ders_dogrula as DD  # noqa: E402  (soru kümesi tek kaynak: beklenen())

DOLDUR = "<DOLDUR>"


def ses(metin: str) -> str:
    """Çözücünün `ses` alanı: kısaltma harf harf ("de ne a"; kısa okunuşa klip üretiminde ses.py çevirir), sayı yazıyla,
    kapının yasakladığı işaret yok (cozucu_dogrula2.YASAK_SES). Betiğin çeviremediği kalırsa kapı HATA verir → yazar brifi."""
    t = re.sub(r"(?<=\d)[.,](?=\d)", " virgül ", str(metin).replace("**", ""))
    t = re.sub(r"\s*\(([^()]*)\)", r", \1,", t)          # parantez içi ara söz olur
    t = t.replace("+", " artı ").replace("%", " yüzde ")
    t = ses_metin.hazirla(t, kurul=2, yol="uzun")           # kurul=2: uzun yol, kısa kısaltma (K3+) burada uygulanmaz
    t = re.sub(r"\s*[;:]\s*", ", ", t)
    t = re.sub(r"\s*[/–—]\s*", " ", t)
    t = re.sub(r",\s*([.,!?])", r"\1", t)
    return re.sub(r"\s+", " ", t).strip()


def ms(t: str) -> dict:
    return {"metin": t, "ses": ses(t)} if t and t != DOLDUR else {"metin": DOLDUR, "ses": DOLDUR}


def dogru_ek(q: dict, h: str, t: str) -> str:
    """Doğru şıkta "doğru" sözcüğü kapı şartı; mekanik ek, yazara onartılmaz (H814)."""
    return t if h != q.get("dogru") or t == DOLDUR or "doğru" in str(t).lower() else f"Doğru cevap budur: {t}"


def kayit_onem(ref: str, q: dict, aciklama: str) -> dict:
    """Önem örneği / çıkmış (cozucu/<kod>.json): kök, şıklar, anahtar, okunuş ve (örnekte) çözüm türetilir; yazar ipucu + şık
    açıklamaları + sayfa (+ çıkmışta çözüm) yazar."""
    return {
        "ref": ref, "tur": q["tur"], "onem_id": q["onem_id"], **({"zorluk": q.get("zorluk")} if q["tur"] == "ornek" else {"sinav": q.get("sinav")}),
        "kontrol": {"durum": DOLDUR}, "soru": q["soru"], "secenekler": q["secenekler"], "dogru": q["dogru"],
        "kok_ses": ses(q["soru"]), "secenek_ses": {h: ses(t) for h, t in q["secenekler"].items()},
        "ipucu": ms(DOLDUR), "siklar": {h: ms(DOLDUR) for h in q["secenekler"]}, "cozum": ms(aciklama or DOLDUR), "sayfa": [],
    }


def kayit(ref: str, q: dict) -> dict:
    return {
        "ref": ref, "tur": "ornek", "zorluk": q.get("zorluk"), "kontrol": {"durum": DOLDUR},
        "soru": q["soru"], "secenekler": q["secenekler"], "dogru": q["dogru"],
        "kok_ses": ses(q["soru"]), "secenek_ses": {h: ses(t) for h, t in q["secenekler"].items()},
        "ipucu": {"metin": DOLDUR, "ses": DOLDUR},
        "siklar": {h: ms(dogru_ek(q, h, t)) for h, t in (q.get("sik_aciklamalari") or {}).items()},
        "cozum": ms(q.get("aciklama") or ""),
        "sayfa": [q["s"]] if isinstance(q.get("s"), int) else list(q.get("s") or []),
    }


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("brans"); ap.add_argument("kod"); ap.add_argument("ders", nargs="?", default="")
    ap.add_argument("--onem", action="store_true", help="cozucu/<kod>.json (önem örnekleri + çıkmış) iskeleti: mekanik alanlar türetilir; "
                    "yazar dosyası {ref: {ipucu, kontrol, siklar:{A..E}, sayfa:[..], cozum?}} --ipucu ile işlenir (H814)")
    ap.add_argument("--cikti", type=_Path); ap.add_argument("--zorla", action="store_true")
    ap.add_argument("--ornek", type=_Path, help="örnek soru dosyası (varsayılan: src/data/ornek_sorular/k*/<ders>.json; kapının pilot/taslak denetimi için)")
    ap.add_argument("--ipucu", type=_Path, help="yazarın {ref: {ipucu, kontrol}} dosyası; kayıtlara işlenir")
    a = ap.parse_args()
    W = _kok.MEDS.parent / "meds_temp" / "spot_cozucu" / a.brans
    cikti = a.cikti or W / ("cozucu" if a.onem else "cozucu_ders") / f"{a.kod}.json"
    eski = {} if a.zorla or not cikti.exists() else {q["ref"]: q for q in json.loads(cikti.read_text(encoding="utf-8")).get("sorular", [])}
    if a.onem:
        import importlib.util  # aynı adlı patoloji_cozucu/cozucu_dogrula.py yolda önde; dosya yoluyla yüklenir
        _sp = importlib.util.spec_from_file_location("spot_cozucu_dogrula", _Path(__file__).with_name("cozucu_dogrula.py"))
        DO = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(DO)
        B = DO.beklenen(W, a.kod)
        acik = {f"o:{m['id']}:{i}": q.get("aciklama") or "" for m in json.loads((W / "onem" / f"{a.kod}.json").read_text(encoding="utf-8"))["maddeler"]
                for i, q in enumerate(m.get("ornek") or [], 1)}
        S = [eski.get(ref) or kayit_onem(ref, q, acik.get(ref, "")) for ref, q in B.items()]
    else:
        B = DD.beklenen(W, a.kod, a.ders, a.ornek)
        if B is None:
            print(f"HATA örnek soru dosyası yok: {a.ders}"); return 1
        S = [eski.get(ref) or kayit(ref, q) for ref, q in B.items()]
    if a.ipucu:
        Y = json.loads(a.ipucu.read_text(encoding="utf-8"))
        bilinmeyen = sorted(set(Y) - {q["ref"] for q in S})
        if bilinmeyen:
            print(f"HATA ipucu dosyasında bilinmeyen ref: {bilinmeyen[:5]}"); return 1
        for q in S:  # yazar çevrilemeyen okunuşu (uzun kök, ">" , üst simge) `kok_ses` / `secenek_ses` ile verebilir
            y = Y.get(q["ref"])
            if not y:
                continue
            q["ipucu"] = ms(y["ipucu"].strip())
            for h, t in (y.get("siklar") or {}).items():
                q["siklar"][h] = ms(dogru_ek(q, h, t.strip()))
            if y.get("cozum"):
                q["cozum"] = ms(y["cozum"].strip())
            if y.get("kok_ses"):
                q["kok_ses"] = y["kok_ses"].strip()
            q["secenek_ses"].update(y.get("secenek_ses") or {})
            if y.get("sayfa"):
                q["sayfa"] = list(y["sayfa"])
            k = str(y.get("kontrol") or "tamam")
            q["kontrol"] = {"durum": "duzeltildi", "not": k.split(":", 1)[1].strip()} if k.startswith("duzeltildi:") else {"durum": "tamam"}
    cikti.parent.mkdir(parents=True, exist_ok=True)
    bos = [{"ref": q["ref"], **({"onem_id": q["onem_id"]} if a.onem else {}), "soru": q["soru"], "secenekler": q["secenekler"], "dogru": q["dogru"], "cozum": q["cozum"]["metin"]}
           for q in S if q["ipucu"]["metin"] == DOLDUR]
    cikti.with_suffix(".ipucu_girdi").write_text(json.dumps(bos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    cikti.write_text(json.dumps({"kod": a.kod, **({} if a.onem else {"ders": a.ders}), **({"_ornek": str(a.ornek)} if a.ornek else {}), "sorular": S}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    yeni = sum(1 for ref in B if ref not in eski)
    print(f"{cikti}: {len(S)} soru (türetilen {yeni}, korunan {len(S) - yeni}); ipucu bekleyen {len(bos)} → {cikti.with_suffix('.ipucu_girdi').name}")
    return 0


if __name__ == "__main__":
    _sys.exit(main())
