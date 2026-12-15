#!/usr/bin/env python3
"""Sesli derste okunan cümlenin PDF slaytındaki KARŞILIĞI: satır, kelime, tablo hücresi ya da resim kutusu.

pdf_hizala.py her cümleye sayfa verir; bu betik o sayfanın içine iner. PDF'in kendi kelime kutuları
(PyMuPDF get_text("words"), tablo için find_tables, resim için get_image_info) okunur ve konuşmadaki her
kelime sırası korunarak slayttaki kelimeye bağlanır. Ön yüz tahmin yürütmez; bu dosyadaki kutuları çizer.

Eşleme (cümle × sayfa kelimeleri):
  - Türkçe katlama + 5 harf kök; sayılar birebir; ≤2 harfli ve bağlaç parçaları sayılmaz.
  - Sıra korumalı en uzun ortak alt dizi (LCS): konuşma kelimesi j → slayt kelimesi k, j ve k artan.
    Tek başına geçen yaygın kelime (ör. "hücre") başka satıra sıçramaz; satır başına en az 2 eşleşme ya da
    satırın yarısı aranır (kısa satırda 1 yeter).
  - Komşu sayfalar (±1) da denenir; belirgin üstünse (1,5×) o sayfa seçilir.
  - Metin karşılığı yoksa sayfada belirgin bir resim (sayfanın %4–85'i) varsa "resim" kutusu verilir;
    o da yoksa "sayfa" (yalnız sayfa vurgusu).

Çıktı: data/sesli_anlatim/isaret/<key>.json
  { surum:1, metinHash, c: { "<paragraf i>": [ <cümle işareti> | null, … ] } }
  cümle işareti: { d: dosya, s: sayfa, t: "metin"|"tablo"|"kelime"|"resim"|"sayfa"|"ek" (H655: slaytta karşılığı yok),
                   l: [[x0,y0,x1,y1], …]          # ≥%80'i okunan madde satırları / resim kutusu (sayfa oranı 0–1)
                   w: [[b, e, x0,y0,x1,y1], …] }   # kelime kutuları; [b, e) = konuşulan kelimenin cümle içi karakter aralığı
Sunucu yalnız metinHash tutarsa gönderir (metin değişince eski işaret kendiliğinden yok sayılır).

Kullanım (PyMuPDF .venv-ocr'da):
  .venv-ocr/bin/python scripts/uretim/sesli_anlatim/pdf_isaret.py --hepsi | --key <key> [--kuru] [--zorla]
  Değişmemiş ders (aynı metinHash + hizalama + SURUM) atlanır; zamanlayıcıda (cihaz ve Oracle) ~saniyeler.
  Yerelde PDF yoksa sunucunun /api/lecture-pdf/deck/<id>/<i> ucundan .pdf_onbellek'e indirilir.
  --esik X : kapsama (metin+tablo+resim işaretli cümle oranı) bunun altındaysa çıkış kodu 1 (Kurul 2 kapısı)
3000 açık olmalı (paragraf/cümle bölmesi istemciyle birebir: GET /api/canli-ders/<key>). Yalnız CPU.
"""
from __future__ import annotations
# Konum-bağımsız kök (2026-11-16): sabit parents[N] yerine scripts/kok.py (dosya taşınsa da doğru).
import sys as _sys
from pathlib import Path as _Path
_d = _Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
if str(_d) not in _sys.path:
    _sys.path.append(str(_d))
import kok as _kok  # noqa: E402

import argparse
import hashlib
import glob
import json
import os
import re
import sys
import urllib.parse
import urllib.request
import warnings
from pathlib import Path

os.environ.setdefault("CUDA_VISIBLE_DEVICES", "")
warnings.filterwarnings("ignore")
import pymupdf  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pdf_hizala import INDIR, STOP, katla  # noqa: E402
import anlam_esle  # noqa: E402  H655: anlatım ≠ slayt metni → anlam eşlemesi

MEDS = _kok.MEDS
KOK = MEDS / "data" / "sesli_anlatim"
CIKTI = KOK / "isaret"
API = os.environ.get("MEDS_API", "http://127.0.0.1:3000")
# Üretim sunucusunun bot koruması urllib'in varsayılan kimliğini 403 ile reddediyor: açık kimlik gönderilir.
UA = {"User-Agent": "medsor-sesli-anlatim/1", **_kok.panel_basligi()}


def api_iste(url: str, timeout: int = 30) -> "urllib.request.Request":
    return urllib.request.Request(url, headers=UA)
KELIME = re.compile(r"[\wçğıöşüâîû]+", re.I)
MADDE_IMI = re.compile(r"^(?:[•●▪■◦○➢➤►▶✓✔\-–—*]|\d{1,2}[.)]|[a-zA-Z][.)])$")
GORSEL = re.compile(r"\b(görsel|görüntü|şekil|resim|fotoğraf|grafik|şema|tablo|çizim|mikrograf|kesit|plak|görürsünüz|görüyoruz|görülüyor|görülen|bakın|bakalım)", re.I)
SURUM = 14  # eşleme kuralı değişince artır: tüm dersler yeniden üretilir
MADDE_ORAN = 0.80  # slayt maddesinin en az bu kadarı okunan cümlede geçmeli (kullanıcı kuralı)
MADDE_YARI = 0.50  # ya da ≥3 ortak kökle en az yarısı (H805, kullanıcı: "PDF'te geçen her metin vurgulansın")
CUMLE_RE = re.compile(r"[.!?…]+[\"'”’)\]]*(?:\s+|$)")
BULLET_PREFIX = re.compile(r"^[^\wçğıöşüâîû]+", re.I)


def cumle_sonlari(m: str) -> list[int]:
    """canliDersStore.ts::cumleSinirlari ile birebir."""
    out: list[int] = []
    for x in CUMLE_RE.finditer(m):
        if not x.group(0):
            continue
        e = x.end()
        s = m[e:e + 1]
        if s and s != s.upper() and s == s.lower():
            continue
        if e > (out[-1] if out else 0):
            out.append(e)
        if e >= len(m):
            break
    if not out or out[-1] < len(m):
        out.append(len(m))
    return out


SAYI_SOZ = {katla(w): str(n) for n, w in ((2, "iki"), (3, "üç"), (4, "dört"), (5, "beş"), (7, "yedi"),
                                        (8, "sekiz"), (9, "dokuz"), (20, "yirmi"), (30, "otuz"), (40, "kırk"), (50, "elli"))}


SIRA_SOZ = {katla(w): str(n + 1) for n, w in enumerate("birinci ikinci üçüncü dördüncü beşinci altıncı yedinci sekizinci dokuzuncu onuncu".split())}


def kok(w: str) -> str | None:
    w = BULLET_PREFIX.sub("", w)
    k = katla(w)
    if not k:
        return None
    if k.isdigit():
        return "#" + k
    # H605: anlatım sayıyı yazıyla okur ("en az beş"), slayt rakamla yazar ("en az 5"): eşlemede aynı kök
    if k in SAYI_SOZ:
        return "#" + SAYI_SOZ[k]
    if k in SIRA_SOZ:   # H805: "İkinci aşama" ↔ slaytta "2. aşamada" (sıra sözcükleri STOP'taydı, eşleşemiyordu)
        return "#" + SIRA_SOZ[k]
    if len(k) <= 2 or k in STOP:
        return None
    return k[:5]


# H805: bileşik sayı ("yirmi beş", "yüz elli", "bin iki yüz") slayttaki rakamla (25, 150, 1200) aynı köktür. Tek başına
# "bir/altı/on/yüz/bin" çok anlamlıdır (belgisiz, "altında", "yüz" = surat): yalnız bileşiğin parçasıyken sayıdır.
_BIRLER = {katla(w): n for n, w in enumerate("sıfır bir iki üç dört beş altı yedi sekiz dokuz".split())}
_ONLAR = {katla(w): 10 * (n + 1) for n, w in enumerate("on yirmi otuz kırk elli altmış yetmiş seksen doksan".split())}
_HARF_RAKAM = re.compile(r"[^\W\d_]+|\d+")


def _sayi_birlestir(ws: list[tuple[str, int, int]]) -> list[tuple[str, int, int]]:
    """ws: (katlanmış kelime, b, e). Ardışık sayı sözcükleri tek '#N' parçasına iner; öbürleri aynen döner."""
    out, i = [], 0
    while i < len(ws):
        j, toplam, kisim, say = i, 0, 0, 0
        while j < len(ws) and (j == i or ws[j][1] - ws[j - 1][2] <= 1):
            w = ws[j][0]
            if w in _BIRLER and w != "sifir" and kisim % 10 == 0:
                kisim += _BIRLER[w]
            elif w in _ONLAR and kisim % 100 == 0:
                kisim += _ONLAR[w]
            elif w == "yuz" and kisim < 10:
                kisim = (kisim or 1) * 100
            elif w == "bin" and toplam == 0:
                toplam, kisim = (kisim or 1) * 1000, 0
            else:
                break
            j += 1
            say += 1
        if say >= 2:
            out.append(("#" + str(toplam + kisim), ws[i][1], ws[j - 1][2]))
            i = j
        else:
            out.append(ws[i])
            i += 1
    return out


def _yumusama(a: str, b: str) -> bool:
    """kitap/kitabı, çocuk/çocuğu, kalp/kalbi: son ünsüzü yumuşayan yalın sözcük ile ekli biçimi."""
    for i in (3, 4):
        if len(a) > i and len(b) > i and a[:i] == b[:i] and min(len(a), len(b)) == i + 1 \
                and frozenset((a[i], b[i])) in (frozenset("pb"), frozenset("td"), frozenset("kg")):
            return True
    return False


def _unlu_dusmesi(a: str, b: str) -> bool:
    """karın/karnı, beyin/beyni, ağız/ağzı: yalın biçimin son dar ünlüsü ekli biçimde düşer."""
    for x, y in ((a, b), (b, a)):
        if 4 <= len(x) <= 5 and x[-2] in "iu" and len(y) >= len(x) and y.startswith(x[:-2] + x[-1]):
            return True
    return False


_EK = re.compile(r"^(?:l[ae]r)?(?:[iu]|[iu]n|[ae]|[dt][ae]n?|l[ae]|l[iu]|s[iu]|[iu]n[iu]n|[iu]n[ae]|[iu]n[dt][ae]n?|[dt][iu]r|[iu][dt][iu]r|[iu]m|[iu]n[iu])?$")


def _kisa_ekli(a: str, b: str) -> bool:
    """ilaç/ilaçlar, kist/kistleri, taş/taşı: 3–4 harfli yalın sözcük + çekim eki (5 harf kök kuralı bunları ayırıyordu).
    "kan/kanal", "doku/dokuz" ek değildir, tutmaz."""
    if len(a) > len(b):
        a, b = b, a
    return 3 <= len(a) <= 4 and len(b) > len(a) and b.startswith(a) and bool(_EK.match(b[len(a):]))


def _lev1(a: str, b: str) -> bool:
    """Düzenleme uzaklığı ≤ 1 (tek harf ekleme/silme/değişme)."""
    if abs(len(a) - len(b)) > 1:
        return False
    if len(a) > len(b):
        a, b = b, a
    i = 0
    while i < len(a) and a[i] == b[i]:
        i += 1
    return a[i:] == b[i + 1:] if len(a) < len(b) else a[i + 1:] == b[i + 1:]


def benzer(a: str, b: str) -> bool:
    """İki katlanmış sözcük aynı sözcük mü (kökleri tutmadığı hâlde)? Ölçüt bilinçli dardır: yanlış yere vurgu, vurgusuzluktan
    kötüdür. (1) ünsüz yumuşaması, (2) ünlü düşmesi, (3) ≥7 harfli sözcükte ilk 8 harfte tek harflik yazım/OCR farkı
    ("glukronil"/"glukuronil", "hatalığı"/"hastalığı"); aynı boyda harf değişimi tutmaz ("nefrotik"/"nefritik")."""
    if a == b or not a or not b or a[0] == "#" or b[0] == "#":
        return a == b
    if a[0] != b[0]:   # enfeksiyon/infeksiyon, ödem/edema değil: yalnız uzun sözcükte, ilk 8 harfte tek fark
        return min(len(a), len(b)) >= 8 and _lev1(a[:8], b[:8])
    if _yumusama(a, b) or _unlu_dusmesi(a, b) or _kisa_ekli(a, b):
        return True
    if min(len(a), len(b)) >= 7:
        # yalnız harf EKSİĞİ/FAZLASI (yazım/OCR); aynı boyda harf değişimi ayrı terimdir: nefrotik ≠ nefritik
        def ek1(x: str, y: str) -> bool:
            return abs(len(x) - len(y)) == 1 and _lev1(x, y)
        return any(ek1(a[:8], b[:n]) for n in (7, 8, 9)) or any(ek1(b[:8], a[:n]) for n in (7, 8, 9))
    return False


def tokenler(metin: str, sy: "Sayfa | None" = None) -> list[tuple[str, int, int]]:
    """(kök, başlangıç, bitiş) — anlamsız parçalar atılır. `sy` verilirse kökü sayfada olmayan sözcük, sayfadaki BENZER
    sözcüğün köküne çevrilir (H805): eşleme kök eşitliğiyle yürür, benzerlik burada bir kez kurulur."""
    ws = []
    for m in KELIME.finditer(metin):
        # harf+rakam bitişik kod (MRP2, CD4): slaytta bitişik, seste "MRP iki" → iki parça, aynı konum
        for q in (_HARF_RAKAM.finditer(m.group(0)) if any(c.isdigit() for c in m.group(0)) and not m.group(0).isdigit() else (None,)):
            w = q.group(0) if q else m.group(0)
            ws.append((katla(BULLET_PREFIX.sub("", w)), m.start() + (q.start() if q else 0), m.start() + (q.end() if q else len(w))))
    out = []
    for w, b, e in _sayi_birlestir(ws):
        k = w if w.startswith("#") else kok(w)
        if not k:
            continue
        if sy is not None and k not in sy.kokset and not k.startswith("#"):
            k = sy.benzer_kok(w) or k
        out.append((k, b, e))
    if sy is not None and sy.kisaltma:
        # H805: slaytta kısaltma (TPN), seste açılımı ("tam parenteral beslenme"): baş harfleri tutan ardışık sözcükler
        # kısaltmanın köküyle ek bir parça olur (aynı konum aralığı).
        bas = [(w[:1], b, e) for w, b, e in ws if w and not w[0].isdigit()]
        for harf, k in sy.kisaltma.items():
            n = len(harf)
            for i in range(len(bas) - n + 1):
                if "".join(x[0] for x in bas[i:i + n]) == harf and k not in {q for q, _, _ in out}:
                    out.append((k, bas[i][1], bas[i + n - 1][2]))
                    break
        out.sort(key=lambda x: (x[1], x[2]))
    return out


def _ocr_tekil(ws: list) -> list:
    """H808: PDF aynı görseli üst üste birkaç kez gömebilir (görsel + maskesi/kopyası); her kopya ayrı OCR'lanınca aynı
    yazı aynı yerde 2–3 kez madde olur (kapsam sayımı şişer, "en çok iki maddede geçen kök" kanıtı hiç oluşmaz). Aynı
    sözcük aynı yerde (merkez ±3 pt) ikinci kez gelirse atılır; ilk kopyanın blok/satır düzeni (madde dizini) değişmez."""
    gorulen: dict[str, list] = {}
    out = []
    for w in ws:
        cx, cy = (w[0] + w[2]) / 2, (w[1] + w[3]) / 2
        yer = gorulen.setdefault(w[4], [])
        if any(abs(cx - x) <= 3 and abs(cy - y) <= 3 for x, y in yer):
            continue
        yer.append((cx, cy))
        out.append(w)
    return out


def ocr_kelimeler(pg: pymupdf.Page, anahtar: str) -> list:
    """Taranmış (metin katmanı olmayan) slayt: Tesseract (tur) ile kelime kutuları; sonuç önbelleğe yazılır.
    Tesseract yoksa boş döner (sayfa yalnız sayfa vurgusu alır)."""
    yol = Path(os.environ.get("PDF_ONBELLEK", str(KOK / ".pdf_onbellek"))) / "ocr" / f"{anahtar}.json"
    if yol.exists():
        return _ocr_tekil(json.loads(yol.read_text()))
    import shutil
    import subprocess
    import tempfile
    if not shutil.which("tesseract") or pg.rotation:  # döndürülmüş sayfada kırpma koordinatı ayrı tutulmaz
        return []
    # Tam sayfa değil resim kutusu kırpılır: geniş boş kenarlı sayfada Tesseract bölütleme yapamayıp boş döner
    dpi = 300
    k = 72 / dpi
    W, H = pg.rect.width, pg.rect.height
    kutular = []
    for im in pg.get_image_info():
        r = pymupdf.Rect(im["bbox"]) & pg.rect
        if r.width * r.height >= 0.04 * W * H:
            kutular.append(r)
    ws = []
    with tempfile.TemporaryDirectory() as td:
        for bi, r in enumerate(kutular[:6]):
            png = Path(td) / f"r{bi}.png"
            pg.get_pixmap(dpi=dpi, clip=r, colorspace=pymupdf.csGRAY).save(str(png))
            try:
                tsv = subprocess.run(["nice", "-n", "15", "tesseract", str(png), "-", "-l", "tur", "--psm", "3", "tsv"],
                                     capture_output=True, text=True, timeout=180,
                                     env={**os.environ, "OMP_THREAD_LIMIT": "1"}).stdout
            except Exception:
                continue
            for ln in tsv.splitlines()[1:]:
                c = ln.split("\t")
                if len(c) < 12 or c[0] != "5" or not c[11].strip() or float(c[10]) < 40:
                    continue
                x, y, w, h = (int(v) * k for v in c[6:10])
                # (x0, y0, x1, y1, kelime, blok, satır, sıra): blok = resim×10⁶ + blok×10³ + paragraf
                ws.append([r.x0 + x, r.y0 + y, r.x0 + x + w, r.y0 + y + h, c[11],
                           bi * 1_000_000 + int(c[2]) * 1000 + int(c[3]), int(c[4]), int(c[5])])
    yol.parent.mkdir(parents=True, exist_ok=True)
    yol.write_text(json.dumps(ws, ensure_ascii=False))
    return _ocr_tekil(ws)


OKUNMAYAN_DOK: list | None = None  # liste atanırsa seste adıyla geçmeyen maddeler buraya dökülür


class Sayfa:
    def __init__(self, pg: pymupdf.Page, ocr_anahtar: str | None = None):
        W, H = pg.rect.width, pg.rect.height
        self.W, self.H = W, H
        M = pg.rotation_matrix  # sayfa kendi içinde döndürülmüşse kutular görünen yöne çevrilir (pdf.js de öyle çizer)

        def n(r):
            r = pymupdf.Rect(r) * M if pg.rotation else pymupdf.Rect(r)
            return [round(r.x0 / W, 4), round(r.y0 / H, 4), round(r.x1 / W, 4), round(r.y1 / H, 4)]
        self.n = n
        # Madde: madde imiyle (•, –, 1. …) başlayan satır + aynı bloktaki devam satırları; imsiz blokta her satır
        # cümle sonuyla biter. Kelimeler (kök, madde no, kutu); madde → satır kutuları ve içerik kökü sayısı.
        self.kelimeler = []
        self.maddeler: list[dict] = []
        self._tam: dict[str, str] = {}      # katlanmış tam sözcük → kök (benzer_kok için)
        self._benzer: dict[str, str | None] = {}
        self.kisaltma: dict[str, str] = {}  # büyük harfli kısaltma (katlanmış harfler) → kök
        satirlar: dict[tuple, list] = {}
        kelimeler = pg.get_text("words")
        self.ocr = False
        if ocr_anahtar and sum(1 for w in kelimeler if kok(w[4])) < 5 and pg.get_images():
            kelimeler = ocr_kelimeler(pg, ocr_anahtar) or kelimeler
            self.ocr = kelimeler is not None and len(kelimeler) > 0
        for x0, y0, x1, y1, w, b, l, _ in kelimeler:
            satirlar.setdefault((b, l), []).append((w, (x0, y0, x1, y1)))
        onceki_blok, acik = None, None
        for (b, l), ws in sorted(satirlar.items()):
            ilk = ws[0][0]
            clean_ilk = BULLET_PREFIX.sub("", ilk)
            im = bool(MADDE_IMI.match(ilk)) or ilk != clean_ilk or bool(re.match(r"^[•●▪■◦○➢➤►▶✓✔\-–—*]\s*", ilk))
            if b != onceki_blok or im or acik is None or acik["bitti"]:
                acik = {"satirlar": [], "kok": 0, "bitti": False, "metin": [], "koks": set(), "im": im}
                self.maddeler.append(acik)
            onceki_blok = b
            r = (min(x[1][0] for x in ws), min(x[1][1] for x in ws), max(x[1][2] for x in ws), max(x[1][3] for x in ws))
            acik["satirlar"].append(r)
            mi = len(self.maddeler) - 1
            for w, box in ws:
                acik["metin"].append(w)
                # H645: PDF kelimesi boşlukla bölünür ("EKT(elektrokonvülzif"); konuşma tarafı (tokenler) KELIME ile
                # noktalamadan da böler. Aynı parçalama yapılmazsa kök "ekt(e" olur, çapa satırı tutmaz → "sayfa".
                for parca in (KELIME.findall(w) or [w]):
                    # H805: bitişik harf+rakam kodu (MRP2) seste "MRP iki" okunur → iki kök, aynı kutu
                    for alt in (_HARF_RAKAM.findall(parca) if any(c.isdigit() for c in parca) and not parca.isdigit() else [parca]):
                        k = kok(alt)
                        if k:
                            self.kelimeler.append((k, mi, box))
                            acik["kok"] += 1
                            acik["koks"].add(k)
                            self._tam.setdefault(katla(BULLET_PREFIX.sub("", alt)), k)
                            if 3 <= len(alt) <= 6 and alt.isalpha() and alt.isupper():
                                self.kisaltma.setdefault(katla(alt), k)
            acik["bitti"] = bool(re.search(r"[.!?:]$", ws[-1][0])) or im
        self.kokset = {k for k, _, _ in self.kelimeler}
        # H805 — devam grubu: PDF üreteci bir maddenin her satırını ayrı bloğa koyabilir; madde dizini (yazılmış M# çapaları
        # ona bakar) DEĞİŞMEZ, ama cümle sonuyla bitmemiş maddenin hemen altındaki imsiz, küçük harfle başlayan satır aynı
        # maddenin devamıdır ve onunla birlikte işaretlenir. grup[m] = zincirin ilk maddesi.
        self.grup = list(range(len(self.maddeler)))
        for mi in range(1, len(self.maddeler)):
            on, md = self.maddeler[mi - 1], self.maddeler[mi]
            if not (on["satirlar"] and md["satirlar"] and on["kok"] and md["kok"]) or md["im"] or on["bitti"]:
                continue
            ilk = BULLET_PREFIX.sub("", md["metin"][0])
            r0, r1 = on["satirlar"][-1], md["satirlar"][0]
            boy = max(1.0, r0[3] - r0[1])
            if ilk[:1].islower() and 0 <= r1[1] - r0[3] + 0.35 * boy and r1[1] - r0[3] <= 0.8 * boy \
                    and r1[0] < r0[2] and abs((r1[3] - r1[1]) - boy) <= 0.25 * boy:
                self.grup[mi] = self.grup[mi - 1]
        self.tablolar = []
        try:
            for t in pg.find_tables().tables:
                # slayt çerçevesi/tek kutu tablo sayılmaz: en az 2 satır × 2 sütun, dolu hücreler
                if t.row_count >= 2 and t.col_count >= 2 and sum(1 for r in t.extract() for c in r if c and c.strip()) >= 4:
                    self.tablolar.append(t.bbox)
        except Exception:
            pass
        # R# dizini kalıcıdır (yazılmış çapalar ona bakar): aynı yere üst üste konmuş görsel (maske, yinelenen yerleşim)
        # listede kalır ama tekil_resim'e girmez; dökümde ve otomatik seçimde yalnız tekiller görünür (2026-10-25).
        self.resimler = []
        self.tekil_resim: list[int] = []
        self.zemin = None  # sayfanın %85'inden büyük görsel (taranmış slayt/arka plan): yalnız şekil çapasında yedek
        alan = W * H
        for im in pg.get_image_info():
            x0, y0, x1, y1 = im["bbox"]
            x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
            a = max(0, x1 - x0) * max(0, y1 - y0)
            if 0.04 * alan <= a <= 0.85 * alan:
                b = (x0, y0, x1, y1)
                if not any(kesisim_orani(b, self.resimler[i]) >= 0.9 for i in self.tekil_resim):
                    self.tekil_resim.append(len(self.resimler))
                self.resimler.append(b)
            elif a > 0.85 * alan:
                self.zemin = (round(W * 0.04, 2), round(H * 0.04, 2), round(W * 0.96, 2), round(H * 0.96, 2))
        # Yazının arkasındaki şablon/kart zemini resim değildir (H59: yazı slaytı bütünüyle "resim" diye işaretleniyordu):
        # içinde ≥8 metin kelimesi olan görsel kutusu tekil resim listesinden çıkar (dizin kalıcı, yalnız seçilmez).
        def _yazi_say(b):
            return sum(1 for _, _, w in self.kelimeler if b[0] <= (w[0] + w[2]) / 2 <= b[2] and b[1] <= (w[1] + w[3]) / 2 <= b[3])
        # H572 (2026-11-15): etiketli slayt görseli (kanama yerleşim şeması gibi) yazı sayısı yüzünden "resim" listesinden
        # çıkıp lazer sayfaya düşüyor, şekil çapası K1 hatası veriyordu. Ölçüt: aynı görsel kutusu en az 8 kelime taşısa
        # bile kutu alanının ≥%25'i ve tek görselse (sayfada başka yazı bloğu yoksa) slaytın kendi görselidir → resim sayılır.
        # Şablon/kart zemini görseli (yazının arkasındaki) genelde ≥%40 kelime taşır ve sayfanın %85'i kadar büyüktür.
        if not self.ocr:
            self.tekil_resim = [i for i in self.tekil_resim if _yazi_say(self.resimler[i]) < 8]
        # tam sayfa görsel ancak slaytın kendisiyse (taranmış, metin katmanı az ya da OCR) zemin yedeğidir; yazılı slaytın
        # arkasındaki şablon görseli değil
        if self.zemin and len(self.kelimeler) >= 15 and not self.ocr:
            self.zemin = None
        # Metinsiz/az metinli tam slayt görseli ya da diyagramı (şema, anatomi, radyoloji)
        if not self.resimler and (not self.kelimeler or len(self.kelimeler) < 15) and pg.get_image_info():
            self.resimler.append((round(W * 0.04, 2), round(H * 0.04, 2), round(W * 0.96, 2), round(H * 0.96, 2)))
            self.tekil_resim = [0]

    def benzer_kok(self, w: str) -> str | None:
        """Sayfada kökü tutmayan ama aynı sözcük olan (benzer) kelimenin kökü; yoksa None. Birden çok aday → None (tahmin yok)."""
        if w not in self._benzer:
            ad = {k for t, k in self._tam.items() if benzer(w, t)}
            self._benzer[w] = next(iter(ad)) if len(ad) == 1 else None
        return self._benzer[w]

    def genislet(self, ms: set[int]) -> set[int]:
        """Madde kümesi → devam satırlarıyla (aynı grup) birlikte."""
        g = {self.grup[m] for m in ms}
        return {m for m in range(len(self.maddeler)) if self.grup[m] in g and self.maddeler[m]["kok"]} | set(ms)

    def tabloda(self, r) -> bool:
        cx, cy = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2
        return any(t[0] <= cx <= t[2] and t[1] <= cy <= t[3] for t in self.tablolar)


def lcs(a: list[str], b: list[str]) -> list[tuple[int, int]]:
    n, m = len(a), len(b)
    if not n or not m:
        return []
    D = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        ai, Di, Dn = a[i], D[i], D[i + 1]
        for j in range(m - 1, -1, -1):
            Di[j] = Dn[j + 1] + 1 if ai == b[j] else max(Dn[j], Di[j + 1])
    out, i, j = [], 0, 0
    while i < n and j < m:
        if a[i] == b[j]:
            out.append((i, j))
            i += 1
            j += 1
        elif D[i + 1][j] >= D[i][j + 1]:
            i += 1
        else:
            j += 1
    return out


def c_oran(c: int, n: int) -> float:
    return c / n if n else 0.0


def okunan_maddeler(tk: list, sy: Sayfa) -> tuple[set[int], set[int]]:
    """(anlatılan, tam): cümlede geçen maddeler ve ≥%80'i okunanlar. Devam satırları (grup) birlikte ölçülür: madde üç
    satıra bölünmüşse oran üç satırın toplam kökü üzerinden hesaplanır, tutarsa üçü de işaretlenir (H805)."""
    S = {k for k, _, _ in tk}
    ilk3 = {k for k, _, _ in tk[:3]}
    anlatilan, tam = set(), set()
    birim: dict[int, list[int]] = {}
    for m, md in enumerate(sy.maddeler):
        if md["koks"]:
            birim.setdefault(sy.grup[m], []).append(m)
    for uyeler in birim.values():
        for kume in ([[m] for m in uyeler] + ([uyeler] if len(uyeler) > 1 else [])):
            ks = set().union(*(sy.maddeler[m]["koks"] for m in kume))
            d = len(ks & S)
            oran = d / len(ks)
            # tek kelimelik madde (başlık: "Patoloji:") ancak cümle o kelimeyle açılıyorsa
            if d >= 3 or (d >= 2 and oran >= 0.3) or (len(ks) == 1 and ks <= ilk3):
                anlatilan.update(kume)
                # H805: maddenin yarısını ≥3 kökle okuyan cümle de satırı işaretler (eskiden yalnız dağınık kelime kutusu)
                if oran >= MADDE_ORAN or (d >= 3 and oran >= MADDE_YARI):
                    tam.update(kume)
    return anlatilan, tam


def eslestir(cumle: str, sy: Sayfa):
    """Kelime eşlemesi: önce sıra korumalı (LCS), sonra madde içinde sırasız ortak kökler (anlatım slaytı başka sırayla
    anlatabilir). Madde zemini yalnız maddenin farklı köklerinin ≥%80'i cümlede geçiyorsa; kelime işareti yalnız
    gerçekten anlatılan maddede (≥2 farklı ortak kök ve maddenin en az %30'u, ya da ≥3 ortak kök)."""
    tk = tokenler(cumle, sy)
    if not tk or not sy.kelimeler:
        return 0, None
    anlatilan, tam = okunan_maddeler(tk, sy)
    if not anlatilan:
        return 0, None
    # konuşulan kelime → slayt kelimesi: LCS çiftleri öncelikli, kalanlar ilk boş eşiyle (her iki taraf tekil)
    es = [(i, j) for i, j in lcs([k for k, _, _ in tk], [k for k, _, _ in sy.kelimeler]) if sy.kelimeler[j][1] in anlatilan]
    kul_i, kul_j = {i for i, _ in es}, {j for _, j in es}
    for j, (k, m, _) in enumerate(sy.kelimeler):
        if m not in anlatilan or j in kul_j:
            continue
        i = next((i for i, (kk, _, _) in enumerate(tk) if kk == k and i not in kul_i), None)
        if i is not None:
            es.append((i, j)); kul_i.add(i); kul_j.add(j)
    es.sort()
    if tam:
        # H655: tam okunan maddede aradaki (slaytta birebir geçmeyen) kelimeler de sırayla kutuya bağlanır
        idx = [j for j, (_, mi, _) in enumerate(sy.kelimeler) if mi in tam]
        yer = {j: q for q, j in enumerate(idx)}
        dol = anlam_esle.w_doldur(tk, [sy.kelimeler[j] for j in idx], [(i, yer[j]) for i, j in es if j in yer])
        if dol:
            es = [(i, idx[q]) for i, q in dol]
    w = [[tk[i][1], tk[i][2], *sy.n(sy.kelimeler[j][2])] for i, j in es]
    l, tablo = [], 0
    for m in sorted(tam):
        for r in sy.maddeler[m]["satirlar"]:
            tablo += sy.tabloda(r)
            l.append(sy.n(r))
    tur = "tablo" if l and tablo * 2 >= len(l) else "metin" if l else "kelime"
    return len(es), {"t": tur, "l": l, "w": w}


def madde_kokleri(sy: Sayfa, m: int) -> list[str]:
    return [k for k, mi, _ in sy.kelimeler if mi == m]


def capa_maddeleri(sy: Sayfa, satirlar: list[str]) -> set[int]:
    """Yazarın kaynak.md'den birebir kopyaladığı satır(lar) → PDF maddeleri. kaynak.md ile PDF metni küçük farklar
    taşıyabilir (OCR, bölünmüş satır): satırın köklerinin ≥%80'ini ardışık maddelerde toplayan en kısa aralık seçilir."""
    out: set[int] = set()
    for st in satirlar:
        hedef = [k for k, _, _ in tokenler(st, sy)]
        if not hedef:
            continue
        en = None
        for a in range(len(sy.maddeler)):
            kok_say: list[str] = []
            for b in range(a, min(a + 4, len(sy.maddeler))):
                kok_say += madde_kokleri(sy, b)
                ort = len(lcs(hedef, kok_say))
                # H645: kısa çapa (başlık sözcüğü "Nöroplastisite") uzun maddenin parçasıysa ≥0,5 oranı tutmazdı → tüm
                # kökleri sırayla maddede geçiyorsa da kabul (en kısa aralık, ilk madde).
                if ort / len(hedef) >= MADDE_ORAN and (ort / max(1, len(kok_say)) >= 0.5 or ort == len(hedef)):
                    if en is None or (b - a, -ort) < (en[1] - en[0], -en[2]):
                        en = (a, b, ort)
                    break
        if en:
            out.update(range(en[0], en[1] + 1))
    return out


def eslestir_capa(cumle: str, sy: Sayfa, ms: set[int]):
    """Çapalı cümle: madde zemini yazarın gösterdiği maddeler; kelimeler yalnız bu maddelerde aranır."""
    tk = tokenler(cumle, sy)
    # H805: çapa tek satırı gösterir; cümle aynı sayfada başka maddeyi de baştan sona okuyorsa (≥%80) o da, maddenin devam
    # satırları da işaretlenir — eskiden yalnız çapa satırı yanıyor, okunan öteki satırlar atlanıyordu.
    ms = sy.genislet(set(ms) | (okunan_maddeler(tk, sy)[1] if tk else set()))
    idx = [j for j, (_, mi, _) in enumerate(sy.kelimeler) if mi in ms]
    es = lcs([k for k, _, _ in tk], [sy.kelimeler[j][0] for j in idx]) if tk else []
    # H655: anlatım slaytı başka sözcüklerle anlatır; ortak kökler çapa, aradakiler sırayla dağıtılır (vurgu kesintisiz)
    es = anlam_esle.w_doldur(tk, [sy.kelimeler[j] for j in idx], es) or es
    w = [[tk[i][1], tk[i][2], *sy.n(sy.kelimeler[idx[j]][2])] for i, j in es]
    l, tablo = [], 0
    for m in sorted(ms):
        for r in sy.maddeler[m]["satirlar"]:
            tablo += sy.tabloda(r)
            l.append(sy.n(r))
    return {"t": "tablo" if tablo * 2 >= len(l) else "metin", "l": l, "w": w}


def zayif_esle(cumle: str, sy: "Sayfa | None"):
    """H605 — çapasız (tasarruf kipi) genişletilmiş anlatım slaytı başka sözcüklerle anlatır; LCS eşiği (≥2 ortak kök)
    tutmaz ve cümle "sayfa"ya düşerdi. Atanan sayfada, cümledeki köklerden YALNIZ TEK maddede geçen (ayırt edici) en az
    en az ikisi (ya da bir sayı) o maddeyi gösterir; birden çok madde aday olursa en çok ortak kökü olan, eşitlikte
    işaret verilmez (tahmin yok). Tür "kelime": yalnız ortak kelimeler vurgulanır, madde zemini çizilmez."""
    if not sy or not sy.maddeler:
        return None
    tk = tokenler(cumle, sy)
    S = {k for k, _, _ in tk}
    sayac: dict[str, set[int]] = {}
    for k, mi, _ in sy.kelimeler:
        sayac.setdefault(k, set()).add(mi)
    puan: dict[int, int] = {}
    for k in S:
        ms = sayac.get(k) or set()
        if len(ms) == 1 and (k.startswith("#") or len(k) >= 5):
            m = next(iter(ms))
            puan[m] = puan.get(m, 0) + 1
    if not puan:
        return None
    sira = sorted(puan.items(), key=lambda x: -x[1])
    if len(sira) > 1 and sira[0][1] == sira[1][1]:
        return None
    m = sira[0][0]
    # tek genel kelime ("mutlaka", "belirleyen") yanlış yeri gösterir: ≥2 ayırt edici kök ya da bir sayı şart
    if sira[0][1] < 2 and not any(k.startswith("#") and sayac.get(k) == {m} for k in S):
        return None
    ks = sy.maddeler[m]["koks"]
    w, kul = [], set()
    for k, b, e in tk:
        if k not in ks:
            continue
        j = next((j for j, (kk, mi, _) in enumerate(sy.kelimeler) if kk == k and mi == m and j not in kul), None)
        if j is not None:
            kul.add(j)
            w.append([b, e, *sy.n(sy.kelimeler[j][2])])
    return {"t": "kelime", "l": [], "w": w} if w else None


def kesisim_orani(a, b) -> float:
    """İki kutunun kesişim / birleşim oranı (IoU)."""
    ix = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    k = ix * iy
    u = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - k
    return k / u if u > 0 else 0.0


def resim_kutusu(sy: Sayfa, zemin: bool = False):
    """Sayfanın en büyük tekil resim kutusu; yoksa ve zemin istenirse tam sayfa görselin kutusu."""
    tekil = [sy.resimler[i] for i in sy.tekil_resim]
    if tekil:
        return max(tekil, key=lambda b: (b[2] - b[0]) * (b[3] - b[1]))
    return sy.zemin if zemin else None


TABLO_SOZ = re.compile(r"\b(tablo|table|çizelge|sınıflama|karşılaştırma)", re.I)


def sekil_isareti(sy: Sayfa, sayfa: int, capalar: list[dict]) -> dict | None:
    """Şekil/tablo çapalı cümle: yazarın gösterdiği tablo (T#) ya da resim (R#), yoksa sayfadaki tablo/en büyük resim.
    Tablo anlatılıyorsa (çapada tablo, ya da şekil tarifinde "tablo") tür "tablo" olur; tablo PDF'te resimse kutusu R'dir."""
    tablo_mu = any(c.get("tablo") is not None and c.get("tablo") is not False for c in capalar) or \
        any(TABLO_SOZ.search(str(c.get("sekil") or "")) for c in capalar)
    for c in capalar:
        t = c.get("tablo")
        if isinstance(t, int) and not isinstance(t, bool) and 0 <= t < len(sy.tablolar):
            return {"s": sayfa, "t": "tablo", "l": [sy.n(sy.tablolar[t])], "w": []}
    tur = "tablo" if tablo_mu else "resim"
    for c in capalar:
        if c.get("kutu"):
            return {"s": sayfa, "t": tur, "l": [[round(float(v), 4) for v in c["kutu"]]], "w": []}
        if c.get("resim") is not None and 0 <= int(c["resim"]) < len(sy.resimler):
            return {"s": sayfa, "t": tur, "l": [sy.n(sy.resimler[int(c["resim"])])], "w": []}
    if tablo_mu and sy.tablolar:
        return {"s": sayfa, "t": "tablo", "l": [sy.n(t) for t in sy.tablolar], "w": []}
    rb = resim_kutusu(sy, zemin=True)
    if rb is None and sy.resimler and not tablo_mu:
        # H572 (2026-11-15): etiketli slayt görseli (kanama yerleşim şeması: kutunun içi kendi etiketleriyle dolu) tekil
        # resim listesinden eleniyor, şekil çapası sayfaya düşüyordu (cizim_kapisi K1). Sayfanın yazısı neredeyse tümüyle
        # görselin İÇİNDEyse (görselin kendi etiketleri; dışarıda ≤3 kelime) ve görsel sayfanın ≥%25'i ise slaytın şeklidir.
        en_b = max(sy.resimler, key=lambda b: (b[2] - b[0]) * (b[3] - b[1]))
        disari = sum(1 for _, _, w in sy.kelimeler
                     if not (en_b[0] <= (w[0] + w[2]) / 2 <= en_b[2] and en_b[1] <= (w[1] + w[3]) / 2 <= en_b[3]))
        if disari <= 3 and len(sy.kelimeler) <= 24:
            rb = en_b
    return {"s": sayfa, "t": tur, "l": [sy.n(rb)], "w": []} if rb else None


def cumle_capalari(metin: str, sinir: list[int], capa: list[dict]) -> list[list[dict]]:
    """v2 cümleleri (ses metni) paragraf içinde sırayla bulunur; her istemci cümlesine başlangıcı içine düşen
    çapalar verilir (iki bölme farklı olabilir: v2 cümlesi istemcide ikiye bölünebilir ya da tersi)."""
    out: list[list[dict]] = [[] for _ in sinir]
    konum = 0
    baslar = {0} | {e + len(metin[e:]) - len(metin[e:].lstrip()) for e in sinir}
    for c in capa:
        on = c.get("ses", "")[:40]
        i = j = metin.find(on, konum)
        # H805: aynı söz önceki cümlenin ORTASINDA da geçebilir ("Bunlar Gilbert, tip bir…" / "Gilbert, tip bir…") →
        # cümle başına oturan ilk eşleşme yeğlenir; yoksa eski davranış (ilk eşleşme)
        while j >= 0 and j not in baslar:
            j = metin.find(on, j + 1)
        if j >= 0:
            i = j
        if i < 0:
            continue
        konum = i + 1
        ci = next((k for k, e in enumerate(sinir) if i < e), len(sinir) - 1)
        out[ci].append(c)
    return out


class Pdf:
    def __init__(self, yol: Path):
        self.doc = pymupdf.open(yol)
        self.kimlik = hashlib.sha1(f"{Path(yol).name}:{Path(yol).stat().st_size}".encode()).hexdigest()[:16]
        self.cache: dict[int, Sayfa] = {}
        self._df: dict[str, int] | None = None

    def sayfa(self, s: int) -> Sayfa | None:
        if not 1 <= s <= self.doc.page_count:
            return None
        if s not in self.cache:
            self.cache[s] = Sayfa(self.doc[s - 1], f"{self.kimlik}_{s}")
        return self.cache[s]

    def nadir(self, k: str) -> bool:
        """Kök belgede ayırt edici mi: en çok max(2, sayfaların %12'si) sayfada geçer. "neden", "hasta", "tedavi" gibi her
        slaytta geçen sözcük tek başına kanıt olamaz (H605: tek genel kelimeyle işaret uydurulmaz)."""
        if self._df is None:
            self._df = {}
            for s in range(1, self.doc.page_count + 1):
                for q in (self.sayfa(s).kokset if self.sayfa(s) else ()):
                    self._df[q] = self._df.get(q, 0) + 1
        return self._df.get(k, 0) <= max(2, round(0.12 * self.doc.page_count))


def pdf_indir(deck_id: str, f: dict, fi: int) -> Path | None:
    """Yerelde olmayan PDF (Oracle): sunucunun ders PDF ucundan önbelleğe indirilir (Drive kimliği/adıyla eşlenir).
    Sunucu ucu boşsa (yeni ders, PDF henüz yayında değil) tam hat klasöründeki orijinal.pdf kullanılır (H623)."""
    # H655 (3. tur): sunucu ucu boş dönünce eski önbellek kopyası, hat kopyasından önce gelir; sayfa sayısı hizalamadaki
    # dosyayla tutmayan PDF reddedilir (k2-07: 72 sayfalık slayta yazılmış ders 60 sayfalık hat PDF'ine düşüp
    # 61–71. sayfalar "yalnız sayfa" kalıyordu).
    ON = Path(os.environ.get("PDF_ONBELLEK", str(KOK / ".pdf_onbellek")))
    adaylar = [_pdf_indir_api(deck_id, f, fi)]
    adaylar += sorted(ON.glob(f"{glob.escape(deck_id)}_{fi}_*.pdf"), key=lambda q: -q.stat().st_mtime)
    adaylar.append(_hat_pdf(deck_id) if fi == 0 else None)
    for y in adaylar:
        if y and y.is_file() and (not f.get("pages") or _sayfa_sayisi(y) == int(f["pages"])):
            return y
    return None


def _sayfa_sayisi(y: Path) -> int:
    try:
        with pymupdf.open(y) as d:
            return d.page_count
    except Exception:
        return -1


def _hat_pdf(deck_id: str) -> Path | None:
    m = re.search(r"k\d+-\d+", deck_id or "")
    if not m:
        return None
    p = _kok.PROJE / "meds_temp" / "ogrenci_ders" / m.group(0) / "orijinal.pdf"
    return p if p.is_file() else None


def _pdf_indir_api(deck_id: str, f: dict, fi: int) -> Path | None:
    ON = Path(os.environ.get("PDF_ONBELLEK", str(KOK / ".pdf_onbellek")))
    ON.mkdir(parents=True, exist_ok=True)
    try:
        with urllib.request.urlopen(api_iste(f"{API}/api/lecture-pdf/deck/{urllib.parse.quote(deck_id)}"), timeout=30) as r:
            dosyalar = json.load(r).get("files") or []
    except Exception:
        return None
    i = next((k for k, x in enumerate(dosyalar) if (f.get("fileId") and x.get("fileId") == f["fileId"]) or x.get("name") == f.get("name")), fi)
    if i >= len(dosyalar) or not dosyalar[i].get("available", True):
        return None
    hedef = ON / f"{deck_id}_{i}_{dosyalar[i].get('size') or 0}.pdf"
    if not hedef.exists():
        try:
            with urllib.request.urlopen(api_iste(f"{API}/api/lecture-pdf/deck/{urllib.parse.quote(deck_id)}/{i}"), timeout=180) as r:
                tmp = hedef.with_suffix(".tmp")
                tmp.write_bytes(r.read())
                os.replace(tmp, hedef)
        except Exception:
            return None
    return hedef


def imlec_yolu(cumle: str, capalar: list[dict]) -> list[list[float]]:
    """Hareketli imleç: çapadaki "yol" = [{"k": cümledeki ifade, "x":, "y": (sayfa oranı)}] → [[karakter, x, y]]
    (ifadenin cümledeki başlangıcı; ses o kelimeye gelince imleç o noktaya kayar)."""
    trk = lambda t: t.replace("İ", "i").replace("I", "ı").lower()  # uzunluk korunur (İ.lower() iki karakter olur)
    out, kucuk, konum = [], trk(cumle), 0
    for c in capalar:
        for n in c.get("yol") or []:
            k = trk(str(n.get("k") or "")).strip()
            i = kucuk.find(k, konum) if k else -1
            if i < 0 and k:
                i = kucuk.find(k)
            if i < 0:
                i = 0 if not out else -1
            if i < 0:
                continue
            konum = max(konum, i)
            v = [i, round(float(n["x"]), 4), round(float(n["y"]), 4)]
            if isinstance(n.get("r"), list) and len(n["r"]) == 4:  # o an anlatılan bölge (ince çerçeve)
                v += [round(float(z), 4) for z in n["r"]]
            out.append(v)
    out.sort(key=lambda v: v[0])
    return out


def bolge_sikilastir(yol: list[list[float]], sy: "Sayfa | None") -> list[list[float]]:
    """Yazı içeren bölgeyi (r) içindeki gerçek kelime kutularına oturtur: çizim tam anlatılan satır/hücreyi çevreler,
    komşu yapıları kapatmaz. İmleç noktası bölgenin dışındaysa bölgenin sol-ortasına çekilir."""
    if not sy:
        return yol
    for v in yol:
        if len(v) < 7:
            continue
        x0, y0, x1, y1 = v[3:7]
        ws = []
        for _, _, b in sy.kelimeler:
            n = sy.n(b)
            cx, cy = (n[0] + n[2]) / 2, (n[1] + n[3]) / 2
            if x0 <= cx <= x1 and y0 <= cy <= y1:
                ws.append(n)
        if ws:
            ux0, uy0 = min(w[0] for w in ws), min(w[1] for w in ws)
            ux1, uy1 = max(w[2] for w in ws), max(w[3] for w in ws)
            # yalnız yazı bölgesi (resim değil): kelimeler bölgenin anlamlı kısmını kaplıyorsa sıkılaştır
            if (ux1 - ux0) * (uy1 - uy0) >= 0.25 * max(1e-6, (x1 - x0) * (y1 - y0)):
                v[3:7] = [round(ux0 - 0.004, 4), round(uy0 - 0.004, 4), round(ux1 + 0.004, 4), round(uy1 + 0.004, 4)]
                x0, y0, x1, y1 = v[3:7]
        if not (x0 <= v[1] <= x1 and y0 <= v[2] <= y1):
            v[1], v[2] = round(x0 + 0.01, 4), round((y0 + y1) / 2, 4)
    return yol


def capali(cumle: str, capalar: list[dict], pdf: "Pdf | None") -> dict | None:
    isr = capali_ic(cumle, capalar, pdf)
    if isr:
        yol = imlec_yolu(cumle, capalar)
        if yol:
            isr["y"] = bolge_sikilastir(yol, pdf.sayfa(int(isr["s"])) if pdf else None)
    return isr


def capali_ic(cumle: str, capalar: list[dict], pdf: "Pdf | None") -> dict | None:
    """Yazar çapasından işaret: sayfa ve madde tahminsiz; şekil anlatılıyorsa resim + lazer."""
    if not pdf:
        return None
    sayfa = next((c.get("sayfa") for c in capalar if c.get("sayfa")), None)
    sy = pdf.sayfa(int(sayfa)) if sayfa else None
    if not sy:
        return None
    # Anlamsal çapa (2026-10-21): "madde" = Sayfa.maddeler dizinleri (capa_dok.py'nin numaraladığı M kutuları),
    # "resim" = Sayfa.resimler dizini (R kutuları), "tablo" = Sayfa.tablolar dizini (T kutuları) ya da true,
    # "kutu" = elle sayfa oranı kutu; kelime eşlemesi yalnız madde içinde.
    # Şekil/tablo anlatılıyorsa görsel önce gelir (2026-10-25): madde ya da tek ortak kelime onu ezemez.
    if any(c.get("sekil") or c.get("tablo") not in (None, False) for c in capalar):
        isr = sekil_isareti(sy, int(sayfa), capalar)
        if isr:
            return isr
        # H645: tablo metin olarak dizilmiş ama find_tables tanımamış (k2-15 s.29 prognoz tablosu): çapa satırları bu
        # sayfada tutuyorsa komşu sayfaya kaçmadan buradaki satırlar işaretlenir.
        st0 = [x for c in capalar for x in ([c["satir"]] if isinstance(c.get("satir"), str) else (c.get("satir") or [])) if x]
        ms0 = capa_maddeleri(sy, st0) if st0 else set()
        if ms0:
            return {"s": int(sayfa), **eslestir_capa(cumle, sy, ms0)}
        # çapanın sayfasında görsel yok: hizalama kayması (±1) — komşu sayfadaki görsel (R# dizini o sayfaya ait değil)
        yalin = [{k: v for k, v in c.items() if k not in ("resim", "kutu")} for c in capalar]
        for s2 in (int(sayfa) + 1, int(sayfa) - 1):
            sy2 = pdf.sayfa(s2)
            if sy2 and (sy2.tekil_resim or sy2.tablolar):
                isr = sekil_isareti(sy2, s2, yalin)
                if isr:
                    return isr
    if any(c.get("madde") for c in capalar):
        ms = {int(i) for c in capalar for i in (c.get("madde") or []) if 0 <= int(i) < len(sy.maddeler)}
        if ms:
            return {"s": int(sayfa), **eslestir_capa(cumle, sy, ms)}
    for c in capalar:
        if c.get("kutu"):
            return {"s": int(sayfa), "t": "resim", "l": [[round(float(v), 4) for v in c["kutu"]]], "w": []}
        if c.get("resim") is not None and 0 <= int(c["resim"]) < len(sy.resimler):
            return {"s": int(sayfa), "t": "resim", "l": [sy.n(sy.resimler[int(c["resim"])])], "w": []}
    # satir tek dize de yazılmış olabilir (arşiv çapaları): harf harf gezilmesin
    satirlar = [x for c in capalar for x in ([c["satir"]] if isinstance(c.get("satir"), str) else (c.get("satir") or [])) if x]
    ms = capa_maddeleri(sy, satirlar) if satirlar else set()
    if ms:
        return {"s": int(sayfa), **eslestir_capa(cumle, sy, ms)}
    # Çapalı satır eşleşemezse veya madde bulunamazsa doğrudan hedef sayfada tam metin/kelime eşlemesi yap (kurtarma)
    n, r = eslestir(cumle, sy)
    if r and n >= 1:
        return {"s": int(sayfa), **r}
    # şekil çapası yazılmamış ama cümle görseli anlatıyor ya da slayt resimden ibaret: resme git
    # H605: çapa satırı görselin İÇİNDEKİ etiketse (OCR'lı şema: "Oculomotor nerve (III)") metin eşleşmez; yazarın
    # bu sayfaya bağladığı cümle görseli anlatıyordur → lazer görsele (eskiden OCR sayfasında "sayfa"ya düşüyordu).
    if sy.tekil_resim and (GORSEL.search(cumle) or sy.ocr or satirlar or len(sy.kelimeler) < 15):
        isr = sekil_isareti(sy, int(sayfa), [{"sekil": cumle}] if TABLO_SOZ.search(cumle) else [{}])
        if isr:
            return isr
    # H655: çapa sayfası doğru ama cümle maddeyi başka sözcüklerle anlatıyor → aynı sayfada anlam eşlemesi
    if ANLAM:
        ar = anlam_isaret(cumle, pdf, int(sayfa), komsu=False)
        if ar:
            return {"s": int(sayfa), **ar[0]}
    return {"s": int(sayfa), "t": "sayfa", "l": [], "w": []}


ANLAM = os.environ.get("MEDS_ANLAM_ESLE", "1") != "0"


def anlam_isaret(cumle: str, pdf: "Pdf", s0: int, komsu: bool = True, genis: bool = False, esik: float | None = None):
    """H655: cümlenin anlamca karşılığı olan madde (bge-m3 + kelime kanıtı). Dönüş (işaret, sayfa) | None."""
    tk = tokenler(cumle)
    if len(tk) < 3:
        return None
    S = {k for k, _, _ in tk}
    adaylar = []
    sayfalar = (s0, s0 - 1, s0 + 1, s0 - 2, s0 + 2, s0 - 3, s0 + 3) if genis else (s0, s0 - 1, s0 + 1) if komsu else (s0,)
    for s in sayfalar:
        sy = pdf.sayfa(s)
        if not sy:
            continue
        for m, md in enumerate(sy.maddeler):
            if md["koks"]:
                adaylar.append((s, m, md, md["koks"], md["kok"]))
    global ANLAM
    try:
        b = anlam_esle.en_iyi_madde(cumle, adaylar, S, s0, esik=esik if esik else (0.68 if genis else None))
    except Exception as e:  # vektör servisi yoksa kelime eşlemesiyle devam (bu çalışmada bir daha denenmez)
        print(f"anlam eşlemesi kapalı ({e})", file=sys.stderr)
        ANLAM = False
        return None
    if not b:
        return None
    s, m, _ = b
    return eslestir_capa(cumle, pdf.sayfa(s), {m}), s


def baslik_satiri(sy: "Sayfa") -> int | None:
    """Slayt başlığı: ilk metinli madde (sayfanın üst %35'inde)."""
    for mi, md in enumerate(sy.maddeler):
        if md["kok"] and md["satirlar"] and md["satirlar"][0][1] / sy.H < 0.35:
            return mi
    return None


def sayfa_onar(liste: list, cumleler: list[str], capali_ci: set[int], pdfler: list, say: dict) -> None:
    """H655 (2. tur): hâlâ "yalnız sayfa" kalan cümle iki türlüdür.
    (a) Yanlış sayfa: anlatılan madde atanan sayfanın ±2–3 ötesinde → geniş pencerede, daha sıkı eşikle anlam eşlemesi
        (yazar çapası sayfayı kesin verdiyse sayfa değişmez).
    (b) Bağlam/geçiş cümlesi ("bunları karıştırmayın", "bu dallar birbirinden kopuk değildir"): kendi maddesi yoktur,
        aynı paragrafta aynı sayfada anlatılan son (yoksa sonraki) maddeye gönderme yapar → o maddenin satırları,
        kelime vurgusu olmadan. Komşu madde de yoksa cümle slayt başlığıyla anlamca örtüşüyorsa başlık satırı.
    Tahmin yok: hiçbiri tutmazsa "sayfa" kalır."""
    for ci, x in enumerate(liste):
        if not x or x.get("t") != "sayfa" or x.get("y") or x.get("z"):  # lazer yolu/çizimi olan işarete dokunulmaz
            continue
        pdf = pdfler[x["d"]] if x["d"] < len(pdfler) else None
        if not pdf:
            continue
        yeni = None
        if ANLAM:
            # yazar çapası sayfayı verdiyse yalnız çok güçlü anlam kanıtı (≥0,66) sayfayı değiştirir
            ar = (anlam_isaret(cumleler[ci], pdf, x["s"], komsu=False, esik=0.72) if ci in capali_ci  # çapa sayfası kesin: sayfa değişmez (T5)
                  else anlam_isaret(cumleler[ci], pdf, x["s"], komsu=True, genis=True, esik=0.68))
            if ar:
                yeni = {"d": x["d"], "s": ar[1], **ar[0]}
                say["anlam"] = say.get("anlam", 0) + 1
        if not yeni:
            # H805: devralmadan önce — cümle, sayfada YALNIZ bir maddede geçen ve belgede nadir bir kök taşıyorsa o maddeyi
            # anlatıyordur ("Ekstrahepatik grup mekanik tıkanmadır" → "Ekstrahepatik kolestaz"; eskiden önceki cümlenin
            # ilgisiz maddesini devralıyordu).
            sy = pdf.sayfa(x["s"])
            if sy and sy.maddeler:
                sayac: dict[str, set[int]] = {}
                for k, mi, _ in sy.kelimeler:
                    sayac.setdefault(k, set()).add(mi)
                puan: dict[int, int] = {}
                for k in {k for k, _, _ in tokenler(cumleler[ci], sy)}:
                    if len(k) >= 4 and not k.startswith("#") and len(sayac.get(k, ())) == 1 and pdf.nadir(k):
                        m = next(iter(sayac[k]))
                        puan[m] = puan.get(m, 0) + 1
                sira = sorted(puan.items(), key=lambda q: -q[1])
                if sira and (len(sira) == 1 or sira[0][1] > sira[1][1]):
                    yeni = {"d": x["d"], "s": x["s"], **eslestir_capa(cumleler[ci], sy, {sira[0][0]})}
        if not yeni and ci > 0 and ANLAM:
            # yalnız HEMEN önceki cümlenin maddesi ve ancak bu cümle o maddeyle (önceki cümleyle birlikte) anlamca
            # ilişkiliyse: "bunları karıştırmayın" türü gönderme. İlişkisiz devralma yanlış yer gösterir (H655 denetimi).
            y = liste[ci - 1]
            sy = pdf.sayfa(x["s"])
            if sy and y and y.get("d") == x["d"] and y.get("s") == x["s"] and y.get("t") in ("metin", "tablo") and y.get("l") and not y.get("_baglam"):
                ms = {mi for mi, md in enumerate(sy.maddeler) if any(abs(sy.n(r)[1] - l[1]) < 0.004 for r in md["satirlar"] for l in y["l"])}
                if ms:
                    try:
                        mt = " ".join(anlam_esle.madde_metni(sy.maddeler[mi]) for mi in sorted(ms))
                        V = anlam_esle.vektor([cumleler[ci], cumleler[ci - 1] + " " + cumleler[ci], mt])
                        kisa = len(cumleler[ci].split()) <= 12
                        if float(V[0] @ V[2]) >= 0.62 or (kisa and float(V[1] @ V[2]) >= 0.68):
                            yeni = {"d": x["d"], "s": x["s"], "t": y["t"], "l": y["l"], "w": [], "_baglam": 1}
                    except Exception:
                        pass
        if not yeni and ANLAM:
            sy = pdf.sayfa(x["s"])
            mi = baslik_satiri(sy) if sy else None
            if mi is not None:
                try:
                    V = anlam_esle.vektor([cumleler[ci], anlam_esle.madde_metni(sy.maddeler[mi])])
                    if len(sy.maddeler[mi]["metin"]) <= 8 and float(V[0] @ V[1]) >= 0.65:
                        yeni = {"d": x["d"], "s": x["s"], **eslestir_capa(cumleler[ci], sy, {mi})}
                except Exception:
                    pass
        if not yeni and ANLAM:
            # Bütün denemelerden sonra (madde, komşu sayfalar, önceki cümle, başlık) metinli slaytta karşılık yoksa cümle
            # hocanın slayt dışı ek açıklamasıdır (çıkmış/şık yorumu, slaytta yazmayan bilgi). Yanlış maddeye bağlamak
            # yerine açıkça "ek" denir; ön yüz "slaytta yok" etiketi gösterir. Metinsiz/resim slaytı "sayfa" kalır.
            sy = pdf.sayfa(x["s"])
            # Görselsiz, yalnız başlık/kapanış yazılı slayt (≤9 kelime: "Epilepsi tedavisi", "Teşekkürler · Sorular") da
            # anlatılanı içermez → "ek" doğrudur (H655 ek 10; görsel slayt "sayfa" kalır, yanlış "slaytta yok" denmez).
            if sy and (sum(1 for md in sy.maddeler if md["kok"] >= 2) >= 2 or (not sy.resimler and len(sy.kelimeler) <= 9)):
                yeni = {"d": x["d"], "s": x["s"], "t": "ek", "l": [], "w": []}
        if yeni:
            say["sayfa"] -= 1
            say[yeni["t"]] = say.get(yeni["t"], 0) + 1
            liste[ci] = yeni
    for x in liste:
        if x:
            x.pop("_baglam", None)


def _icinde(v, r) -> bool:
    """v kutusunun merkezi r'nin içinde mi (ya da tersi) — ikisi de sayfa oranı."""
    def m(a, b):
        cx, cy = (a[0] + a[2]) / 2, (a[1] + a[3]) / 2
        return b[0] - 0.004 <= cx <= b[2] + 0.004 and b[1] - 0.004 <= cy <= b[3] + 0.004
    return m(v, r) or m(r, v)


KAPSAM_ORAN = 0.6   # işaretsiz kalmış maddenin köklerinin en az bu kadarı TEK cümlede geçiyorsa o cümleye bağlanır
KAPSAM_CIFT = 0.8   # iki ardışık cümleye bölünerek okunan madde: birleşik oran
PENCERE_ORAN = 0.5  # sıra penceresinde ≥2 ortak kök, madde ile cümleden kısa olanın en az yarısını örtmeli


def kapsam_tamamla(kayit: list[tuple[dict, str]], pdfler: list) -> dict:
    """H805 — PDF tarafı kapsamı: "slaytta yazan ve seste söylenen her madde, söylendiği cümlede işaretlenir".

    Cümle başına eşleme her cümleye EN İYİ maddeyi MUTLAK bir benzerlik eşiğiyle arar; anlatım slaytı başka sözcüklerle
    söylediğinde, bir cümle birkaç maddeyi saydığında ya da çapa tek satırı gösterdiğinde okunan madde sahipsiz kalıyordu.
    Bu geçiş soruyu sayfa bütününde, GÖRELİ sorar (dört adım, kesinlik sırasıyla; 4. adım sayımın içinde):
      1. güçlü: işaretsiz maddenin köklerinin ≥%60'ı (≥2 kök) tek cümlede → o cümle; iki ardışık cümleye bölünmüşse ≥%80.
      2. sıra penceresi (madde): anlatım slaytı sırayla okur. İşaretsiz madde, bir önceki ve bir sonraki işaretli maddeyi
         söyleyen cümlelerin ARASINDA aranır; pencere dar olduğu için zayıf kanıt yeter: cümlenin başka maddeye
         harcanmamış ≥2 ortak kökü ya da sayfada en çok iki maddede geçen tek ayırt edici kök (kısaltma açılımı dahil).
      3. sıra penceresi (cümle): işaretsiz ("ek"/"sayfa"/"kelime") cümle, komşu işaretli cümlelerin maddeleri arasında
         aranır; ≥2 ortak kök ya da tek ayırt edici kökle TEK madde öne çıkıyorsa ona bağlanır (eşitlikte bağlanmaz).
    Hiçbir cümlede kanıtı olmayan madde işaretlenmez (seste söylenmemiştir): tahminle vurgu uydurulmaz, "okunmayan"
    diye sayılır. Dönüş: kapsam özeti (takip kapısı T8)."""
    from collections import Counter
    sayfalar: dict[tuple[int, int], list[int]] = {}
    for i, (isr, _) in enumerate(kayit):
        if isr.get("s"):
            sayfalar.setdefault((int(isr.get("d", 0)), int(isr["s"])), []).append(i)
    # gorsel_*: OCR'la okunan (metin katmanı olmayan, görselden ibaret) sayfaların maddeleri ayrıca sayılır (H808): kitap
    # şeklinin İngilizce yazısı/OCR artığı anlatımda adıyla geçmez, cümle görsel kutusunu işaretler; yazar ölçütü bunlar değil.
    ozet = {"madde": 0, "isaretli": 0, "eklenen": 0, "okunmayan": 0, "kacan": [], "gorsel_madde": 0, "gorsel_okunmayan": 0}
    for (d, sno), idxs in sorted(sayfalar.items()):
        pdf = pdfler[d] if d < len(pdfler) else None
        sy = pdf.sayfa(sno) if pdf else None
        if not sy or not sy.maddeler:
            continue
        T = {i: tokenler(kayit[i][1], sy) for i in idxs}
        S = {i: {k for k, _, _ in T[i]} for i in idxs}
        aday = [i for i in idxs if kayit[i][0].get("t") != "resim"]   # görsele lazer tutan cümleye satır eklenmez
        sayac: dict[str, set[int]] = {}
        for k, mi, _ in sy.kelimeler:
            sayac.setdefault(k, set()).add(mi)
        dolu = [m for m, md in enumerate(sy.maddeler) if md["koks"]]
        SAT = {m: [sy.n(r) for r in sy.maddeler[m]["satirlar"]] for m in dolu}
        MK = {m: Counter(k for k, mi, _ in sy.kelimeler if mi == m) for m in dolu}

        def bag(i: int) -> set[int]:
            """Cümlenin satır zemini (l) taşıyan maddeleri."""
            x = kayit[i][0]
            return {m for m in dolu if any(_icinde(v, r) for r in SAT[m] for v in (x.get("l") or []))}

        def isaretli(m: int) -> bool:
            return any(m in BAG[i] or any(_icinde(w[2:6], r) for r in SAT[m] for w in (kayit[i][0].get("w") or [])) for i in aday)

        def ayirt(k: str, en_cok: int = 2) -> bool:
            return len(k) >= 4 and not k.startswith("#") and len(sayac.get(k, ())) <= en_cok and pdf.nadir(k)

        def bagla(i: int, ms: set[int]) -> None:
            x = kayit[i][0]
            tk, tablo = T[i], 0
            kul_b = {w[0] for w in x.get("w") or []}
            for m in sorted(ms):
                for r in sy.maddeler[m]["satirlar"]:
                    tablo += sy.tabloda(r)
                    x.setdefault("l", []).append(sy.n(r))
                kutular = [(k, box) for k, mi, box in sy.kelimeler if mi == m]
                kul_j: set[int] = set()
                for k, b, e in tk:
                    if b in kul_b:
                        continue
                    j = next((j for j, (kk, _) in enumerate(kutular) if kk == k and j not in kul_j), None)
                    if j is not None:
                        kul_j.add(j); kul_b.add(b)
                        x.setdefault("w", []).append([b, e, *sy.n(kutular[j][1])])
            x["w"] = sorted(x.get("w") or [], key=lambda w: w[0])
            if x.get("t") in ("ek", "sayfa", "kelime"):
                x["t"] = "tablo" if tablo * 2 >= sum(len(sy.maddeler[m]["satirlar"]) for m in ms) else "metin"
            x["k"] = 1   # kapsam geçişiyle eklendi (denetim izi)
            BAG[i] |= ms
            ozet["eklenen"] += 1

        BAG = {i: bag(i) for i in idxs}
        # --- 1. güçlü kanıt (sayfanın bütün cümleleri)
        for m in dolu:
            if isaretli(m):
                continue
            uye = {x for x in sy.genislet({m}) if not isaretli(x)}
            ks = set().union(*(sy.maddeler[x]["koks"] for x in uye))
            en = max(aday, key=lambda i: (len(ks & S[i]), -i), default=None)
            d1 = len(ks & S[en]) if en is not None else 0
            if en is not None and d1 >= 2 and d1 / len(ks) >= KAPSAM_ORAN:
                bagla(en, uye)
                continue
            cift = None
            for a, b in zip(aday, aday[1:]):
                if b == a + 1 and (ks & S[a]) and (ks & S[b]):
                    u = len(ks & (S[a] | S[b]))
                    if u >= 2 and u / len(ks) >= KAPSAM_CIFT and (cift is None or u > cift[0]):
                        cift = (u, a if len(ks & S[a]) >= len(ks & S[b]) else b)
            if cift:
                bagla(cift[1], uye)
        # --- 2. sıra penceresi, madde tarafı
        for m in dolu:
            if isaretli(m) or not aday:
                continue
            once = next((p for p in reversed(dolu[:dolu.index(m)]) if any(p in BAG[i] for i in aday)), None)
            sonra = next((p for p in dolu[dolu.index(m) + 1:] if any(p in BAG[i] for i in aday)), None)
            a = max((i for i in aday if once in BAG[i]), default=aday[0]) if once is not None else aday[0]
            b = min((i for i in aday if sonra in BAG[i]), default=aday[-1]) if sonra is not None else aday[-1]
            a, b = min(a, b), max(a, b)
            uye = {x for x in sy.genislet({m}) if not isaretli(x)} or {m}
            ks = set().union(*(sy.maddeler[x]["koks"] for x in uye))
            en, enp = None, (0, 0)
            for i in (i for i in aday if a <= i <= b):
                bos = Counter(k for k, _, _ in T[i])
                for q in BAG[i]:
                    bos.subtract(MK[q])
                ort = [k for k in ks if bos.get(k, 0) > 0]
                if a == b:   # önceki ve sonraki madde AYNI cümlede okunmuş: aradaki madde de o cümlededir (harcanmış kök de kanıt)
                    ort = [k for k in ks if k in S[i]]
                puan = (len(ort), sum(ayirt(k) for k in ort))
                # iki genel ortak sözcük ("hücreye girer") kanıt değildir: ortaklık kısa tarafın en az yarısını örtmeli
                if ((puan[0] >= 2 and puan[0] / min(len(ks), len(S[i])) >= PENCERE_ORAN) or puan[1] >= 1) and puan > enp:
                    en, enp = i, puan
            if en is not None:
                bagla(en, uye)
        # --- 3. sıra penceresi, cümle tarafı
        for n, i in enumerate(aday):
            x = kayit[i][0]
            if BAG[i] or x.get("t") not in ("ek", "sayfa", "kelime") or not S[i]:
                continue
            once = next((max(BAG[j]) for j in reversed(aday[:n]) if BAG[j]), None)
            sonra = next((min(BAG[j]) for j in aday[n + 1:] if BAG[j]), None)
            a = once if once is not None else dolu[0]
            b = sonra if sonra is not None else dolu[-1]
            a, b = min(a, b), max(a, b)
            puanlar = []
            for m in (m for m in dolu if a <= m <= b):
                ort = sy.maddeler[m]["koks"] & S[i]
                tekil = sum(1 for k in ort if ayirt(k, 1))
                if (len(ort) >= 2 and len(ort) / min(len(sy.maddeler[m]["koks"]), len(S[i])) >= PENCERE_ORAN) or tekil >= 1:
                    puanlar.append(((len(ort), tekil), m))
            puanlar.sort(reverse=True)
            if puanlar and (len(puanlar) == 1 or puanlar[0][0] > puanlar[1][0]):
                bagla(i, sy.genislet({puanlar[0][1]}))
        hepsi = set().union(*S.values()) if S else set()
        for m in dolu:
            md = sy.maddeler[m]
            if len(md["koks"]) < 2:
                continue
            ozet["madde"] += 1
            ozet["gorsel_madde"] += bool(sy.ocr)
            if isaretli(m):
                ozet["isaretli"] += 1
                continue
            du = len(md["koks"] & hepsi)
            if du >= 2 and du / len(md["koks"]) >= KAPSAM_CIFT and aday and max(len(md["koks"] & S[i]) for i in aday) >= 2:
                # 4. dağınık madde: sözcüklerinin ≥%80'i bu sayfada söylenmiş ama üç+ cümleye dağılmış (tablo satırı: her
                # cümle bir hücreyi okur) → en çok okuyan cümleye; yine bağlanamazsa "kacan" (T8 HATA)
                en = max(aday, key=lambda i: (len(md["koks"] & S[i]), -i))
                bagla(en, {m})
                if isaretli(m):
                    ozet["isaretli"] += 1
                else:
                    ozet["kacan"].append([d, sno, " ".join(md["metin"])[:90]])
            else:
                ozet["okunmayan"] += 1
                ozet["gorsel_okunmayan"] += bool(sy.ocr)
                if OKUNMAYAN_DOK is not None:  # anlatım onarımı için döküm (dosyaya yazılmaz)
                    OKUNMAYAN_DOK.append((d, sno, " ".join(md["metin"]), bool(sy.ocr)))
    return ozet


def ders_isle(key: str, kuru: bool, zorla: bool = False) -> dict | None:
    hz_yol = KOK / "hizalama" / f"{key}.json"
    if not hz_yol.exists():
        return None
    hz = json.loads(hz_yol.read_text(encoding="utf-8"))
    with urllib.request.urlopen(api_iste(f"{API}/api/canli-ders/{key}"), timeout=30) as r:
        d = json.load(r)
    paras = [p for b in d["bolumler"] for p in b["paragraflar"]]
    if len(paras) != len(hz["paragraflar"]):
        return None
    metin_hash = hashlib.sha1("\n".join(p["metin"] for p in paras).encode("utf-8")).hexdigest()
    capa_yol = KOK / "capa" / f"{key}.json"
    capa_p = None
    if capa_yol.exists():
        cj = json.loads(capa_yol.read_text(encoding="utf-8"))
        md = KOK / "metin" / f"{key}.md"
        if md.exists() and cj.get("mdSha1") == hashlib.sha1(md.read_bytes()).hexdigest() and len(cj.get("p") or []) == len(paras):
            capa_p = cj["p"]
        elif not os.environ.get("MEDS_CAPASIZ_IZIN"):
            # H623: metin düzeltmesinden sonra çapa bayatsa önceden SESSİZCE çapasız yola düşülüyordu (takip T5). Artık durur.
            raise RuntimeError(f"çapa bayat: capa/{key}.json mdSha1 ya da paragraf sayısı metinle tutmuyor — metin düzeltildiyse "
                               f"önce çapayı eşitleyin (klip_tasi.py / duzeltme_katman.py ya da capa_dogrula.py ile denetleyip "
                               f"mdSha1'i yenileyin), sonra pdf_isaret --zorla. Bilerek çapasız: MEDS_CAPASIZ_IZIN=1")
    hiz_hash = hashlib.sha1(hz_yol.read_bytes() + (capa_yol.read_bytes() if capa_p else b"")).hexdigest()
    hedef = CIKTI / f"{key}.json"
    if not zorla and hedef.exists():
        try:
            e = json.loads(hedef.read_text(encoding="utf-8"))
            if e.get("metinHash") == metin_hash and e.get("hizHash") == hiz_hash and e.get("surum") == SURUM:
                return {"guncel": True}
        except ValueError:
            pass
    pdfler: list[Pdf | None] = []
    for fi, f in enumerate(hz["dosyalar"]):
        yol = INDIR / f["path"]
        if str(f.get("path", "")).startswith("Son Prova/"):  # Son Prova özet PDF'i (scripts/uretim/son_prova/pdf_kirp.mjs)
            yol = MEDS / "data" / "son_prova" / "pdf" / Path(f["path"]).name
        if not yol.exists() and os.environ.get("HIZALA_PDF_DIZIN"):
            ek = f"_{fi}" if fi else ""
            yol = Path(os.environ["HIZALA_PDF_DIZIN"]) / f"{hz['deckId']}{ek}.pdf"
        if not yol.exists():
            yol = pdf_indir(hz["deckId"], f, fi)
        pdfler.append(Pdf(yol) if yol and yol.exists() else None)
    if not any(pdfler):
        return None
    say = {"metin": 0, "tablo": 0, "kelime": 0, "resim": 0, "sayfa": 0, "yok": 0, "capa": 0}
    c_out: dict[str, list] = {}
    kayit: list[tuple[dict, str]] = []
    for pn, (p, es) in enumerate(zip(paras, hz["paragraflar"])):
        m = p["metin"]
        sinir = cumle_sonlari(m)
        cc = cumle_capalari(m, sinir, capa_p[pn]) if capa_p else None
        liste = []
        for ci, e in enumerate(sinir):
            cumle = m[(sinir[ci - 1] if ci else 0):e]
            if cc and cc[ci] and es:
                cd = next((int(c["dosya"]) for c in cc[ci] if c.get("dosya") is not None), es.get("dosya", 0))
                isr = capali(cumle, cc[ci], pdfler[cd] if cd < len(pdfler) else None)
                if isr:
                    isr["d"] = cd
                    say[isr["t"]] += 1
                    say["capa"] += 1
                    liste.append(isr)
                    continue
            if not es:
                liste.append(None)
                say["yok"] += 1
                continue
            s0 = (es.get("sayfalar") or [])[ci] if ci < len(es.get("sayfalar") or []) else es["sayfa"]
            d0 = (es.get("dosyalar") or [])[ci] if ci < len(es.get("dosyalar") or []) else es.get("dosya", 0)
            pdf = pdfler[d0] if d0 < len(pdfler) else None
            if not pdf:
                liste.append(None)
                say["yok"] += 1
                continue
            # H655 (3. tur): çapası olup capali() işaret kuramadıysa çapanın sayfası kesindir — komşu sayfaya kaçılmaz (T5)
            cs = next((int(c["sayfa"]) for c in (cc[ci] if cc and cc[ci] else []) if c.get("sayfa") is not None), None)
            if cs is not None:
                s0 = cs
            en = (0, None, s0)
            # komşu slaytlar: uzaklaştıkça daha güçlü kanıt (±1: 3 kelime, ±2–3: 4 kelime ve atanan sayfanın 1,5 katı)
            for s in ((s0,) if cs is not None else (s0, s0 - 1, s0 + 1, s0 + 2, s0 - 2, s0 + 3, s0 - 3)):
                sy = pdf.sayfa(s)
                if not sy:
                    continue
                n, r = eslestir(cumle, sy)
                uz = abs(s - s0)
                esik = 0 if not uz else max(3 if uz == 1 else 4, en[0] * 1.5)
                if r and n >= max(1, esik) and (en[1] is None or n > en[0]):
                    en = (n, r, s)
            n, r, s = en
            # H655: kelime kanıtı zayıfsa (yok / yalnız kelime / <3 ortak kök) anlam eşlemesi atanan sayfa ±1'de maddeyi seçer
            if ANLAM and (not r or r["t"] == "kelime" or n < 3):
                ar = anlam_isaret(cumle, pdf, s0, komsu=cs is None)
                if ar:
                    r, s = ar
                    say["anlam"] = say.get("anlam", 0) + 1
            if not r:
                r = zayif_esle(cumle, pdf.sayfa(s0))
                s = s0
            if r:
                isr = {"d": d0, "s": s, **r}
            else:
                sy = pdf.sayfa(s0)
                # Lazer yalnız görsel anlatılırken: cümle görselden söz ediyor ya da slayt neredeyse yalnız resim.
                # Bağlam/geçiş cümlesinde resme lazer yanıltır → yalnız sayfa vurgusu.
                if sy and sy.resimler and (GORSEL.search(cumle) or sy.ocr or len(sy.kelimeler) < 15):
                    rb = max(sy.resimler, key=lambda b: (b[2] - b[0]) * (b[3] - b[1]))
                    isr = {"d": d0, "s": s0, "t": "resim", "l": [sy.n(rb)], "w": []}
                else:
                    isr = {"d": d0, "s": s0, "t": "sayfa", "l": [], "w": []}
            say[isr["t"]] += 1
            liste.append(isr)
        cumleler = [m[(sinir[ci - 1] if ci else 0):e] for ci, e in enumerate(sinir)]
        capali_ci = {ci for ci in range(len(sinir)) if cc and cc[ci] and es}
        sayfa_onar(liste, cumleler, capali_ci, pdfler, say)
        c_out[str(p["i"])] = liste
        kayit += [(x, c) for x, c in zip(liste, cumleler) if x]
    # Yalnız yeni klinik üretimler. Arşivleri zamanlayıcıyla topluca yenileme.
    klinik = key.endswith(("-klinik", "-astra", "-astra-v2", "-astra-v3"))
    if klinik:
        from baglam_vurgu import daralt
        for x, metin in kayit:
            pdf = pdfler[x["d"]]
            daralt(x, metin, pdf.sayfa(x["s"]) if pdf else None, tokenler)
    kap = kapsam_tamamla(kayit, pdfler)
    if klinik:
        # Kapsam geçişi yeni satır ekleyebilir, kelimeyi tekrar kanıtla.
        for x, metin in kayit:
            pdf = pdfler[x["d"]]
            if x.get("l"):
                daralt(x, metin, pdf.sayfa(x["s"]) if pdf else None, tokenler)
    for t in ("metin", "tablo", "kelime", "resim", "sayfa", "ek"):   # kapsam geçişi türleri değiştirir: yeniden say
        say[t] = sum(1 for x, _ in kayit if x.get("t") == t)
    say["kapsam+"] = kap["eklenen"]
    toplam = sum(v for k, v in say.items() if k not in ("capa", "anlam", "kapsam+")) or 1
    say.pop("capa") if not say["capa"] else None
    kapsama = (say["metin"] + say["tablo"] + say["kelime"] + say["resim"]) / toplam
    sonuc = {"surum": SURUM, "metinHash": metin_hash, "hizHash": hiz_hash, "kapsam": kap, "c": c_out}
    if not kuru:
        CIKTI.mkdir(parents=True, exist_ok=True)
        out = CIKTI / f"{key}.json"
        tmp = out.with_suffix(".tmp")
        tmp.write_text(json.dumps(sonuc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        os.replace(tmp, out)
    return {"say": say, "kapsama": kapsama, "c": c_out, "kapsam": kap}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--key", action="append")
    g.add_argument("--hepsi", action="store_true")
    ap.add_argument("--kuru", action="store_true")
    ap.add_argument("--esik", type=float, default=0.0)
    ap.add_argument("--zorla", action="store_true", help="güncel olanları da yeniden üret")
    a = ap.parse_args()
    # Kurul 1'e toplu müdahale YOK (kullanıcı kararı 2026-11-25): --hepsi yalnız Kurul 2+ (k1-* atlanır; tek ders --key ile).
    keys = a.key or sorted(p.stem for p in (KOK / "hizalama").glob("*.json") if not p.stem.startswith("k1-"))
    kotu = hata = 0
    for key in keys:
        try:
            r = ders_isle(key, a.kuru, a.zorla)
        except Exception as e:  # tek ders hatası diğerlerini durdurmasın
            print(f"{key}: HATA {e}")
            hata += 1
            continue
        if r and r.get("guncel"):
            continue
        if not r:
            print(f"{key}: atlandı (hizalama/PDF/metin uyuşmuyor)")
            continue
        durum = "" if r["kapsama"] >= a.esik else "  << EŞİK ALTI"
        kotu += bool(durum)
        kp = r["kapsam"]
        print(f"{key}: kapsama {r['kapsama']:.0%} {r['say']}{durum} | slayt maddesi {kp['isaretli']}/{kp['madde']} işaretli, "
              f"okunmayan {kp['okunmayan']} (görsel yazısı {kp.get('gorsel_okunmayan', 0)}), okunup işaretsiz {len(kp['kacan'])}")
    return 1 if hata or (kotu and a.esik) else 0


if __name__ == "__main__":
    sys.exit(main())
