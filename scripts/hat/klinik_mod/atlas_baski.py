"""Mevcut sesin ayrı dizindeki elle tasarlanmış PDF provasını hazırlar, basar ve denetler.

Ders metni, kaynak ve yayımlanmış işaretler salt okunur. TSV satırlarını yazar seçer.
"""
import argparse
from contextlib import contextmanager
import fcntl
import hashlib
import os
import re
import sys
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = ""
sys.path.insert(0, str(Path(__file__).resolve().parent))
import alt_pdf as A

KL = A.KL
Y = A.Y


def bolumler(P, kodlar, dosya):
    """Yalnız PDF bölüm adlarını uygula. Paragraf, ses ve soru numarası değişmez."""
    baslar = {}
    for i, satir in enumerate(dosya.read_text(encoding="utf8").splitlines(),1):
        if not satir.strip() or satir.startswith("#"):
            continue
        alan = satir.strip().split("\t")
        if len(alan)!=3 or not alan[0].isdecimal() or alan[1] not in {"13","20","21"} or not alan[2].strip():
            raise ValueError(f"bolumler.tsv satır {i} · paragraf TAB kod TAB bölüm adı")
        no = int(alan[0])
        if not 2<=no<=len(P) or no<=max(baslar,default=1) or P[no-1]["tur"]=="cikmis":
            raise ValueError(f"Geçersiz bölüm başlangıcı p{no}")
        baslar[no] = alan[2].strip()
        kodlar[no-1] = "+".join([alan[1]]+[x for x in kodlar[no-1].split("+") if x and x not in {"13","20","21"}])
    if 2 not in baslar:
        raise ValueError("İlk konu p2 olmalı")
    ad = None
    for no,p in enumerate(P,1):
        ad = baslar.get(no,ad)
        # Eski sesin aradaki çıkmış paragrafları da aynı konuya bağlıdır.
        # Soru ve çözüm sonda basılınca dönüş yeni bir konu açmaz.
        if ad:
            p["bolum"] = ad


def kesitler(P,kodlar,gorseller):
    """Eski seslerdeki kesitleri, yazarın seçimi ile özgün sayfa numarası eşleşince bağla."""
    baglar = {}
    for iz,sayfa in gorseller:
        if not re.fullmatch(r"[1-9]\d*(?:\.\d+(?:-\d+)?)?",iz):
            raise ValueError(f"Kesit ses bağı geçersiz {iz}")
        no = int(iz.split(".")[0])
        if no>len(P) or P[no-1]["sayfa"]!=sayfa:
            raise ValueError(f"p{iz} kaydı s{sayfa} kesitine ait değil. Görüntüyü kendi kaynak paragrafında anlat.")
        if set(kodlar[no-1].split("+")) & {"20","21"} and (iz==str(no) or iz.split(".")[1].split("-")[0]=="1"):
            raise ValueError(f"p{no}.1 geçişe ait. Kaynak kesitini ilgili devam cümleleriyle eşleştir.")
        baglar[no]=sayfa
    for no in baglar:
        tur=kodlar[no-1].split("+")
        if "goruntuleme" not in tur:
            kodlar[no-1]="+".join(x for x in [*tur,"goruntuleme"] if x)


def hazirlik(k, d, *, baski=True):
    plan = Y.oku(KL.kd(k)/"plan.json")
    v = A._v2(k)
    if (KL.kd(k)/"konusma_v2.json").read_bytes() != (d/"konusma_v2.json").read_bytes():
        raise ValueError("Onaylı anlatım değişti. Kaynağı karşılaştır.")
    P = Y.paragraflar(v)
    g = Y.oku(KL.kd(k)/"gosterim.json")
    if g.get("metin")!=KL._metin_sha(v) or len(g["oneriler"])!=len(P):
        raise ValueError("Gösterim planı güncel değil")
    if plan.get("sablon")!="stitch-1":
        if not (d/"bolumler.tsv").exists():
            raise ValueError("Ses sırasına göre bolumler.tsv yaz. CALISMA.md içindeki eski ders bölümünü uygula.")
        bolumler(P,g["oneriler"],d/"bolumler.tsv")
        sha = hashlib.sha256((KL.kaynak(k)/"orijinal.pdf").read_bytes()).hexdigest()
        onceki = Y.oku(d/"plan.json").get("kaynak_sha")
        if onceki and onceki != sha:
            raise ValueError("Prova sırasında orijinal PDF değişti. Kaynak eşlemesini yeniden doğrula.")
        plan.update(sablon="stitch-1",sunum=2,kaynak_sha=sha)
    yer,hata = A.astra_v2.gecisler(P,g["oneriler"])
    if baski and (d/"bolumler.tsv").exists():
        a=d/"alt_pdf"
        kaynak=A.GA.Topla((a/"birlesik.html").read_text(encoding="utf8"),a)
        kesitler(P,g["oneriler"],kaynak.klinik)
    if hata:
        raise ValueError(" · ".join(hata))
    Y.yaz(d/"plan.json",plan)
    Y.yaz(d/"gosterim.json",g)
    (d/"sunum.md").write_text("Kapak 01, İçindekiler 00\n"+"\n".join(
        f"p{n} · {kod} · {ad} · "+(f"#bolum-{n}" if yeni else "alt geçiş") for n,(kod,ad,yeni) in yer.items())+"\n")
    return P


@contextmanager
def prova(k,d,P):
    """Tek derslik CLI süresince salt okunur kaynak ve ayrı taslak. Çıkışta ayarları geri al."""
    eski_arsiv, eski_yol, eski_paragraflar = A.ARSIV, KL.kd, A._paragraflar
    def yol(ders):
        if ders!=k:
            raise ValueError("Provada başka derse erişilemez")
        return d
    try:
        A.ARSIV = d/"gorsel_arsivi"
        KL.kd = yol
        A._paragraflar = lambda v2:P
        yield
    finally:
        A.ARSIV, KL.kd, A._paragraflar = eski_arsiv, eski_yol, eski_paragraflar


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("ders",type=str)
    parser.add_argument("islem",choices=["hazirla","baski","kapi"],default="baski",nargs="?")
    args=parser.parse_args()
    k=args.ders
    if not re.fullmatch(r"k\d+-\d+",k):
        parser.error("Ders anahtarı gerekli")
    kok = KL.PROJE/"meds_temp"/"modern-atlas-1215"
    d=kok/k
    if not d.is_dir() or d.resolve()!=d or (d/"alt_pdf").is_symlink():
        parser.error("Ayrı prova klasörü bulunamadı")
    a=d/"alt_pdf"
    with (kok/".baski-kilidi").open("a") as kilit:
        fcntl.flock(kilit,fcntl.LOCK_EX)
        P=hazirlik(k,d,baski=args.islem!="hazirla")
        if args.islem=="hazirla":
            print((d/"sunum.md").read_text())
            return 0
        with prova(k,d,P):
            if args.islem=="baski":
                A._stil(a,True)
                rc=A.bas(k,str(a/"birlesik.html"))
                if rc:
                    return rc
            return A.kapi(k)


if __name__=="__main__":
    sys.exit(main())
