#!/usr/bin/env python3
"""Farmakoloji KLİNİK MOD sesli ders hattı (kullanıcı kararı 2026-12-09) — tek giriş, LLM çağırmaz.

Klinik mod, bir farmakoloji dersinin `<tam anahtar>-klinik` sürümüdür: süre/kelime sınırı yok, PDF'teki her metin, tablo ve
görsel eksiksiz, "ilkokul çocuğuna anlatır gibi" anlatılır; her ilaç klinik eksenlerle (en uygun klinik tablo, kullanılamayacağı
durum, en etkili/en zararlı olduğu klinik, ne zaman/neden, farkları, dikkat, ayırt edici özellik) pekiştirilir; her parça klinik
vaka sorusu ve ilgili çıkmış sorularla biter. Çizim/çapa/ara soru/örnek soru dosyası YOK. Kurallar: docs/KLINIK_MOD.md.

  klinik.py hazirla  <k3-05>   → meds_temp/ogrenci_ders/<k>/klinik/: parca_NN.girdi.md (sayfa metni + görsel + çıkmış), plan.json
  klinik.py birlestir <k3-05>  → yazar çıktıları (parca_NN.md) → klinik/konusma_v2.json (okunuş/rakam/çapa/kimlik BETİKLE)
  klinik.py kapi     <k3-05>   → anlatım kapısı (sınırsız kip) + kapsam + çıkmış + vaka + okunabilirlik (Ateşman) — 0 HATA
  klinik.py yayinla  <k3-05> [--yerel]  → sesli_yayinla.py --key <tam>-klinik (EMA işi kuyruğa girer)
  klinik.py istem    <k3-05> [n]  → parca_NN.istem.md: yazar talimatı + girdi TEK dosyada (ChatGPT'ye yapıştırmak / Codex'e vermek için)

Dış ajan sürümü (AGENTS kural 24, H826/H827): ders yerine `<k3-05>-ag-<etiket>` yazılır (örn. k3-01-ag-luna). Kaynak, çıkmış ve
cümle kimlikleri taban dersten (k3-01) gelir; çıktı ayrı `meds_temp/ogrenci_ders/<k>-ag-<etiket>/klinik/` klasöründe yaşar, yayın
anahtarı `<k>-ag-<etiket>` olur (Claude'un `-klinik` sürümüne yazılmaz, yönetici onayına kadar kapalı). Akış: docs/DIS_AJAN_SESLI_DERS.md.

Yazar biçimi (parca_NN.md) — modele kimlik/çapa/JSON yazdırılmaz (token ve kapı hatası kaynağı, H795):
  # B: <bölüm başlığı>
  ## S: <sayfa no>            (isteğe bağlı ek: "vaka" = klinik vaka paragrafı, "cikmis" = çıkmış soru paragrafı)
  <cümleler; satır başına bir ya da birkaç cümle>  [ç:<çıkmış id>]  (yalnız doğrulanmış çıkmış kimliği, cümle sonuna)
  ## S: 1 atla: <neden>       (kapak/alıntı/kaynakça gibi içeriksiz sayfa)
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

import argparse, collections, json, os, re, subprocess, sys
from pathlib import Path

MEDS = _kok.MEDS
PROJE = MEDS.parent
OGR = PROJE / "meds_temp" / "ogrenci_ders"
DEPO = PROJE / "meds_database_v2" / "ders_bilgi"
SA = MEDS / "scripts" / "uretim" / "sesli_anlatim"
PARCA_SAYFA, PARCA_KELIME = 8, 1600   # bir yazar ajanın tek seferde eksiksiz yazabileceği girdi (ölçüm: 2026-12-09)
ATESMAN_HEDEF = 70.0                  # dış ajan sürümünde UYARI eşiği ("kolay" bandı); bağlayıcı alt sınır ATESMAN_ALT kalır (H827)
ATESMAN_ALT = 50.0                    # Ateşman okunabilirlik: 50–69 "orta", 70+ "kolay" → hedef kolay–orta (≥50)
CUMLE_UST = 22                        # ses cümlesi en çok 22 kelime (EMA nefesi + kolay okunuş)
PARAGRAF_UST = 150                    # klip = paragraf; 450–560 kelimelik klip GPU belleğini aştı, sürücü çöktü (H796)


AG = re.compile(r"^(k\d-\d{2})-ag-([a-z0-9]{2,12})$")   # dış ajan sürümü: <taban>-ag-<etiket> (sunucu ders-ekle kuralıyla aynı)


def taban(k: str) -> str:
    """Kanonik ders kimliği: `k3-01-ag-luna` → `k3-01`. Cümle kimliği, çıkmış, ders bilgisi hep tabandan (H826)."""
    m = AG.match(k)
    return m.group(1) if m else k


def etiket(k: str) -> str:
    m = AG.match(k)
    return m.group(2) if m else ""


def kd(k: str) -> Path:
    return OGR / k / "klinik"


def kaynak(k: str) -> Path:
    """Kaynak klasörü (sayfalar.json, orijinal.pdf, V1 anlatımı): ajan sürümünde taban dersinki — kopyalamak gerekmez."""
    return OGR / k if (OGR / k / "sayfalar.json").exists() else OGR / taban(k)


def tam_anahtar(k: str) -> dict:
    for x in json.loads((MEDS / "data/sesli_anlatim/dersler.json").read_text(encoding="utf-8")):
        if x["key"].startswith(taban(k) + "-") and not re.search(r"-(v[23]|oz|klinik)$|-ag-", x["key"]):
            return x
    for m in (kd(k) / "meta.json", kd(taban(k)) / "meta.json"):   # V1'i olmayan ders (yalnız klinik, ör. k3-09): key/no/baslik/deck/pdf elle
        if m.exists():
            return json.loads(m.read_text(encoding="utf-8"))
    sys.exit(f"{k}: dersler.json'da V1 yok, klinik/meta.json da yok")


# ---------------------------------------------------------------- hazirla
def _gorsel_sayfalar(pdf: Path) -> set[int]:
    """Gerçek içerik görseli olan sayfalar: şablon/logo (sayfaların yarısından çoğunda tekrar eden boyut) ve küçük görseller elenir."""
    try:
        out = subprocess.run(["pdfimages", "-list", str(pdf)], capture_output=True, text=True, timeout=60).stdout.splitlines()[2:]
    except Exception:
        return set()
    satir = [l.split() for l in out if l.strip()]
    n_sayfa = len({int(s[0]) for s in satir}) or 1
    boy = collections.Counter((s[3], s[4]) for s in satir)
    sablon = {b for b, c in boy.items() if c > max(3, n_sayfa // 2)}
    # yazı şeridi (WordArt/metin görüntüsü: en/boy > 4 ya da boy < 130 px) ve smask katmanı içerik görseli değildir;
    # metni pdftotext zaten verir, yazara görsel olarak gitmesi yalnız token harcar
    def icerik(s):
        g, y = int(s[3]), int(s[4])
        return s[2] == "image" and (s[3], s[4]) not in sablon and g * y >= 40000 and y >= 130 and g <= 4 * y
    return {int(s[0]) for s in satir if icerik(s)}


def _kokler(t: str) -> set[str]:
    return {w[:5] for w in re.findall(r"[a-zçğıöşü]{5,}", t.lower().replace("İ", "i").replace("I", "ı"))}


def _hoca_dagit(K: Path, sayf: dict, parca: list, ust: int = 1400) -> dict[int, str]:
    """Hoca dökümü (klinik/hoca.json, faster-whisper segmentleri) ~120 kelimelik pencerelere bölünür; her pencere slayt
    kökleriyle en çok örtüştüğü parçaya gider (≥4 ortak kök). Parça başına en çok `ust` kelime, zaman sırasıyla."""
    f = K / "hoca.json"
    if not f.exists():
        return {}
    seg = [x["metin"].strip() for x in json.loads(f.read_text(encoding="utf-8")).get("segmentler", [])]
    seg = [x for x in seg if len(x.split()) > 2 and not re.match(r"(MÜZİK|İzlediğiniz için)", x)]
    pen, cur = [], []
    for x in seg:
        cur.append(x)
        if sum(len(y.split()) for y in cur) >= 120:
            pen.append(" ".join(cur)); cur = []
    if cur:
        pen.append(" ".join(cur))
    pk = [_kokler(" ".join(sayf[s] for s in ss)) for ss in parca]
    out: dict[int, list[str]] = collections.defaultdict(list)
    for p in pen:
        kk = _kokler(p)
        sk = [len(kk & x) for x in pk]
        i = max(range(len(pk)), key=lambda j: sk[j])
        if sk[i] >= 4 and sum(len(y.split()) for y in out[i]) < ust:
            out[i].append(p)
    return {i: "\n".join(v) for i, v in out.items()}


# H824: aynı çıkmış bankada farklı kimlik/yıl/biçimde birden çok kez bulunur → tek "küme" sayılır
_NORM = re.compile(r"[^0-9a-zçğıöşü]+")


def _jet(t: str) -> set[str]:
    return {w[:5] for w in _NORM.sub(" ", (t or "").lower()).split() if len(w) >= 3}


def _cikmis_kumele(pq: list[dict]) -> dict[str, str]:
    """id → küme temsilcisi. Birleştirme defteri (birlestirmeler.json) + içerik: kök+şık Jaccard ≥0.8, ya da ≥0.55 ve aynı doğru cevap."""
    ana = {q["id"]: q["id"] for q in pq}

    def bul(x):
        while ana[x] != x:
            ana[x] = ana[ana[x]]; x = ana[x]
        return x

    def bir(a, b):
        a, b = bul(a), bul(b)
        if a != b:
            ana[max(a, b)] = min(a, b)
    bf = PROJE / "meds_database_v2" / "soru_birlestirme" / "birlestirmeler.json"
    if bf.exists():
        for g in json.loads(bf.read_text(encoding="utf-8")).get("gruplar", []):
            u = [x for x in g.get("uyeler", []) if x in ana]
            if g.get("durum") != "ayrildi":
                for x in u[1:]:
                    bir(u[0], x)
    imza = []
    for q in pq:
        dogru = next((o.get("text", "") for o in q.get("options", []) if o.get("isCorrect")), q.get("correctAnswer") or "")
        imza.append((q["id"], _jet(q.get("stem", "") + " " + " ".join(o.get("text", "") for o in q.get("options", []))), " ".join(sorted(_jet(str(dogru))))))
    for i in range(len(imza)):
        a, ka, ca = imza[i]
        for b, kb, cb in imza[i + 1:]:
            if not ka or not kb:
                continue
            j = len(ka & kb) / len(ka | kb)
            if j >= 0.8 or (j >= 0.55 and ca and ca == cb):
                bir(a, b)
    return {x: bul(x) for x in ana}


def _ilgili_cikmis(metin: str, dogrulanmis: set[str], n: int = 40) -> list[dict]:
    """Bankadan konuyu ilgilendiren çıkmışlar: dersin özgül terimleri (≥2 kez geçen, bankada seyrek) ile en az 2 terim örtüşen."""
    kel = collections.Counter(w for w in re.findall(r"[a-zçğıöşü]{6,}", metin.lower()))
    pq = json.loads((MEDS / "data/pastQuestions.json").read_text(encoding="utf-8"))
    # H795: doğrulanmış çıkmış statüsünden bağımsız girer (k3-31'de 4 doğrulanmış kimlik "verified" olmadığı için yazara gitmedi)
    pq = [q for q in pq if q["id"] in dogrulanmis or (q.get("status") == "verified" and q.get("isPastExam", True) is not False)]
    df = collections.Counter()
    gov = {}
    for q in pq:
        t = (q.get("stem", "") + " " + " ".join(o.get("text", "") for o in q.get("options", []))).lower()
        g = set(re.findall(r"[a-zçğıöşü]{6,}", t))
        gov[q["id"]] = g
        df.update(g)
    terim = {w for w, c in kel.items() if c >= 2 and 0 < df[w] <= 40}
    puan = []
    for q in pq:
        s = len(gov[q["id"]] & terim)
        if s >= 2 or q["id"] in dogrulanmis:
            puan.append((s + (100 if q["id"] in dogrulanmis else 0), q))
    puan.sort(key=lambda x: -x[0])
    # H824: kopyalar tek soruya iner (temsilci = doğrulanmış olan ya da en yüksek puanlı); yıllar ve kopya kimlikleri taşınır
    adaylar = [q for _, q in puan[: n * 3]]
    kume = _cikmis_kumele(adaylar)
    grup: dict[str, list] = collections.defaultdict(list)
    for s, q in puan[: n * 3]:
        grup[kume[q["id"]]].append((s, q))
    tekil = [(max(g, key=lambda x: x[0]), g) for g in grup.values()]
    tekil.sort(key=lambda x: -x[0][0])
    out = []
    for (s, q), g in tekil[:n]:
        kopya = [x["id"] for _, x in g if x["id"] != q["id"]]
        yillar = sorted({str(x.get("examYear")) for _, x in g if x.get("examYear")})
        dogru = next((o["text"] for o in q.get("options", []) if o.get("isCorrect")), q.get("correctAnswer"))
        out.append({"id": q["id"], "yil": q.get("examYear"), "kok": q.get("stem", "")[:400], "cevap": dogru,
                    "siklar": [o.get("text", "")[:120] for o in q.get("options", [])], "dogrulanmis": q["id"] in dogrulanmis,
                    "kopyalar": kopya, "yillar": yillar, "kopya_dogrulanmis": [x for x in kopya if x in dogrulanmis],
                    "terimler": sorted(gov[q["id"]] & terim)[:8]})
    return out


def hazirla(k: str) -> None:
    D = kaynak(k)
    if not (D / "sayfalar.json").exists():
        sys.exit(f"{k}: {D}/sayfalar.json yok — önce taban dersin hazırlığı (hazirlik.py) koşulur")
    K = kd(k); K.mkdir(parents=True, exist_ok=True); (K / "gorsel").mkdir(exist_ok=True)
    sayf = {int(a): b for a, b in json.loads((D / "sayfalar.json").read_text(encoding="utf-8")).items()}
    v1p = D / "anlatim/v2/konusma_v2.json"
    v1 = json.loads(v1p.read_text(encoding="utf-8")) if v1p.exists() else {"bolumler": [], "baslik": tam_anahtar(k)["baslik"]}
    dog = {i for b in v1["bolumler"] for p in b["paragraflar"] for c in p["cumleler"] for i in (c.get("cikmis") or [])}
    sys.path.insert(0, str(MEDS / "scripts/hat/tam_hat"))
    gor_atom = collections.defaultdict(list)
    pk = DEPO / taban(k) / "degerlendirme" / "paket.json"
    A = (json.loads(pk.read_text(encoding="utf-8")).get("atomik_bilgi_envanteri") or []) if pk.exists() else []
    A = A.get("atomlar", []) if isinstance(A, dict) else A
    for a in A:
        if a.get("gorsel") and a.get("s"):
            gor_atom[int(a["s"])].append(a.get("ifade", ""))
    analiz = {}
    ca = DEPO / taban(k) / "degerlendirme" / "cikmis_analiz.json"
    if ca.exists():
        analiz = json.loads(ca.read_text(encoding="utf-8")).get("sorular", {})
    gsay = _gorsel_sayfalar(D / "orijinal.pdf")
    for s in sorted(gsay):
        png = K / "gorsel" / f"s{s:02d}"
        if not Path(str(png) + ".png").exists():
            subprocess.run(["pdftoppm", "-scale-to", "512", "-png", "-singlefile", "-f", str(s), "-l", str(s), str(D / "orijinal.pdf"), str(png)],
                           capture_output=True, timeout=60)
    tum = "\n".join(sayf.values())
    cik = _ilgili_cikmis(tum, dog)
    # sayfaları parçalara böl (ardışık, ≤PARCA_SAYFA sayfa ve ≈PARCA_KELIME kelime)
    parca, cur, w = [], [], 0
    for s in sorted(sayf):
        n = len(sayf[s].split()) + 60 * len(gor_atom.get(s, [])) + (150 if s in gsay else 0)
        if cur and (len(cur) >= PARCA_SAYFA or w + n > PARCA_KELIME):
            parca.append(cur); cur, w = [], 0
        cur.append(s); w += n
    if cur:
        parca.append(cur)
    # H798: yalnız kaynakça/kapanış sayfası kalan son parça ayrı yazara gitmez (yazar "atla" der → son tekrar ve vaka yazılmaz)
    if len(parca) > 1 and sum(len(sayf[x].split()) for x in parca[-1]) < 150:
        son = parca.pop()
        parca[-1] = parca[-1] + son
    hoca = _hoca_dagit(K, sayf, parca)
    notlar = sorted(int(f.stem[5:]) for f in (K / "ogrenci_not").glob("not_s*.png"))
    # çıkmışı en çok terim örtüşen parçaya ata
    def ort(q, ss):
        t = " ".join(sayf[s].lower() for s in ss)
        return sum(1 for x in q["terimler"] if x in t)
    pc = collections.defaultdict(list)
    for q in cik:
        en = max(range(len(parca)), key=lambda i: ort(q, parca[i]))
        pc[en].append(q)
    icindekiler = "\n".join(f"- s{s}: {' '.join(sayf[s].split())[:90]}" for s in sorted(sayf))
    (K / "icindekiler.md").write_text(f"# {v1['baslik']} — sayfa dizini (bağlam; tekrar anlatma)\n{icindekiler}\n", encoding="utf-8")
    for i, ss in enumerate(parca, 1):
        L = [f"# Parça {i}/{len(parca)} · {v1['baslik']} · sayfa {ss[0]}–{ss[-1]}",
             f"Çıktı: {K}/parca_{i:02d}.md  (talimat + biçim: docs/KLINIK_YAZAR.md; tam KLINIK_MOD.md okunmaz). Sayfa dizini (önceki/sonraki parçalar): {K}/icindekiler.md",
             "İlk parça dersin girişini, son parça 'son tekrar' bölümünü de yazar." if len(parca) > 1 else "Tek parça: giriş + son tekrar da senin.",
             ""]
        for s in ss:
            L.append(f"## Sayfa {s}")
            L.append(sayf[s].strip() or "(metin yok)")
            if gor_atom.get(s):
                L.append("Görsel içerik (değerlendirmede görüntüden okundu):")
                L += [f"  - {x}" for x in gor_atom[s]]
            if s in gsay:
                L.append(f"GÖRSEL VAR → Read ile bak ve içindeki bilgiyi anlat: {K}/gorsel/s{s:02d}.png")
            if s in notlar:
                L.append(f"ÖĞRENCİ NOTU (derste slayta elle yazılan pembe ekler) → Read: {K}/ogrenci_not/not_s{s:02d}.png")
            L.append("")
        if hoca.get(i - 1):
            L.append("## Hocanın bu sayfalarda derste söyledikleri (ses dökümü; konuşma dili, yazım hatası olabilir)")
            L.append("Slayttaki bilgiyi açmak, örneklemek, sınav uyarısını almak için kullan. Dökümdeki anlaşılmaz yeri yazma.")
            L.append(hoca[i - 1])
            L.append("")
        qs = pc.get(i - 1, [])
        if qs:
            L.append("## Bu parçayı ilgilendiren çıkmış sorular (bankadan; dogrulanmis=evet olanların kimliği [ç:<id>] ile işaretlenir)")
            for q in qs:
                a = analiz.get(q["id"], {})
                ek = ""
                if q["kopyalar"]:   # H824: aynı yılın kopyası "iki kez soruldu" sayılmaz; yalnız farklı yıllar sayılır
                    ek = (f"; AYNI SORU {len(q['yillar'])} farklı yılda soruldu ({', '.join(q['yillar'])}) — TEK KEZ anlat, 'birden çok yıl soruldu' de"
                          if len(q["yillar"]) > 1 else f"; bankada {len(q['kopyalar'])} kopyası var (aynı soru) — TEK KEZ anlat")
                L.append(f"- {q['id']} ({q['yil']}, dogrulanmis={'evet' if q['dogrulanmis'] else 'hayır'}{ek}): {q['kok']}")
                L.append(f"  Şıklar: {' | '.join(q['siklar'])}  → Doğru: {q['cevap']}")
                if a.get("tuzak"):
                    L.append(f"  Tuzak: {a['tuzak']}")
        (K / f"parca_{i:02d}.girdi.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    plan = {"ders": taban(k), "baslik": v1["baslik"], "parcalar": parca, "dogrulanmis_cikmis": sorted(dog),
            "gorsel_sayfa": sorted(gsay), "ilgili_cikmis": len(cik),
            # H824: doğrulanmış kimlik → küme temsilcisi; kümeden bir kimlik işaretlenmesi yeter, ikinci kez anlatılmaz
            "cikmis_kume": {i: q["id"] for q in cik for i in [q["id"]] + q["kopyalar"] if i in dog},
            # H824: parçaya verilen her tekil çıkmış (temsilci → kopyalar); kapı kapsamı ve tekrarı buradan sayar
            "cikmis_kumeleri": {q["id"]: q["kopyalar"] for q in cik}}
    (K / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{k}: {len(sayf)} sayfa → {len(parca)} parça, görsel sayfa {len(gsay)}, çıkmış {len(cik)} (doğrulanmış {len(dog)})")


# ---------------------------------------------------------------- okunuş normalizasyonu (betik; yazara bırakılmaz)
BIR = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"]
ON = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"]


def sayi_yazi(n: int) -> str:
    if n == 0:
        return "sıfır"
    p = []
    for bol, ad in ((10**9, "milyar"), (10**6, "milyon"), (1000, "bin")):
        if n >= bol:
            q, n = divmod(n, bol)
            p.append(ad if (q == 1 and ad == "bin") else f"{sayi_yazi(q)} {ad}")
    if n >= 100:
        q, n = divmod(n, 100)
        p.append("yüz" if q == 1 else f"{BIR[q]} yüz")
    if n >= 10:
        p.append(ON[n // 10]); n %= 10
    if n:
        p.append(BIR[n])
    return " ".join(p)


SERT = {"ç": "c", "t": "d", "p": "b", "k": "ğ"}


def _ek(kok: str, ek: str) -> str:
    if ek and ek[0] in "aeıioöuü" and kok[-1] in SERT and not kok.endswith(("üç", "dokuz")):
        kok = kok[:-1] + SERT[kok[-1]]
    return kok + ek


YUNAN = {"α": "alfa", "β": "beta", "γ": "gama", "δ": "delta", "κ": "kappa", "λ": "lambda", "μ": "mü", "θ": "teta", "π": "pi",
         "σ": "sigma", "Δ": "delta"}
SIMGE = {"%": "yüzde ", "≥": " büyük eşit ", "≤": " küçük eşit ", "→": ", sonra ", "↑": " artışı", "↓": " azalması", "±": " artı eksi ",
         "×": " çarpı ", "≈": " yaklaşık "}


def normalle(s: str) -> str:
    s = re.sub(r"\[ç:[^\]]+\]", "", s)
    s = re.sub(r"(?<=[A-Za-zÇĞİÖŞÜçğıöşü])(?=\d)", " ", s)    # Stx1 → "Stx bir" (bitişik okunuş "Stxbir" olmaz)
    s = re.sub(r"(?<=\w)/(?=\w)", " ", s)                     # A/E lezyonu → "A E" (eğik çizgi okunmaz)
    s = re.sub(r"\s*\(([^()]{1,80})\)", r", \1,", s)          # parantez okunmaz → virgüllü ara söz
    s = re.sub(r",\s*([.!?,;:])", r"\1", s)
    for a, b in YUNAN.items():
        s = s.replace(a, b)
    s = re.sub(r"%\s*(\d+(?:,\d+)?)", r"yüzde \1", s)
    for a, b in SIMGE.items():
        s = s.replace(a, b)
    s = re.sub(r"(\d+),(\d+)", lambda m: f"{sayi_yazi(int(m.group(1)))} virgül {sayi_yazi(int(m.group(2)))}", s)
    s = re.sub(r"(\d+)\s*[-–]\s*(\d+)", lambda m: f"{m.group(1)} ile {m.group(2)}", s)
    s = re.sub(r"(\d+)'([a-zçğıöşü]+)", lambda m: _ek(sayi_yazi(int(m.group(1))), m.group(2)), s)
    s = re.sub(r"\d+", lambda m: sayi_yazi(int(m.group(0))), s)
    s = re.sub(r"\s{2,}", " ", s).strip()
    return s


def _katla(t: str) -> str:
    return " ".join(re.sub(r"[^\wçğıöşü]+", " ", t.lower()).split())


def _capa(ses: str, satirlar: list[str]) -> list[str] | None:
    """Cümleye en çok örtüşen slayt satırı (birebir metin, kapı birebir denetler); örtüşme zayıfsa çapasız."""
    w = set(_katla(ses).split())
    en, ep = None, 0.0
    for st in satirlar:
        sw = set(_katla(st).split())
        if len(sw) < 3:
            continue
        p = len(w & sw) / len(sw)
        if p > ep:
            en, ep = st, p
    return [en] if en and ep >= 0.5 else None


def _cumleler(t: str) -> list[str]:
    # yazar madde imi / numara / kalın yazı kullanırsa (H798) betik temizler: "- Steroid. - Hiperparatiroidi" → iki cümle
    t = re.sub(r"(^|\s)[-•*]\s+", r"\1", t)
    t = re.sub(r"^\d+[.)]\s+", "", t)
    t = t.replace("**", "")
    sys.path.insert(0, str(MEDS / "scripts"))
    from sik_aciklama import cumleler
    return [c.strip() for c in cumleler(t) if c.strip()]


def yayin_anahtari(k: str, v1: dict) -> str:
    return k if etiket(k) else v1["key"] + "-klinik"


def birlestir(k: str) -> None:
    K = kd(k)
    plan = json.loads((K / "plan.json").read_text(encoding="utf-8"))
    v1 = tam_anahtar(k)
    sayf = {int(a): b for a, b in json.loads((kaynak(k) / "sayfalar.json").read_text(encoding="utf-8")).items()}
    satir = {s: [l.strip() for l in t.splitlines() if l.strip()] for s, t in sayf.items()}
    # H826: ders_id DAİMA kanonik taban (k3-01); ajan etiketi yalnız `anahtar`da yaşar
    d = {"surum": 2, "ders_id": taban(k), "anahtar": yayin_anahtari(k, v1), "baslik": plan["baslik"] + " · Klinik mod", "bolumler": []}
    atla = {}
    b = p = None
    eksik = []
    for i in range(1, len(plan["parcalar"]) + 1):
        f = K / f"parca_{i:02d}.md"
        if not f.exists():
            eksik.append(f.name); continue
        for l in f.read_text(encoding="utf-8").splitlines():
            l = l.strip()
            if not l:
                continue
            # Başlık düzeyi tolere edilir (k3-06'da yazar "## B:" yazdı → satır metin sanıldı, H795)
            if re.match(r"#+\s*B:", l):
                b = {"baslik": re.sub(r"^#+\s*B:", "", l).strip(), "paragraflar": []}; d["bolumler"].append(b); p = None
            elif re.match(r"#+\s*S:", l):
                m = re.match(r"#+\s*S:\s*(\d+)\s*(.*)", l)
                if not m:
                    continue
                s, ek = int(m.group(1)), m.group(2).strip()
                if ek.startswith("atla"):
                    atla[s] = ek; p = None; continue
                if b is None:
                    b = {"baslik": plan["baslik"], "paragraflar": []}; d["bolumler"].append(b)
                p = {"sayfa": s, "cumleler": []}
                if ek.startswith(("vaka", "cikmis")):
                    p["tur"] = ek.split()[0]
                    if p["tur"] == "cikmis":   # H824: "## S: 12 cikmis id1,id2" → paragrafın anlattığı banka kimlikleri
                        p["kaynak_cikmis"] = [x for x in re.split(r"[,\s]+", ek[6:]) if x]
                b["paragraflar"].append(p)
            elif p is not None:
                ids = re.findall(r"\[ç:([^\]]+)\]", l)
                for j, c in enumerate(_cumleler(l)):
                    ham = re.sub(r"\s*\[ç:[^\]]+\]", "", c).strip()
                    ses = normalle(ham)
                    if not ses:
                        continue
                    ekran = ham if len(ham.split()) <= 28 else " ".join(ham.split()[:24]).rstrip(",;:") + "."
                    cap = _capa(ham, satir.get(p["sayfa"], []))
                    c2 = {"ses": ses, "ekran": ekran, "duzey": 0, "vurgu": [], "slayt_adim": None,
                          "cikmis": ids if (ids and j == len(_cumleler(l)) - 1) else [], "spot": None, "ogrenci": None, "hoca": None,
                          "slayt": {"sayfa": p["sayfa"], "satir": cap} if cap else None}
                    p["cumleler"].append(c2)
    for bb in d["bolumler"]:
        bb["paragraflar"] = [x for x in bb["paragraflar"] if x["cumleler"]]
    d["bolumler"] = [x for x in d["bolumler"] if x["paragraflar"]]
    _cikmis_uyari(k, d, plan, satir)
    _yineleme_coz(d)
    _paragraf_bol(d)
    sys.path.insert(0, str(MEDS / "scripts/hat/tam_hat"))
    import iskelet
    iskelet.numarala(d, "anlatim", taban(k))
    (K / "konusma_v2.json").write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    (K / "atlanan.json").write_text(json.dumps(atla, ensure_ascii=False), encoding="utf-8")
    n = sum(len(p["cumleler"]) for b in d["bolumler"] for p in b["paragraflar"])
    w = sum(len(c["ses"].split()) for b in d["bolumler"] for p in b["paragraflar"] for c in p["cumleler"])
    print(f"{k}: {len(d['bolumler'])} bölüm, {n} cümle, {w} kelime ≈ {w / 120:.0f} dk" + (f"  EKSİK PARÇA: {eksik}" if eksik else ""))


GENEL_CIKMIS = re.compile(r"^bu bilgi (çıkmış|geçmiş) sınav(da|larda) (sorulmuştur|soruldu)\.?$", re.I)
GECMIS_GIRIS = re.compile(r"^geçmiş yıllarda bu konudan şöyle bir soru soruldu\.?$", re.I)
GECMIS_CESIT = ["Bu konu sınavda da soruldu.", "Bu bilgi sınavlarda sık yoklanır.", "Sınavda bu noktaya dikkat edildi.",
                "Bu ayrıntı sınavda karşına çıkmıştır.", "Sınavlar bu bilgiyi sever.", "Bu konu sınavda da önüne gelir."]
# H802: çıkmış soru okunmaz, öğretilir — soru kökü/şık/banka dili yasak
CIKMIS_USLUP = re.compile(r"\b[Bb]anka|\b[Şş]ık(?:k|lar|ta|ı)?\b|[Dd]oğru cevap|\b[Ss]oruda\b|[Ss]oru kökü|sorunun kökü|şöyle bir soru|[Yy]anlış seçenek")  # re.I yok: ı/i eşlemesi "şikâyet"e takılıyordu


YANLIS_SIK = re.compile(r"(?:^|(?<=[;:] ))[^;:]*? çıkmış sınavda yanlış şık olarak sorulmuştur")


def _yanlis_sik(t: str) -> str:
    """H802: V1 uyarısındaki "X ifadesi çıkmış sınavda yanlış şık olarak sorulmuştur" şık okur → "bu ayrım çıkmış sınavda sorulmuştur"."""
    def r(m):
        x = m.group(0)[: -len(" çıkmış sınavda yanlış şık olarak sorulmuştur")]
        if m.start() > 0:   # öncesinde bilgi cümlesi var (";" sonrası)
            return "bu ayrım çıkmış sınavda sorulmuştur"
        x = re.sub(r" (ifadesi|söyleyen ifade)$", "", x)
        return f"{x} doğru değildir; bu tuzak çıkmış sınavda sorulmuştur"
    t = YANLIS_SIK.sub(r, t.strip())
    t = re.sub(r"[;,] (yanıt|cevap) hepsidir\.?$", ".", t, flags=re.I)   # şık okuma artığı
    if len(t.split()) > CUMLE_UST:   # uzun uyarıda genel önek atılır (rozet çıkmışı zaten gösterir)
        t = re.sub(r"^Bu bilgi (çıkmış|geçmiş) sınav\w* sorulmuştur:\s*", "", t)
    return t[:1].upper() + t[1:]


def _v1_uyari(k: str) -> dict[str, list[dict]]:
    """Doğrulanmış çıkmışın V1'deki cümleleri: kimliği taşıyan uyarı cümlesi (H66; denetçiden geçmiş, özgün)."""
    f = kaynak(k) / "anlatim/v2/konusma_v2.json"
    v1 = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {"bolumler": []}
    m: dict[str, list[dict]] = collections.defaultdict(list)
    for b in v1["bolumler"]:
        for p in b["paragraflar"]:
            for c in p["cumleler"]:
                for i in c.get("cikmis") or []:
                    m[i].append({"ses": c["ses"], "ekran": c["ekran"], "sayfa": (c.get("slayt") or {}).get("sayfa") or p["sayfa"]})
    return m


def _cikmis_uyari(k: str, d: dict, plan: dict, satir: dict) -> None:
    """H66 betikle (H795): yazarın genel "Bu bilgi çıkmış sınavda sorulmuştur." cümlesi V1'in özgün uyarısıyla değişir; yazarın
    hiç işaretlemediği doğrulanmış çıkmışın V1 uyarı cümlesi aynı sayfanın paragrafına eklenir. Yazar uyarı uydurmaz."""
    v1 = _v1_uyari(k)
    P = [p for b in d["bolumler"] for p in b["paragraflar"]]
    for p in P:
        cs = p["cumleler"]
        for j, c in enumerate(cs):
            if GENEL_CIKMIS.match(c["ses"]):
                ids = (cs[j - 1].get("cikmis") if j else []) or c.get("cikmis") or []
                u = next((v1[i][0] for i in ids if v1.get(i)), None)
                if u:
                    t = u["ses"]
                    ay = next((x for x in (";", ":") if x in t), None)
                    if len(t.split()) > CUMLE_UST - 6 and ay:   # uzun V1 uyarısı (normalle kelime ekleyebilir) iki cümle (H798)
                        a_, b_ = t.split(ay, 1)
                        t = b_.strip()[:1].upper() + b_.strip()[1:]
                    t = _yanlis_sik(t)
                    c.update(ses=t, ekran=t, cikmis=list(ids))
                    if j:
                        cs[j - 1]["cikmis"] = []
    for p in P:   # H802: hangi yoldan gelirse gelsin şık dili kalmaz
        for c in p["cumleler"]:
            c["ses"] = _yanlis_sik(c["ses"]); c["ekran"] = _yanlis_sik(c["ekran"])
    km = plan.get("cikmis_kume") or {}
    var = {km.get(i, i) for p in P for c in p["cumleler"] for i in c.get("cikmis") or []}
    for i in plan["dogrulanmis_cikmis"]:
        if km.get(i, i) in var or not v1.get(i):
            continue
        u = v1[i][0]
        var.add(km.get(i, i))
        hedef = [p for p in P if p.get("tur") is None and p["sayfa"] == u["sayfa"]] or \
            sorted([p for p in P if p.get("tur") is None], key=lambda p: abs(p["sayfa"] - u["sayfa"]))[:1]
        if hedef:
            # V1 uyarısı 22 kelimeyi aşıyorsa noktalı virgülden iki cümleye bölünür; kimlik son cümlede (H798)
            us = _yanlis_sik(u["ses"])
            ps = [us]
            ay = next((x for x in (";", ":") if x in us), None)
            if len(us.split()) > CUMLE_UST - 6 and ay:
                a_, b_ = us.split(ay, 1)
                bb = b_.strip()[:1].upper() + b_.strip()[1:]
                # ":" öncesi genel önektir, atılır; ";" öncesi bilginin kendisidir, korunur (H802: "bu ayrım…" tek başına kalmaz)
                ps = [bb] if ay == ":" else [a_.strip() + ".", bb]   # genel önek atılır: rozet zaten gösterir, yinelenince birleşip uzuyordu
            for j, t in enumerate(ps):
                hedef[0]["cumleler"].append({"ses": t, "ekran": t, "duzey": 0, "vurgu": [], "slayt_adim": None,
                                             "cikmis": [i] if j == len(ps) - 1 else [], "spot": None, "ogrenci": None,
                                             "hoca": None, "slayt": None})


def _yineleme_coz(d: dict) -> None:
    """Birebir yinelenen cümle (kapı H683, ≥25 harf): tablo satırlarında aynı kısa hüküm farklı satır için doğal olarak
    tekrarlar; bilgi kaybetmemek için önceki cümleyle birleştirilir ("İlk seçenek X'tir, bazen aminoglikozit de eklenir.").
    Aynı paragrafta art arda birebir tekrar düşürülür. Geçmiş soru giriş kalıbı çeşitlenir."""
    gor: set[str] = set()
    n_gecmis = 0
    for b in d["bolumler"]:
        for p in b["paragraflar"]:
            yeni = []
            for c in p["cumleler"]:
                if GECMIS_GIRIS.match(c["ses"]):
                    t = GECMIS_CESIT[n_gecmis % len(GECMIS_CESIT)]; n_gecmis += 1
                    c["ses"] = c["ekran"] = t
                n = " ".join(c["ses"].lower().split())
                if len(n) >= 25 and n in gor:
                    if yeni and " ".join(yeni[-1]["ses"].lower().split()) == n:
                        # aynı uyarı cümlesi iki ayrı çıkmış için gelebilir: düşerken kimlik kaybolmaz (H798)
                        yeni[-1]["cikmis"] = list(dict.fromkeys((yeni[-1].get("cikmis") or []) + (c.get("cikmis") or [])))
                        continue
                    if yeni and len(yeni[-1]["ses"].split()) + len(c["ses"].split()) <= 26:
                        o = yeni[-1]
                        ek = {"İ": "i", "I": "ı"}.get(c["ses"][0], c["ses"][0].lower()) + c["ses"][1:]  # Türkçe küçük harf
                        o["ses"] = o["ses"].rstrip(".!? ") + ", " + ek
                        o["ekran"] = o["ses"] if len(o["ses"].split()) <= 28 else o["ekran"]
                        o["cikmis"] = (o.get("cikmis") or []) + (c.get("cikmis") or [])
                        gor.add(" ".join(o["ses"].lower().split()))
                        continue
                gor.add(n)
                yeni.append(c)
            p["cumleler"] = yeni


def _paragraf_bol(d: dict) -> None:
    """Klip birimi paragraftır: PARAGRAF_UST kelimeyi aşan paragraf cümle sınırından ardışık parçalara bölünür (aynı sayfa ve tür).
    k3-31 klinikte 562 kelimelik tablo paragrafı tek klipte GPU belleğini aştı (H796); kısa klip metin takibini de kolaylaştırır."""
    for b in d["bolumler"]:
        yeni = []
        for p in b["paragraflar"]:
            parca, w = [], 0
            for c in p["cumleler"]:
                n = len(c["ses"].split())
                if parca and w + n > PARAGRAF_UST:
                    yeni.append({**{k: v for k, v in p.items() if k != "cumleler"}, "cumleler": parca}); parca, w = [], 0
                parca.append(c); w += n
            if parca:
                yeni.append({**{k: v for k, v in p.items() if k != "cumleler"}, "cumleler": parca})
        b["paragraflar"] = yeni


# ---------------------------------------------------------------- kapı
def hece(w: str) -> int:
    return max(1, len(re.findall(r"[aeıioöuüâîû]", w.lower())))


def atesman(cumleler: list[str]) -> float:
    W = [w for c in cumleler for w in re.findall(r"[\wçğıöşüÇĞİÖŞÜ]+", c)]
    if not W:
        return 0.0
    return 198.825 - 40.175 * (sum(hece(w) for w in W) / len(W)) - 2.610 * (len(W) / len(cumleler))


TEKRAR_ESIK = 0.8   # iki cümle köklerinin %80'i ortaksa aynı bilgi yinelenmiştir (kullanıcı kararı 2026-12-09: kendi içinde tekrar yok)


# H826: yazarın iç durumu (doğrulama, kaynak eksikliği, girdi/kimlik) öğrenci metnine sızamaz
IC_NOT = re.compile(r"doğrulanmamış|doğrulanmış (?:değil|çıkmış|soru|bilgi)|kaynakta (?:yok|yer alm|geçm|belirtilm|bulunm)|\bgirdide\b|"
                    r"model notu|yazar notu|\biç not|kimliği (?:verilme|bulunma|yok)|emin değilim", re.I)
KALIP_SERBEST = re.compile(r"^(tuzak|hatırla|ipucu|kısacası|birincisi|ikincisi|üçüncüsü|bu bilgi|bu konu|bu ayrıntı|sınav)", re.I)


def _kalip(C: list[dict]) -> list[str]:
    """Aynı üç sözcükle açılan ≥5 cümle = kalıp yazım (Luna: "Bu sınav bilgisi, …" ×5). Betiğin uyarı cümleleri ve serbest
    etiketler sayılmaz. Yalnız UYARI."""
    say = collections.Counter()
    for c in C:
        w = re.findall(r"\w+", c["ses"].lower())[:3]
        if len(w) == 3 and not KALIP_SERBEST.match(c["ses"].strip()):
            say[" ".join(w)] += 1
    return [f"'{a} …' ×{n}" for a, n in say.most_common(4) if n >= 5]


KAYNAK_ANMA = re.compile(r"\b(slayt\w*|pdf\w*)", re.I)   # §3.7 yasak; anlatım kapısı klinikte bunu yakalamıyordu
HATIRLA = re.compile(r"\s*Hatırla\b", re.I)   # §3.11: bilinçli tek cümlelik geri çağırma tekrar sayılmaz
BAGLAC = re.compile(r"\b(çünkü|bu yüzden|bu nedenle|oysa|ama|ancak|peki|yani|böylece|sonuçta)\b", re.I)


def _akis(C: list[dict]) -> dict:
    """§3.11 öğreten akış ölçüsü (betik, token yok): yalnız UYARI üretir, K4'ü tetiklemez."""
    n = max(1, len(C))
    L = [len(c["ses"].split()) for c in C]
    ort = sum(L) / n
    return {"soru": round(sum(c["ses"].rstrip().endswith("?") for c in C) / n, 3),
            "baglac": round(sum(bool(BAGLAC.search(c["ses"])) for c in C) / n, 3),
            "ipucu": sum(bool(re.match(r"\s*[İi]pucu\b", c["ses"])) for c in C),   # .lower() "İ"yi "i̇" yapar, eşleşmez
            "tuzak": sum(bool(re.match(r"\s*Tuzak\b", c["ses"], re.I)) for c in C),
            "hatirla": sum(bool(HATIRLA.match(c["ses"])) for c in C),
            "uzunluk_sapma": round((sum((x - ort) ** 2 for x in L) / n) ** 0.5, 1)}


HARITA = re.compile(r"\b(göreceğiz|bakacağız|ele alacağız|ayıracağız|öğreneceğiz|çözeceğiz|konuşacağız)\b", re.I)
TOPARLA = re.compile(r"^\s*(Kısacası|Özetle|Demek ki|Toparlarsak|Sonuç olarak)\b")
YAN = re.compile(r"(yan etki|kontrendike|verilmez|kullanılmaz|seçilmez|kaçınılır|toksik)", re.I)
NEDEN = re.compile(r"\b(çünkü|bu yüzden|bu nedenle|nedeni\w*|yüzünden|dolayı|için|yol açar|bağlıdır)\b", re.I)
GECIS = re.compile(r"\b(gelelim|geliyoruz|görelim|bakalım|geçelim)\b", re.I)


def _yon(d: dict) -> dict:
    """§3.12 yön verme + mekanizma bağı ölçüsü (betik, token yok, yalnız UYARI). Son tekrar ve ≤5 cümlelik bölüm hariç."""
    bol = [b for b in d["bolumler"] if not re.search(r"tekrar|özet", b["baslik"], re.I)]
    bol = [[c["ses"] for p in b["paragraflar"] if p.get("tur") not in ("vaka", "cikmis") for c in p["cumleler"]] for b in bol]
    bol = [b for b in bol if len(b) > 5]
    harita = sum(any(HARITA.search(x) for x in b[:3]) for b in bol)
    topar = sum(any(TOPARLA.match(x) for x in b[-2:]) for b in bol)
    C = [x for b in bol for x in b]
    yan = [j for j, x in enumerate(C) if YAN.search(x) and not GECIS.search(x)]
    bagli = sum(any(NEDEN.search(C[i]) for i in (j - 1, j, j + 1) if 0 <= i < len(C)) for j in yan)
    return {"bolum": len(bol), "harita": harita, "toparlama": topar, "yan_etki_cumle": len(yan),
            "mekanizma_bag": round(bagli / max(1, len(yan)), 3)}


def _tekrar(C: list[dict]) -> list[str]:
    """Ders içi tekrar: ≥6 köklü cümle, daha önceki (bitişik olmayan) bir cümleyle Jaccard ≥ TEKRAR_ESIK. "Son tekrar"
    bölümü (ders sonu özet, KLINIK_MOD §3) ve çıkmış uyarı cümleleri hariç."""
    onceki: list[set[str]] = []
    out = []
    for j, c in enumerate(C):
        if c.get("cikmis") or str(c.get("id", "")).startswith("son") or c.get("_son") or HATIRLA.match(c["ses"]):
            continue
        kk = _kokler(c["ses"])
        if len(kk) >= 6 and any(len(kk & x) / len(kk | x) >= TEKRAR_ESIK for x in onceki[:-1]):
            out.append(c["id"])
        onceki.append(kk)
    return out


def kapi(k: str) -> int:
    K = kd(k)
    D = kaynak(k)
    plan = json.loads((K / "plan.json").read_text(encoding="utf-8"))
    env = dict(os.environ, MEDS_METIN_MAX_W="400000", MEDS_CAPA_BOS_TAVAN="1.0")
    r = subprocess.run([sys.executable, str(MEDS / "scripts/hat/tam_hat/anlatim_kapi.py"), str(K), "--sayfalar", str(D / "sayfalar.json"),
                        "--key", taban(k)], capture_output=True, text=True, env=env, cwd=MEDS)
    hata = [l for l in r.stdout.splitlines() if l.startswith("[")]
    d = json.loads((K / "konusma_v2.json").read_text(encoding="utf-8"))
    atla = json.loads((K / "atlanan.json").read_text(encoding="utf-8")) if (K / "atlanan.json").exists() else {}
    sayf = json.loads((D / "sayfalar.json").read_text(encoding="utf-8"))
    anlatilan = {p["sayfa"] for b in d["bolumler"] for p in b["paragraflar"]}
    for s in sorted(int(x) for x in sayf):
        if s not in anlatilan and str(s) not in atla:
            hata.append(f"[kapsam] s{s} anlatılmadı ve 'atla' gerekçesi yok")
    C = [c for b in d["bolumler"] for p in b["paragraflar"] for c in p["cumleler"]]
    km = plan.get("cikmis_kume") or {}
    var = {i for c in C for i in c.get("cikmis") or []}
    vark = {km.get(i, i) for i in var}
    for i in plan["dogrulanmis_cikmis"]:
        if km.get(i, i) not in vark:
            hata.append(f"[cikmis] doğrulanmış çıkmış {i} derste işaretlenmedi")
    # H824: aynı çıkmış (küme) iki ayrı paragrafta anlatılmaz; çıkmış paragrafları birbirinin tekrarı olamaz
    yer = collections.defaultdict(set)
    for bi, b in enumerate(d["bolumler"]):
        for pi, p in enumerate(b["paragraflar"]):
            if p.get("tur") != "cikmis":
                continue
            for c in p["cumleler"]:
                for i in c.get("cikmis") or []:
                    yer[km.get(i, i)].add((bi, pi))
    for k_, y in yer.items():
        if len(y) > 1:
            hata.append(f"[cikmis_tekrar] aynı çıkmış ({k_}) {len(y)} ayrı paragrafta anlatılıyor — tek kez anlatılır (H824)")
    kml = plan.get("cikmis_kumeleri")
    if kml is not None:   # H824 sonrası hazırlanan derslerde: kimlik zorunlu, küme tekil, anlatılmayan raporlanır
        ters = {x: r for r, ks in kml.items() for x in [r] + ks}
        anl = collections.defaultdict(list)
        for b in d["bolumler"]:
            for p in b["paragraflar"]:
                if p.get("tur") != "cikmis":
                    continue
                ks = p.get("kaynak_cikmis") or []
                if not ks:
                    hata.append(f"[cikmis_kimlik] s{p['sayfa']} çıkmış paragrafı banka kimliği taşımıyor ('## S: <s> cikmis <id,...>', H824)")
                for x in ks:
                    if x not in ters:
                        hata.append(f"[cikmis_kimlik] s{p['sayfa']} '{x}' bu derse verilen çıkmışlardan değil (H824)")
                    else:
                        anl[ters[x]].append(p["sayfa"])
        for r, ss in anl.items():
            if len(ss) > 1:
                hata.append(f"[cikmis_tekrar] {r} (kopyalarıyla) {len(ss)} çıkmış paragrafında anlatılıyor: s{ss} — tek kez (H824)")
        # H824: farklı banka soruları aynı bilgiyi yoklar → aynı bilgi cümlesi iki çıkmış paragrafında (k3-01 s10/s57 ishal süresi)
        govde = lambda t: re.split(r"[,;]\s*bu (?:bilgi|ayrım|tuzak)\b", t)[0]   # betiğin eklediği yıl uyarısı kuyruğu
        S = [(pi, c["id"], _jet(govde(c["ses"]))) for pi, p in enumerate(p for b in d["bolumler"] for p in b["paragraflar"])
             if p.get("tur") == "cikmis" for c in p["cumleler"]
             if len(govde(c["ses"]).split()) >= 7 and not re.match(r"^(Bu bilgi|.{0,60}sorulmuştur\.?$)", govde(c["ses"]))]
        for a in range(len(S)):
            for b_ in range(a + 1, len(S)):
                if S[a][0] != S[b_][0] and len(S[a][2] & S[b_][2]) / len(S[a][2] | S[b_][2]) >= 0.75:
                    hata.append(f"[cikmis_tekrar] {S[a][1]} ve {S[b_][1]}: aynı bilgi iki çıkmış paragrafında — sonrakinde kısa gönderme yap (H824)")
        eks = [r for r in kml if r not in anl]
        if eks:
            print(f"[cikmis_kapsam] UYARI: verilen {len(kml)} tekil çıkmıştan {len(eks)} anlatılmadı: {eks[:10]}")
    cp = [(p["cumleler"][0]["id"], _jet(" ".join(c["ses"] for c in p["cumleler"])))
          for b in d["bolumler"] for p in b["paragraflar"] if p.get("tur") == "cikmis" and p["cumleler"]]
    for a in range(len(cp)):
        for b_ in range(a + 1, len(cp)):
            x, y = cp[a][1], cp[b_][1]
            if x and y and len(x & y) / len(x | y) >= 0.6:
                hata.append(f"[cikmis_tekrar] çıkmış paragrafları {cp[a][0]} ve {cp[b_][0]} birbirinin tekrarı (Jaccard ≥0.6, H824)")
    bil = set(plan["dogrulanmis_cikmis"])
    for i in var - bil:
        hata.append(f"[cikmis] {i} doğrulanmış çıkmış değil — [ç:] yalnız doğrulanmış kimlik (H96)")
    vaka = [p for b in d["bolumler"] for p in b["paragraflar"] if p.get("tur") == "vaka"]
    if len(vaka) < len(plan["parcalar"]):
        hata.append(f"[vaka] klinik vaka paragrafı {len(vaka)} < parça {len(plan['parcalar'])} (her parça ≥1 vaka)")
    for b in d["bolumler"]:
        if re.search(r"tekrar|özet", b["baslik"], re.I):
            for p in b["paragraflar"]:
                for c in p["cumleler"]:
                    c["_son"] = True
    us = [c["id"] for c in C if CIKMIS_USLUP.search(c["ses"])]
    if us:
        hata.append(f"[cikmis_uslup] {len(us)} cümle çıkmışı okuyor (kök/şık/banka dili; KLINIK_MOD §5, H802): {us[:8]}")
    sl = [c["id"] for c in C if KAYNAK_ANMA.search(c["ses"])]
    if sl:
        hata.append(f"[uslup] {len(sl)} cümle kaynağı anıyor ('slaytta/PDF'te', KLINIK_MOD §3.7): {sl[:8]}")
    ic = [c["id"] for c in C if IC_NOT.search(c["ses"])]
    if ic:
        hata.append(f"[ic_not] {len(ic)} cümle iç süreç/doğrulama dilini öğrenciye taşıyor (\"doğrulanmamış\", \"kaynakta yok\", \"girdide\"; "
                    f"bilgi ya anlatılır ya atlanır, durumu yazılmaz — H826): {ic[:8]}")
    tek = _tekrar(C)
    if tek:
        hata.append(f"[tekrar] {len(tek)} cümle derste daha önce söylenmiş bilgiyi yineliyor (≥%{int(TEKRAR_ESIK*100)} ortak kök): {tek[:8]}")
    uzun = [c["id"] for c in C if len(c["ses"].split()) > CUMLE_UST]
    if uzun:
        hata.append(f"[okunus] {len(uzun)} cümle {CUMLE_UST} kelimeden uzun: {uzun[:8]}")
    at = atesman([c["ses"] for c in C])
    bol = [(b["baslik"], atesman([c["ses"] for p in b["paragraflar"] for c in p["cumleler"]])) for b in d["bolumler"]]
    zor = [f"{a} ({v:.0f})" for a, v in bol if v < ATESMAN_ALT - 10]
    if at < ATESMAN_ALT:
        hata.append(f"[zorluk] Ateşman {at:.1f} < {ATESMAN_ALT} (kolay–orta hedef)")
    if zor:
        hata.append(f"[zorluk] zor bölümler (Ateşman < {ATESMAN_ALT - 10:.0f}): {zor[:6]}")
    w = sum(len(c["ses"].split()) for c in C)
    rapor = {"ders": k, "kelime": w, "dk": round(w / 120), "cumle": len(C), "ort_cumle": round(w / max(1, len(C)), 1),
             "atesman": round(at, 1), "vaka": len(vaka), "cikmis_paragraf": sum(1 for b in d["bolumler"] for p in b["paragraflar"] if p.get("tur") == "cikmis"),
             "atlanan": atla, "hata": len(hata), "akis": (ak := _akis(C)), "yon": (yo := _yon(d))}
    for h in hata[:80]:
        print(h)
    uy = [f"soru oranı {ak['soru']:.0%} < %5"] * (ak["soru"] < 0.05) + [f"bağlaç oranı {ak['baglac']:.0%} < %20"] * (ak["baglac"] < 0.2) \
        + [f"ipucu {ak['ipucu']} < vaka {len(vaka)}"] * (ak["ipucu"] < len(vaka))
    uy += [f"bölüm haritası {yo['harita']}/{yo['bolum']}"] * (yo["harita"] < yo["bolum"] * 0.8) \
        + [f"bölüm toparlaması {yo['toparlama']}/{yo['bolum']}"] * (yo["toparlama"] < yo["bolum"] * 0.8) \
        + [f"yan etki/kontrendikasyonda neden bağı {yo['mekanizma_bag']:.0%} < %50"] * (yo["mekanizma_bag"] < 0.5)
    kal = _kalip(C)
    uy += [f"kalıp açılış {', '.join(kal)} (cümleyi konunun adıyla aç)"] * bool(kal)
    if etiket(k) and at < ATESMAN_HEDEF:
        uy.append(f"Ateşman {at:.1f} < hedef {ATESMAN_HEDEF:.0f} (ayrıntıyı atma; uzun cümleyi böl, terimi gündelik sözle aç)")
    if uy:
        print(f"[akis] UYARI (§3.11–3.12, HATA değil): {'; '.join(uy)}")
    # uyarılar rapora da yazılır: yazar/denetçi ajan konsol çıktısını değil bu dosyayı okur (H827)
    rapor["uyari"] = uy
    rapor["cikmis_anlatilmayan"] = eks if kml is not None else []
    (K / "kapi_rapor.json").write_text(json.dumps(rapor, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"KLİNİK KAPI {k}: {len(hata)} HATA · {w} kelime ≈ {w // 120} dk · Ateşman {at:.1f} · vaka {len(vaka)}")
    return 1 if hata else 0


def _ajan_yayin_on_kosul(k: str) -> None:
    """Kural 24: ajan sürümü kapı 0 HATA + yazar olmayan denetçi GEÇER + model kaydı olmadan yayına gitmez (H827)."""
    K, e, eksik = kd(k), etiket(k), []
    r = json.loads((K / "kapi_rapor.json").read_text(encoding="utf-8")) if (K / "kapi_rapor.json").exists() else {}
    if r.get("hata") != 0 or (K / "kapi_rapor.json").stat().st_mtime < (K / "konusma_v2.json").stat().st_mtime:
        eksik.append("kapı 0 HATA değil ya da metinden eski (klinik.py kapi)")
    dn = K / f"denetim_{e}.json"
    if not dn.exists() or json.loads(dn.read_text(encoding="utf-8")).get("karar") != "GEÇER":
        eksik.append(f"{dn.name} karar=GEÇER yok (K5: yazar olmayan denetçi)")
    elif dn.stat().st_mtime < (K / "konusma_v2.json").stat().st_mtime:
        eksik.append(f"{dn.name} metinden eski — son düzeltmeden sonra denetim yinelenir")
    aj = K / "ajan.json"
    if not aj.exists() or not (json.loads(aj.read_text(encoding="utf-8")).get("model") or "").strip():
        eksik.append('ajan.json yok/boş ({"ajan": "<etiket>", "model": "<tam model adı>", "tarih": "YYYY-AA-GG"})')
    if eksik:
        sys.exit(f"{k}: yayın ön koşulu eksik →\n  - " + "\n  - ".join(eksik))


def istem(k: str, n: int | None) -> None:
    """Yazar talimatı + parça girdisi tek dosyada: araçsız modele (ChatGPT) yapıştırılır ya da Codex'e tek yol olarak verilir."""
    K = kd(k)
    plan = json.loads((K / "plan.json").read_text(encoding="utf-8"))
    yazar = (MEDS / "docs/KLINIK_YAZAR.md").read_text(encoding="utf-8")
    dizin = (K / "icindekiler.md").read_text(encoding="utf-8")
    for i in ([n] if n else range(1, len(plan["parcalar"]) + 1)):
        g = (K / f"parca_{i:02d}.girdi.md").read_text(encoding="utf-8")
        png = re.findall(r"(\S+\.png)", g)
        L = [f"# GÖREV: {plan['baslik']} — parça {i}/{len(plan['parcalar'])} sesli ders metnini yaz",
             "Aşağıda üç bölüm var: (1) YAZAR TALİMATI, (2) SAYFA DİZİNİ, (3) PARÇA GİRDİSİ. Yalnız bunlara dayan.",
             f"Çıktın YALNIZ `parca_{i:02d}.md` içeriğidir (talimattaki biçim); açıklama, özet, kod çiti, soru ekleme.",
             (f"Bu parçada {len(png)} görsel var. Dosya okuyamıyorsan sana yüklenmiş olmalı; yüklenmemişse görseli tahmin etme, "
              f"yalnız 'Görsel içerik' satırlarını kullan ve son satıra `EKSİK GÖRSEL: <sayfa no>` yaz: " + ", ".join(Path(x).name for x in png)) if png else "",
             "", "=" * 20 + " (1) YAZAR TALİMATI " + "=" * 20, yazar,
             "=" * 20 + " (2) SAYFA DİZİNİ " + "=" * 20, dizin,
             "=" * 20 + " (3) PARÇA GİRDİSİ " + "=" * 20, g]
        (K / f"parca_{i:02d}.istem.md").write_text("\n".join(x for x in L if x is not None), encoding="utf-8")
        print(f"{K}/parca_{i:02d}.istem.md  ({len(' '.join(L).split())} kelime, görsel {len(png)})")


def yayinla(k: str, yerel: bool) -> None:
    v1 = tam_anahtar(k)
    if etiket(k):
        _ajan_yayin_on_kosul(k)
    if v1.get("dosya"):   # meta.json (V1'siz ders)
        h, f = {"deckId": v1["deckId"]}, v1["dosya"]
    else:
        h = json.loads((MEDS / f"data/sesli_anlatim/hizalama/{v1['key']}.json").read_text(encoding="utf-8"))
        f = h["dosyalar"][0]
    e = etiket(k)
    kom = [sys.executable, str(MEDS / "scripts/uretim/ogrenci_drive/sesli_yayinla.py"), "--key", yayin_anahtari(k, v1), "--no", str(v1["no"]),
           "--baslik", v1["baslik"] + (f" · Klinik mod [{e} taslağı]" if e else " · Klinik mod"), "--v2", str(kd(k)), "--deck", h["deckId"], "--pdf-yol", f["path"],
           "--pdf-ad", f["name"], "--sayfa", str(f["pages"])]
    if f.get("fileId"):
        kom += ["--file-id", f["fileId"]]
    if e:
        kom += ["--ajan", e]
    if yerel:
        kom += ["--api", "http://127.0.0.1:3000", "--yerel"]
    sys.exit(subprocess.run(kom, cwd=MEDS).returncode)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("komut", choices=["hazirla", "birlestir", "kapi", "yayinla", "istem"])
    ap.add_argument("ders", help="k3-05 ya da dış ajan sürümü k3-05-ag-<etiket>")
    ap.add_argument("parca", nargs="?", type=int, help="istem: yalnız bu parça")
    ap.add_argument("--yerel", action="store_true")
    a = ap.parse_args()
    if a.komut == "hazirla":
        hazirla(a.ders)
    elif a.komut == "birlestir":
        birlestir(a.ders)
    elif a.komut == "kapi":
        sys.exit(kapi(a.ders))
    elif a.komut == "istem":
        istem(a.ders, a.parca)
    else:
        yayinla(a.ders, a.yerel)


if __name__ == "__main__":
    main()
