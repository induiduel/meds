"""Yeni derslerin ses, baskı ve görsel arşivi sözleşmesi. Gerçek derse yazmaz."""
import tempfile
import json
import atlas_baski
import unittest
from pathlib import Path
from unittest.mock import patch
import pymupdf

import alt_pdf as AP
import gorsel_arsivi as GA
import klinik as K
import soru_sayfasi as S


class Sunum(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.a = a = Path(tmp.name)
        self.arsiv = a/"arsiv"
        for mod,ad,deger in [(AP,"ad",lambda k:a),(AP,"ARSIV",self.arsiv),
                             (K,"kaynak",lambda k:a),(K,"kd",lambda k:a)]:
            p = patch.object(mod, ad, deger)
            p.start()
            self.addCleanup(p.stop)

    def test_kaynak_listesi(self):
        self.assertEqual(K._goruntuleme_sayfalari("Görüntüleme: 3, 5",range(1,6)),{3,5})
        self.assertFalse(K._goruntuleme_sayfalari("Görüntüleme: yok",range(1,6)))
        with self.assertRaises(ValueError):
            K._goruntuleme_sayfalari("Görüntüleme: 7",range(1,6))

    def test_kesitler(self):
        with pymupdf.open() as doc:
            for i in range(5):
                pg = doc.new_page()
                pix = pymupdf.Pixmap(pymupdf.csRGB,pymupdf.IRect(0,0,256,256),False)
                pix.clear_with(i*30)
                pg.insert_image(pg.rect,pixmap=pix)
            doc.save(self.a/"orijinal.pdf")
        self.assertEqual(K._gorsel_sayfalar(self.a/"orijinal.pdf"), {1,2,3,4,5})

    def test_arsiv(self):
        a,r=self.a,self.arsiv
        AP.IZ.referanslar(a/"referans", AP.REFERANS)
        (a/"sahne_01.png").write_bytes(b"ornek")
        h='<article data-iz="2" data-karakter="kadin"><img src="sahne_01.png" alt="Dirseğini tutuyor"></article>'
        g, = GA.topla(r,h,a,"test")
        self.assertFalse(GA.ara(r,"Dirseğini",karakter=True))
        GA.kaydet(r,b"ornek","png",g["aciklama"],"", "test",1,"2","onayli","abc",g["karakter"],g["pafta"])
        self.assertFalse(GA.ara(r,"Dirseğini",karakter=True,pafta="baska"))
        k, = GA.ara(r,"Dirseğini",karakter=True,pafta=AP.IZ.ANA_PAFTA)
        self.assertEqual(k["karakter"],"kadin")
        yol = GA.yerlestir(r,a,k)
        self.assertRegex(str(yol),r"^sahne_\d+\.png$")
        AP.IZ.sahne_dogrula(h.replace("sahne_01.png",str(yol)),a,AP.REFERANS)
        (r/"dosyalar"/k["dosya"]).write_bytes(b"bozuk")
        with self.assertRaisesRegex(ValueError,"özet"):
            GA.yerlestir(r,a,k)

    def test_kaynak(self):
        a=self.a
        (a/"kaynak").mkdir()
        (a/"kaynak/p2.png").write_bytes(b"kesit")
        h='<article data-iz="2"><img src="kaynak/p2.png" data-kaynak-s="7" alt="Kesit"></article>'
        self.assertEqual(GA.topla(self.arsiv,h,a,"test",{"2":7}),[])
        self.assertFalse(self.arsiv.exists())
        for hata in (h.replace('="7"', '="8"'), h.replace('data-kaynak-s','baska'),'',h.replace('kaynak/', './kaynak/')):
            with self.assertRaises(ValueError):
                GA.topla(self.arsiv,hata,a,"test",{"2":7})

    def test_benzer(self):
        q = dict(id="a",stem="Ortak kavram için hangi seçenek uygundur?",options=[
            dict(text="Birinci seçenek",isCorrect=True),dict(text="İkinci seçenek")])
        b = dict(q,id="b",stem=q["stem"].replace("uygundur","uygundur ve yeterlidir"))
        c = dict(q,id="c",options=q["options"][::-1])
        with patch.object(K,"PROJE",self.a):
            self.assertEqual(K._cikmis_kumele([q,b,c]),{"a":"a","b":"b","c":"a"})
        with self.assertRaises(ValueError):
            S.ac('<soru no="2 1"/>',[])

    @unittest.skipUnless(AP.CHROME,"Chrome yok")
    def test_toplu(self):
        a=self.a
        AP._stil(a)
        q = dict(no=1,p=2,kok="İlk ayrım?",sec=["İlk","Son"],harf="B")
        b = dict(q,no=2,p=3,kok="İkinci ayrım?",harf="A")
        h = a/"test.html"
        h.write_text('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="astra-stil/tablet.css"><body>'+
                     S.ac('<soru no="1 2"/>',[q,b])+
                     '<section class="sayfa"><article data-iz="2">Çözüm 1 İpucu Örnek Eleme İlk Yanıt B) Son</article></section>'
                     '<section class="sayfa"><article data-iz="3">Çözüm 2 İpucu Veri Eleme Son Yanıt A) İlk</article></section>'
                     '<section class="sayfa"><article data-iz="1">Ders</article></section></body>')
        self.assertEqual(AP.bas("test",str(h)),0)
        with pymupdf.open(a/"modern.pdf") as d:
            self.assertEqual(len(d),4)
            self.assertEqual(AP.IZ.cozumler(d),{3,4})
            metin = [pg.get_text() for pg in d]
            baglar = AP.IZ.oku(d)
            self.assertEqual(S.kontrol([q,b],metin,baglar),({2},[]))
            for x in (metin[:-1],metin[:2]+metin[2:][::-1],
                      [metin[0],metin[1]+" Yanıt A",*metin[2:]]):
                self.assertTrue(S.kontrol([q,b],x,baglar)[1])
            self.assertTrue(S.kontrol([q,b],metin,baglar[:-1])[1])

    @unittest.skipUnless(AP.CHROME,"Chrome yok")
    def test_sunum(self):
        a=self.a
        AP._stil(a)
        (a/"orijinal.pdf").write_bytes(b"orijinal")
        v2 = {"baslik":"Ders","bolumler":[{"baslik":"A","paragraflar":[
            {"sayfa":1,"cumleler":[{"ses":"Ders."},{"ses":"Plan."}]},
            {"sayfa":2,"cumleler":[{"ses":"Kesit."}]}]}]}
        AP.Y.yaz(a/"konusma_v2.json", v2)
        AP.Y.yaz(a/"plan.json",dict(sunum=2,kaynak_sha=GA.ozet(b"orijinal")))
        AP.Y.yaz(a/"gosterim.json",dict(metin=K._metin_sha(v2),oneriler=["","goruntuleme"]))
        AP.hazirla("test")
        self.assertIn('data-kaynak-s="2"',(a/"girdi_01.md").read_text())
        pix=pymupdf.Pixmap(pymupdf.csRGB,pymupdf.IRect(0,0,240,240),False)
        pix.clear_with(35)
        pix.save(a/"kaynak/p2.png")
        h=a/"test.html"
        html='''<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="astra-stil/tablet.css"><body>
        <section class="sayfa kapak"><article data-iz="1.1">Ders</article></section>
        <section class="sayfa icindekiler"><article data-iz="1.2">İçindekiler Plan</article></section>
        <section class="sayfa goruntuleme"><article data-iz="2">
        <img src="kaynak/p2.png" data-kaynak-s="2" alt="Kesit">Kesit</article></section></body>'''
        h.write_text(html.replace("icindekiler","eksik"))
        with self.assertRaisesRegex(ValueError,"icindekiler"):
            AP.bas("test",str(h))
        h.write_text(html)
        self.assertEqual(AP.bas("test",str(h)),0)
        with pymupdf.open(a/"modern.pdf") as doc:
            self.assertEqual([x[:2] for x in AP.IZ.oku(doc)],[[1,"1.1"],[2,"1.2"],[3,"2"]])
        self.assertEqual(AP.Y.oku(a/"gorsel_kayit.json")["gorseller"],[])

    def test_stitch_kodlari(self):
        for kod in ("18","19"):
            self.assertEqual(AP.astra_v2.ayir("| "+kod),("",kod+"+goruntuleme"))
        self.assertEqual(AP.astra_v2.ayir("cikmis a | 16+cozum"),("cikmis a","16+cozum"))
        for kod in ("17","23"):
            with self.assertRaises(ValueError):
                AP.astra_v2.ayir("| "+kod)

    @unittest.skipUnless(AP.CHROME,"Chrome yok")
    def test_stitch_icerik_ve_yer_imleri(self):
        a=self.a
        (a/"orijinal.pdf").write_bytes(b"test")
        AP.Y.yaz(a/"plan.json",dict(sablon="stitch-1",sunum=2,kaynak_sha=GA.ozet(b"test")))
        d = dict(baslik="Ders",bolumler=[dict(baslik="Ders",paragraflar=[
            dict(sayfa=1,cumleler=[dict(ses="Ders."),dict(ses="İçindekiler.")])]),
            dict(baslik="Ölçüt",paragraflar=[dict(sayfa=2,cumleler=[dict(ses="Ölçüt.")])])])
        AP.Y.yaz(a/"konusma_v2.json",d)
        AP.Y.yaz(a/"gosterim.json",dict(metin=K._metin_sha(d),oneriler=["","03"]))
        AP.hazirla("test")
        veri = (a/"girdi_01.md").read_text()
        for x in ("⟨03⟩","Stitch","1280 × 720","bolum-2","17 ve 23"):
            self.assertIn(x,veri)
        h=a/"test.html"
        q=[dict(no=i,p=i+2,kok=f"{i}. ayrım?",sec=["İlk","Son"],harf="B") for i in range(1,5)]
        sorular=S.ac('<soru no="1 2 3 4"/>',q)
        cozumler="".join(f'<section class="sayfa"><article data-iz="{i+2}">Çözüm {i} İpucu Metin Eleme İlk Yanıt B) Son</article></section>' for i in range(1,5))
        html="""<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="astra-stil/tablet.css"><body>
          <section class="sayfa kapak"><article data-iz="1.1"><h1>Ölçüt ve değişim</h1></article></section>
          <section class="sayfa icindekiler"><article data-iz="1.2">İçindekiler
          <a href="#bolum-2">Ölçüt</a><a href="#sorular">Çıkmış sorular</a></article></section>"""
        html+=sorular+cozumler+'<section id="bolum-2" class="sayfa"><article data-iz="2">Ölçüt</article></section>'
        h.write_text(html)
        self.assertEqual(AP.bas("test",str(h)),0)
        with pymupdf.open(a/"modern.pdf") as doc:
            self.assertFalse(AP.IZ.stitch_kontrol(doc))
            self.assertEqual(doc.get_toc(),[[1,"Ölçüt",3],[1,"Çıkmış sorular",4]])
            self.assertEqual(len(doc),8)
            self.assertEqual([l["page"] for l in doc[1].get_links()],[2,3])
            self.assertEqual(S.kontrol(q,[pg.get_text() for pg in doc],AP.IZ.oku(doc)),({4},[]))
            self.assertTrue(doc[0].search_for("Ölçüt ve değişim"))
        self.assertEqual(AP.bas("test",str(h),"mor",True),0)
        with pymupdf.open(a/"modern-mor.pdf") as kopya:
            self.assertEqual(kopya.get_toc(),[[1,"Ölçüt",3],[1,"Çıkmış sorular",4]])
        h.write_text(html.replace('#bolum-2','#yok'))
        self.assertEqual(AP.bas("test",str(h)),1)
        h.write_text(html.replace('data-iz="2"', 'style="height:780px;flex:none" data-iz="2"'))
        self.assertEqual(AP.bas("test",str(h)),1)

    def test_stitch_gecis_plani(self):
        P = [dict(bolum=b,tur="") for b in ("Ders","Başlangıç","Sonuç","Sonuç")]
        self.assertTrue(AP.astra_v2.gecisler(P, ["01","12","12","04"])[1])
        self.assertTrue(AP.astra_v2.gecisler(P, ["01","12","20+21","04"])[1])
        self.assertTrue(AP.astra_v2.gecisler(P, ["","01","20","04"])[1])
        self.assertEqual(AP.astra_v2.ayir("| 01b+00"),("","01b+00"))
        yer, hata = AP.astra_v2.gecisler(P, ["01b+00","12","20","21"])
        self.assertFalse(hata)
        self.assertEqual(yer,{2:("13","Başlangıç",True),3:("20","Sonuç",True),4:("21","Sonuç",False)})

    @unittest.skipUnless(AP.CHROME,"Chrome yok")
    def test_stitch_ses_ve_baski(self):
        a=self.a
        (a/"orijinal.pdf").write_bytes(b"test")
        AP.Y.yaz(a/"plan.json",dict(sablon="stitch-1",sunum=2,kaynak_sha=GA.ozet(b"test")))
        d=dict(baslik="Dolaşım",bolumler=[dict(baslik=ad,paragraflar=[
            dict(sayfa=i,cumleler=[dict(ses=c) for c in metin])]) for i,(ad,metin) in enumerate([
            ("Dolaşım",["Dolaşım.","Önce yol sonra yön."]),("Yol",["Yol."]),("Yön",["Yön.","Ayrıntı."])],1)])
        AP.Y.yaz(a/"konusma_v2.json",d)
        AP.Y.yaz(a/"gosterim.json",dict(metin=K._metin_sha(d),oneriler=["01","13","20"]))
        AP.hazirla("test")
        P=AP._paragraflar(d)
        girdi=(a/"girdi_01.md").read_text()
        self.assertIn('data-stitch="20"',girdi)
        self.assertIn('data-iz=3.1',girdi)
        html="""<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="astra-stil/tablet.css"><body>
        <section class="sayfa kapak" data-stitch="01"><article data-iz="1.1"><h1>Dolaşım</h1>
        <p class="hedef">Yolu izle.</p><div class="odaklar">Yol ve yön</div>
        <svg width="300" height="260" aria-label="Kalp"><circle cx="90" cy="120" r="50"/></svg></article></section>
        <section class="sayfa icindekiler" data-stitch="00"><h1>İçindekiler</h1>
        <article class="rehber" data-iz="1.2"><a href="#b">Yol</a><a href="#c">Yön</a></article></section>
        <section class="sayfa ara-baslik" data-stitch="13" id="b"><h1 class="serit" style="font-size:40px">Yol</h1>
        <article data-iz="2">Yol</article></section>
        <section class="sayfa gecis koyu" data-stitch="20" id="c"><article data-iz="3.1"><h1>Yön</h1>
        <p class="kopru">Yoldan yöne.</p><div class="odaklar">Yön</div></article></section>
        <section class="sayfa"><article data-iz="3.2">Ayrıntı</article></section>"""
        h=a/"test.html"
        def dene(kaynak):
            h.write_text(kaynak)
            self.assertEqual(AP.bas("test",str(h)),0)
            with pymupdf.open(a/"modern.pdf") as doc:
                hedefler,_=AP.IZ.plan(AP.IZ.oku(doc),[p["cumleler"] for p in P])
                return AP._sunum("test",P,doc,hedefler,set(),set())[1]
        self.assertEqual(dene(html),[])
        hata=dene(html.replace('class="hedef"','hidden').replace('class="rehber"','class="liste"')
                  .replace('data-stitch="20"','').replace('href="#b">Yol','href="#b">Eksik'))
        for x in (".hedef",".rehber","Stitch 20","İçindekiler hedefi"):
            self.assertIn(x," ".join(hata))
        self.assertIn(".kopru"," ".join(dene(html.replace('class="kopru"','style="opacity:0" class="kopru"'))))

    def test_eski_ses_ara_sorudan_sonra_yeni_konu_acmaz(self):
        P=[dict(tur=t,bolum=str(i)) for i,t in enumerate(["","","cikmis","",""])]
        kod=[""]*len(P)
        dosya=self.a/"bolumler.tsv"
        dosya.write_text("2\t13\tBaşlangıç\n5\t20\tSonuç\n")
        atlas_baski.bolumler(P,kod,dosya)
        plan,hata=AP.astra_v2.gecisler(P,kod)
        self.assertFalse(hata)
        self.assertEqual(list(plan),[2,5])
        self.assertEqual(P[2]["tur"],"cikmis")
        dosya.write_text("2\t13\tBaşlangıç\n3\t20\tYanlış\n")
        with self.assertRaises(ValueError):
            atlas_baski.bolumler(P,kod,dosya)

    def test_gorsel_inceleme_surum_ve_kapsam(self):
        r=dict(sunumSha="sunum",sayfa=3,pdfSha="abcdef12345678",etiket_incele=[[3,"2",1],[3,"5",1]])
        j=dict(karar="GEÇER",pdf="abcdef123456",bulgular=[],gorsel_kapsam=[1,2,3],
               gorsel_okuma={"3":"Hedef adı ile bağlı çizgi konumu gösteriyor."})
        GA.ogretim_kontrol(r,j)
        for alan,deger in [("pdf","eski"),("gorsel_kapsam",[1,3]),("gorsel_okuma",{}),
                           ("gorsel_okuma",{"3":" "}),("bulgular",["eksik"])]:
            with self.assertRaises(ValueError):
                GA.ogretim_kontrol(r,dict(j,**{alan:deger}))

    @unittest.skipUnless(AP.CHROME,"Chrome yok")
    def test_gorsel_etiket_aria_ve_gizli_metin_yetmez(self):
        a=self.a
        AP.Y.yaz(a/"plan.json",dict(sablon="stitch-1"))
        AP._stil(a,True)
        h=a/"test.html"
        h.write_text("""<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="astra-stil/tablet.css"><body>
        <section class="sayfa kapak"><article data-iz="1.1">Başlık</article></section>
        <section class="sayfa icindekiler"><article data-iz="1.2"><a href="#b">Damar</a></article></section>
        <section class="sayfa" id="b">
        <article data-iz="2"><svg width="210" height="90" aria-label="Damar"><path d="M1 40h184"/>
        <text x="30" y="24" opacity="0">Damar duvarı</text></svg></article>
        <article data-iz="3"><svg width="210" height="90" aria-label="Sıvı"><circle cx="40" cy="40" r="11"/>
        <text x="60" y="45" font-size="18">Sıvı</text></svg></article>
        <article data-iz="4"><figure><svg width="210" height="80" aria-label="Alan"><path d="M1 30h120"/>
        </svg><figcaption>Çevre doku</figcaption></figure></article>
        <article data-iz="5"><svg width="144" height="70" aria-label="Kesilen etiket"><path d="M2 34h50"/>
        <text x="5" y="20">Baş</text><text x="140" y="45">Damarın dış kenarı</text></svg></article>
        <article data-iz="6"><svg width="210" height="50" aria-label="Saydam"><path d="M1 30h120"/>
        <text x="8" y="30" style="fill:transparent">Doku</text></svg></article>
        <article data-iz="7"><div style="width:80px;overflow:hidden"><svg width="210" height="50" aria-label="Dar alan">
        <path d="M1 30h120"/><text x="78" y="30">Doku</text></svg></div></article></section>""")
        self.assertEqual(AP.bas("test",str(h)),0)
        with pymupdf.open(a/"modern.pdf") as doc:
            self.assertEqual(json.loads(doc.xref_get_key(doc.pdf_catalog(),"MeDSorSekil")[1]),
                             [[3,"2",1],[3,"5",1],[3,"6",1],[3,"7",1]])

    def test_prova_kesit_bagi(self):
        P=[dict(sayfa=1),dict(sayfa=7)]
        kodlar=["","21"]
        with self.assertRaises(ValueError):
            atlas_baski.kesitler(P,kodlar,[("2.1",7)])
        with self.assertRaises(ValueError):
            atlas_baski.kesitler(P,kodlar,[("2.2",3)])
        atlas_baski.kesitler(P,kodlar,[("2.2",7),("2.3-4",7)])
        self.assertEqual(kodlar,["","21+goruntuleme"])
