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


def kaydet(kok, veri, tur, aciklama, etiket, ders, sayfa, iz, durum="taslak", pdf="", karakter="", pafta=""):
    tur = tur.lower().lstrip(".")
    if tur == "jpeg":
        tur = "jpg"
    if not veri or tur not in TURLER or not aciklama.strip():
        raise ValueError(f"Görsel veya açıklama eksik: {ders} s{sayfa} {iz}")
    ad = ozet(veri)+"."+tur
    yaz(kok/"dosyalar"/ad, veri)
    kayit = dict(dosya=ad, aciklama=aciklama.strip(), etiket=etiket, ders=ders,
                 sayfa=sayfa, iz=iz, durum=durum, pdf=pdf)
    if karakter:
        kayit.update(karakter=karakter, pafta=pafta)
    b = json.dumps(kayit, ensure_ascii=False, indent=2).encode()
    yaz(kok/durum/(ozet(b)+".json"), b)
    return kayit


def oku(yol):
    return json.loads(yol.read_text(encoding="utf-8"))


def terimler(t):
    return set(re.findall(r"[a-zçğıöşü0-9]{2,}",t.replace("İ","i").replace("I","ı").lower())) - {
        "bir","bu","ile","olarak","daha","ve","veya","için","olan","gibi","en","de","da","sonra"}


def sahne(k):
    # Eski kayıtta rol bilgisi yok. Metin yalnız aday önerir, pafta kontrolü yine gerekir.
    if k.get("karakter"):
        return k["karakter"]
    if k["dosya"].endswith((".png", ".jpg", ".webp")):
        return " ".join(x for x in ("kadin", "erkek")
                        if ("kadın" if x == "kadin" else x) in terimler(k["aciklama"]))
    return ""


def bagimsiz_svg(veri):
    """Başka şeklin kimliğini kullanan çizim tek dosya olarak taşınınca parçalanır."""
    try:
        agac=ElementTree.fromstring(veri)
    except ElementTree.ParseError:
        return False
    adlar={e.get("id") for e in agac.iter() if e.get("id")}
    for e in agac.iter():
        for key,t in e.attrib.items():
            if key.split("}")[-1]=="href" and (not t.startswith("#") or t[1:] not in adlar):
                return False
            if any(ad not in adlar for ad in re.findall(r"url\(#([^)]*)\)",t)):
                return False
    return True


def ara(kok, metin, adet=4, *, karakter=None, pafta=None):
    aranan = terimler(metin)
    sonuc = {}
    for yol in (kok/"onayli").glob("*.json"):
        k = oku(yol)
        ad = k["dosya"]
        if k.get("durum") != "onayli" or not k.get("pdf"):
            continue
        if karakter is not None and bool(sahne(k)) != karakter:
            continue
        if pafta and k.get("pafta") and k["pafta"] != pafta:
            continue
        soz = terimler(k["aciklama"]+" "+k["etiket"])
        ortak = aranan & soz
        if not ortak or (not any(len(x)>=3 for x in ortak) and len(ortak)<2):
            continue
        if ad.endswith(".svg"):
            dosya = kok/"dosyalar"/ad
            if not dosya.is_file() or not bagimsiz_svg(dosya.read_bytes()):
                continue
        puan = len(ortak)**2 / len(soz)
        if ad not in sonuc or puan > sonuc[ad][0]:
            sonuc[ad] = puan,k
    return [k for _,k in sorted(sonuc.values(),key=lambda x:(-x[0],x[1]["dosya"]))[:adet]]


def yerlestir(kok, klasor, kayit):
    """Onaylı görseli baskının doğrudan okuyacağı sabit yerel adla ver."""
    ad = kayit["dosya"]
    if not re.fullmatch(r"[0-9a-f]{64}\.[a-z]+", ad) or kayit.get("durum") != "onayli":
        raise ValueError("Geçersiz arşiv adayı")
    b = (kok/"dosyalar"/ad).read_bytes()
    if ozet(b) != ad.split(".")[0]:
        raise ValueError("Arşiv dosyası özeti tutmuyor")
    yol = Path(f"sahne_{int(ad[:16],16)}{Path(ad).suffix}") if sahne(kayit) else Path("cizim")/ad
    yaz(klasor/yol, b)
    return yol


class Topla(HTMLParser):
    def __init__(self, html, klasor):
        super().__init__()
        self.html, self.klasor = html, klasor.resolve()
        self.satir = [0]+[m.end() for m in re.finditer("\n",html)]
        self.sayfa, self.svg, self.yigin, self.kayit = 0, 0, [], []
        self.sorular = set()
        self.klinik = []
        self.goruntuleme = False
        self.rol = ""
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
        # Klinik sayfadaki diğer rasterlar da kesit içerebilir. Paylaşılabilir çizimler ayrı tutulur.
        if self.goruntuleme and tur.lstrip(".") != "svg":
            return
        rol = self.rol if tur.lstrip(".") != "svg" else ""
        pafta = ozet((self.klasor/"referans/ikili-2.jpeg").read_bytes()) if rol else ""
        self.kayit.append((veri,tur,aciklama,attr.get("data-etiket",""),self.sayfa,iz,rol,pafta))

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
            self.goruntuleme = "goruntuleme" in a.get("class","").split()
            if "data-soru" in a:
                self.sorular.update(range(self.sayfa,self.sayfa+1+len(a["data-soru"].split())))
        if tag == "article":
            self.rol = a.get("data-karakter","")
        if tag not in "area base br col embed hr img input link meta param source track wbr".split():
            self.yigin.append((tag, "spot:"+a["data-spot"] if "data-spot" in a else a.get("data-iz")))
        if tag!="img":
            return
        src = a.get("src") or ""
        if "data-kaynak-s" in a or src.startswith("kaynak/"):
            sayfa = a.get("data-kaynak-s","")
            iz = next((v for _,v in reversed(self.yigin) if v),"")
            if (not re.fullmatch(r"[1-9]\d*",sayfa) or not iz or not a.get("alt","").strip()
                    or not re.fullmatch(r"kaynak/[\w.-]+\.(?:png|jpe?g|webp)",src)
                    or not (self.klasor/src).resolve().is_relative_to(self.klasor)
                    or not (self.klasor/src).is_file() or not (self.klasor/src).stat().st_size):
                raise ValueError("Klinik görüntü için kaynak/ altında dosya, data-kaynak-s, alt ve ses bağı gerekli")
            self.klinik.append((iz,int(sayfa)))
            return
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
        if yol.is_relative_to(self.klasor/"kaynak") or yol.is_relative_to(self.klasor/"referans"):
            raise ValueError("Kaynak görüntüsü veya pafta ortak arşive eklenemez")
        veri = yol.read_bytes()
        if not veri:
            raise ValueError("Boş görsel")
        self.ekle(a,veri,yol.suffix)

    def handle_endtag(self,tag):
        if tag == "section":
            self.goruntuleme = False
        if tag == "article":
            self.rol = ""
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


def topla(kok,html,klasor,ders, goruntuler=None):
    # Baskıdaki DOM önce anlatım ve spotları, sonra soru-çözüm çiftlerini taşır.
    kaynak = Topla(html,klasor)
    if goruntuler is not None:
        bag = {}
        for iz, sayfa in kaynak.klinik:
            no = iz.split(".")[0]
            if goruntuler.get(no) != sayfa:
                raise ValueError(f"Görüntü ve ses kaynağı uyuşmuyor: {iz} s{sayfa}")
            bag[no] = sayfa
        if bag != goruntuler:
            raise ValueError(f"Kaynak görüntüsü eksik, paragraflar {sorted(goruntuler.keys()-bag.keys())}")
    sira = sorted(range(1,kaynak.sayfa+1),key=kaynak.sorular.__contains__)
    hedef = {s:i for i,s in enumerate(sira,1)}
    return [kaydet(kok,b,t,a,e,ders,hedef.get(s,s),iz,karakter=r,pafta=p) for b,t,a,e,s,iz,r,p in kaynak.kayit]


def ogretim_kontrol(rapor, karar):
    """İçerik kararını bağımsız denetçi verir. Burada baskı ve kapsam doğrulanır."""
    if not rapor.get("sunumSha"):
        return
    if "etiket_incele" not in rapor or not rapor.get("sayfa"):
        raise ValueError("Görsel denetim girdisi eksik. Stitch baskısını ve PDF kontrolünü yenile.")
    if karar.get("pdf")!=rapor["pdfSha"][:12] or karar.get("karar")!="GEÇER" or karar.get("bulgular")!=[]:
        raise ValueError("Güncel görsel denetimi geçmedi")
    if karar.get("gorsel_kapsam")!=list(range(1,rapor["sayfa"]+1)):
        raise ValueError("Bağımsız denetçi baskıdaki tüm sayfaları sırayla kontrol etmeli")
    okuma = karar.get("gorsel_okuma",{})
    gereken = {str(s) for s,_,_ in rapor["etiket_incele"]}
    if not isinstance(okuma,dict) or any(not isinstance(okuma.get(s),str) or not okuma[s].strip()
                                        for s in gereken):
        raise ValueError("İşaretli görsellerin baskıdan nasıl okunduğunu her sayfa için açıkla")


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
    ogretim_kontrol(rapor,karar)
    for k in m["gorseller"]:
        b = (kok/"dosyalar"/k["dosya"]).read_bytes()
        if ozet(b)!=k["dosya"].split(".")[0]:
            raise ValueError("Arşiv görseli değişmiş")
        if k["dosya"].endswith(".svg") and not bagimsiz_svg(b):
            continue
        kaydet(kok,b,k["dosya"].split(".")[-1],k["aciklama"],k["etiket"],k["ders"],
               k["sayfa"],k["iz"],"onayli",sha,k.get("karakter",""),k.get("pafta",""))
