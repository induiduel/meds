#!/usr/bin/env python3
"""DENEYSEL klinik sesli ders hattı (kullanıcı kararı 2026-12-14) — sayfa birimli, ajansız, doğrudan geçit çağrısı.

Neden: klinik modda (scripts/hat/klinik_mod) yazım parça başına bir Claude Code ajanıyla yapılıyordu. Her ajan AGENTS/MEMORY/
kanca/skill bağlamını, 8 sayfalık girdiyi ve 9 KB yazar talimatını yeniden okuyor, kapı hatasında tur atıyordu: ders başına
600–800k token (KLINIK_MOD §8b). Bu hat:
  1. Sayfa = birim. Her sayfa ayrı istek; girdi yalnız o sayfanın metni + görseli + hoca sözü + o sayfaya atanmış DOĞRULANMIŞ çıkmış.
  2. Bağlam üç katman: sabit sistem talimatı (önbelleğe uygun, ~1k token) · ders planı (bölüm adları, tek satır/sayfa) ·
     komşu bağı (önceki sayfanın yazılmış son 3 cümlesi, sonraki sayfanın başlığı). Parça içinde sıralı, parçalar paralel.
  3. Hata önce önlenir: yerel ön kapı (biçim, cümle boyu, yasak söz, çıkmış/vaka varlığı) sayfayı yazar yazmaz ölçer, yalnız
     o sayfayı bir kez düzelttirir. Asıl kapı (klinik.py kapi) sonrası onarım SATIR düzeyindedir; sayfa baştan yazılmaz.
  4. Denetçi (yazardan ayrı aile) ve modern PDF (yapısal JSON → şablonlu HTML) de doğrudan çağrıdır; tüm token kaydı token.jsonl.
Birleştirme, kapı, denetim doğrulaması, yayın, ses, canlı adımları mevcut klinik_mod betikleridir (MEDS_KLINIK_SURUM=deney:
çalışma klasörü meds_temp/ogrenci_ders/<k>/deney, yayın anahtarı <tam>-deney).

  MEDS_LLM_ELLE=1 deney.py hazirla <k3-04>     → deney/: klinik.py hazirla + sayfa birimleri (birim.json) + bölüm planı (1 çağrı)
  MEDS_LLM_ELLE=1 deney.py yaz <k3-04>         → sayfa sayfa yazım + ön kapı + son tekrar → parca_NN.md
                  deney.py kapi <k3-04>        → birlestir + kapi (betik, token yok)
  MEDS_LLM_ELLE=1 deney.py onar <k3-04>        → onarim.md'deki satırları tek tek düzeltir → birlestir + kapi
  MEDS_LLM_ELLE=1 deney.py denet <k3-04>       → metin denetçisi (1 çağrı) → denetim.json → klinik.py denetim
  MEDS_LLM_ELLE=1 deney.py altpdf <k3-04>      → modern PDF (bölüm başına 1 çağrı, JSON) → HTML → bas → alt_pdf kapi → PDF denetçisi
  MEDS_LLM_ELLE=1 deney.py tam <k3-04>         → hazirla → yaz → kapi/onar (≤3) → denet/onar (≤2) → altpdf
                  deney.py olcum <k3-04>       → token özeti
Yayın/ses/canlı: MEDS_KLINIK_SURUM=deney klinik.py yayinla <k> --yerel · ses.sh <tam>-deney · canli.py <k> --uygula
"""
from __future__ import annotations
import os
os.environ["MEDS_KLINIK_SURUM"] = "deney"   # klinik.py içe aktarılmadan önce

import sys as _sys
from pathlib import Path as _Path
_d = _Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
_sys.path.append(str(_d))
import kok as _kok  # noqa: E402

import argparse, base64, collections, hashlib, concurrent.futures as cf, html, json, re, shutil, subprocess, sys, threading, time
from pathlib import Path

MEDS = _kok.MEDS
sys.path.insert(0, str(MEDS / "scripts/hat/klinik_mod"))
sys.path.insert(0, str(MEDS / "otomasyon"))
sys.path.insert(0, str(MEDS))
import klinik as KL  # noqa: E402
from llm import opendesign as OD  # noqa: E402
from otomasyon.llm import model_sec  # noqa: E402
from otomasyon import llm_kilit  # noqa: E402

BURA = Path(__file__).resolve().parent
SISTEM = (BURA / "YAZAR_SISTEM.md").read_text(encoding="utf-8")
CUMLE_UST = 22
YASAK = re.compile(r"\b(slayt\w*|pdf\w*|banka\w*|soruda|şık(?:lar\w*|ta|tan|kı)?|doğru cevap\w*|soru kökü\w*)\b", re.I)
_kilit = threading.Lock()


def K(k: str) -> Path:
    return KL.kd(k)


# ───────────────────────── geçit çağrısı + token kaydı ─────────────────────────
def model(rol: str, gorsel: bool = False) -> str:
    m = OD.model_id(model_sec.ajan_model(rol))
    if gorsel and not OD.MODELLER.get(m, {}).get("goruntu"):
        m = OD.VARSAYILAN_MODEL   # görsel destekli varsayılan (kural 31: kimlik opendesign.py'de)
    return m


ARKA = os.environ.get("MEDS_DENEY_ARKA", "gecit")   # gecit: doğrudan geçit · dosya: istem/<adım>.md → ince ajan → yanit/<adım>.md


class Bekle(Exception):
    """dosya arka ucu: yanıt henüz yazılmadı (istem dosyası bırakıldı)."""


def _dosya(k: str, adim: str, istem: str, rol: str, sistem: str, gorseller: list[Path] | None) -> str:
    KK = K(k)
    ad = re.sub(r"[^a-z0-9_]+", "_", adim.lower().translate(str.maketrans("çğıöşü", "cgiosu"))).strip("_")
    y = KK / "yanit" / f"{ad}.md"
    if y.exists() and y.stat().st_size:
        return re.sub(r"^```\w*\s*|\s*```$", "", y.read_text(encoding="utf-8").strip())
    (KK / "istem").mkdir(exist_ok=True); (KK / "yanit").mkdir(exist_ok=True)
    sid = "SISTEM_" + hashlib.sha1(sistem.encode()).hexdigest()[:6] + ".md"
    if not (KK / "istem" / sid).exists():
        (KK / "istem" / sid).write_text(sistem, encoding="utf-8")
    bas = [f"<!-- rol: {rol} · yanıt dosyası: {y} -->", f"SİSTEM TALİMATI: {KK}/istem/{sid} (aynı dosyayı bir kez oku, sonraki istemlerde yeniden okuma)"]
    if gorseller:
        bas.append("GÖRSELLER (Read ile aç): " + " ".join(str(g) for g in gorseller if Path(g).exists()))
    (KK / "istem" / f"{ad}.md").write_text("\n".join(bas) + "\n\n" + istem, encoding="utf-8")
    raise Bekle(ad)


def cagir(k: str, adim: str, istem: str, rol: str = "yazar", sistem: str = SISTEM, gorseller: list[Path] | None = None,
          max_tokens: int = 6000, sicaklik: float = 0.4) -> str:
    if ARKA == "dosya":
        return _dosya(k, adim, istem, rol, sistem, gorseller)
    g64 = [base64.b64encode(p.read_bytes()).decode() for p in (gorseller or []) if p.exists()]
    m = model(rol, bool(g64))
    govde = OD._govde(istem, sistem, m, max_tokens, sicaklik, False, g64)
    govde["system"] = [{"type": "text", "text": govde["system"], "cache_control": {"type": "ephemeral"}}]
    son = None
    for i in range(4):
        try:
            t0 = time.time()
            with OD._istek("/v1/messages", govde, 600) as r:
                y = json.loads(r.read())
            u = y.get("usage") or {}
            metin = re.sub(r"<think>.*?</think>", "", OD._metin(y), flags=re.S).strip()
            with _kilit, (K(k) / "token.jsonl").open("a", encoding="utf-8") as f:
                f.write(json.dumps({"adim": adim, "model": m, "girdi": u.get("input_tokens", 0), "cikti": u.get("output_tokens", 0),
                                    "onbellek": u.get("cache_read_input_tokens", 0), "sn": round(time.time() - t0, 1)}, ensure_ascii=False) + "\n")
            if metin:
                return metin
            son = "boş yanıt"
        except Exception as e:  # noqa: BLE001
            son = str(e)[:200]
            if "HTTP 400" in son and isinstance(govde["system"], list):   # geçit liste biçimli system kabul etmezse düz metin
                govde["system"] = govde["system"][0]["text"]
                continue
        time.sleep(3 + 5 * i)
    raise RuntimeError(f"{adim}: geçit yanıtı yok ({son})")


# ───────────────────────── hazirla ─────────────────────────
SAYFA_RE = re.compile(r"^## Sayfa (\d+)\s*$", re.M)
CIK_RE = re.compile(r"^- (\S+) \(([^,]*), dogrulanmis=evet(.*?)\): (.*)$")


def hazirla(k: str) -> None:
    D, KK = OGR_TABAN(k), K(k)
    KK.mkdir(parents=True, exist_ok=True)
    for ad in ("hoca.json", "ogrenci_not"):   # klinik hazırlığının ürettiği türetilmiş girdi: aynen alınır
        src = D / "klinik" / ad
        if src.exists() and not (KK / ad).exists():
            (shutil.copytree if src.is_dir() else shutil.copy)(src, KK / ad)
    KL.hazirla(k)
    plan = json.loads((KK / "plan.json").read_text(encoding="utf-8"))
    sayf = {int(a): b for a, b in json.loads((KL.kaynak(k) / "sayfalar.json").read_text(encoding="utf-8")).items()}
    birim: dict[int, dict] = {}
    cikmis: list[dict] = []
    for g in sorted(KK.glob("parca_*.girdi.md")):
        t = g.read_text(encoding="utf-8")
        govde = t.split("\n## Hocanın", 1)[0].split("\n## Bu parçayı", 1)[0]
        par = SAYFA_RE.split(govde)
        for i in range(1, len(par), 2):
            s, metin = int(par[i]), par[i + 1]
            gor = [Path(x) for x in re.findall(r"(/\S+\.png)", metin)]
            metin = re.sub(r"^(GÖRSEL VAR|ÖĞRENCİ NOTU).*$", lambda m: "(" + ("görsel" if m.group(1) == "GÖRSEL VAR" else "öğrenci notu görseli") + " ekte)", metin, flags=re.M)
            birim[s] = {"s": s, "metin": re.sub(r"\n{3,}", "\n\n", metin).strip(), "gorsel": [str(x) for x in gor], "hoca": "", "cikmis": []}
        if "\n## Bu parçayı" in t:
            satir = t.split("\n## Bu parçayı", 1)[1].splitlines()
            for j, l in enumerate(satir):
                m = CIK_RE.match(l)
                if m:
                    ek = []   # öncüller (I., II. …, girintisiz) + Şıklar + Tuzak: bir sonraki maddeye kadar hepsi (soru öncülsüz öğretilemez)
                    for x in satir[j + 1:j + 12]:
                        if x.startswith("- ") or x.startswith("#") or not x.strip():
                            break
                        ek.append(x.strip())
                    cikmis.append({"id": m.group(1), "yil": m.group(2) + (m.group(3).replace(";", " ·") if "AYNI SORU" in m.group(3) else ""),
                                   "kok": m.group(4), "ek": ek})
    # hoca dökümü sayfa başına (parça yerine tek sayfa; ≤220 kelime)
    sayfalar = sorted(birim)
    hoca, _ = KL._hoca_dagit(KK, sayf, [[s] for s in sayfalar], ust=220)
    for i, s in enumerate(sayfalar):
        birim[s]["hoca"] = hoca.get(i, "")
    # bölüm planı: tek çağrı, sayfa başlıklarından
    ozet = "\n".join(f"s{s}: {' '.join(birim[s]['metin'].split())[:110]}" for s in sayfalar)
    dog = [q for q in cikmis if q["id"] in set(plan.get("dogrulanmis_cikmis") or [])]
    cl = "\n".join(f"{q['id']}: {' '.join((q['kok'] + ' ' + ' '.join(q['ek'])).split())[:260]}" for q in dog)
    ist = ("Aşağıda bir tıp dersinin sayfaları (ilk sözcükleri) ve sınavda sorulmuş sorular var. Dersi 4–9 anlamlı bölüme ayır, içeriksiz "
           "sayfaları (kapak, kaynakça, teşekkür) işaretle ve her soruyu en çok ilgili OLDUĞU KONUNUN anlatıldığı tek sayfaya ata. "
           "YALNIZ JSON yaz: {\"bolumler\": [{\"ad\": \"…\", \"sayfalar\": [1,2]}], \"atla\": {\"1\": \"kapak\"}, \"cikmis\": {\"<kimlik>\": 12}}. "
           "Bölüm adı konuyu söyler (\"Giriş\" değil), sayfalar ardışık ve hepsi bir bölümde.\n\nSAYFALAR:\n" + ozet + "\n\nSORULAR:\n" + cl)
    try:
        j = OD.json_cikar(cagir(k, "plan", ist, rol="hizli", sistem="Sen bir ders planlayıcısısın. Yalnız JSON yazarsın.", max_tokens=1500, sicaklik=0.1))
    except Bekle:
        print(f"BEKLE: bölüm planı → {KK}/istem/plan.md (yanıt yanit/plan.md; sonra hazirla yeniden)"); return
    bol = {}
    for b in j.get("bolumler", []):
        for s in b.get("sayfalar", []):
            bol.setdefault(int(s), b["ad"])
    son_ad = "Giriş"
    for s in sayfalar:
        son_ad = bol.get(s, son_ad); birim[s]["bolum"] = son_ad
        birim[s]["atla"] = (j.get("atla") or {}).get(str(s), "")
    # doğrulanmış çıkmış (küme kökü) en çok kök örtüşen TEK içerikli sayfaya
    gorulen = set()
    sk = {x: KL._kokler(sayf.get(x, "")) for x in sayfalar}
    df = collections.Counter(r for v in sk.values() for r in v)
    puan = lambda qk, x: sum(1 / df[r] for r in qk & sk[x])   # noqa: E731  nadir kök (yalnız o sayfada geçen) ağır basar
    for q in cikmis:
        if q["id"] not in set(plan.get("dogrulanmis_cikmis") or []) or q["id"] in gorulen:   # küme kökleri hazırlıkta tekil
            continue
        gorulen.add(q["id"])
        qk = KL._kokler(q["kok"] + " " + " ".join(q["ek"]))
        s = int((j.get("cikmis") or {}).get(q["id"], 0) or 0)
        if s not in birim or birim[s].get("atla"):   # planlayıcı atamadıysa yedek: nadir kök örtüşmesi (IDF)
            s = max([x for x in sayfalar if not birim[x].get('atla')] or sayfalar, key=lambda x: puan(qk, x))
        birim[s]["cikmis"].append(q)
    nf = KK / "sayfa_not.json"   # {sayfa: [denetçi bulgusu]} — `deney.py yeniden` doldurur
    for s_, nl in (json.loads(nf.read_text(encoding="utf-8")) if nf.exists() else {}).items():
        if int(s_) in birim:
            birim[int(s_)]["denetci"] = nl
    # yalnız atlanan sayfalardan oluşan parça (kaynakça) ayrı parça olmaz: vakası/son tekrarı yazılamaz (H798'in sayfa birimli karşılığı)
    P = plan["parcalar"]
    while len(P) > 1 and all(birim[x].get("atla") for x in P[-1]):
        son = P.pop()
        P[-1] = P[-1] + son
    plan["parcalar"] = P
    (KK / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
    for f in KK.glob("parca_*.girdi.md"):
        if int(f.stem[6:8]) > len(P):
            f.unlink()
    (KK / "birim.json").write_text(json.dumps({"baslik": plan["baslik"], "parcalar": plan["parcalar"], "birim": birim}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{KK}/birim.json  sayfa {len(birim)}, bölüm {len(set(bol.values()))}, doğrulanmış çıkmış {sum(len(b['cikmis']) for b in birim.values())}, "
          f"atla {len(j.get('atla') or {})}")


def OGR_TABAN(k: str) -> Path:
    return KL.OGR / KL.taban(k)


# ───────────────────────── yaz ─────────────────────────
def _cumleler(t: str) -> list[str]:
    return [x for x in re.split(r"(?<=[.!?])\s+", t) if x.strip()]


def on_kapi(cikti: str, b: dict, vaka: bool) -> list[str]:
    """Yazılan sayfanın yerel denetimi (token yok). Asıl kapıdaki HATA'ların önlenebilir kısmı."""
    h, s = [], b["s"]
    satir = [l for l in cikti.splitlines() if l.strip()]
    if not satir or not satir[0].startswith(f"## S: {s}"):
        h.append(f"çıktı '## S: {s}' satırıyla başlamalı")
    if b.get("atla") and any("atla" in l for l in satir[:1]):
        return h
    for l in satir:
        if l.startswith("## S:"):
            if not re.match(rf"^## S: {s}( (vaka|cikmis [\w,.-]+|atla: .+))?$", l):
                h.append(f"başlık biçimi yanlış: {l[:60]} (yalnız ## S: {s} / ## S: {s} vaka / ## S: {s} cikmis <kimlik> / ## S: {s} atla: <neden>)")
            continue
        if l.startswith("NOT:"):
            continue
        if re.match(r"^\s*([-*•#>]|\d+[.)]\s)", l) or "**" in l:
            h.append(f"madde imi/markdown var: {l[:50]}")
        for c in _cumleler(re.sub(r"\[ç:[^\]]*\]", "", l)):
            n = len(KL.normalle(c).split())   # okunuş açılımıyla (M694V → "M altı yüz doksan dört V"): kapı da böyle sayar
            if n > CUMLE_UST:
                h.append(f"cümle okunuşta {n} kelime (sayı/varyant adı uzar; en çok 22), ikiye böl: {c[:80]}")
        for m in YASAK.finditer(l):
            h.append(f"yasak söz '{m.group(0)}': {l[:60]}")
        if KL.IC_NOT.search(l):
            h.append(f"iç not öğrenci metninde: {l[:60]}")
    ids = {q["id"] for q in b["cikmis"]}
    for q in ids:
        if f"[ç:{q}]" not in cikti:
            h.append(f"[ç:{q}] işareti yok (bilgi cümlesinin sonuna)")
        if not re.search(rf"^## S: {s} cikmis .*{re.escape(q)}", cikti, re.M):
            h.append(f"'## S: {s} cikmis {q}' paragrafı yok")
    for m in re.finditer(r"\[ç:([^\]]+)\]", cikti):
        if m.group(1) not in ids:
            h.append(f"verilmeyen çıkmış kimliği yazılmış: {m.group(1)} (sil)")
    if vaka and not re.search(rf"^## S: {s} vaka", cikti, re.M):
        h.append(f"'## S: {s} vaka' paragrafı istenmişti, yok")
    return h


def _istem(B: dict, s: int, onceki: str, vaka: bool, ilk: bool) -> str:
    b, ss = B["birim"][str(s)], sorted(int(x) for x in B["birim"])
    i = ss.index(s)
    plan = []
    for x in ss:   # ders planı: bölüm başına tek satır, bu bölüm sayfa sayfa
        bx = B["birim"][str(x)]
        if bx["bolum"] == b["bolum"]:
            plan.append(f"  s{x}: {' '.join(bx['metin'].split())[:70]}" + ("  ← BU SAYFA" if x == s else ""))
        elif not plan or not plan[-1].startswith("- " + bx["bolum"]):
            plan.append(f"- {bx['bolum']}")
    sonraki = B["birim"].get(str(ss[i + 1])) if i + 1 < len(ss) else None
    L = [f"DERS: {B['baslik']} · {len(ss)} sayfa", "DERS PLANI:", *plan, "",
         f"ÖNCEKİ SAYFADA SON SÖYLENEN: {onceki or '(yok — bu dersin ilk anlatılan sayfası)'}",
         f"SONRAKİ SAYFANIN KONUSU (anlatma): {' '.join(sonraki['metin'].split())[:90] if sonraki else '(yok — son sayfa)'}", ""]
    if ilk:
        L.append("GÖREV EKİ: Bu dersin ilk anlatılan sayfası. 3–6 cümlelik yol haritasıyla aç: ders neyi çözecek, hangi sırayla.")
    if b["bolum"] != (B["birim"].get(str(ss[i - 1]), {}).get("bolum") if i else None):
        L.append(f"GÖREV EKİ: '{b['bolum']}' bölümü bu sayfada başlıyor: ilk 2–3 cümlede bölümün küçük haritasını ver.")
    if i + 1 >= len(ss) or B["birim"][str(ss[i + 1])]["bolum"] != b["bolum"]:
        L.append("GÖREV EKİ: Bölüm bu sayfada bitiyor: düz anlatımın son cümlesi 'Kısacası: …' ile tek cümlelik toparlama olsun.")
    if vaka:
        L.append("GÖREV EKİ: Anlatımdan sonra bir '## S: %d vaka' paragrafı yaz; vakayı bu sayfa ve önceki birkaç sayfanın bilgisiyle kur." % s)
    if b.get("atla"):
        L.append(f"NOT: Planlayıcı bu sayfayı içeriksiz saydı ({b['atla']}). Gerçekten bilgi yoksa yalnız '## S: {s} atla: <neden>' yaz; bilgi varsa anlat.")
    if b.get("denetci"):   # önceki denetimin bu sayfaya bulgusu: yeniden yazımda kaçınılacak hata
        L += ["", "ÖNCEKİ YAZIMDA DENETÇİNİN BULDUĞU HATA (bu kez yapma):", *[f"- {x}" for x in b["denetci"]]]
    L += ["", f"BU SAYFA (s{s}):", b["metin"]]
    if b["hoca"]:
        L += ["", "HOCANIN BU SAYFADA SÖYLEDİKLERİ (ses dökümü, hatalı olabilir):", b["hoca"]]
    if b["cikmis"]:
        L += ["", "BU SAYFAYA AİT SINAVDA SORULMUŞ BİLGİ (her biri için [ç:kimlik] + cikmis paragrafı):"]
        L += [f"- kimlik {q['id']} ({q['yil']}): {q['kok']}" + "".join(" / " + e for e in q["ek"]) for q in b["cikmis"]]
    if b["gorsel"]:
        L += ["", "Ekteki görsel(ler)deki bilgiyi de anlat (öğrenci notu görselindeki el yazısı ek bilgidir)."]
    return "\n".join(L)


def _mekanik(out: str, b: dict) -> str:
    """Betiğin düzelttiği mekanik hatalar (yazara tur açılmaz): kod çiti, verilmeyen çıkmış kimliği, boş cikmis başlığı."""
    out = re.sub(r"^```\w*\s*|\s*```$", "", out.strip())
    ids = {q["id"] for q in b["cikmis"]}
    out = re.sub(r"\s*\[ç:([^\]]+)\]", lambda m: m.group(0) if m.group(1) in ids else "", out)

    def bas(m):
        kal = [x for x in m.group(2).split(",") if x.strip() in ids]
        return f"## S: {m.group(1)} cikmis {','.join(kal)}" if kal else f"## S: {m.group(1)}"
    return re.sub(r"^## S: (\d+) cikmis (\S+)\s*$", bas, out, flags=re.M)


def _sayfa_yaz(k: str, B: dict, s: int, onceki: str, vaka: bool, ilk: bool) -> str:
    b = B["birim"][str(s)]
    ist = _istem(B, s, onceki, vaka, ilk)
    gor = [Path(x) for x in b["gorsel"]]
    out = _mekanik(cagir(k, f"yaz s{s}", ist, gorseller=gor), b)
    h = on_kapi(out, b, vaka)
    if h:
        out2 = cagir(k, f"duzelt s{s}", ist + "\n\nYAZDIĞIN METİN:\n" + out + "\n\nŞU SORUNLARI DÜZELT, metnin geri kalanını AYNEN koru, "
                     "yalnız düzeltilmiş tam metni yaz:\n- " + "\n- ".join(h[:25]), gorseller=gor)
        out2 = _mekanik(out2, b)
        if len(on_kapi(out2, b, vaka)) < len(h):
            out = out2
    (K(k) / "sayfa").mkdir(exist_ok=True)
    (K(k) / "sayfa" / f"s{s:02d}.md").write_text(out + "\n", encoding="utf-8")
    return out


def _son_cumleler(t: str, n: int = 3) -> str:
    c = [x for l in t.splitlines() if l.strip() and not l.startswith(("## ", "NOT:")) for x in _cumleler(l)]
    return " ".join(c[-n:])


def yaz(k: str, yeniden: bool = False) -> None:
    llm_kilit.kilit("klinik_deney.yaz")
    KK = K(k)
    B = json.loads((KK / "birim.json").read_text(encoding="utf-8"))
    ss = sorted(int(x) for x in B["birim"])
    ilk_icerik = next(s for s in ss if not B["birim"][str(s)].get("atla"))
    bekleyen: list[str] = []

    def parca(pi: int, sayfalar: list[int]) -> None:
        icerik = [s for s in sayfalar if not B["birim"][str(s)].get("atla")] or sayfalar
        onceki = ""
        if sayfalar[0] != ss[0]:   # önceki parçanın son sayfası henüz yazılmamış olabilir (paralel): kaynağın son satırları bağ olur
            pv = B["birim"][str(ss[ss.index(sayfalar[0]) - 1])]
            onceki = "(önceki sayfanın konusu) " + " ".join(pv["metin"].split())[-200:]
        for s in sayfalar:
            f = KK / "sayfa" / f"s{s:02d}.md"
            if f.exists() and not yeniden:
                t = f.read_text(encoding="utf-8")
            else:
                try:
                    t = _sayfa_yaz(k, B, s, onceki, vaka=(s == icerik[-1]), ilk=(s == ilk_icerik))
                    print(f"  s{s} ✓", flush=True)
                except Bekle as e:
                    with _kilit:
                        bekleyen.append(str(e))
                    t = ""
                    onceki = "(önceki sayfayı da sen yazdın: onun son cümlelerine doğal biçimde bağlan)"
                    continue
            onceki = _son_cumleler(t) or onceki

    with cf.ThreadPoolExecutor(max_workers=min(6, len(B["parcalar"]))) as ex:
        list(ex.map(lambda a: parca(*a), enumerate(B["parcalar"])))
    if bekleyen:
        print(f"BEKLE: {len(bekleyen)} istem yanıt bekliyor → {KK}/istem/ (ajan yanıtları yanit/ altına yazar; sonra yaz yeniden)")
        return
    # son tekrar: yazılmış metnin "Kısacası" ve çıkmış cümlelerinden (yeni bilgi yok)
    son = KK / "sayfa" / "son_tekrar.md"
    if not son.exists() or yeniden:
        oz = []
        for s in ss:
            t = (KK / "sayfa" / f"s{s:02d}.md").read_text(encoding="utf-8")
            oz += [x for x in _cumleler(" ".join(l for l in t.splitlines() if not l.startswith("##"))) if re.match(r"(Kısacası|Hatırla|Tuzak)", x) or "[ç:" in x]
        ist = (f"DERS: {B['baslik']}\nAşağıdaki cümleler dersin toparlama ve sınav cümleleri. Bunlardan dersin en kritik 8–15 klinik bilgisini "
               f"toplayan bir 'Son tekrar' anlatımı yaz. Yeni bilgi ekleme, [ç:…] işareti kullanma. Biçim: ilk satır '## S: {ss[-1]}', "
               "sonra cümleler.\n\n" + "\n".join(oz[:80]))
        try:
            t = re.sub(r"\[ç:[^\]]*\]", "", cagir(k, "son_tekrar", ist, max_tokens=2500))
        except Bekle:
            print(f"BEKLE: son_tekrar → {KK}/istem/son_tekrar.md"); return
        son.write_text(t.strip() + "\n", encoding="utf-8")
    # parca_NN.md derle (klinik.py birlestir biçimi)
    for pi, sayfalar in enumerate(B["parcalar"], 1):
        L, bol = [], None
        for s in sayfalar:
            b = B["birim"][str(s)]
            if b["bolum"] != bol:
                bol = b["bolum"]; L.append(f"# B: {bol}")
            L.append((KK / "sayfa" / f"s{s:02d}.md").read_text(encoding="utf-8").strip())
        if pi == len(B["parcalar"]):
            L += ["# B: Son tekrar", son.read_text(encoding="utf-8").strip()]
        (KK / f"parca_{pi:02d}.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print(f"{KK}: {len(B['parcalar'])} parça derlendi")


# ───────────────────────── kapı + satır onarımı ─────────────────────────
def kapi(k: str) -> int:
    KL.birlestir(k)
    return KL.kapi(k)


def onar(k: str) -> int:
    """onarim.md: '- <dosya> satır N: <metin>' + '  [etiket] ileti' → yalnız o satır yeniden yazılır (sayfanın kaynağıyla)."""
    llm_kilit.kilit("klinik_deney.onar")
    KK = K(k)
    f = KK / "onarim.md"
    if not f.exists():
        print("onarim.md yok"); return 0
    B = json.loads((KK / "birim.json").read_text(encoding="utf-8"))
    ist: dict[tuple[str, int], list[str]] = collections.defaultdict(list)
    cur, dosya = None, None
    for l in f.read_text(encoding="utf-8").splitlines():   # iki biçim: kapı ("## <dosya>" + "- satır N:") · denetim ("- <dosya> satır N:")
        if m := re.match(r"^## (\S+parca_\d+\.md)\s*$", l):
            dosya = m.group(1); continue
        m = re.match(r"^- (\S+parca_\d+\.md) satır (\d+):", l) or re.match(r"^- satır (\d+):", l)
        if m:
            cur = (m.group(1), int(m.group(2))) if m.re.groups == 2 else (dosya, int(m.group(1))); continue
        if cur and cur[0] and l.startswith("  "):
            ist[cur].append(l.strip())
    if not ist:
        print("onarım satırı yok (bağlanamayan bulgular elle)"); return 1
    say, bekleyen = 0, []
    for (dosya, ln), isler in ist.items():
        P = Path(dosya)
        sat = P.read_text(encoding="utf-8").splitlines()
        if ln > len(sat):
            continue
        s = next((int(m.group(1)) for x in reversed(sat[:ln]) if (m := re.match(r"^## S: (\d+)", x))), None)
        kay = B["birim"].get(str(s), {}).get("metin", "") if s else ""
        ids = {q["id"] for q in B["birim"].get(str(s), {}).get("cikmis", [])} if s else set()
        try:
            yeni = cagir(k, f"onar {P.stem} {ln}", f"SAYFA KAYNAĞI (s{s}):\n{kay}\n\nDÜZELTİLECEK SATIR:\n{sat[ln - 1]}\n\nSORUN:\n- " + "\n- ".join(isler)
                     + "\n\nSatırı düzelt. Bilgiyi koru, kaynak dışı bilgi ekleme, [ç:…] işaretlerini koru. Eksik bilgi isteniyorsa kaynaktaki sözcüklerle ekle. "
                     "YALNIZ düzeltilmiş satırı yaz (tek satır, birden çok cümle olabilir).", max_tokens=1200, sicaklik=0.2)
        except Bekle as e:
            bekleyen.append(str(e)); continue
        yeni = " ".join(x.strip() for x in yeni.splitlines() if x.strip() and not x.startswith("##"))
        for q in re.findall(r"\[ç:([^\]]+)\]", sat[ln - 1]):
            if f"[ç:{q}]" not in yeni and q in ids | {q}:
                yeni += f" [ç:{q}]" if not yeni.endswith("]") else ""
        if yeni and yeni != sat[ln - 1]:
            eski = sat[ln - 1].strip()
            sat[ln - 1] = yeni; P.write_text("\n".join(sat) + "\n", encoding="utf-8"); say += 1
            # asıl kaynak sayfa dosyasıdır (yaz parçaları ondan yeniden derler): düzeltme oraya da işlenir, yoksa kaybolur
            for sf in ([KK / "sayfa" / f"s{s:02d}.md"] if s else []) + sorted((KK / "sayfa").glob("*.md")):
                if sf.exists() and eski in (t := sf.read_text(encoding="utf-8")):
                    sf.write_text(t.replace(eski, yeni, 1), encoding="utf-8"); break
    print(f"onarım: {say}/{len(ist)} satır düzeltildi")
    if bekleyen:
        print(f"BEKLE: {len(bekleyen)} onarım istemi → {KK}/istem/ (yanıtlar yanit/; sonra onar yeniden)"); return 1
    for x in (KK / "yanit").glob("onar_*.md"):   # uygulanan onarım yanıtı bir sonraki kapı turunda yeniden kullanılmaz
        x.rename(x.with_suffix(".uygulandi"))
    return kapi(k)


# ───────────────────────── denetçi ─────────────────────────
def denet(k: str) -> int:
    llm_kilit.kilit("klinik_deney.denet")
    KK = K(k)
    g = (KK / "denetim_girdi.md")
    if not g.exists():
        print("denetim_girdi.md yok (kapı 0 HATA değil)"); return 1
    sha = json.loads((KK / "kapi_rapor.json").read_text(encoding="utf-8"))["metin"]
    gt = g.read_text(encoding="utf-8").replace(f"Oku: bu dosya + `{KK}/kaynak.md`", "Kaynak aşağıda")
    ist = gt + "\n\n## KAYNAK (kaynak.md)\n" + (KK / "kaynak.md").read_text(encoding="utf-8")
    sis = ("Sen bağımsız tıbbi içerik denetçisisin; metni yazmadın, düzeltmezsin. Yalnız istenen JSON'u yazarsın, başka hiçbir şey yazmazsın. "
           "Bulgular kanıtlı ve kısa olur. 'Biçim, imla, sayım kapıdan geçti' maddesine uy.")
    j = OD.json_cikar(cagir(k, "denetci", ist, rol="denetci", sistem=sis, max_tokens=8000, sicaklik=0.1))
    if not isinstance(j, dict):
        print("denetçi JSON vermedi"); return 1
    j["metin"] = sha
    j["model"] = model("denetci")
    (KK / "denetim.json").write_text(json.dumps(j, ensure_ascii=False, indent=1), encoding="utf-8")
    return KL.denetim(k)


# ───────────────────────── modern PDF ─────────────────────────
PDF_SIS = """Sen tıp öğrencisi için modern ders notu tasarlayan bir eğitimcisin. Sana sesli dersin konuşma metninden bir bölüm verilir.
Bu bölümü öğreten bir ders notu sayfasına YENİDEN DÜZENLE (özet değil: her paragrafın bilgisi bir yerde durur).
Kurallar: yalnız verilen metindeki bilgi; terim, ilaç/hastalık adı ve sayıları metindeki yazımıyla kullan; konuşma sırasını izle;
★ işaretli bilgiyi bir kez, yerinde "sinav": true ile ver; "slayt", "PDF", "şık", "doğru cevap", "soru" sözleri YOK.
YALNIZ JSON yaz:
{"bloklar": [
 {"tip": "baslik", "metin": "…"},
 {"tip": "madde", "maddeler": [{"metin": "≤25 kelimelik madde; terim **kalın**", "alt": ["…"], "sinav": false}]},
 {"tip": "tablo", "baslik": "…", "sutunlar": ["…","…"], "satirlar": [["…","…"]]},
 {"tip": "akis", "baslik": "…", "adimlar": ["neden", "→ sonuç", "…"]},
 {"tip": "kutu", "tur": "tuzak|hatirla|klinikte", "metin": "…"},
 {"tip": "vaka", "oyku": "…", "soru": "…", "ipucu": "…", "cevap": "…", "neden": "…"},
 {"tip": "gorsel", "sayfa": 7, "alt": "görselin anlattığı bilgi"}
]}
Karşılaştırmayı tabloya, mekanizma/seyri akışa, uyarıları kutuya koy. Görsel yalnız verilen sayfa listesinden."""

CSS = """@page{size:A4;margin:14mm 13mm}body{font-family:'Noto Sans','DejaVu Sans',sans-serif;font-size:10.5pt;color:#1d2433;line-height:1.42}
h1{font-size:20pt;color:#0b5c6b;margin:0 0 4mm}h2{font-size:14pt;color:#fff;background:#0b7285;padding:2mm 3mm;border-radius:2mm;margin:6mm 0 3mm;break-after:avoid}
h3{font-size:11.5pt;color:#0b5c6b;margin:4mm 0 2mm;break-after:avoid}ul{margin:1mm 0 2mm 5mm;padding-left:3mm}li{margin:.6mm 0}
table{border-collapse:collapse;width:100%;font-size:9.5pt;margin:2mm 0 3mm;break-inside:auto}th{background:#e3f4f6;color:#0b5c6b;text-align:left}
th,td{border:1px solid #b8d8dd;padding:1.4mm 2mm;vertical-align:top}tr{break-inside:avoid}
.akis{display:flex;flex-wrap:wrap;gap:1.5mm;align-items:center;margin:2mm 0 3mm}.akis span{background:#f1f8f9;border:1px solid #9cc9d0;border-radius:2mm;padding:1.4mm 2.4mm}
.akis b{color:#0b7285}.kutu{border-left:4px solid;padding:2mm 3mm;margin:2mm 0;border-radius:1mm;break-inside:avoid}
.tuzak{border-color:#d9480f;background:#fff4e6}.hatirla{border-color:#5f3dc4;background:#f3f0ff}.klinikte{border-color:#2b8a3e;background:#ebfbee}
.kutu i{font-style:normal;font-weight:700;margin-right:1.5mm}.vaka{border:1.5px solid #0b7285;border-radius:2mm;padding:3mm;margin:3mm 0;break-inside:avoid;display:flex;gap:3mm}
.vaka img{width:24mm;height:24mm;object-fit:cover;border-radius:50%}.vaka .cev{margin-top:2mm;padding-top:2mm;border-top:1px dashed #0b7285}
.sinav{display:inline-block;font-size:7.5pt;font-weight:700;color:#c92a2a;border:1px solid #c92a2a;border-radius:1mm;padding:0 1mm;margin-left:1mm}
figure{margin:2mm 0 3mm;text-align:center;break-inside:avoid}figure img{max-width:100%;max-height:95mm}figcaption{font-size:9pt;color:#495057}"""


def _md(t: str) -> str:
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", html.escape(str(t)))


def _blok_html(b: dict, KK: Path, karakter: list[Path]) -> str:
    t = b.get("tip")
    if t == "baslik":
        return f"<h3>{_md(b.get('metin', ''))}</h3>"
    if t == "madde":
        def li(m):
            m = m if isinstance(m, dict) else {"metin": m}
            alt = "".join(f"<li>{_md(a)}</li>" for a in m.get("alt") or [])
            return f"<li>{_md(m.get('metin', ''))}{'<span class=sinav>Sınavda soruldu</span>' if m.get('sinav') else ''}{f'<ul>{alt}</ul>' if alt else ''}</li>"
        return "<ul>" + "".join(li(m) for m in b.get("maddeler") or []) + "</ul>"
    if t == "tablo":
        th = "".join(f"<th>{_md(x)}</th>" for x in b.get("sutunlar") or [])
        tr = "".join("<tr>" + "".join(f"<td>{_md(x)}</td>" for x in r) + "</tr>" for r in b.get("satirlar") or [])
        return f"<h3>{_md(b.get('baslik', ''))}</h3><table><tr>{th}</tr>{tr}</table>"
    if t == "akis":
        ad = "<b>→</b>".join(f"<span>{_md(str(x).lstrip('→ '))}</span>" for x in b.get("adimlar") or [])
        return f"<h3>{_md(b.get('baslik', ''))}</h3><div class=akis>{ad}</div>"
    if t == "kutu":
        tr = b.get("tur", "hatirla")
        ad = {"tuzak": "Tuzak", "hatirla": "Hatırla", "klinikte": "Klinikte"}.get(tr, "Hatırla")
        return f"<div class='kutu {tr}'><i>{ad}:</i>{_md(b.get('metin', ''))}</div>"
    if t == "vaka":
        img = f"<img src='{karakter[0].as_uri()}'>" if karakter else ""
        return (f"<div class=vaka>{img}<div><b>Vaka.</b> {_md(b.get('oyku', ''))}<br><b>Soru:</b> {_md(b.get('soru', ''))}<br><i>İpucu: {_md(b.get('ipucu', ''))}</i>"
                f"<div class=cev><b>Cevap:</b> {_md(b.get('cevap', ''))} — {_md(b.get('neden', ''))}</div></div></div>")
    if t == "gorsel":
        s = b.get("sayfa")
        p = KK / "gorsel" / f"s{int(s):02d}.png" if str(s).isdigit() else None
        if p and p.exists():
            return f"<figure><img src='{p.as_uri()}'><figcaption>{_md(b.get('alt', ''))}</figcaption></figure>"
    return ""


def altpdf(k: str) -> int:
    llm_kilit.kilit("klinik_deney.altpdf")
    import alt_pdf as AP   # noqa: PLC0415  (PyMuPDF'siz python'da kendini .venv-ocr ile yeniden koşar: önce gövde çağrıları burada)
    KK = K(k)
    A = KK / "alt_pdf"; A.mkdir(exist_ok=True)
    P = AP._paragraflar(AP._v2(k))
    plan = json.loads((KK / "plan.json").read_text(encoding="utf-8"))
    gor = set(plan.get("gorsel_sayfa") or [])
    bolumler = list(dict.fromkeys(p["bolum"] for p in P))
    karakter = sorted(x for x in AP.REFERANS.glob("*") if x.suffix.lower() in (".jpg", ".jpeg", ".png"))

    def bolum(ad: str) -> tuple[str, list]:
        f = A / f"bolum_{bolumler.index(ad) + 1:02d}.json"
        if f.exists():
            return ad, json.loads(f.read_text(encoding="utf-8"))
        ps = [p for p in P if p["bolum"] == ad]
        metin = "\n".join(f"[s{p['sayfa']}] " + " ".join(("★ " if p["cikmis"][i] else "") + c for i, c in enumerate(p["cumleler"])) for p in ps)
        gs = sorted({p["sayfa"] for p in ps if p["sayfa"] in gor})
        ist = f"DERS: {plan['baslik']}\nBÖLÜM: {ad}\nKULLANILABİLECEK GÖRSEL SAYFALARI: {gs or 'yok'}\n\nKONUŞMA METNİ:\n{metin}"
        try:
            j = OD.json_cikar(cagir(k, f"altpdf {bolumler.index(ad) + 1:02d}", ist, sistem=PDF_SIS, max_tokens=8000, sicaklik=0.3)) or {}
        except Bekle:
            return ad, None
        bl = j.get("bloklar", []) if isinstance(j, dict) else []
        f.write_text(json.dumps(bl, ensure_ascii=False, indent=1), encoding="utf-8")
        return ad, bl

    with cf.ThreadPoolExecutor(max_workers=6) as ex:
        sonuc = dict(ex.map(bolum, bolumler))
    if any(v is None for v in sonuc.values()):
        print(f"BEKLE: {sum(v is None for v in sonuc.values())} PDF bölüm istemi → {KK}/istem/altpdf_*.md"); return 1
    H = [f"<!doctype html><html lang=tr><meta charset=utf-8><style>{CSS}</style><body><h1>{html.escape(plan['baslik'])}</h1>"]
    for ad in bolumler:
        H.append(f"<h2>{html.escape(ad)}</h2>")
        H += [_blok_html(b, KK, karakter) for b in sonuc[ad] if isinstance(b, dict)]
    H.append("</body></html>")
    (A / "modern.html").write_text("\n".join(H), encoding="utf-8")
    py = str(MEDS / ".venv-ocr/bin/python")
    ap = str(MEDS / "scripts/hat/klinik_mod/alt_pdf.py")
    env = {**os.environ, "MEDS_KLINIK_SURUM": "deney"}
    if subprocess.run([py, ap, "bas", k, str(A / "modern.html")], env=env).returncode:
        return 1
    kod = subprocess.run([py, ap, "kapi", k], env=env).returncode
    if kod:
        return kod
    dg = A / "denetim_girdi.md"
    R = json.loads((A / "kapi_rapor.json").read_text(encoding="utf-8"))
    ist = dg.read_text(encoding="utf-8") + "\n\n## PDF METNİ (sayfa sayfa)\n" + (A / "metin.md").read_text(encoding="utf-8")[:60000] \
        + "\n\n## KONUŞMA METNİ\n" + "\n".join(" ".join(p["cumleler"]) for p in P)[:60000]
    try:
        jt = cagir(k, f"altpdf_denetci {R['pdfSha'][:8]}", ist, rol="denetci", sistem="Sen bağımsız ders notu denetçisisin. Yalnız istenen JSON'u yazarsın.",
                   gorseller=[A / "onizleme.png"], max_tokens=4000, sicaklik=0.1)
    except Bekle:
        print(f"BEKLE: PDF denetçisi → {KK}/istem/ (yazar olmayan ajan)"); return 1
    j = OD.json_cikar(jt) or {}
    j["pdf"] = R["pdfSha"][:12]; j["model"] = model("denetci", True)
    (A / "denetim.json").write_text(json.dumps(j, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"PDF denetimi: {j.get('karar')} · bulgu {len(j.get('bulgular') or [])}")
    return 0 if j.get("karar") == "GEÇER" else 1


# ───────────────────────── ölçüm + tam ─────────────────────────
def olcum(k: str) -> dict:
    f = K(k) / "token.jsonl"
    R = [json.loads(l) for l in f.read_text(encoding="utf-8").splitlines()] if f.exists() else []
    t = collections.defaultdict(lambda: [0, 0, 0, 0])
    for r in R:
        a = r["adim"].split()[0]
        x = t[a]; x[0] += 1; x[1] += r["girdi"]; x[2] += r["cikti"]; x[3] += r.get("onbellek", 0)
    top = [sum(v[i] for v in t.values()) for i in range(4)]
    for a, v in sorted(t.items()):
        print(f"{a:16} çağrı {v[0]:4}  girdi {v[1]:8,}  çıktı {v[2]:7,}  önbellek {v[3]:8,}")
    print(f"{'TOPLAM':16} çağrı {top[0]:4}  girdi {top[1]:8,}  çıktı {top[2]:7,}  önbellek {top[3]:8,}  → {top[1] + top[2]:,} token")
    return {"cagri": top[0], "girdi": top[1], "cikti": top[2], "onbellek": top[3]}


def tam(k: str) -> int:
    if not (K(k) / "birim.json").exists():
        hazirla(k)
    yaz(k)
    kod = kapi(k)
    for _ in range(3):
        if kod == 0:
            break
        kod = onar(k)
    if kod:
        print("kapı 3 onarım turunda 0 HATA olmadı — dur"); return kod
    for _ in range(3):
        if denet(k) == 0:
            break
        if onar(k):
            print("denetim sonrası kapı HATA — dur"); return 1
    else:
        print("denetim 3 turda GEÇER olmadı — dur"); return 1
    kod = altpdf(k)
    olcum(k)
    return kod


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("komut", choices=["hazirla", "yaz", "kapi", "onar", "denet", "altpdf", "tam", "olcum"])
    ap.add_argument("ders")
    ap.add_argument("--yeniden", action="store_true", help="yaz: var olan sayfa çıktılarını yok say")
    a = ap.parse_args()
    if a.komut in ("hazirla", "yaz", "onar", "denet", "altpdf", "tam"):
        llm_kilit.kilit("klinik_deney")
    f = {"hazirla": hazirla, "kapi": kapi, "onar": onar, "denet": denet, "altpdf": altpdf, "tam": tam, "olcum": olcum}
    if a.komut == "yaz":
        yaz(a.ders, a.yeniden); sys.exit(0)
    r = f[a.komut](a.ders)
    sys.exit(r if isinstance(r, int) else 0)


if __name__ == "__main__":
    main()
