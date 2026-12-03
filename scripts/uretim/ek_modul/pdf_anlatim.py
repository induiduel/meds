"""PDF anlatım modülü (ek modül tipi `pdf-anlatim`): hazır bir PDF'i EMA sesiyle baştan sona anlatır; ekranda PDF'in kendi
sayfası durur, anlatılan satırlar sayfa üstünde işaretlenir (metin takibi), alt yazı kelime kelime ilerler.

Girdi (git dışı çalışma klasörü meds_temp/ek_modul/<modül>/):
  kaynak.pdf   — anlatılan PDF
  anlatim.txt  — anlatım: `# Bölüm` başlıkları; `@çapa` = PDF'te aynen geçen kısa metin (o satırdan sonraki çapaya kadar
                 olan satırlar işaretlenir); altındaki her satır EMA'nın okuyacağı bir cümle (rakam/simge yok).
Çıktı:
  src/data/ek_moduller/<modül>/anlatim.json   — bölümler, cümleler, sayfa + satır kutuları, zamanlar
  public/ek_moduller/<modül>/sayfa/sNN.webp   — sayfa görselleri
  data/ek_moduller/ses/<modül>/tam.mp3        — tek parça ses (arka planda kesintisiz çalsın diye)

Komutlar (çalışma dizini meds/):
  python3 scripts/uretim/ek_modul/pdf_anlatim.py hazirla --modul <m>      # çapa eşleme + sayfa görselleri (ses zamanı korunur)
  bash scripts/uretim/patoloji_cozucu/cozucu_ses_gpu.sh meds/scripts/uretim/ek_modul/pdf_anlatim.py ses --modul <m>
  python3 scripts/uretim/ek_modul/pdf_anlatim.py dogrula --modul <m>      # kapı: 0 HATA
EMA DAİMA GPU'da (AGENTS kural 10); LLM kullanılmaz.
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
import hashlib, html, json, os, re, subprocess, sys, tempfile
from pathlib import Path

if os.environ.get("EMA_CIHAZ") != "cuda":
    os.environ["CUDA_VISIBLE_DEVICES"] = ""
KOK = _kok.MEDS
CALISMA = KOK.parent / "meds_temp/ek_modul"
EN_CUMLE = 26  # kelime


def yollar(m: str):
    return (CALISMA / m, KOK / "src/data/ek_moduller" / m / "anlatim.json", KOK / "public/ek_moduller" / m / "sayfa",
            KOK / "data/ek_moduller/ses" / m)


def norm(s: str) -> list[str]:
    s = s.replace("İ", "i").replace("I", "ı").lower()
    return re.findall(r"[0-9a-zçğıöşüâîû]+", s)


def oku_anlatim(yol: Path) -> list[dict]:
    bolumler, b, c = [], None, None
    for ham in yol.read_text(encoding="utf-8").splitlines():
        s = ham.strip()
        if not s:
            continue
        if s.startswith("# "):
            b = {"baslik": s[2:].strip(), "parcalar": []}
            bolumler.append(b)
        elif s.startswith("@"):
            c = {"capa": s[1:].strip(), "cumleler": []}
            b["parcalar"].append(c)
        else:
            c["cumleler"].append(s)
    return bolumler


def pdf_satirlar(pdf: Path):
    """pdftotext -bbox-layout → sayfa başına satırlar [(x0,y0,x1,y1) oranlı, kelimeler]."""
    h = subprocess.run(["pdftotext", "-bbox-layout", str(pdf), "-"], capture_output=True, text=True, check=True).stdout
    sayfalar = []
    for sm in re.finditer(r'<page width="([\d.]+)" height="([\d.]+)">(.*?)</page>', h, re.S):
        W, H = float(sm.group(1)), float(sm.group(2))
        satirlar = []
        for lm in re.finditer(r'<line xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</line>', sm.group(3), re.S):
            x0, y0, x1, y1 = (float(lm.group(i)) for i in range(1, 5))
            sozler = [html.unescape(w) for w in re.findall(r"<word[^>]*>(.*?)</word>", lm.group(5))]
            satirlar.append({"k": [round(x0 / W, 4), round(y0 / H, 4), round(x1 / W, 4), round(y1 / H, 4)], "t": " ".join(sozler)})
        sayfalar.append(satirlar)
    return sayfalar


def capalari_esle(bolumler, sayfalar):
    """Çapaları sırayla (ileri doğru) arar. Dönüş: her parçaya sayfa + satır aralığı; bulunamayanlar listesi."""
    akis = []  # (sayfa, satır, token)
    for p, sat in enumerate(sayfalar):
        for i, l in enumerate(sat):
            for t in norm(l["t"]):
                akis.append((p, i, t))
    toks = [a[2] for a in akis]
    konum, kayip = 0, []
    parcalar = [c for b in bolumler for c in b["parcalar"]]
    for c in parcalar:
        q = norm(c["capa"])
        bul = -1
        for j in range(konum, len(toks) - len(q) + 1):
            if toks[j:j + len(q) - 1] == q[:-1] and toks[j + len(q) - 1].startswith(q[-1]):
                bul = j
                break
        if bul < 0 or not q:
            kayip.append(c["capa"])
            c["_bas"] = None
            continue
        c["_bas"] = akis[bul][:2]
        konum = bul + 1
    # satır aralığı: bu çapadan bir sonraki bulunmuş çapaya kadar (aynı sayfada kalır, en çok 14 satır)
    bulunan = [c for c in parcalar if c["_bas"]]
    for n, c in enumerate(bulunan):
        p, i = c["_bas"]
        son = len(sayfalar[p])
        if n + 1 < len(bulunan):
            p2, i2 = bulunan[n + 1]["_bas"]
            if p2 == p:
                son = max(i + 1, i2)
        son = min(son, i + 14)
        c["sayfa"] = p + 1
        c["satirlar"] = [sayfalar[p][k]["k"] for k in range(i, son)]
    return kayip


def gorseller(pdf: Path, hedef: Path, n: int):
    hedef.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        subprocess.run(["pdftoppm", "-png", "-scale-to-x", "2000", "-scale-to-y", "-1", str(pdf), f"{td}/s"], check=True)
        from PIL import Image
        for f in sorted(Path(td).glob("s-*.png")):
            no = int(f.stem.split("-")[1])
            Image.open(f).convert("RGB").save(hedef / f"s{no:02d}.webp", "WEBP", quality=78, method=6)
    return sorted(hedef.glob("s*.webp"))


def ozet(b: dict) -> str:
    return hashlib.sha1("\n".join(s for c in b["parcalar"] for s in c["cumleler"]).encode()).hexdigest()[:12]


def hazirla(m: str) -> int:
    cal, cikti, sayfa_dir, _ = yollar(m)
    pdf = cal / "kaynak.pdf"
    bolumler = oku_anlatim(cal / "anlatim.txt")
    sayfalar = pdf_satirlar(pdf)
    kayip = capalari_esle(bolumler, sayfalar)
    gorseller(pdf, sayfa_dir, len(sayfalar))
    eski = json.loads(cikti.read_text()) if cikti.exists() else {}
    eski_ses = {b["id"]: b for b in eski.get("bolumler", []) if b.get("ses")}
    out = {"surum": 1, "sayfaSayisi": len(sayfalar), "oran": round(841.92 / 594.96, 4), "bolumler": []}
    for n, b in enumerate(bolumler, 1):
        bid = f"b{n:02d}"
        o = {"id": bid, "baslik": b["baslik"], "v": ozet(b), "parcalar": [
            {"sayfa": c.get("sayfa"), "satirlar": c.get("satirlar", []), "cumleler": [{"m": s} for s in c["cumleler"]]}
            for c in b["parcalar"]]}
        es = eski_ses.get(bid)
        if es and es.get("v") == o["v"]:  # ses zamanı metin değişmedikçe korunur
            o["ses"] = es["ses"]
            if "bas" in es:  # bölümün tam.mp3 içindeki başlangıcı (yoksa takip ve bölüm atlama 0. saniyeye düşer)
                o["bas"] = es["bas"]
            zl = iter(z for p in es["parcalar"] for z in (c.get("z") for c in p["cumleler"]))
            for p in o["parcalar"]:
                for c in p["cumleler"]:
                    c["z"] = next(zl, None)
        out["bolumler"].append(o)
    if eski.get("tam"):
        out["tam"] = eski["tam"]
    cikti.parent.mkdir(parents=True, exist_ok=True)
    cikti.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(f"{m}: {len(bolumler)} bölüm, {sum(len(b['parcalar']) for b in bolumler)} çapa, {len(kayip)} bulunamadı, {len(sayfalar)} sayfa")
    for k in kayip:
        print("  BULUNAMADI:", k)
    return 1 if kayip else 0


def sure(f: Path) -> float:
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)],
                                capture_output=True, text=True, check=True).stdout.strip())


def ses(m: str) -> int:
    cal, cikti, _, ses_dir = yollar(m)
    d = json.loads(cikti.read_text())
    parca_dir = cal / "ses_parca"
    parca_dir.mkdir(parents=True, exist_ok=True)
    is_ = [b for b in d["bolumler"] if not (parca_dir / f"{b['id']}-{b['v']}.mp3").exists() or not b.get("ses")]
    print(f"{m}: {len(d['bolumler'])} bölüm, {len(is_)} üretilecek", flush=True)
    if is_:
        sys.path.insert(0, str(KOK / "scripts/uretim/sesli_anlatim"))
        sys.path.insert(0, str(_kok.SCRIPTS / "uretim/ses_ortak"))
        import ema_isci as E
        import ses_metin
        okunus = ses_metin.okuyucu(modul=m)
        tts = E.model_yukle()
        for n, b in enumerate(is_, 1):
            cumleler = [c["m"] for p in b["parcalar"] for c in p["cumleler"]]
            mp3, zaman, gercek, notlar = E.parca_uret(tts, {"paragraflar": cumleler, "bolumBasi": False}, True, okunus=okunus)
            f = parca_dir / f"{b['id']}-{b['v']}.mp3"
            f.write_bytes(mp3)
            b["ses"] = {"sure": round(gercek, 2)}
            zl = iter(zaman)
            for p in b["parcalar"]:
                for c in p["cumleler"]:
                    c["z"] = next(zl)
            cikti.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
            E.log(f"[{n}/{len(is_)}] {b['id']} {b['baslik']}: {gercek:.1f} sn {notlar or ''}")
    # tek parça: bölümler art arda; her bölümün başlangıcı gerçek MP3 süresinden
    ses_dir.mkdir(parents=True, exist_ok=True)
    liste, t = [], 0.0
    for b in d["bolumler"]:
        f = parca_dir / f"{b['id']}-{b['v']}.mp3"
        b["bas"] = round(t, 3)
        liste.append(f"file '{f}'")
        t += sure(f)
    # bölüm klipleri de sunulur (H769): oynatıcı bölüm bölüm çalar; 19 MB'lık tek dosya telefonda açılmıyordu.
    # Dosya adı bölüm kimliği (b01…), adreste ?v=<bölüm özeti> → metin değişince önbellek tazelenir.
    import shutil
    for b in d["bolumler"]:
        shutil.copyfile(parca_dir / f"{b['id']}-{b['v']}.mp3", ses_dir / f"{b['id']}.tmp.mp3")
        os.replace(ses_dir / f"{b['id']}.tmp.mp3", ses_dir / f"{b['id']}.mp3")
    lf = parca_dir / "liste.txt"
    lf.write_text("\n".join(liste))
    gecici = ses_dir / "tam.tmp.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lf), "-c", "copy", str(gecici)], check=True)
    os.replace(gecici, ses_dir / "tam.mp3")
    gercek = sure(ses_dir / "tam.mp3")
    d["tam"] = {"sure": round(gercek, 2), "v": hashlib.sha1("".join(b["v"] for b in d["bolumler"]).encode()).hexdigest()[:12]}
    cikti.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
    print(f"tam.mp3: {gercek / 60:.1f} dk (bölüm toplamı {t / 60:.1f} dk)")
    return 0


def dogrula(m: str) -> int:
    cal, cikti, sayfa_dir, ses_dir = yollar(m)
    hata, uyari = [], []
    bolumler = oku_anlatim(cal / "anlatim.txt")
    d = json.loads(cikti.read_text())
    if [b["v"] for b in d["bolumler"]] != [ozet(b) for b in bolumler]:
        hata.append("anlatim.json anlatim.txt ile eşit değil → hazirla")
    for b in d["bolumler"]:
        for p in b["parcalar"]:
            if not p["sayfa"] or not p["satirlar"]:
                hata.append(f"{b['id']}: çapa PDF'te yok")
            for c in p["cumleler"]:
                s = c["m"]
                if re.search(r"[0-9%°/()\[\]*•→≠<>=+★●▲]", s):
                    hata.append(f"{b['id']}: okunmayacak simge/rakam: {s[:70]}")
                if len(s.split()) > EN_CUMLE:
                    uyari.append(f"{b['id']}: uzun cümle ({len(s.split())} kelime): {s[:60]}")
                if not c.get("z"):
                    hata.append(f"{b['id']}: ses zamanı yok → ses")
                    break
        if b.get("ses") is None:
            hata.append(f"{b['id']}: ses yok")
    if len(list(sayfa_dir.glob("s*.webp"))) != d["sayfaSayisi"]:
        hata.append("sayfa görselleri eksik")
    tam = ses_dir / "tam.mp3"
    if not tam.exists() or not d.get("tam"):
        hata.append("tam.mp3 yok")
    else:
        son = max(b["bas"] + b["ses"]["sure"] for b in d["bolumler"] if b.get("ses") and "bas" in b) if all("bas" in b for b in d["bolumler"]) else 0
        if abs(son - d["tam"]["sure"]) > 1.5:
            hata.append(f"tam.mp3 süresi ({d['tam']['sure']}) bölüm toplamıyla ({son:.1f}) tutmuyor")
    for b in d["bolumler"]:
        if not (ses_dir / f"{b['id']}.mp3").exists():
            hata.append(f"{b['id']}: bölüm klibi yok → ses")
    # sayfa kapsamı: her PDF sayfası en az bir çapayla anlatılıyor mu
    anlatilan = {p["sayfa"] for b in d["bolumler"] for p in b["parcalar"]}
    for s in range(1, d["sayfaSayisi"] + 1):
        if s not in anlatilan:
            hata.append(f"sayfa {s} hiç anlatılmıyor")
    for u in uyari[:20]:
        print("UYARI", u)
    for h in hata[:60]:
        print("HATA", h)
    print(f"{m}: {len(hata)} HATA, {len(uyari)} UYARI")
    return 1 if hata else 0


if __name__ == "__main__":
    a = sys.argv[1:]
    komut, modul = a[0], a[a.index("--modul") + 1]
    sys.exit({"hazirla": hazirla, "ses": ses, "dogrula": dogrula}[komut](modul))
