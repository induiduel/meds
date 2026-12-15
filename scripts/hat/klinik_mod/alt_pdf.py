#!/usr/bin/env python3
"""Alternatif (modern) ders PDF'i — DENETİM ve METİN TAKİBİ. PDF'i betik ÜRETMEZ: tasarım, düzen, şema, tablo ve özgün
çizimler yazar ajanındır (yalnız ChatGPT ajanları; kullanıcı kararı 2026-12-14). LLM çağırmaz.
Kurallar: docs/ALT_PDF.md (tek kaynak); ajanın okuduğu kısa kopya: docs/ALT_PDF_YAZAR.md.

  alt_pdf.py hazirla <k>        → klinik/alt_pdf/girdi_NN.md (numaralı konuşma metni + orijinal görsel listesi + karakter tarifi yolu)
  alt_pdf.py istem   <k> [n]    → alt_pdf/istem_NN.md: ajan talimatı + girdi TEK dosyada (araçsız modele yapıştırmak için)
  alt_pdf.py bas <k> <html>     → ajanın yazdığı HTML'i PDF'e basar (alt_pdf/modern.pdf); kendi aracıyla PDF üreten ajan bunu atlar
  alt_pdf.py kapi    <k>        → ajanın ürettiği alt_pdf/modern.pdf denetimi: metin katmanı, kaynak sadakati, eksiksizlik,
                                   çıkmış, takip oranı + onizleme.png (tüm sayfalar tek görsel) + kapi_rapor.json — 0 HATA
  alt_pdf.py isaret  <k>        → yayımlanmış dersin metniyle metin takibi: data/sesli_anlatim/alt_pdf/<anahtar>.pdf + .json
                                   (3000 açık olmalı; ses.sh bunu kendisi çağırır)

Metin takibi orijinal PDF'le AYNI eşleyiciyle kurulur (pdf_isaret.py: sözcük kökü + sıra): ajan koordinat, kimlik, harita
yazmaz; yeter ki PDF'teki yazı gerçek metin katmanı olsun ve konuşmadaki terimleri kullansın.
<k>: k3-05 ya da dış ajan sürümü k3-05-ag-<etiket>. PyMuPDF gerekir: betik .venv-ocr ile kendini yeniden başlatır.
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

import argparse, hashlib, json, os, re, shutil, subprocess, sys, tempfile, urllib.request
from pathlib import Path

MEDS = _kok.MEDS
try:
    import pymupdf
except ImportError:   # sistem python'unda PyMuPDF yok: aynı komut .venv-ocr ile yeniden koşar (ajan venv bilmek zorunda kalmaz)
    _py = MEDS / ".venv-ocr/bin/python"
    if not _py.exists() or os.environ.get("ALT_PDF_YENIDEN"):
        sys.exit("PyMuPDF yok ve .venv-ocr bulunamadı")
    os.execve(str(_py), [str(_py), *sys.argv], {**os.environ, "ALT_PDF_YENIDEN": "1"})

os.environ.setdefault("CUDA_VISIBLE_DEVICES", "")
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(MEDS / "scripts/uretim/sesli_anlatim"))
import gorsel_arsivi as GA
import astra_v2
import palet as renkler
import yalin as Y
import soru_sayfasi as SS
import klinik as KL  # noqa: E402
import pdf_isaret as PI  # noqa: E402
import kart_izi as IZ
from baglam_vurgu import daralt

SURUM = 2
GIRDI_KELIME = 1800                   # bir ajanın tek seferde işleyeceği konuşma metni (girdi dosyası başına)
TAKIP_ALT, TAKIP_HEDEF = 0.70, 0.85   # içerikli cümlelerin PDF'te işaretlenebilen oranı: altı HATA / UYARI
PARAGRAF_ALT = 0.35                   # bir paragrafın ayırt edici köklerinin PDF'te geçmesi gereken en az oranı (eksiksizlik)
KAYNAK_HATA, KAYNAK_UYARI = 0.12, 0.06  # PDF'teki köklerin konuşma + orijinal PDF dışında kalan oranı
BOYUT_UST = 40 * 1024 * 1024
YASAK = re.compile(r"\b(slayt\w*|pdf\w*|şık(lar\w*|ta|tan|kı)?|doğru cevap\w*|soru kökü\w*|soru bankası\w*)\b", re.I)
CHROME = next((p for p in (os.environ.get("ALT_PDF_CHROME"), shutil.which("google-chrome"), shutil.which("chromium"),
                           shutil.which("chromium-browser")) if p), None)
ARSIV = KL.PROJE / "meds_database_v2" / "modern_pdf_gorseller"
REFERANS = MEDS / "data" / "alt_pdf_referans"


def ad(k: str) -> Path:
    return KL.kd(k) / "alt_pdf"


def _v2(k: str) -> dict:
    p = KL.kd(k) / "konusma_v2.json"
    if not p.exists():
        sys.exit(f"{k}: {p} yok — önce klinik.py birlestir + kapi (0 HATA)")
    return json.loads(p.read_text(encoding="utf-8"))


def _paragraflar(v2: dict) -> list[dict]:
    """[{bolum, sayfa, cumleler:[metin], cikmis:[bool]}] — sıra yayımlanan dersin paragraf sırasıyla birebir."""
    return Y.paragraflar(v2)


def _sha(t: str) -> str:
    return hashlib.sha1(t.strip().encode("utf-8")).hexdigest()[:12]


def kokler(t: str) -> list[str]:
    return [k for k, _, _ in PI.tokenler(t)]


# ───────────────────────── hazirla / istem / bas ─────────────────────────

def _stil(a: Path, stitch=False) -> None:
    """K5b yazarına çevrimdışı baskı stili. Sayfa düzeni ve çizimler yazara ait."""
    kaynak = Path(__file__).resolve().parent
    hedef = a / "astra-stil"
    hedef.mkdir(exist_ok=True)
    for isim in ("tablet.css", "tasarim.css"):
        shutil.copyfile(kaynak / isim, hedef / isim)
    shutil.copytree(kaynak / "yazitipi", hedef / "yazitipi", dirs_exist_ok=True)
    if stitch:
        shutil.copytree(kaynak/"stitch", hedef/"stitch", dirs_exist_ok=True)
        with (hedef/"tablet.css").open("a",encoding="utf-8") as f:
            f.write("\n"+(hedef/"stitch/stil.css").read_text(encoding="utf-8"))


def _paragraf_satiri(pi: int, p: dict) -> str:
    tur = {"vaka": " · olgu", "cikmis": " · ayrım"}.get(p.get("tur"), "")
    metin = " ".join(("★ " if p["cikmis"][ci] else "") + c for ci, c in enumerate(p["cumleler"]))
    return f"[{pi + 1} · s{p['sayfa']}{tur}] {metin}"


def goruntuler(k, v2):
    niyet = Y.oku(KL.kd(k)/"gosterim.json")
    if niyet.get("metin") != KL._metin_sha(v2):
        if Y.oku(KL.kd(k)/"plan.json").get("sunum") == 2:
            raise ValueError("Güncel görüntüleme planı eksik. Anlatımı yeniden birleştir.")
        return {}
    return {str(i): p["sayfa"] for i,(p,ipucu) in enumerate(
        zip(_paragraflar(v2), niyet["oneriler"], strict=True),1) if "goruntuleme" in ipucu.split("+")}


def _sunum(k, P, doc, hedefler, soru, spot):
    """Gerçek baskıda başlık, bölüm dizini, geçiş kodu ve ilk cümlenin konumu uyuşmalı."""
    niyet = Y.oku(KL.kd(k)/"gosterim.json")
    oneriler = niyet.get("oneriler",[])
    gecis, hata = astra_v2.gecisler(P, oneriler)
    if not P or not oneriler or niyet.get("metin")!=KL._metin_sha(_v2(k)):
        return [], hata+["Güncel ses planı eksik"]
    tip, veri = doc.xref_get_key(doc.pdf_catalog(), "MeDSorSunum")
    yapi = json.loads(veri) if tip=="string" else {}
    toc = {n:ad for _,ad,n in doc.get_toc()}
    def sade(t):
        return re.sub(r"[^a-z0-9çğıöşü]", "", t.replace("I","ı").lower())
    def kontrol(s, kod):
        gercek, baslik, eksik = yapi.get(str(s), ["","",[]])
        if gercek!=kod:
            hata.append(f"s{s} Stitch {kod} gerekli, basılan {gercek or 'kodsuz'}")
        elif eksik or not sade(baslik) or sade(baslik) not in sade(doc[s-1].get_text()):
            hata.append(f"s{s} Stitch {kod} eksik bileşen {', '.join(eksik) or 'görünür başlık'}")
        return baslik
    kapak = kontrol(1,"01b" if "01b" in oneriler[0].split("+") else "01")
    if not P[0]["cumleler"] or not (sade(kapak) and sade(kapak) in sade(P[0]["cumleler"][0])
                                   or set(kokler(kapak)) & set(kokler(P[0]["cumleler"][0]))):
        hata.append("Kapak başlığı ilk ses cümlesindeki dersi tanıtmalı")
    if "içindekiler" not in sade(kontrol(2,"00")):
        hata.append("İçindekiler başlığı görünür olmalı")
    beklenen, kayit = set(), []
    for no,(kod,ad,yeni) in gecis.items():
        s = hedefler.get((no-1,0),(0,))[0]
        if s<3 or s>len(doc) or s in beklenen:
            hata.append(f"p{no} {ad} için ayrı bir açılış sayfası gerekli")
            continue
        beklenen.add(s)
        baslik = kontrol(s,kod)
        if yeni and (s not in toc or sade(ad)!=sade(toc[s])):
            hata.append(f"s{s} İçindekiler hedefi ve adı uyuşmuyor, beklenen {ad}")
        if yeni and sade(ad) not in sade(doc[s-1].get_text()):
            hata.append(f"s{s} bölüm adı eksik, beklenen {ad}")
        if kod in ("20","21") and hedefler.get((no-1,1),(0,))[0]==s:
            hata.append(f"s{s} yalnız p{no}.1 geçişine ayrılmalı, ayrıntılar sonraki sayfaya")
        if hedefler.get((no-2,len(P[no-2]["cumleler"])-1),(0,))[0]==s:
            hata.append(f"s{s} yeni konu önceki konuyla aynı sayfada başlıyor")
        kayit.append([no,kod,s,baslik])
    for grup,ad in [(soru,"Çıkmış sorular"),(spot,"Spot bilgiler")]:
        if grup and min(grup) not in toc:
            hata.append(f"İçindekiler hedefi eksik, {ad} s{min(grup)}")
    return kayit, hata


def _sunum_sha(P, k):
    return _sha(json.dumps([[p["bolum"],p["tur"]] for p in P])+
                json.dumps(Y.oku(KL.kd(k)/"gosterim.json"),sort_keys=True))


def hazirla(k: str) -> None:
    v2 = _v2(k)
    havuz = Y.oku(KL.kd(k) / "bilgi.json")
    niyet = Y.oku(KL.kd(k)/"gosterim.json")
    oneriler = niyet.get("oneriler",[]) if niyet.get("metin")==KL._metin_sha(v2) else []
    P = _paragraflar(v2)
    aday = havuz.get("ipuclari") if havuz.get("paragraflar") == P else None
    isaret = {(i,j):tur for i,j,tur in (aday if aday is not None else Y.ipuclari(P))}
    A = ad(k); A.mkdir(parents=True, exist_ok=True); (A / "cizim").mkdir(exist_ok=True)
    plan = Y.oku(KL.kd(k)/"plan.json")
    stitch = plan.get("sablon") == "stitch-1"
    gecis = {}
    if stitch:
        gecis, kusur = astra_v2.gecisler(P,oneriler)
        if kusur:
            raise ValueError(" · ".join(kusur))
    _stil(A,stitch)
    IZ.referanslar(A / "referans", REFERANS)
    (A / "iz.gerekli").write_text("1", encoding="utf-8")
    gor = set(plan.get("gorsel_sayfa") or [])
    klinik = goruntuler(k,v2)
    if klinik:
        (A/"kaynak").mkdir(exist_ok=True)
        gor.update(klinik.values())
    if "sorular" not in havuz and plan.get("dogrulanmis_cikmis") and any(any(p["cikmis"]) for p in P):
        raise ValueError("Eski hazırlıkta tam soru yok. Önce K0 ve güncel denetimleri tamamla.")
    sorular = SS.secim(v2,havuz)
    eski = Y.oku(A/"kapi_rapor.json")
    taban = eski.get("gorsel_taban", eski.get("gorsel",0)+len(eski.get("vektor_aday_sayfa",[]))) or len(gor)
    hedef = SS.hedef(taban)
    Y.yaz(A/"gorsel_hedef.json",dict(taban=taban,hedef=hedef))
    parcalar, cur, say = [], [], 0
    for pi, p in enumerate(P):   # bölüm sınırında böl: bir girdi dosyası yarım bölümle başlamaz
        w = sum(len(c.split()) for c in p["cumleler"])
        if cur and say + w > GIRDI_KELIME and p["bolum"] != P[pi - 1]["bolum"]:
            parcalar.append(cur); cur, say = [], 0
        cur.append(pi); say += w
    if cur:
        parcalar.append(cur)
    for eski in A.glob("girdi_*.md"):
        eski.unlink()
    for n, pis in enumerate(parcalar, 1):
        L = [f"# ALT PDF GİRDİSİ — {v2['baslik']} — parça {n}/{len(parcalar)}",
             "[paragraf · orijinal sayfa · varsa tür]. Olgu → ipucu → karar. Ayrım tek başına sınav kanıtı değildir. Yalnız ★ için Sınavda soruldu. Stil: astra-stil/tablet.css.", ""]
        if stitch:
            L.append((A/"astra-stil/stitch/kilavuz.md").read_text(encoding="utf-8"))
            referans = ARSIV/"referans/stitch-1"
            if referans.is_dir():
                L.append(f"Yalnız düzen için seçtiğin kodun {referans}/<kod>.png önizlemesini aç ve basılı düzenle karşılaştır. "
                         "Boş dış görsel alanları tasarım hedefi değildir. Örnekleri derse kopyalama.")
            L.append("Stitch 16:9 · 1280 × 720 · 48 px kenar. Örneğin ⟨03⟩ zaman çizelgesidir. "
                     "Her ana bölümün ilk section etiketine benzersiz id koy. İçindekiler bağlantıları bu id değerlerini hedefler.")
        L.append("Elle tasarım. Her sayfada ilişkiyi tek başına açıklayan ayrıntılı, görünür Türkçe etiketli özgün çizim. Tüm derste 2–10 karakterli sahne. Yeni konuya ara başlık, ses sırasına uygun değişken düzen. Kartlar için sayfayı tek tek yaz, betikle üretme.")
        if k.startswith("k3-"):
            L.append("K5b sonunda ana yazar dersin tamamından spot.html hazırlar. Bu parçaya tekrar sayfası ekleme.")
        if n == 1:
            if stitch:
                kapak = "01b" if "01b" in oneriler[0].split("+") else "01"
                L.append(f'Zorunlu açılış s1 data-stitch="{kapak}", s2 data-stitch="00".')
                L.append("İçindekiler için gerçek bölüm hedefleri (ilk paragraf numarasıyla): " +
                         " · ".join(f'#bolum-{i+1} {p["bolum"]}' for i,p in enumerate(P)
                                    if i+1 in gecis and gecis[i+1][2]))
            L.append("İlk iki sayfa kapak ve İçindekiler. Açılışın ilk cümlesini kapağa, planı İçindekiler'e bağla. "
                     "Bölüm sırası: " + " → ".join(b["baslik"] for b in v2["bolumler"]))
        else:
            L.append("Kapak ve İçindekiler ilk parçada. Devamda yalnız konunun ara başlığını kullan.")
        if n <= 2:
            rol = ("kadın ve erkek için iki ayrı" if len(parcalar)==1 else ("kadın için bir" if n==1 else "erkek için bir"))
            L.append(f"Bu parçada {rol} sahne planla. Konuya daha uygunsa ana yazar sahneleri diğer parçalara taşıyabilir. "
                     "Uygun onaylı sahneyi verilen adla ekle. "
                     "Yenisi gerekirse referans/ikili-2.jpeg ile üret. Her iki durumda da data-karakter ve data-referans zorunlu.")
        konu = " ".join(P[i]["bolum"]+" "+" ".join(P[i]["cumleler"]) for i in pis)
        adaylar = GA.ara(ARSIV,konu,karakter=False)
        if n <= 2:
            adaylar += GA.ara(ARSIV,konu,3,karakter=True,pafta=IZ.ANA_PAFTA)
        for g in adaylar:
            yol = GA.yerlestir(ARSIV,A,g)
            tur = GA.sahne(g)
            kontrol = " · paftayla karşılaştır" if tur else ""
            L.append(f"Arşiv adayı {yol} · {g['ders']} s{g['sayfa']} · {tur}{kontrol} · {g['aciklama'][:165]}")
        if sorular:
            L.append('Aynı kazanımdaki ardışık farklı sorular tam sığıyorsa örneğin <soru no="1 2"/> kullanılabilir. '
                     'Sonrasında sırayla her biri için ayrı çözüm sayfası ve ayrı ses bağı gerekir.')
        bolum = None
        for pi in pis:
            p = P[pi]
            if p["bolum"] != bolum:
                bolum = p["bolum"]; L += ["", f"@@ {bolum}"]
            if pi+1 in gecis:
                kod,adim,yeni = gecis[pi+1]
                sinif = {"20":"gecis koyu","21":"gecis","13":"ara-baslik"}[kod]
                bag = f'id="bolum-{pi+1}" ' if yeni else ""
                iz = f"yalnız data-iz={pi+1}.1, ayrıntılar sonraki sayfada" if kod!="13" else "başlık şeridi ve konu içeriği"
                L.append(f'↳ Zorunlu <section {bag}class="sayfa {sinif}" data-stitch="{kod}"> {adim} · {iz}')
            oneri = oneriler[pi] if len(oneriler)==len(P) else ""
            L.append(_paragraf_satiri(pi, p) + (f" ⟨{oneri}⟩" if oneri else ""))
            if str(pi+1) in klinik:
                L.append(f'↳ Kaynak s{p["sayfa"]} görüntüsünü kimliksiz kırp. section.sayfa.goruntuleme içinde '
                         f'<article data-iz="{pi+1}"><img src="kaynak/p{pi+1}.png" data-kaynak-s="{p["sayfa"]}" alt="…">…</article>.')
            for j, yildiz in enumerate(p["cikmis"],1):
                if yildiz:
                    L.append(f'↳ <u data-cikmis="{pi+1}.{j}">ölçülen bilgi</u> · çözümde gerçek ifadeyi yaz')
            for q in sorular:
                if q["p"] == pi+1:
                    L += [f'↳ <soru no="{q["no"]}"/> ardından Çözüm {q["no"]}, İpucu, Eleme, Yanıt {q["harf"]}) ve gerekçe.',
                          *SS.satirlar(q)[1:]]
            oncelik = [str(j) for j,c in enumerate(p["cumleler"], 1) if IZ.ONCELIK.search(c)]
            for j,c in enumerate(p["cumleler"],1):
                if isaret.get((pi+1,j)) == "güvenlik":
                    L.append(f"↳ {pi+1}.{j} güvenlik koşulunu koru, yasak çıkarma")
                elif isaret.get((pi+1,j)) == "spot" and str(j) not in oncelik:
                    L.append(f"↳ {pi+1}.{j} spot adayını bağlamıyla değerlendir")
            if oncelik:
                L.append(f"↳ data-bilgi · {pi+1}. paragraf · cümle {', '.join(oncelik)}")
        gs = sorted({P[pi]["sayfa"] for pi in pis if P[pi]["sayfa"] in gor})
        L += ["", "## Bu parçanın orijinal PDF görselleri (klinik görüntüde asıl kesiti kullan, diğer ilişkileri özgün çiz. Slaytı yapıştırma)",
              (", ".join(f"s{s}" for s in gs) + f"\nKüçük kopya: {KL.kd(k)}/gorsel/sNN.png · tam çözünürlük için orijinal: {KL.kaynak(k)}/orijinal.pdf") if gs else "(otomatik saptanan görsel yok)"]
        (A / f"girdi_{n:02d}.md").write_text("\n".join(L) + "\n", encoding="utf-8")
        print(f"{A}/girdi_{n:02d}.md  paragraf {pis[0] + 1}–{pis[-1] + 1}, {sum(len(c.split()) for pi in pis for c in P[pi]['cumleler'])} kelime")
    ref = sorted(x.name for x in REFERANS.glob("*") if x.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp", ".pdf")) if REFERANS.exists() else []
    print(f"karakter tarifi: {REFERANS}/KARAKTER.md · referans görsel: {len(ref)} dosya · özgün çizimlerini {A}/cizim/ altına kaydet · çıktı: {A}/modern.pdf")


def istem(k: str, n: int | None) -> None:
    A = ad(k)
    yazar = (MEDS / "docs/ALT_PDF_YAZAR.md").read_text(encoding="utf-8")
    gs = sorted(A.glob("girdi_*.md"))
    if not gs:
        sys.exit(f"{k}: girdi yok — önce alt_pdf.py hazirla")
    for g in gs:
        i = int(g.stem.split("_")[1])
        if n and i != n:
            continue
        L = [f"# GÖREV: alternatif (modern) ders PDF'i — parça {i}/{len(gs)}",
             "Yalnız talimata ve girdiye dayan. Özgün sahneler için referans/ikili-2.jpeg ve ikili-3.jpeg dosyalarını kullan."
             + (f" Çok parçalı ders: yalnız kart_{i:02d}.html üret. Parçalar sırayla birleşir." if len(gs) > 1 else ""),
             "", "=" * 20 + " (1) TALİMAT " + "=" * 20, yazar,
             "=" * 20 + " (2) GİRDİ " + "=" * 20, g.read_text(encoding="utf-8")]
        (A / f"istem_{i:02d}.md").write_text("\n".join(L), encoding="utf-8")
        print(f"{A}/istem_{i:02d}.md  ({len(' '.join(L).split())} kelime)")


def _yerlesim(dosya):
    with pymupdf.open(dosya) as doc:
        return (IZ.oku(doc),doc.xref_get_key(doc.pdf_catalog(),"MeDSorCizgi"),
                [(tuple(pg.rect),pg.get_text("words")) for pg in doc])


def bas(k: str, kaynak_html: str, palet="astra", kopya=False) -> int:
    """Ajanın yazdığı HTML → alt_pdf/modern.pdf (başlıksız/altlıksız, arka plan renkleriyle). Tasarıma karışmaz."""
    h = Path(kaynak_html).resolve()
    if not h.is_file():
        sys.exit(f"{h} yok")
    if not CHROME:
        sys.exit("google-chrome/chromium yok (ALT_PDF_CHROME ile yol verilebilir)")
    # Saydam gradyanın PDF gölgelendirmesi bazı okuyucularda siyah çıkıyor.
    stil = renkler.css(palet) + """<style>@media print {
 .sayfa {color:#1e2228}
.sayfa mark,.sayfa u[data-cikmis],.sayfa [data-kritik],.sayfa [data-hoca] {
  background:#ffedb0 !important; color:#332600 !important;
  font-weight:750; text-underline-offset:.13em;
  box-decoration-break:clone; -webkit-box-decoration-break:clone;
}
.sayfa [data-bilgi]:not(.sade) {
  background:#fff4cf!important; color:#332600!important; border-inline-start:6px solid #b26a00;
}
.sayfa u[data-cikmis] {
  background:#eee4ff!important; color:#502282!important; text-decoration:underline solid #7441ad 2px!important;
}
.sayfa [data-hoca] {
  background:#cff5ec!important; color:#00564d!important; text-decoration:underline dotted #006858 2px!important;
}
.sayfa [data-kritik] {
  background:#ffe2e3!important; color:#98102a!important; text-decoration:underline double #aa1830 1px!important;
}
.sayfa .renk-anahtari {float:right;display:flex;gap:16px;font:650 16px/1.3 var(--govde);letter-spacing:normal}
.sayfa header:has(.renk-anahtari) small {width:100%}
}</style>"""
    asil = ad(k) / "modern.pdf"
    hedef = asil
    if kopya:
        if not asil.is_file():
            raise ValueError("Renk kopyası için önce modern.pdf gerekli.")
        etiket = palet if palet in ("astra","mor","mor-beyaz-pembe") else "ozel-"+_sha(stil)
        hedef = asil.with_name(f"modern-{etiket}.pdf")
    hedef.parent.mkdir(parents=True, exist_ok=True)
    kaynak = astra_v2.sayfalar(h.read_text(encoding="utf-8"))
    if k.startswith("k3-"):
        spot = hedef.parent / "spot.html"
        if not spot.is_file():
            raise ValueError("K3 için dersin önemli ayrımlarını spot.html içinde ayrı sayfalarda derle")
        kaynak += spot.read_text(encoding="utf-8")
    if '<soru ' in kaynak:
        kaynak = SS.ac(kaynak,SS.secim(_v2(k),Y.oku(KL.kd(k)/"bilgi.json")))
    IZ.sahne_dogrula(kaynak,h.parent,REFERANS)
    plan = Y.oku(KL.kd(k)/"plan.json")
    stitch = plan.get("sablon")=="stitch-1"
    if not kopya:
        if plan.get("sunum") == 2:
            if hashlib.sha256((KL.kaynak(k)/"orijinal.pdf").read_bytes()).hexdigest() != plan["kaynak_sha"]:
                raise ValueError("Kaynak PDF değişti, hazırlık ve denetimi yenile")
            sinif = [x.split() for x in re.findall(r"""<section\b[^>]*?\bclass=["']([^"']+)["']""",kaynak,re.I)
                     if "sayfa" in x.split()]
            for i, adim in enumerate(("kapak","icindekiler")):
                if [j for j,x in enumerate(sinif) if adim in x] != [i]:
                    raise ValueError(f"{adim} yalnız {i+1}. sayfada gerekli")
        klinik = goruntuler(k,_v2(k)) if plan.get("sunum")==2 or (KL.kd(k)/"gosterim.json").exists() else {}
        gorseller = GA.topla(ARSIV,kaynak,h.parent,k,klinik)
    n = len(re.findall(r"\sdata-(?:iz|spot)\s*=", kaynak, re.I))
    if not n and (hedef.parent / "iz.gerekli").exists():
        print("Kart bağı eksik. Her anlatım bileşeninde data-iz kullan.")
        return 1
    with tempfile.TemporaryDirectory(dir=hedef.parent) as prof:
        cikti = Path(prof).resolve() / "modern.pdf"
        with tempfile.NamedTemporaryFile(dir=h.parent, suffix=".html", mode="w", encoding="utf-8") as tmp:
            # Soru ve ona ait çözüm sayfasını iz koordinatları ölçülmeden önce taşı.
            son = """<script>
            const sayfalar = [...document.querySelectorAll('section.sayfa')];
            for (const [i, el] of sayfalar.entries()) {
              if (el.hasAttribute('data-soru')) {
                const adet = el.dataset.soru.trim().split(/ +/).length;
                document.body.append(...sayfalar.slice(i,i+adet+1));
              }
            }
            </script>""" if 'data-soru=' in kaynak else ""
            betik = IZ.BETIK.replace("<script>", "<script data-stitch-baski>", 1) if stitch else IZ.BETIK
            tmp.write(kaynak + stil + son + (betik if n or stitch else ""))
            tmp.flush()
            r = subprocess.run([CHROME, "--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run", f"--user-data-dir={Path(prof).resolve()}",
                                "--virtual-time-budget=10000", "--no-pdf-header-footer", f"--print-to-pdf={cikti}", Path(tmp.name).resolve().as_uri()],
                               capture_output=True, text=True, timeout=240)
        if r.returncode or not cikti.exists():
            print("PDF üretilemedi:\n" + r.stderr[-600:]); return 1
        if n or stitch:
            try:
                IZ.gom(cikti, n, stitch=stitch)
            except ValueError as e:
                print(f"Kart bağı hatalı: {e}")
                return 1
        if kopya and _yerlesim(asil) != _yerlesim(cikti):
            raise ValueError("Metin, yerleşim veya takip değişti. Renk kopyası kaydedilmedi.")
        os.replace(cikti, hedef)
    if kopya:
        print(f"{hedef} · renk kopyası · metin ve takip aynı")
        return 0
    Y.yaz(hedef.parent/"gorsel_kayit.json",dict(pdf=hashlib.sha1(hedef.read_bytes()).hexdigest(),gorseller=gorseller))
    with pymupdf.open(hedef) as d:
        print(f"{hedef}  {d.page_count} sayfa, {hedef.stat().st_size // 1024} KB  (sayfa boyutu HTML'deki @page kuralından; şimdi: alt_pdf.py kapi {k})")
    return 0


# ───────────────────────── eşleme (kapı ve takip ortak) ─────────────────────────

def _sinav_etiketi(metinler, paragraflar, eslemeler):
    """★ ilişkisinin ilk kontrolü. Belirsiz sayfa eşleşmesini denetçi çözer."""
    rozet = re.compile(r"\b(?:sınavda\s+soruldu|çıkmış\s+soru)\b", re.I)
    etiket = {i for i, t in enumerate(metinler, 1) if rozet.search(t)}
    # Önceki cümle de dahil, yıldız bazen bilginin ardından gelen uyarıdadır.
    adaylar = [{eslemeler[pi][q]["s"] for q in range(max(0, ci - 1), ci + 1)}
               for pi, p in enumerate(paragraflar) for ci, ck in enumerate(p["cikmis"]) if ck]
    if etiket and not adaylar:
        return ["[sinav_etiketi] Doğrulanmış ★ yok, sınav etiketini kaldır."], []
    if adaylar and not etiket:
        return ["[sinav_etiketi] ★ bilgisinin yanına Sınavda soruldu etiketini koy."], []
    beklenen = set().union(*adaylar)
    fark = (etiket - beklenen).union(*(a for a in adaylar if not a & etiket))
    return [], ([f"[sinav_etiketi] ★ ve etiket sayfalarını karşılaştır: {sorted(fark)}"] if fark else [])


def _tablet(doc, govde):
    dikey, yogun = [], []
    for pg in doc:
        if pg.rect.width <= pg.rect.height:
            dikey.append(pg.number + 1)
        if len(govde[pg.number].split()) > 110:
            yogun.append(pg.number + 1)
    return dikey, yogun


def _govde_metni(pg) -> str:
    """Sayfa metni, üst/alt bilgi şeridi (sayfa no, ders adı) hariç."""
    H = pg.rect.height
    return " ".join(w[4] for w in pg.get_text("words") if 0.05 * H <= (w[1] + w[3]) / 2 <= 0.94 * H)


def sayfa_ata(pdf: "PI.Pdf", C: list[list[str]]) -> list[int]:
    """Her paragraf → modern PDF'te anlatıldığı sayfa. Ortak ayırt edici kök sayısını en çoklayan, sayfa sırası geri
    dönmeyen atama (dinamik programlama): ajanın PDF'i konuşma sırasını izler; izlemeyen paragraf komşu sayfayla düzelir."""
    n = pdf.doc.page_count
    sk = [pdf.sayfa(s).kokset if pdf.sayfa(s) else set() for s in range(1, n + 1)]
    pk = [{q for q in kokler(" ".join(cs)) if pdf.nadir(q) or q.startswith("#")} for cs in C]
    puan = [[len(a & b) for b in sk] for a in pk]
    eksi = float("-inf")
    D = [[eksi] * n for _ in C]
    geri = [[0] * n for _ in C]
    for i in range(len(C)):
        en, enj = eksi, 0
        for j in range(n):
            onceki = 0.0 if i == 0 else D[i - 1][j]
            if i and onceki > en:
                en, enj = onceki, j
            D[i][j] = puan[i][j] + (0.0 if i == 0 else en)
            geri[i][j] = j if i == 0 else enj
    out, j = [1] * len(C), max(range(n), key=lambda q: D[-1][q]) if C else 0
    for i in range(len(C) - 1, -1, -1):
        out[i] = j + 1
        j = geri[i][j]
    return out


def icerikli_cumleler(k: str, C: list[list[str]]) -> set[tuple[int, int]]:
    """Bilgi taşıyan cümleler: orijinal PDF'in söz dağarcığından, derste seyrek geçen (≤ %1,5 cümle) en az iki kök içerenler.
    Geçiş/yön cümleleri ("Şimdi şuna bakalım") PDF'te karşılık aramaz; takip oranı yalnız bunlar üzerinden ölçülür."""
    D = KL.kaynak(k)
    sayf = json.loads((D / "sayfalar.json").read_text(encoding="utf-8")) if (D / "sayfalar.json").exists() else {}
    soz = set(kokler(" ".join(sayf.values())))
    ck = {(pi, ci): set(kokler(c)) for pi, cs in enumerate(C) for ci, c in enumerate(cs)}
    df: dict[str, int] = {}
    for ks in ck.values():
        for q in ks:
            df[q] = df.get(q, 0) + 1
    ust = max(3, round(0.015 * len(ck)))
    return {x for x, ks in ck.items() if sum(1 for q in ks if df[q] <= ust and (not soz or q in soz or q.startswith("#"))) >= 2}


def esle(pdf_yol: Path, C: list[list[str]], icerikli: set[tuple[int, int]]) -> tuple[dict, list, dict, list[tuple[int, int]]]:
    """→ (c: paragraf dizini → cümle işaretleri, paragraf eşlemeleri, sayım, işaretlenemeyen içerikli cümleler)."""
    pdf = PI.Pdf(pdf_yol)
    kartlar = IZ.oku(pdf.doc)
    hedef, sorun = IZ.plan(kartlar, C, IZ.cozumler(pdf.doc)) if kartlar else ({}, [])
    if sorun:
        pdf.doc.close()
        raise ValueError(" · ".join(sorun[:6]))
    ps = [hedef[i, 0][0] for i in range(len(C))] if hedef else sayfa_ata(pdf, C)
    c_out, par_out, bos = {}, [], []
    say = {"metin": 0, "tablo": 0, "kelime": 0, "resim": 0, "sayfa": 0}
    for pi, cs in enumerate(C):
        liste = []
        s0 = ps[pi]
        for ci, cumle in enumerate(cs):
            if hedef:
                s, alan = hedef[pi,ci]
                r = IZ.konum(PI.tokenler(cumle), pdf.sayfa(s), alan)
            else:
                # Arşiv baskısı: komşu sayfadaki ortak ifadeye sıçrama.
                s = s0
                sy = pdf.sayfa(s)
                _, r = PI.eslestir(cumle, sy) if sy else (0, None)
                if r:
                    daralt(r, cumle, sy, PI.tokenler)
                    if not r.get("w") and not r.get("l"):
                        r = None
            if r:
                isr = {"d": 0, "s": s, **r}
            else:
                sy = pdf.sayfa(s)
                if not hedef and sy and sy.resimler and (PI.GORSEL.search(cumle) or len(sy.kelimeler) < 15):
                    rb = max(sy.resimler, key=lambda b: (b[2] - b[0]) * (b[3] - b[1]))
                    isr = {"d": 0, "s": s0, "t": "resim", "l": [sy.n(rb)], "w": []}
                else:
                    isr = {"d": 0, "s": s, "t": "sayfa", "l": [], "w": []}
                    if (pi, ci) in icerikli:
                        bos.append((pi, ci))
            say[isr["t"]] = say.get(isr["t"], 0) + 1
            liste.append(isr)
        c_out[pi] = liste
        par_out.append({"dosya": 0, "sayfa": s0, "sayfalar": [x["s"] for x in liste], "guven": 1})
    pdf.doc.close()
    return c_out, par_out, say, bos


# ───────────────────────── kapı ─────────────────────────

def _onizleme(doc, hedef: Path) -> None:
    """Tüm sayfalar tek görselde (ajan/denetçi düzeni TEK görselle denetler; sayfa sayfa açmak token harcar)."""
    n = doc.page_count
    kol = 5 if n > 12 else 4 if n > 6 else max(1, min(3, n))
    w = 1500 // kol
    ilk = doc[0].rect
    h = int(w * ilk.height / ilk.width)
    sat = (n + kol - 1) // kol
    tuval = pymupdf.open()
    sf = tuval.new_page(width=kol * w, height=sat * h)
    for i in range(n):
        r = pymupdf.Rect((i % kol) * w + 3, (i // kol) * h + 3, (i % kol + 1) * w - 3, (i // kol + 1) * h - 3)
        sf.show_pdf_page(r, doc, i)
        sf.draw_rect(r, color=(0.75, 0.75, 0.75), width=0.5)
        sf.insert_text((r.x0 + 4, r.y0 + 12), str(i + 1), fontsize=11, color=(0.8, 0, 0))
    sf.get_pixmap(alpha=False).save(hedef)
    tuval.close()


def kapi(k: str) -> int:
    v2 = _v2(k)
    P = _paragraflar(v2)
    A = ad(k)
    hata: list[str] = []
    uyari: list[str] = []
    kr = KL.kd(k) / "kapi_rapor.json"
    if not kr.exists() or json.loads(kr.read_text(encoding="utf-8")).get("hata") != 0:
        yayinda = (MEDS / "data/sesli_anlatim/cumle_zaman" / f"{KL.yayin_anahtari(k, KL.tam_anahtar(k))}.json").exists()
        (uyari if yayinda else hata).append("[on_kosul] konuşma metni kapısı 0 HATA değil (klinik.py kapi) — alternatif PDF bitmiş metinden kurulur"
                                            + (" (ders zaten yayında: yalnız uyarı)" if yayinda else ""))
    pdf = A / "modern.pdf"
    if not pdf.is_file():
        sys.exit(f"{k}: {pdf} yok — ajan PDF'i bu adla kaydeder (HTML yazdıysa: alt_pdf.py bas {k} <html>)")
    try:
        doc = pymupdf.open(pdf)
    except Exception as e:
        sys.exit(f"{pdf} açılamadı: {e}")
    R: dict = {"surum": SURUM, "sayfa": doc.page_count, "boyut": pdf.stat().st_size}
    if pdf.stat().st_size > BOYUT_UST:
        hata.append(f"[boyut] PDF {pdf.stat().st_size // 2**20} MB (en çok {BOYUT_UST // 2**20}) — görselleri küçült (uzun kenar ≤ 1600 px, JPEG/WebP)")
    if doc.needs_pass or doc.is_encrypted:
        hata.append("[pdf] PDF şifreli — şifresiz kaydet")
    govde = [_govde_metni(pg) for pg in doc]
    dikey, yogun = _tablet(doc, govde)
    if Y.oku(KL.kd(k)/"plan.json").get("sablon")=="stitch-1":
        hata.extend("[Stitch] "+x for x in IZ.stitch_kontrol(doc))
    R["yatay"] = not dikey
    R["yogun_sayfa"] = yogun
    if dikey:
        hata.append(f"[yatay] Tablet için yatay yeniden düzenle, kare/dikey sayfalar {dikey}")
    if yogun:
        uyari.append(f"[yogun] {yogun} sayfalarında 110 sözcük aşıldı. Yazıyı küçültmeden şekle dönüştür veya böl.")
    sorular = SS.secim(v2,Y.oku(KL.kd(k)/"bilgi.json"))
    soru_sayfa, sorunlar = SS.kontrol(sorular,[pg.get_text() for pg in doc],IZ.oku(doc))
    hata.extend(sorunlar)
    R["soru_sayfalari"] = sorted(soru_sayfa)
    cozum_sayfa = set(range(min(soru_sayfa,default=len(doc)+1),len(doc)+1)) - soru_sayfa
    spot = IZ.spotlar(doc)
    ozet = {x[0] for x in spot}
    R["spot_sayfalari"] = sorted(ozet)
    if k.startswith("k3-") or spot:
        son = min(soru_sayfa, default=len(doc)+1)-1
        kusur = IZ.spot_kontrol(spot, son, len(P))
        if not kusur:
            for s, iz, _, _, _, r in spot:
                pg = doc[s-1]
                alan = pymupdf.Rect(*(v*a for v,a in zip(r, (pg.rect.width,pg.rect.height)*2)))
                metin = set(kokler(pg.get_text(clip=alan)))
                dayanak = " ".join(c for no in iz[5:].split() for c in P[int(no)-1]["cumleler"])
                if len(metin & set(kokler(dayanak))) < 2:
                    kusur.append(f"s{s} {iz} için dersle eşleşen somut bilgi eksik")
        hata.extend("[spot] "+x for x in kusur)
    # Özette tekrar edilen bilgiler ana anlatımın eksiklerini gizleyemez.
    tum = set(kokler(" ".join(t for i,t in enumerate(govde,1) if i not in soru_sayfa | ozet)))
    konusma = " ".join(c for p in P for c in p["cumleler"])
    kk = set(kokler(konusma))
    # [metin_katmani] yazı gerçek metin olmalı (görsele gömülü yazı işaretlenemez, aranamaz, okunamaz)
    if len(tum) < 0.25 * len(kk):
        hata.append(f"[metin_katmani] PDF'te okunabilir metin çok az ({len(tum)} kök; konuşmada {len(kk)}) — bilgi görselin İÇİNE yazılmaz, "
                    "gerçek metin olarak dizilir (görsel üretip sayfaya yapıştırma; yazıyı HTML/PDF metni olarak koy)")
    kucuk = sum(1 for pg in doc for b in pg.get_text("dict")["blocks"] for l in b.get("lines", []) for sp in l["spans"]
                if sp["text"].strip() and sp["size"] < 7.5)
    if kucuk > 12:
        uyari.append(f"[yazi_boyu] {kucuk} metin parçası 7,5 pt'den küçük — telefonda okunmaz")
    # [kaynak] PDF'teki bilgi konuşma metninde ya da orijinal PDF'te olmalı (kural 4)
    D = KL.kaynak(k)
    sayf = {int(a): b for a, b in json.loads((D / "sayfalar.json").read_text(encoding="utf-8")).items()} if (D / "sayfalar.json").exists() else {}
    havuz = kk | set(kokler(" ".join(sayf.values()))) | set(kokler(v2["baslik"]))
    if sorular:
        havuz.update(kokler("Çözüm İpucu Eleme Yanıt"))
    yok = sorted(tum - havuz)
    sayi = sorted((x[1:] for x in yok if x.startswith("#") and int(x[1:]) > 12), key=int)
    if sayi:
        hata.append(f"[kaynak_sayi] konuşmada ve orijinal PDF'te olmayan sayı(lar): {', '.join(sayi[:30])} — sayı kaynaktaki gibi yazılır "
                    "(sayfa numarası yalnız sayfanın en altındaki şeritte durur)")
    soz = [x for x in yok if not x.startswith("#")]
    oran = len(soz) / max(1, len(tum))
    R["kaynak_disi_oran"] = round(oran, 3)
    if oran > KAYNAK_HATA:
        hata.append(f"[kaynak] PDF'teki sözcüklerin %{oran * 100:.0f}'i konuşmada/orijinal PDF'te yok (sınır %{KAYNAK_HATA * 100:.0f}): {', '.join(soz[:40])}… "
                    "— kaynak dışı bilgi eklenmez; konuşma metnindeki terimleri kullan")
    elif oran > KAYNAK_UYARI:
        uyari.append(f"[kaynak] kaynakta geçmeyen sözcükler (%{oran * 100:.0f}), denetçi tek tek bakar: {', '.join(soz[:40])}")
    R["kaynak_disi"] = soz[:120]
    for s, t in enumerate(govde, 1):
        if s in soru_sayfa:
            continue
        m = YASAK.search(t)
        if m:
            hata.append(f"[uslup] sayfa {s}: '{m.group(0)}' — slayt/PDF/şık/soru kökü anılmaz, bilgi yazılır")
    # [eksiksiz] her paragrafın bilgisi PDF'te; [takip] cümleler işaretlenebiliyor; [cikmis] sınav bilgisi yerinde
    eksik = []
    for pi, p in enumerate(P):
        ks = set(kokler(" ".join(p["cumleler"])))
        if len(ks) >= 6 and len(ks & tum) / len(ks) < PARAGRAF_ALT:
            eksik.append(pi + 1)
    if eksik:
        hata.append(f"[eksiksiz] bilgisi PDF'te bulunmayan paragraf(lar): {', '.join(map(str, eksik[:50]))} — konuşmadaki temel bilgi korunur; "
                    "bu paragrafların bilgisini madde/tablo/şema olarak ekle (konuşmadaki terimlerle)")
    C = [p["cumleler"] for p in P]
    ic = icerikli_cumleler(k, C)
    kartlar = IZ.oku(doc)
    R["kart"] = len(kartlar)
    stitch = Y.oku(KL.kd(k)/"plan.json").get("sablon")=="stitch-1"
    if not stitch:
        uyari.append("[şablon] Eski plan. Yeni ders için K0 hazırlığını yenile. Stitch geçişleri denetlenmedi.")
    if stitch and not kartlar:
        hata.append("[Stitch] Ses bağları ve açılış sayfaları doğrulanamadı")
    if kartlar:
        hedefler, sorun = IZ.plan(kartlar, C, cozum_sayfa)
        if stitch and not sorun:
            R["gecisler"], kusur = _sunum(k,P,doc,hedefler,soru_sayfa,ozet)
            R["sunumSha"] = _sunum_sha(P,k)
            tip, ham = doc.xref_get_key(doc.pdf_catalog(),"MeDSorSekil")
            if tip!="string":
                kusur.append("Görsel etiket ölçümü eksik. HTML baskısını yenile.")
            else:
                R["etiket_incele"] = json.loads(ham)
                sayfalar = sorted({s for s,_,_ in R["etiket_incele"]})
                if sayfalar:
                    uyari.append(f"[görsel] Doğrudan okunabilir etiket saptanamadı. Baskıda incele {sayfalar}")
            hata.extend("[Stitch] "+x for x in kusur)
        if stitch or Y.oku(KL.kd(k)/"plan.json").get("sunum")==2:
            if any(hedefler.get((0,i),(None,))[0] != (1 if i==0 else 2) for i in range(len(C[0]))):
                sorun.append("İlk cümleyi kapağa, plan cümlelerini İçindekiler sayfasına bağla")
            if len(doc)<2 or not re.search(r"içindekiler",doc[1].get_text(),re.I):
                sorun.append("İkinci sayfada İçindekiler başlığı gerekli")
        if (A / "iz.gerekli").exists():
            resimli = {s for s in soru_sayfa if IZ.soru_gorseli_gorunur(doc[s-1])}
            sorun.extend(IZ.gorsel_kontrol(kartlar+spot,doc.page_count,resimli))
        if not sorun:
            R["sinav_cizgileri"], kusur = IZ.sinav_cizgileri(doc,P)
            hata.extend("[cizgi] "+x for x in kusur)
        if set(x[0] for x in kartlar) != set(range(1,doc.page_count+1)) - soru_sayfa - ozet:
            hata.append("[kart] Her modern sayfa kendi anlatımına bağlanmalı")
        hata.extend("[kart] " + x for x in sorun[:15])
        for s, iz, bilgi, rol, resim, r in kartlar:
            pg = doc[s-1]
            alan = pymupdf.Rect(*(v*a for v,a in zip(r, (pg.rect.width,pg.rect.height)*2)))
            t = pg.get_text(clip=alan)
            if not sorun:
                p, bas, son = IZ.aralik(iz, P)
                bolum = C[p-1][bas-1:son]
                koken = set(kokler(" ".join(bolum)))
                if len(koken) >= 6 and len(koken & set(kokler(t))) < 2:
                    hata.append(f"[kart] s{s} {iz} kartında o anlatıma ait ayırt edici terimleri ve açıklamayı göster")
            if bilgi and not IZ.ONCELIK.search(t):
                hata.append(f"[bilgi] s{s} {iz} kartında üstünlük veya tercih ve koşulu açık yazılmalı")
            if not t.strip() and not resim:
                hata.append(f"[kart] s{s} {iz} boş kart")
    elif (A / "iz.gerekli").exists():
        hata.append("[kart] Yeni ders için data-iz bağlantılı baskı gerekli")
    if any(x.startswith(("[kart]", "[Stitch]")) for x in hata):
        R.update(hata=len(hata), hatalar=hata, uyari=uyari)
        (A / "kapi_rapor.json").write_text(json.dumps(R, ensure_ascii=False), encoding="utf-8")
        _denetim_girdi(k, R)
        print("HATA", *hata[:6])
        doc.close()
        return 1
    c_out, _, say, bos = esle(pdf, C, ic)
    hatalar, uyarilar = _sinav_etiketi(govde, P, c_out)
    hata.extend(hatalar)
    uyari.extend(uyarilar)
    harita = [{"paragraf": pi + 1, "orijinal": p["sayfa"],
               "modern": sorted({isr["s"] for isr in c_out[pi]})}
              for pi, p in enumerate(P)]
    (A / "sayfa_haritasi.json").write_text(json.dumps(harita, ensure_ascii=False), encoding="utf-8")
    t_oran = 1 - len(bos) / max(1, len(ic))
    R["icerikli_cumle"] = len(ic)
    R["takip_oran"], R["isaret"] = round(t_oran, 3), say
    ornek = "; ".join(f"[{pi + 1}] {C[pi][ci][:70]}" for pi, ci in bos[:25])
    if t_oran < TAKIP_ALT:
        hata.append(f"[takip] içerikli cümlelerin yalnız %{t_oran * 100:.0f}'i PDF'te işaretlenebiliyor (alt sınır %{TAKIP_ALT * 100:.0f}). "
                    f"Karşılığı olmayanlar: {ornek}")
    elif t_oran < TAKIP_HEDEF:
        uyari.append(f"[takip] %{t_oran * 100:.0f} (hedef %{TAKIP_HEDEF * 100:.0f}). Karşılığı olmayan cümleler: {ornek}")
    for pi, p in enumerate(P):
        for ci, ck in enumerate(p["cikmis"]):
            # uyarı cümlesi ("… çıkmış sınavda sorulmuştur") bilgiyi taşımaz: bilgi kendisinde ya da bir önceki cümlededir
            if ck and all(c_out[pi][q]["t"] in ("sayfa", "resim") for q in range(max(0, ci - 1), ci + 1)):
                hata.append(f"[cikmis] sınavda sorulmuş bilgi PDF'te yazılı değil — paragraf {pi + 1}: {p['cumleler'][ci][:110]}")
    gor_n = sum(len(pg.get_images(full=True)) for pg in doc)
    # Tablo zeminleri ve ince çizgiler tek başına şekil sayılmaz. Adayı denetçi doğrular.
    ciz_n = 0
    vektor = []
    for pg in doc:
        yollar = pg.get_drawings()
        ciz_n += bool(yollar)
        if sum(min(y["rect"].width, y["rect"].height) > 4
               and max(y["rect"].width, y["rect"].height) > 18
               and any(o[0] in ("c", "l") for o in y["items"]) for y in yollar) >= 2:
            vektor.append(pg.number + 1)
    R["vektor_aday_sayfa"] = vektor
    R["gorsel"], R["cizimli_sayfa"] = gor_n, ciz_n
    hedef = Y.oku(A/"gorsel_hedef.json")
    if hedef:
        R["gorsel_taban"] = hedef["taban"]
        R["gorsel_hedef"] = "Her sayfada öğretici görsel, ders başına 2–10 karakterli sahne"
        if gor_n + len(vektor) < doc.page_count:
            uyari.append(f"[gorsel] Hedef {hedef['hedef']}. Özgün panelleri elle say, eksik önemli ilişkileri tamamla.")
    if not gor_n and not vektor:
        uyari.append("[gorsel] Açıklayıcı çizim algılanmadı. Anlatımdaki güç ilişkiyi sayfada göster ve gözle denetle.")
    bos_sayfa = [s for s, t in enumerate(govde, 1) if s not in soru_sayfa and len(kokler(t)) < 5 and not doc[s - 1].get_images()]
    if bos_sayfa:
        hata.append(f"[bos_sayfa] içeriksiz sayfa(lar): {bos_sayfa[:20]} — taşan/boş sayfa bırakılmaz")
    _onizleme(doc, A / "onizleme.png")
    # denetçi PDF'i değil bu düz metni okur (sayfa sayfa; token)
    (A / "metin.md").write_text("\n\n".join(f"## sayfa {s}\n{t}" for s, t in enumerate(govde, 1)), encoding="utf-8")
    R.update({"hata": len(hata), "hatalar": hata, "uyari": uyari, "pdfSha": hashlib.sha1(pdf.read_bytes()).hexdigest(),
              "v2Sha": _sha(json.dumps(C, ensure_ascii=False))})
    (A / "kapi_rapor.json").write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding="utf-8")
    doc.close()
    _denetim_girdi(k, R)
    for h in hata[:60]:
        print("HATA ", h)
    for u in uyari[:25]:
        print("UYARI", u)
    print(f"{k} alt PDF: {len(hata)} HATA, {len(uyari)} UYARI · {R['sayfa']} sayfa, {pdf.stat().st_size // 1024} KB · takip %{t_oran * 100:.0f} {say} · "
          f"kaynak dışı %{oran * 100:.0f} · raster {gor_n}, vektör adayı {vektor} · düzen denetimi: {A}/onizleme.png")
    return 1 if hata else 0


def _denetim_girdi(k: str, R: dict) -> None:
    """PDF denetçisinin tek girdisi (0 HATA'da). Karar `alt_pdf/denetim.json`'a PDF sürümüyle yazılır; `isaret` onu arar (her sürümde:
    önceden yalnız dış ajan sürümünde zorlanıyordu, Codex/Claude PDF'i denetimsiz yayına bağlanabiliyordu)."""
    A = ad(k)
    f = A / "denetim_girdi.md"
    if R["hata"]:
        (A/"yeniden_incele.md").unlink(missing_ok=True)
        f.unlink(missing_ok=True)
        return
    arsiv = Y.oku(A/"gorsel_kayit.json")
    if arsiv and arsiv["pdf"]!=R["pdfSha"]:
        raise ValueError("Görsel kaydı başka baskıya ait. HTML baskısını yenile.")
    sha = R["pdfSha"][:12]
    # Denetçinin okuma sırasını PDF ile aynı tut. Kaynak talimatlarını yeniden taşıma.
    odak = ""
    if R.get("kart"):
        P = _paragraflar(_v2(k))
        with pymupdf.open(A / "modern.pdf") as doc:
            baglar = IZ.oku(doc)
            spotlar = IZ.spotlar(doc)
            satirlar, sayfalar = [], []
            for s, pg in enumerate(doc, 1):
                bas = len(satirlar)
                satirlar.append(f"## Sayfa {s} · ses")
                for sayfa, iz, *_ in spotlar:
                    if sayfa == s:
                        for no in iz[5:].split():
                            if no.isdecimal() and 1 <= int(no) <= len(P):
                                satirlar.append(f"[Spot kaynağı {no}] " + " ".join(P[int(no)-1]["cumleler"]))
                for sayfa, iz, bilgi, rol, _, _ in baglar:
                    if sayfa != s:
                        continue
                    p, a, b = IZ.aralik(iz, P)
                    par = P[p-1]
                    ozet = " ".join(("★ " if par["cikmis"][j] else "") + par["cumleler"][j] for j in range(a-1,b))
                    satirlar.append(f"[{iz} · s{par['sayfa']}] {ozet}")
                satirlar += ["### PDF", pg.get_text() if s in R.get("soru_sayfalari",[]) else _govde_metni(pg)]
                sayfalar.append("\n".join(satirlar[bas:]))
            odak = Y.pdf_odak(A, doc, sayfalar, sha, Y.damga(json.dumps(P,ensure_ascii=False)))
        (A/"karsilastir.md").write_text("\n".join(satirlar),encoding="utf-8")
        oku = f"Oku: bu dosya + {A}/karsilastir.md + {A}/onizleme.png + {A}/referans/ikili-2.jpeg + {A}/modern.pdf (özellikle görüntü, karakter ve sorular)."
        klinik = goruntuler(k,_v2(k))
        if klinik:
            oku += f" Görüntüleri {KL.kaynak(k)}/orijinal.pdf ile karşılaştır. Paragraf → kaynak sayfası {klinik}."
    else:
        oku = f"Oku: bu dosya + {A}/metin.md + {A}/onizleme.png + {KL.kd(k)}/denetim_girdi.md (yalnız D)."
    L = [f"# Modern PDF denetim girdisi — {k} · pdf {sha}",
         "Her içerik ve devam sayfasında başlıkları ve şeridi kapat. Ses ve önceki sayfa olmadan ilk bilgi cümlesi "
         "ana konuyu ve varsa alt konunun onunla bağını açıklıyor mu? Her yeni alt bölümde, tablo, şema ve spot açıklamasında da bak. "
         "Bağ yalnız başlıktan anlaşılıyorsa KALIR. Sayfayı ve kopuk ifadeyi bildir. Soru yanıtını açığa çıkarma.",
         "Her basılı şekli açıklama metnini kapatarak incele. Yapı, yön, değişim ve sonuç görünür mü? Etiketsiz mekanizma, "
         "adsız noktalar veya simgeler, kaynakla uyuşmayan ayrıntı ve yalnız alt metinde açıklanan çizim KALIR. Soruda yanıtı gizle.",
         "Tekrarlanan aynı şema, ara başlıksız geçiş, her sayfada öğretici çizim olmaması, karakterli sahnenin 2–10 aralığı dışında olması, taşma ve okunaksız metin KALIR. Sayfa içindeki görselin gerçekten o bilgiyi anlattığını doğrula.",
         *([f"Kapak ve İçindekiler ile her geçişi baskıda aç. Paragraf, kod, sayfa, başlık {R['gecisler']}. "
            "20 veya 21 sıradan içerik sayfasına benziyorsa KALIR. 13 için görünür bölüm şeridi ara."] if R.get("sunumSha") else []),
         "Stitch baskıda İçindekiler hedeflerini, yer imlerini, bölüm geçişlerini ve kesitleri denetle. "
         "Şablon kodu, örnek tıbbi veri, üretim tarifi, çözümden önce yanıt veya yüklenmeyen dış görsel KALIR.",
         "Yeni derslerde kapak, İçindekiler, ara başlıklar ve ses planını karşılaştır. Görüntüleme için aynı kaynak kesiti, "
         "yön, bulgu, görünürlük, kimliksizleştirme ve ses bağını doğrula. Grafikte ölçü, eksen ve payda kaynağa uymalı.",
         "Ses ve tasarım aynı düşünce sırasını izliyor mu? Bağımsız konu ayrı başlık ve sayfada mı? Gerekçesi ayrılmış karar veya ilgisiz konular arasında nedensellik oku varsa KALIR.",
         "Yalnız mor düz alt çizgiyi geçmiş soruyla karşılaştır. Kırmızı çift çizgi kritik kararı veya tehlikeyi, "
         "turkuaz noktalı çizgi hocanın vurgusunu gösterir. Bunları kendi kaynağıyla doğrula. "
         "Rozet, yanlış seçenek veya koşulsuz genelleme KALIR.",
         "Her oku iki ucuna kadar izle. Bağlandığı yapıyı, birleşme noktasını, engelin yerini ve yönünü doğrula. "
         "Eksik koşul, yanlış hedef veya engeli yanlışlıkla atlayan dal varsa sayfayı bildir.",
         *[f"s{s} ★{hedef} altı çizili: {metin}" for s,hedef,metin in R.get("sinav_cizgileri",[])],
         "Tam soru sayfasında seçenekleri ve yanıt sızıntısını, ardından her sorunun ayrı çözüm sayfasında ipucu, eleme ve gerekçeli yanıtı denetle. Toplu sorular aynı kazanımı ölçmeli. Çeldiriciyi bilgi sayma. Eşleşme hatasında KALIR.",
         "Arşiv açıklaması görünür ilişkiyi doğru ve tek başına anlaşılır biçimde anlatmalı. Eksik, genel veya yanıltıcıysa KALIR.",
         *[f"s{g['sayfa']} {g['iz']} · {g['aciklama']}" for g in arsiv.get("gorseller",[])],
         f"Görsel hedefi {R.get('gorsel_hedef')}. Özgün öğretici panelleri say. Dekor, tekrar, ikon sayılmaz. Önemli ilişki eksikse KALIR.",
         *([f"Spot bilgiler s{R['spot_sayfalari']}. karsilastir.md içindeki [Spot kaynağı] satırlarıyla her kartı doğrula. Yeni bilgi veya koşul kaybı KALIR."] if R.get("spot_sayfalari") else []),
         "Spot ve hoca vurgusunu, gebelik dönemi ve yasağın kesinliğini sesle karşılaştır.",
         ("PDF sayfaları. " + odak["bilgi"] if odak else "Tam inceleme yap."),
         oku + " Başka dosya açma, PDF'i düzeltme.",
         *([f"Görünür etiketi doğrulanacak (sayfa, ses bağı, adet) {R['etiket_incele']}. "
            "Mekanizmada etiket yoksa KALIR. Doğrudan okunabilen sahne, soru veya bitişik metin etiketi varsa hangi "
            "görünür unsurun hangi ilişkiyi açıkladığını belirt. Alt metni kanıt sayma. GEÇER için JSON içine "
            f"gorsel_kapsam (1 ile {R['sayfa']} arasındaki incelenen tüm sayfa numaraları sıralı liste) ve "
            "gorsel_okuma (işaretlenen her sayfa numarasından kısa somut açıklamaya sözlük) ekle. GEÇER bulgular dizisi boş olmalı."]
           if "etiket_incele" in R else []),
         f"Çıktı (tek Write): `{A}/denetim.json`",
         '`{"karar": "GEÇER|KALIR", "pdf": "' + sha + '", "bulgular": [{"sayfa": 3, "sorun": "…", "kaynak": "konuşmadaki cümle kimliği/söz", "oneri": "…"}]}`',
         "", "Her kartın ses sırası ve görünür okuma sırası aynı mı? Her alt konunun gerekçesi, koşulu, üstünlük veya tercih kartı korunmuş mu? "
         "Her iki karakterin basılı görünümünü referans/ikili-2.jpeg ile karşılaştır. Yüz, saç, giysi, çizgi, renk ve poz uygunluğunu incele. SVG ikame, boş resim alanı ve uyuşmayan karakter KALIR. Aynı soruyu ölçen tekrarlı anlatım başlığı, kaynaksız bilgi veya vurgusuz kalan önemli ayrım KALIR. İlgisiz sahne, ters sıra, eksik karar veya yanlış bağlam KALIR.",
         "", "## Bak, bu sırayla",
         "1. Konuşma metnindeki her paragrafının ana bilgisi korunmuş mu? Tali kimya veya istatistiği geri getirme.",
         "2. PDF'te konuşmada olmayan sınanabilir bilgi (sayı, doz, ilaç, endikasyon, sınıflama) var mı.",
         "3. Tablo hücresi doğru satır/sütunda mı; şema oku doğru yönde mi; vaka kutusunda cevap sorudan sonra mı.",
         "4. Her görsel yakındaki hangi ifadeyi açıklıyor? Bağ, organ, taraf, yön ve etiketleri doğrula. Slayt kopyası, metin dökümü veya ilgisiz süs varsa KALIR.",
         "5. Okunurluk: taşan/üst üste binen yazı, boş kalan sayfa, tablette okunmayan çizim, görsel yerine uzun metin veya gereksiz formül.",
         "6. Kartın koşulu kaynak ve sesle aynı mı? İzlem uyarısı kesin yasağa çevrilmiş mi? Her sınav rozeti aynı ayrımı ölçen ★ ile desteklenmeli. Olgu yanıtı ipucundan sonra gelmeli. Grafiklerde ölçek ve birimi doğrula.",
         "", "## Kapının uyarıları (HATA değil; karar senin)"]
    L += [f"- {u}" for u in R.get("uyari") or []] or ["(yok)"]
    Y.brif(f,L,odak,sayfalar if R.get("kart") else [],"PDF sayfası")


# ───────────────────────── metin takibi (yayımlanmış ders) ─────────────────────────

def isaret(k: str) -> int:
    A = ad(k)
    v1 = KL.tam_anahtar(k)
    key = KL.yayin_anahtari(k, v1)
    pdf = A / "modern.pdf"
    R = json.loads((A / "kapi_rapor.json").read_text(encoding="utf-8")) if (A / "kapi_rapor.json").exists() else {}
    if (A / "iz.gerekli").exists() and not R.get("kart"):
        print(f"{key}: bu üretim için kart sırasını doğrulayan baskı yok")
        return 1
    if R.get("hata") != 0 or R.get("yatay") is not True or not pdf.exists():
        print(f"{key}: yatay PDF denetimi yok veya hatalı — ders TAMAMLANMADI (alt_pdf.py kapi {k})")
        return 1
    P = _paragraflar(_v2(k))
    if R.get("pdfSha") != hashlib.sha1(pdf.read_bytes()).hexdigest() or R.get("v2Sha") != _sha(json.dumps([p["cumleler"] for p in P], ensure_ascii=False)):
        print(f"{key}: PDF ya da konuşma metni kapıdan sonra değişmiş — önce `alt_pdf.py kapi {k}`")
        return 1
    if Y.oku(KL.kd(k)/"plan.json").get("sablon")=="stitch-1" and R.get("sunumSha")!=_sunum_sha(P,k):
        print(f"{key}: güncel bölüm ve geçiş denetimi eksik. PDF kapısını yeniden çalıştır.")
        return 1
    dn = A / "denetim.json"
    dj = json.loads(dn.read_text(encoding="utf-8")) if dn.exists() else {}
    if dj.get("karar") != "GEÇER" or dj.get("pdf") != R["pdfSha"][:12]:
        print(f"{key}: alt_pdf/denetim.json bu PDF için GEÇER değil — modern PDF'i yazarı olmayan denetçi onaylar "
              f"(girdi: alt_pdf/denetim_girdi.md, docs/ALT_PDF.md §6) — ders TAMAMLANMADI")
        return 1
    try:
        GA.ogretim_kontrol(R,dj)
        GA.onayla(ARSIV,A)
    except ValueError as e:
        print(f"{key}: {e}")
        return 1
    with urllib.request.urlopen(PI.api_iste(f"{PI.API}/api/canli-ders/{key}"), timeout=30) as r:
        d = json.load(r)
    paras = [p for b in d["bolumler"] for p in b["paragraflar"]]
    C = []
    for p in paras:
        sn = PI.cumle_sonlari(p["metin"])
        C.append([p["metin"][(sn[i - 1] if i else 0):e] for i, e in enumerate(sn)])
    if len(C) != len(P) or any(len(cs) != len(p["cumleler"]) for cs,p in zip(C,P)):
        print(f"{key}: yayımlanan metnin paragraf sayısı konusma_v2 ile tutmuyor — `klinik.py yayinla {k}` yeniden koşulmalı")
        return 1
    if R.get("kart"):
        def sade(x):
            return " ".join(x.split())
        V = [p for b in _v2(k)["bolumler"] for p in b["paragraflar"]]
        for i, (cs, p) in enumerate(zip(C,V)):
            for j, (canli, satir) in enumerate(zip(cs,p["cumleler"])):
                if sade(canli) not in {sade(satir["ses"]),sade(satir.get("ekran") or "")}:
                    print(f"{key}: kart ile yayın metni farklı {i+1}.{j+1}")
                    return 1
    ic = icerikli_cumleler(k, C)
    c_out, par_out, say, bos = esle(pdf, C, ic)
    hedef = MEDS / "data/sesli_anlatim/alt_pdf"
    hedef.mkdir(parents=True, exist_ok=True)
    shutil.copy(pdf, hedef / f"{key}.pdf")
    with pymupdf.open(pdf) as doc:
        n = doc.page_count
    out = {"surum": SURUM, "metinHash": hashlib.sha1("\n".join(p["metin"] for p in paras).encode("utf-8")).hexdigest(),
           "spotSayfalari": R.get("spot_sayfalari", []),
           "sayfa": n, "boyut": pdf.stat().st_size, "ad": f"{v1['baslik']} — modern ders notu.pdf",
           "paragraflar": par_out, "c": {str(paras[pi]["i"]): v for pi, v in c_out.items()}}
    tmp = hedef / f"{key}.tmp"
    tmp.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    os.replace(tmp, hedef / f"{key}.json")
    oran = 1 - len(bos) / max(1, len(ic))
    print(f"{key}: modern PDF takibi %{oran * 100:.0f} {say} · {n} sayfa → {hedef}/{key}.pdf")
    return 0 if oran >= TAKIP_ALT else 1


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("komut", choices=["hazirla", "istem", "bas", "kapi", "isaret","ara"])
    ap.add_argument("ders", help="k3-05 ya da k3-05-ag-<etiket>")
    ap.add_argument("ek", nargs="?", help="istem: parça no · bas: HTML dosyası")
    ap.add_argument("--palet", default="astra", help="astra | mor | mor-beyaz-pembe | yerel palet.json")
    ap.add_argument("--kopya",action="store_true",help="Asıl baskıyı değiştirmeden renk kopyası")
    a = ap.parse_args()
    if a.komut != "bas" and (a.kopya or a.palet != "astra"):
        ap.error("Renk seçenekleri yalnız bas komutunda geçerli.")
    if a.komut == "ara":
        for g in GA.ara(ARSIV,a.ders,10):
            print(ARSIV/"dosyalar"/g["dosya"],g["ders"],g["aciklama"])
    elif a.komut == "hazirla":
        hazirla(a.ders)
    elif a.komut == "istem":
        istem(a.ders, int(a.ek) if a.ek else None)
    elif a.komut == "bas":
        if not a.ek:
            sys.exit("bas: HTML dosyası gerekli")
        try:
            sys.exit(bas(a.ders, a.ek, a.palet, a.kopya))
        except (ValueError,OSError) as hata:
            ap.error(str(hata))
    elif a.komut == "kapi":
        sys.exit(kapi(a.ders))
    else:
        sys.exit(isaret(a.ders))


if __name__ == "__main__":
    main()
