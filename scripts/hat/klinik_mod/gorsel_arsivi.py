"""Modern PDF görselleri için yerel, içerik adresli arşiv. Ağ/model çağrısı yok."""
import base64
import hashlib
import json
import os
import re
import tempfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

TURLER = {"png", "jpg", "jpeg", "webp", "svg", "gif", "avif"}


def ozet(b):
    return hashlib.sha256(b).hexdigest()


def yaz(yol, veri):
    yol.parent.mkdir(parents=True, exist_ok=True)
    if yol.exists():
        if yol.read_bytes() != veri:
            raise ValueError(f"Arşiv bütünlük hatası: {yol}")
        return
    with tempfile.NamedTemporaryFile(dir=yol.parent, delete=False) as t:
        t.write(veri)
    os.replace(t.name, yol)


def kaydet(kok, veri, tur, aciklama, etiket, ders, sayfa, iz, durum="taslak", pdf=""):
    tur = tur.lower().lstrip(".")
    if tur == "jpeg":
        tur = "jpg"
    if not veri or tur not in TURLER or not aciklama.strip():
        raise ValueError(f"Görsel veya açıklama eksik: {ders} s{sayfa} {iz}")
    ad = ozet(veri)+"."+tur
    yaz(kok/"dosyalar"/ad, veri)
    kayit = dict(dosya=ad, aciklama=aciklama.strip(), etiket=etiket, ders=ders,
                 sayfa=sayfa, iz=iz, durum=durum, pdf=pdf)
    b = json.dumps(kayit, ensure_ascii=False, indent=2).encode()
    yaz(kok/durum/(ozet(b)+".json"), b)
    return kayit


def oku(yol):
    return json.loads(yol.read_text(encoding="utf-8"))


def terimler(t):
    return set(re.findall(r"[a-zçğıöşü0-9]{2,}",t.replace("İ","i").replace("I","ı").lower())) - {
        "bir","bu","ile","olarak","daha","ve","veya","için","olan","gibi","en","de","da","sonra"}


def ara(kok, metin, adet=4):
    aranan = terimler(metin)
    sonuc = {}
    for yol in (kok/"onayli").glob("*.json"):
        k = oku(yol)
        ad = k["dosya"]
        soz = terimler(k["aciklama"]+" "+k["etiket"])
        ortak = aranan & soz
        if not ortak or (not any(len(x)>=3 for x in ortak) and len(ortak)<2):
            continue
        puan = len(ortak)**2 / len(soz)
        if ad not in sonuc or puan > sonuc[ad][0]:
            sonuc[ad] = puan,k
    return [k for _,k in sorted(sonuc.values(),key=lambda x:(-x[0],x[1]["dosya"]))[:adet]]


class Topla(HTMLParser):
    def __init__(self, html, klasor):
        super().__init__()
        self.html, self.klasor = html, klasor.resolve()
        self.satir = [0]+[m.end() for m in re.finditer("\n",html)]
        self.sayfa, self.svg, self.yigin, self.kayit = 0, 0, [], []
        self.sorular = set()
        self.feed(html)
        self.close()
        if self.svg:
            raise ValueError("Kapanmamış SVG")

    def konum(self):
        satir,sutun = self.getpos()
        return self.satir[satir-1]+sutun

    def ekle(self, attr, veri, tur):
        iz = next((v for _,v in reversed(self.yigin) if v),"")
        aciklama = attr.get("data-anlam") or attr.get("aria-label") or attr.get("alt") or ""
        self.kayit.append((veri,tur,aciklama,attr.get("data-etiket",""),self.sayfa,iz))

    def handle_starttag(self,tag,attrs):
        a = dict(attrs)
        if tag=="svg":
            if not self.svg:
                self.bas, self.attr = self.konum(), a
            self.svg += 1
        if self.svg:
            return
        if tag=="section" and "sayfa" in a.get("class","").split():
            self.sayfa += 1
            if "data-soru" in a:
                self.sorular.update((self.sayfa,self.sayfa+1))
        if tag not in "area base br col embed hr img input link meta param source track wbr".split():
            self.yigin.append((tag, "spot:"+a["data-spot"] if "data-spot" in a else a.get("data-iz")))
        if tag!="img":
            return
        src = a.get("src") or ""
        if src.startswith("data:"):
            m = re.fullmatch(r"data:image/(svg\+xml|png|jpe?g|webp|gif|avif);base64,(.+)",src,re.S)
            if not m:
                raise ValueError("Görseli yerel dosya veya base64 olarak ver.")
            self.ekle(a,base64.b64decode("".join(m[2].split()),validate=True),m[1].split("+")[0])
            return
        url = urlsplit(src)
        yol = (self.klasor/unquote(url.path)).resolve()
        if url.scheme or url.netloc or not yol.is_relative_to(self.klasor) or not yol.is_file():
            raise ValueError(f"Görseli HTML yanındaki cizim/ altında sakla: {src}")
        veri = yol.read_bytes()
        if not veri:
            raise ValueError("Boş görsel")
        self.ekle(a,veri,yol.suffix)

    def handle_endtag(self,tag):
        if self.svg:
            if tag=="svg":
                self.svg -= 1
                if not self.svg:
                    metin = self.html[self.bas:self.html.index(">",self.konum())+1]
                    if not re.search(r'\sxmlns\s*=',metin.split(">")[0]):
                        metin = metin[:4]+' xmlns="http://www.w3.org/2000/svg"'+metin[4:]
                    ElementTree.fromstring(metin)
                    self.ekle(self.attr,metin.encode(),"svg")
            return
        for i in range(len(self.yigin)-1,-1,-1):
            if self.yigin[i][0]==tag:
                del self.yigin[i:]
                break


def topla(kok,html,klasor,ders):
    # Baskıdaki DOM önce anlatım ve spotları, sonra soru-çözüm çiftlerini taşır.
    kaynak = Topla(html,klasor)
    sira = sorted(range(1,kaynak.sayfa+1),key=kaynak.sorular.__contains__)
    hedef = {s:i for i,s in enumerate(sira,1)}
    return [kaydet(kok,b,t,a,e,ders,hedef.get(s,s),iz) for b,t,a,e,s,iz in kaynak.kayit]


def onayla(kok,klasor):
    liste = klasor/"gorsel_kayit.json"
    if not liste.exists():
        return
    m = oku(liste)
    sha = hashlib.sha1((klasor/"modern.pdf").read_bytes()).hexdigest()
    karar = oku(klasor/"denetim.json")
    rapor = oku(klasor/"kapi_rapor.json")
    if (sha!=m["pdf"] or karar.get("pdf")!=sha[:12] or karar.get("karar")!="GEÇER"
            or rapor.get("pdfSha")!=sha or rapor.get("hata")!=0):
        raise ValueError("Görsel arşivi için güncel PDF, kapı ve denetim gerekli.")
    for k in m["gorseller"]:
        b = (kok/"dosyalar"/k["dosya"]).read_bytes()
        if ozet(b)!=k["dosya"].split(".")[0]:
            raise ValueError("Arşiv görseli değişmiş")
        kaydet(kok,b,k["dosya"].split(".")[-1],k["aciklama"],k["etiket"],k["ders"],
               k["sayfa"],k["iz"],"onayli",sha)
