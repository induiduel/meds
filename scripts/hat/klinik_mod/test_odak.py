import unittest
import json
import tempfile
from pathlib import Path
from unittest.mock import patch
import pymupdf
import adim
from tur_olcumu import ozet
import alt_pdf as AP
import klinik as KL
import kart_izi as IZ
from baglam_vurgu import kelimeler

class Odak(unittest.TestCase):
    def test_ayni_terim(self):
        class Sayfa:
            n = staticmethod(list)
            kelimeler = [("ortak",0,(0,0,.1,.1)), ("kirmizi",0,(.1,0,.2,.1)),
                         ("ortak",1,(.6,0,.7,.1)), ("mavi",1,(.7,0,.8,.1))]
        tk = [("ortak",0,5)]
        self.assertEqual(kelimeler(tk, Sayfa), [])
        self.assertEqual(kelimeler(tk+[("mavi",6,10)], Sayfa)[0][2], .6)
        self.assertEqual(kelimeler(tk, Sayfa, [[.5,0,1,1]])[0][2], .6)

    def test_sayfa_kapsam(self):
        satir = "Önemli tedavi bulgusu dikkate alınır"
        d = {"bolumler":[{"paragraflar":[{"sayfa":2,"cumleler":[{"ses":satir}]}]}]}
        with patch.object(KL, "_sik", side_effect=lambda s:s):
            self.assertEqual([x["s"] for x in KL._kapsam_satir({1:satir,2:satir},d,{})], [1])
        self.assertIsNone(KL._capa("ortak başlık", ["ortak başlık bir", "ortak başlık iki"]))

    def test_sira(self):
        C = [["İlk tercih A.", "Diğer ifade."]]
        a = [1,"1.1",True,"kadin erkek",True,[0,0,.4,.4]]
        b = [1,"1.2",False,"",False,[.5,0,1,.4]]
        self.assertFalse(IZ.plan([a,b], C)[1])
        for d in ([b,a],[a,a],[b],[a],[a[:2]+[False]+a[3:],b],[a[:3]+["erkek"]+a[4:],b]):
            self.assertTrue(IZ.plan(d,C)[1])
        self.assertTrue(IZ.ONCELIK.search("En iyi yöntem"))
        self.assertFalse(IZ.ONCELIK.search("En son konu"))

    def test_tekrar_ve_sayi(self):
        sayfa = {s:f"Dersin başlığı {s}\nBuraya dikkat\nKarşılaştırma değeri {s} birim\nSon satır" for s in range(1,9)}
        for s,t in KL._sik(sayfa).items():
            self.assertIn(f"değeri {s} birim",t)
            self.assertIn("Buraya dikkat",t)
            self.assertNotIn("Dersin başlığı",t)

    def test_tek_kaynak(self):
        a = "=== SAYFA 1 ===\nBulgu\nBulgu\n=== SAYFA 2 ===\nBulgu"
        satirlar=[{"s":1,"satir":"Bulgu"},{"s":2,"satir":"Bulgu"}]
        s=KL._isaretli_kaynak(a,satirlar)
        self.assertEqual(s.count("Bulgu"),3)
        self.assertTrue(s.endswith("SAYFA 2 ===\n[A2] Bulgu\n"))

    def test_olcum(self):
        ana = dict(cagri=2,yeni=12,onbellek=40,cikti=5)
        alt = dict(cagri=1,yeni=3,onbellek=10,cikti=4)
        sonuc=ozet(ana,[alt])
        self.assertEqual((sonuc["token"],sonuc["ana_tekrar"],sonuc["ana_payi"]),(74,20,80.0))

    def test_parca(self):
        with tempfile.TemporaryDirectory() as d:
            a=Path(d)
            for i in ("02","01"):
                (a/f"girdi_{i}.md").touch()
            (a/"kart_02.html").write_text("<section>ikinci</section>")
            with self.assertRaises(ValueError):
                adim.birlestir(a)
            (a/"kart_01.html").write_text("<section>birinci</section>")
            t=adim.birlestir(a).read_text()
            self.assertLess(t.index("birinci"),t.index("ikinci"))
            self.assertEqual(t.count("tablet.css"),1)

    def test_ters_kutu(self):
        a=[1,"1.1",True,"kadin erkek",True,[.5,0,1,.4]]
        b=[1,"1.2",False,"",False,[0,0,.4,.4]]
        self.assertTrue(IZ.plan([a,b],[["İlk tercih","Sonuç"]])[1])

    def test_hata_sonrasi_dur(self):
        with tempfile.TemporaryDirectory() as d, patch.object(KL,"kd",return_value=Path(d)), \
                patch.object(adim.subprocess,"run",return_value=adim.subprocess.CompletedProcess([],1)) as run:
            v = {"bolumler":[]}
            (Path(d)/"konusma_v2.json").write_text(json.dumps(v))
            (Path(d)/"kapi_rapor.json").write_text(json.dumps(dict(hata=0,metin=KL._metin_sha(v))))
            self.assertEqual(adim.adim("k3-05","tasarim"),1)
            self.assertEqual(run.call_count,1)

    @unittest.skipUnless(AP.CHROME, "Chrome yok")
    def test_gercek_baski(self):
        with tempfile.TemporaryDirectory() as d, patch.object(AP,"ad",return_value=Path(d)), patch.object(AP,"ARSIV",Path(d)/"arsiv"):
            A=Path(d)
            h=A/"test.html"
            h.write_text("""<!doctype html><meta charset=utf-8>
<style>@page{size:1194px 834px;margin:0} body{margin:0;display:flex}
article{padding:30px;font:26px sans-serif;width:50%;height:200px}</style>
<article data-iz="1.1" data-karakter="kadin erkek">Ortak terim ilk ayrım
<svg aria-label="sınama" width="30" height="30"><circle cx="12" cy="12" r="8"/></svg></article>
<article data-iz="1.2" data-bilgi>Ortak terim ikinci ayrım en sık</article>""")
            self.assertEqual(AP.bas("test",str(h)),0)
            C=[["Ortak terim ilk ayrım.","Ortak terim ikinci ayrım en sık."]]
            pdf=A/"modern.pdf"
            with pymupdf.open(pdf) as doc:
                self.assertFalse(doc[0].get_links())
                hedef,hata=IZ.plan(IZ.oku(doc),C)
                self.assertFalse(hata)
                self.assertGreaterEqual(hedef[0,1][1][0],.49)
            x,_,_,bos=AP.esle(pdf,C,{(0,0),(0,1)})
            self.assertEqual(bos,[])
            self.assertTrue(all(w[2]<.5 for w in x[0][0]["w"]))
            self.assertTrue(all(w[2]>.5 for w in x[0][1]["w"]))

            v = {"baslik":"Deneme","bolumler":[{"baslik":"Deneme","paragraflar":[{"sayfa":1,"cumleler":[{"ses":c} for c in C[0]]}]}]}
            (A/"kapi_rapor.json").write_text('{"hata":0}')
            with patch.object(KL,"kd",return_value=A), patch.object(KL,"kaynak",return_value=A), \
                 patch.object(AP,"_v2",return_value=v):
                self.assertEqual(AP.kapi("test"),0)
                self.assertIn("1.2",(A/"karsilastir.md").read_text())
                brif = (A/"denetim_girdi.md").read_text()
                self.assertIn("mor düz alt çizgiyi geçmiş soruyla",brif)
                self.assertIn("Kırmızı çift çizgi kritik kararı",brif)

    @unittest.skipUnless(AP.CHROME, "Chrome yok")
    def test_svg_karakter_reddedilir(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(AP,"ad",return_value=Path(tmp)), patch.object(AP,"ARSIV",Path(tmp)/"arsiv"):
            a=Path(tmp)
            h=a/"test.html"
            h.write_text("""<!doctype html><meta charset=utf-8><section class="sayfa">
            <article data-iz="1" data-karakter="kadin" data-referans="ikili-2.jpeg">
            <svg width="240" height="240" aria-label="karakter"><circle cx="120" cy="120" r="105"/></svg>
            </article></section>""")
            self.assertEqual(AP.bas("test",str(h)),1)

    @patch.object(IZ, "ANA_PAFTA", IZ.hashlib.sha256(b"pafta").hexdigest())
    def test_pafta_ve_ayni_sahne(self):
        with tempfile.TemporaryDirectory() as tmp:
            a=Path(tmp)
            ref=a/"referans"
            ref.mkdir()
            (ref/"ikili-2.jpeg").write_bytes(b"pafta")
            h='<img src="sahne_01.png">'
            (a/"sahne_01.png").write_bytes(b"pafta")
            with self.assertRaises(ValueError):
                IZ.sahne_dogrula(h,a,ref)
            (a/"sahne_01.png").write_bytes(b"ozgun")
            IZ.sahne_dogrula(h,a,ref)
            with self.assertRaises(ValueError):
                IZ.sahne_dogrula(h+h,a,ref)

    def test_bos_soru_resmi(self):
        with pymupdf.open() as d:
            page=d.new_page()
            pix=pymupdf.Pixmap(pymupdf.csRGB,pymupdf.IRect(0,0,120,90))
            pix.clear_with(211)
            page.insert_image(pymupdf.Rect(0,0,120,90),pixmap=pix)
            self.assertFalse(IZ.soru_gorseli_gorunur(page))
            pix.set_rect(pymupdf.IRect(12,31,108,45),(32,79,99))
            page.insert_image(pymupdf.Rect(0,100,120,190),pixmap=pix)
            self.assertTrue(IZ.soru_gorseli_gorunur(page))

    def test_sahne_sinirlari(self):
        def sahneler(n):
            return [[i, str(i), False, "kadin erkek", True, [0,0,1,1]] for i in range(1,n+1)]
        for n in (2,10):
            self.assertFalse(IZ.gorsel_kontrol(sahneler(n), n))
        for n in (1,11):
            self.assertTrue(IZ.gorsel_kontrol(sahneler(n), n))
        self.assertTrue(IZ.gorsel_kontrol(sahneler(2),3))
        self.assertFalse(IZ.gorsel_kontrol(sahneler(2),3,{3}))

    @unittest.skipUnless(AP.CHROME, "Chrome yok")
    def test_44_1_5_sabit_svg_metin(self):
        with tempfile.TemporaryDirectory() as d, patch.object(AP,"ad",return_value=Path(d)), patch.object(AP,"ARSIV",Path(d)/"arsiv"):
            A=Path(d)
            AP._stil(A)
            h=A/"test.html"
            html = """<!doctype html><meta charset=utf-8><link rel="stylesheet" href="astra-stil/tablet.css">
            <section class="sayfa v2 v2-resim"><header><h1>Açlık kanı</h1></header><main>
            <article data-iz="44.1-5"><div style="display:flex;gap:24px;align-items:center">
            <svg style="flex:none" width="110" height="165" aria-label="Tüp"><rect width="100" height="150"/></svg>
            <div>""" + "Karşılaştırılan iki örneğin görünümünü incele. "*6 + """</div></div></article></main></section>"""
            h.write_text(html)
            self.assertEqual(AP.bas("test",str(h)),0)
            with pymupdf.open(A/"modern.pdf") as doc:
                self.assertEqual(doc.page_count,1)
                self.assertEqual(IZ.oku(doc)[0][1],"44.1-5")
            once=(A/"modern.pdf").read_bytes()
            h.write_text(html.replace("flex:none","flex:none;width:100%"))
            self.assertEqual(AP.bas("test",str(h)),1)
            self.assertEqual(once,(A/"modern.pdf").read_bytes())

if __name__=="__main__":
    unittest.main()
