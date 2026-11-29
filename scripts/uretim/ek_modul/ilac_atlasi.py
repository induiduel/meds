#!/usr/bin/env python3
"""Farmakoloji ilaç atlası: ders başına ilaç kayıtlarını birleştirir, ders notuna göre doğrular, site verisini yazar.

Girdi : meds_temp/ek_modul/farmakoloji-ilaclari/kaynak/k2-XX.json  (ders notundan çıkarılmış kayıtlar; şema BRIEF.md)
Çıktı : src/data/ek_moduller/farmakoloji-ilaclari/ilaclar.json        (IlacAtlasi.tsx okur)
Kapılar (HATA → çıkış 1):
  - Her ilaç adı, kaydın dersinin ders notu metninde (data/sesli_anlatim/metin/<ders>*.md) geçmeli (ad ya da eş ad); geçmeyen atlanır.
  - Çıkmış kimliği o dersin cikmis_konum listesinde olmalı.
  - İlaç başına `[DIŞ] ` madde oranı ≤ %15 (UYARI), toplamda ≤ %15 (HATA).
Kullanım: python3 scripts/uretim/ek_modul/ilac_atlasi.py [--kuru]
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
import json, re, sys, unicodedata

KOK = _kok.MEDS
KAYNAK = KOK.parent / "meds_temp/ek_modul/farmakoloji-ilaclari/kaynak"
CIKTI = KOK / "src/data/ek_moduller/farmakoloji-ilaclari/ilaclar.json"
METIN = KOK / "data/sesli_anlatim/metin"
CKONUM = KOK / "data/sesli_anlatim/cikmis_konum"
LISTE = ["etkiler", "endikasyonlar", "kontrendikasyonlar", "yan_etkiler", "etkilesimler", "farmakokinetik", "ayirt_edici", "dikkat",
         "hastaliklar", "belirtiler"]
ZLISTE = ["kullanim", "tehlikeler", "ozel_gruplar", "sinav_puf", "klinik_senaryo", "cikmis_kalip"]  # zenginleştirme (ZENGIN.md)
DIS = "[DIŞ] "
CIKARA = KOK / "src/data/k2cikmisara"
ILISKI = CIKTI.parent / "iliski.json"


def katla(s: str) -> str:
    s = s.lower().replace("ı", "i").replace("İ", "i").replace("i̇", "i")
    s = unicodedata.normalize("NFKD", s)
    return "".join(c for c in s if not unicodedata.combining(c))


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", katla(s)).strip("-")[:60]


def notta(ad: str, metin: str) -> bool:
    a = katla(ad).strip()
    if not a:
        return False
    if a in metin:
        return True
    # çok sözcüklü adlarda (ör. "Botulinum toksini") ilk anlamlı kök yeterli; ekli yazımlar (lidokainin) zaten alt dizgi
    a2 = re.sub(r"(lar|ler|ları|leri)$", "", katla(a))
    if len(a2) >= 5 and a2 in metin:
        return True
    kok = re.split(r"[\s(/-]+", a)[0]
    return len(kok) >= 6 and kok[:-1] in metin


def ad_deseni(ilaclar: dict) -> tuple[re.Pattern, dict]:
    """İlaç adlarını (≥5 harf) katlanmış metinde arar; Türkçe ek alabilir (lidokainin), önünde harf olamaz."""
    adla: dict[str, str] = {}
    for i in ilaclar.values():
        for a in [i["ad"], *i["diger_adlar"]]:
            k = katla(a).strip()
            if len(k) >= 5:
                adla.setdefault(k, i["id"])
    alt = "|".join(re.escape(a) for a in sorted(adla, key=len, reverse=True))
    return re.compile(rf"(?<![a-z0-9])({alt})"), adla


def capraz(ilaclar: dict) -> dict:
    """LLM'siz bağlantı: tüm Kurul 2 ders notlarında ilacın geçtiği cümleler + adını içeren çıkmış sorular (tam metin)."""
    desen, adla = ad_deseni(ilaclar)
    out: dict = {"ilac": {}, "soru": {}, "dersler": {}}
    for p in sorted(METIN.glob("k2-*.md")):
        if p.stem.endswith("-v2"):
            continue
        key = "-".join(p.stem.split("-")[:2])
        ham = p.read_text()
        out["dersler"].setdefault(key, (ham.splitlines() or [key])[0].lstrip("# ").strip())
        bolum = ""
        for satir in ham.splitlines():
            if satir.startswith("@@"):
                bolum = satir[2:].strip()
                continue
            for cumle in re.split(r"(?<=[.!?])\s+", satir):
                if len(cumle) < 25:
                    continue
                gor = {adla[m.group(1)] for m in desen.finditer(katla(cumle))}
                for iid in gor:
                    if key in ilaclar[iid]["dersler"]:
                        continue  # kendi dersi kartta zaten anlatılıyor; yalnız başka dersler
                    g = out["ilac"].setdefault(iid, {}).setdefault("gecis", [])
                    if sum(x["d"] == key for x in g) < 4 and len(g) < 24:
                        g.append({"d": key, "b": bolum, "c": cumle.strip()[:320]})
    for p in sorted(CIKARA.glob("k2-*.json")):
        key = "-".join(p.stem.split("-")[:2])
        for q in json.loads(p.read_text()).get("sorular") or []:
            metin = katla(" ".join([q.get("soru", ""), *map(str, (q.get("secenekler") or {}).values())]))
            gor = {adla[m.group(1)] for m in desen.finditer(metin)}
            if not gor:
                continue
            qid = f"{p.stem}#{q.get('no')}"
            out["soru"][qid] = {"d": key, "s": q.get("sinav", ""), "k": q.get("soru", ""), "o": q.get("secenekler") or {}, "c": q.get("dogru", ""),
                                "a": q.get("siklar") or {}, "z": q.get("cozum", "") if isinstance(q.get("cozum"), str) else ""}
            for iid in gor:
                out["ilac"].setdefault(iid, {}).setdefault("soru", []).append(qid)
    return out


def klinik_birlestir(ilaclar: dict, adla: dict, hatalar: list, uyarilar: list) -> dict:
    """kaynak/<ders>.klinik.json (KLINIK.md) → klinik.json; klip adları: kg-<ders> giriş, ki-<ilaç> ilaç girişi, kc-<ilaç>-<n> sesli çözüm."""
    out: dict = {"giris": {}, "ilac": {}}
    for p in sorted(x for x in KAYNAK.glob("k2-*.klinik.json") if re.fullmatch(r"k2-\d+\.klinik\.json", x.name)):
        d = json.loads(p.read_text())
        key = d["ders"]
        g = d.get("giris") or {}
        if g.get("ses"):
            out["giris"][key] = {"baslik": g.get("baslik", "Klinik taraf"), "ekran": g.get("ekran", ""), "ses": g["ses"], "klip": f"kg-{key}"}
        for ad, x in (d.get("ilaclar") or {}).items():
            iid = adla.get(katla(ad).strip())
            if not iid:
                uyarilar.append(f"klinik {key}: '{ad}' atlasta yok")
                continue
            e = out["ilac"].setdefault(iid, {"klip": f"ki-{iid}", "sema": {"verilen": [], "sorulan": [], "bilinmeli": []}, "giris_ses": [], "sorular": []})
            for k in ("verilen", "sorulan", "bilinmeli"):
                e["sema"][k] += [y for y in (x.get("sema") or {}).get(k) or [] if y not in e["sema"][k]]
            e["giris_ses"] = e["giris_ses"] or list(x.get("giris_ses") or [])
            for q in x.get("sorular") or []:
                sec = q.get("secenekler") or {}
                if q.get("dogru") not in sec or len(sec) < 4 or not q.get("kok"):
                    hatalar.append(f"klinik {key}/{ad}: bozuk soru (doğru şık yok ya da <4 şık)")
                    continue
                n = len(e["sorular"]) + 1
                e["sorular"].append({"id": f"{iid}-{n}", "klip": f"kc-{iid}-{n}", **{k: q.get(k) or ("" if k != "siklar" else {}) for k in
                                     ("vaka", "kok", "secenekler", "dogru", "cozum", "siklar", "ses_cozum")}})
    out["ilac"] = {k: v for k, v in out["ilac"].items() if v["sorular"] or v["giris_ses"]}
    return out


def reseptor_birlestir(adla: dict, uyarilar: list) -> dict:
    """kaynak/reseptorler.json (RESEPTOR.md) → reseptorler.json; ilaç adı → atlas kimliği; klip r-<id>, m-<id>."""
    p = KAYNAK / "reseptorler.json"
    if not p.exists():
        return {"kategoriler": [], "reseptorler": [], "mekanizmalar": []}
    d = json.loads(p.read_text())
    ref = lambda x: {"id": adla.get(katla(x if isinstance(x, str) else x.get("ad", "")).strip(), ""),  # noqa: E731
                     "ad": x if isinstance(x, str) else x.get("ad", ""), **({"rol": x["rol"]} if isinstance(x, dict) and x.get("rol") else {})}
    rs = []
    for r in d.get("reseptorler") or []:
        rid = slug(r.get("id") or r["ad"])
        rs.append({"id": rid, "ad": r["ad"], "kategori": r.get("kategori", "diger"), "alt": r.get("alt", ""), "yer": r.get("yer") or [],
                   "ikinci_haberci": r.get("ikinci_haberci", ""), "uyarilinca": r.get("uyarilinca") or [], "bloke_edilince": r.get("bloke_edilince") or [],
                   "endojen": r.get("endojen") or [], "agonistler": [ref(x) for x in r.get("agonistler") or []], "antagonistler": [ref(x) for x in r.get("antagonistler") or []],
                   "diger_ilaclar": [ref(x) for x in r.get("diger_ilaclar") or []], "sinav": r.get("sinav") or [], "karsilastir": r.get("karsilastir", ""),
                   "ekran": r.get("ekran", ""), "ses": r.get("ses") or [], "klip": f"r-{rid}"})
    ms = []
    for m in d.get("mekanizmalar") or []:
        mid = slug(m.get("id") or m["baslik"])
        ms.append({"id": mid, "baslik": m["baslik"], "ilaclar": [ref(x) for x in m.get("ilaclar") or []], "adimlar": m.get("adimlar") or [],
                   "sinav": m.get("sinav") or [], "ekran": m.get("ekran", ""), "ses": m.get("ses") or [], "klip": f"m-{mid}"})
    eksik = sum(1 for r in rs for x in r["agonistler"] + r["antagonistler"] + r["diger_ilaclar"] if not x["id"])
    if eksik:
        uyarilar.append(f"reseptör: {eksik} ilaç adı atlasta bulunamadı (bağlantısız gösterilir)")
    return {"kategoriler": d.get("kategoriler") or [], "reseptorler": rs, "mekanizmalar": ms}


def main() -> int:
    kuru = "--kuru" in sys.argv
    hatalar: list[str] = []
    uyarilar: list[str] = []
    dersler, aileler, ilaclar, tablolar, anlatimlar = [], {}, {}, [], []
    dosyalar = sorted(p for p in KAYNAK.glob("k2-*.json") if re.fullmatch(r"k2-\d+\.json", p.name))  # ajan ara dosyaları (…p1.json) girmez
    if not dosyalar:
        print(f"HATA: kaynak yok: {KAYNAK}")
        return 1
    for f in dosyalar:
        d = json.loads(f.read_text())
        key = d["ders"]
        metin = katla(" ".join(p.read_text() for p in METIN.glob(f"{key}-*.md")))
        if not metin:
            hatalar.append(f"{key}: ders notu metni bulunamadı")
            continue
        cik = {}
        for p in CKONUM.glob(f"{key}-*.json"):
            for q in json.loads(p.read_text())["q"]:
                cik[q["id"]] = q
        dersler.append({"key": key, "ad": d["ders_adi"]})
        zyol = KAYNAK / f"{key}.zengin.json"
        zd = json.loads(zyol.read_text()) if zyol.exists() else {"ilaclar": {}}
        d["ilaclar"] = d["ilaclar"] + list(zd.get("yeni_ilaclar") or [])
        zmap = {katla(k).strip(): v for k, v in (zd.get("ilaclar") or {}).items()}
        if not zyol.exists():
            uyarilar.append(f"{key}: zenginleştirme dosyası yok")
        for a in d["aileler"]:
            aid = slug(a["ad"])
            e = aileler.setdefault(aid, {"id": aid, "ad": a["ad"], "ust": a.get("ust", ""), "ozet": a.get("ozet", ""), "dersler": []})
            if key not in e["dersler"]:
                e["dersler"].append(key)
            if not e["ozet"] and a.get("ozet"):
                e["ozet"] = a["ozet"]
        for i in d["ilaclar"]:
            if not any(notta(x, metin) for x in [i["ad"], *i.get("diger_adlar", [])]):
                uyarilar.append(f"ATLANDI {key}: '{i['ad']}' ders notunda geçmiyor (atlasa girmez)")
                continue
            aid = slug(i["aile"])
            if aid not in aileler:
                aileler[aid] = {"id": aid, "ad": i["aile"], "ust": "", "ozet": "", "dersler": [key]}
            aa = i.get("agonist_antidot") or {}
            yeni = {
                "id": slug(i["ad"]), "ad": i["ad"].strip(), "diger_adlar": i.get("diger_adlar", []), "aile": aid, "alt_grup": i.get("alt_grup", ""),
                "dersler": [key], "hedef": i.get("hedef", ""), "etki_tipi": i.get("etki_tipi", ""), "mekanizma": i.get("mekanizma", ""),
                **{k: list(i.get(k) or []) for k in LISTE},
                "agonistler": list(aa.get("agonistleri") or []), "antagonistler": list(aa.get("antagonist_antidot") or []),
                "ezber": i.get("ezber") or "", "onem": int(i.get("onem") or 1), "bolumler": i.get("bolumler", []), "cikmis": [],
            }
            Z = zmap.get(katla(i["ad"]).strip()) or {}
            yeni.update({k: list(Z.get(k) or []) for k in ZLISTE})
            yeni.update(tek_cumle=Z.get("tek_cumle") or "", sure={k: v for k, v in (Z.get("sure") or {}).items() if v},
                        zehirlenme={k: v for k, v in (Z.get("zehirlenme") or {}).items() if v}, karistirilan=list(Z.get("karistirilan") or []))
            if not yeni["ezber"]:
                yeni["ezber"] = Z.get("ezber") or ""
            for q in i.get("cikmis") or []:
                if q["id"] not in cik:
                    hatalar.append(f"{key}: '{i['ad']}' çıkmış kimliği yok: {q['id']}")
                    continue
                yeni["cikmis"].append({**{k: q.get(k, "") for k in ("id", "yil", "ozet", "cevap")}, "ders": key})
            # çok derste geçen ilaç: tek kayıt, listeler birleşir (ilk dersin ailesi ve metinleri esas)
            eski = ilaclar.get(yeni["id"])
            if not eski:
                ilaclar[yeni["id"]] = yeni
                continue
            eski["dersler"] += [key] if key not in eski["dersler"] else []
            # aile/kimlik alanları: ilacın ASIL anlatıldığı dersten (genel "yardımcı/diğer" ailesi yerine; önem yüksek olan)
            genel = re.compile(r"yard[ıi]mc[ıi]|di[ğg]er|ili[şs]kili|etkile[şs]|tarih", re.I)
            if (genel.search(aileler[eski["aile"]]["ad"]) and not genel.search(aileler[yeni["aile"]]["ad"])) or yeni["onem"] > eski["onem"]:
                for k in ("aile", "alt_grup", "hedef", "etki_tipi", "mekanizma", "tek_cumle"):
                    if yeni[k]:
                        eski[k] = yeni[k]
            for k in ("sure", "zehirlenme"):
                eski[k] = eski[k] or yeni[k]
            eski["karistirilan"] += [x for x in yeni["karistirilan"] if katla(x.get("ilac", "")) not in {katla(y.get("ilac", "")) for y in eski["karistirilan"]}]
            for k in [*LISTE, *ZLISTE, "agonistler", "antagonistler", "diger_adlar", "bolumler"]:
                gor = {katla(x) for x in eski[k]}
                eski[k] += [x for x in yeni[k] if katla(x) not in gor]
            for k in ("hedef", "etki_tipi", "mekanizma", "alt_grup", "ezber", "tek_cumle"):
                if not eski[k]:
                    eski[k] = yeni[k]
            eski["onem"] = max(eski["onem"], yeni["onem"])
            eski["cikmis"] += [q for q in yeni["cikmis"] if q["id"] not in {x["id"] for x in eski["cikmis"]}]
        for n, t in enumerate(d.get("karsilastirmalar") or [], 1):
            tablolar.append({"id": f"{key}-t{n}", "baslik": t["baslik"], "ders": key, "sutunlar": t["sutunlar"], "satirlar": t["satirlar"]})
        for n, a in enumerate(d.get("anlatimlar") or [], 1):
            anlatimlar.append({"id": f"a-{key}-{n}", "baslik": a["baslik"], "ders": key, "ilaclar": [slug(x) for x in a.get("ilaclar", [])],
                               "ekran": a["ekran"], "ses": a["ses"]})
    # Ayıklama katmanı (AYIKLA.md): çok derste geçen ilaçlarda birleşmeden doğan tekrar/çelişki elle çözülmüş alanlar
    duz = 0
    for f in sorted((KAYNAK.parent / "ayikla").glob("parca*.duzelt.json")):
        for iid, alanlar in json.loads(f.read_text()).items():
            if iid not in ilaclar:
                uyarilar.append(f"ayıklama: '{iid}' atlasta yok")
                continue
            for k, v in alanlar.items():
                if k.startswith("_") or k not in ilaclar[iid]:
                    continue
                if type(v) is not type(ilaclar[iid][k]):
                    hatalar.append(f"ayıklama {iid}.{k}: tür uyuşmuyor")
                    continue
                ilaclar[iid][k] = v
                duz += 1
    if duz:
        print(f"ayıklama: {duz} alan düzeltildi")
    # çıkmış id'si var ama önem 3 değilse yükselt (çıkmış = sınav önemi kanıtı)
    for i in ilaclar.values():
        if i["cikmis"]:
            i["onem"] = 3
    for a in anlatimlar:
        a["ilaclar"] = [x for x in a["ilaclar"] if x in ilaclar]
    # DIŞ oranı
    top = dis = 0
    for i in ilaclar.values():
        m = [x for k in (*LISTE, *ZLISTE) for x in i[k]]
        n = sum(x.startswith(DIS) for x in m)
        top += len(m)
        dis += n
        if m and n / len(m) > 0.15:
            uyarilar.append(f"{i['ad']}: dış kaynak oranı %{100 * n // len(m)}")
    if top and dis / top > 0.15:
        hatalar.append(f"toplam dış kaynak oranı %{100 * dis // top} (> %15)")
    # hastalık / belirti dizini
    kv: dict[str, dict] = {}
    for i in ilaclar.values():
        for tur, k in (("hastalik", "hastaliklar"), ("belirti", "belirtiler")):
            for ad in i[k]:
                ad = ad.removeprefix(DIS).strip()
                kid = slug(ad)
                if not kid:
                    continue
                e = kv.setdefault(kid, {"id": kid, "ad": ad[:1].upper() + ad[1:], "tur": tur, "ilaclar": []})
                if i["id"] not in e["ilaclar"]:
                    e["ilaclar"].append(i["id"])
    # karıştırılan ilaç adı → kimlik (atlasta yoksa yalnız ad kalır)
    adla = {}
    for i in ilaclar.values():
        for a in [i["ad"], *i["diger_adlar"]]:
            adla.setdefault(katla(a).strip(), i["id"])
    for i in ilaclar.values():
        i["karistirilan"] = [{"id": adla.get(katla(x.get("ilac", "")).strip(), ""), "ad": x.get("ilac", ""), "fark": x.get("fark", "")}
                             for x in i["karistirilan"] if x.get("ilac") and x.get("fark") and adla.get(katla(x["ilac"]).strip()) != i["id"]]
    iliski = capraz(ilaclar)
    # aile sırası: üst başlık + ad; ilaçlar aile içinde önem sırasıyla
    dolu = {i["aile"] for i in ilaclar.values()}  # ilacı başka aileye taşınmış boş aile listelenmez
    al = sorted((a for a in aileler.values() if a["id"] in dolu), key=lambda a: (a["dersler"][0], a["ust"], a["ad"]))
    sira = {a["id"]: n for n, a in enumerate(al)}
    il = sorted(ilaclar.values(), key=lambda i: (sira.get(i["aile"], 999), -i["onem"], katla(i["ad"])))
    veri = {"dersler": dersler, "aileler": al, "ilaclar": il, "tablolar": tablolar, "anlatimlar": anlatimlar, "kavramlar": sorted(kv.values(), key=lambda k: katla(k["ad"]))}
    for u in uyarilar:
        print("UYARI", u)
    for h in hatalar:
        print("HATA", h)
    print(f"{len(dersler)} ders · {len(il)} ilaç · {len(al)} aile · {len(tablolar)} tablo · {len(anlatimlar)} anlatım · {len(kv)} kavram · "
          f"dış kaynak %{100 * dis / max(top, 1):.1f} · {len(hatalar)} HATA")
    print(f"çapraz: {sum(len(v.get('gecis', [])) for v in iliski['ilac'].values())} not cümlesi, {len(iliski['soru'])} çıkmış soru bağlandı")
    klinik = klinik_birlestir(ilaclar, adla, hatalar, uyarilar)
    reseptor = reseptor_birlestir(adla, uyarilar)
    print(f"klinik: {len(klinik['giris'])} ders girişi, {len(klinik['ilac'])} ilaç, {sum(len(x['sorular']) for x in klinik['ilac'].values())} vaka · "
          f"reseptör: {len(reseptor['reseptorler'])} kayıt, {len(reseptor['mekanizmalar'])} mekanizma")
    if not kuru:
        CIKTI.parent.mkdir(parents=True, exist_ok=True)
        ILISKI.write_text(json.dumps(iliski, ensure_ascii=False, separators=(",", ":")))
        (CIKTI.parent / "klinik.json").write_text(json.dumps(klinik, ensure_ascii=False, separators=(",", ":")))
        (CIKTI.parent / "reseptorler.json").write_text(json.dumps(reseptor, ensure_ascii=False, separators=(",", ":")))
        CIKTI.write_text(json.dumps(veri, ensure_ascii=False, separators=(",", ":")))
    return 1 if hatalar else 0


if __name__ == "__main__":
    sys.exit(main())
