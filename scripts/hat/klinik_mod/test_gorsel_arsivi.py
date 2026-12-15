import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import gorsel_arsivi as G


class Arsiv(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.a = Path(temp.name)
        self.k = self.a/"arsiv"

    def test_tekil(self):
        (self.a/"resim.png").write_bytes(b"abc")
        html = '''<section class="sayfa"><div data-iz="2">
            <img src="resim.png" alt="Vidalı mil sola döner" data-etiket="dönüş">
            <img src="data:image/png;base64,YWJj" alt="Mil hareketi">
            <svg viewBox="0 0 3 3" aria-label="Yön oku"><path d="M0 0L2 2"/></svg></div></section>'''
        kayit = G.topla(self.k,html,self.a,"test")
        self.assertEqual(len(list((self.k/"dosyalar").iterdir())),2)
        self.assertEqual(len(kayit),3)
        self.assertEqual((kayit[0]["sayfa"],kayit[0]["iz"]),(1,"2"))
        self.assertIn("viewBox",(self.k/"dosyalar"/kayit[2]["dosya"]).read_text())
        self.assertFalse(G.ara(self.k,"mil"))
        (self.a/"modern.pdf").write_bytes(b"test")
        sha = hashlib.sha1(b"test").hexdigest()
        for ad,veri in [("gorsel_kayit",dict(pdf=sha,gorseller=kayit)),("denetim",dict(pdf=sha[:12],karar="GEÇER")),
                        ("kapi_rapor",dict(pdfSha=sha,hata=0))]:
            (self.a/(ad+".json")).write_text(json.dumps(veri))
        G.onayla(self.k,self.a)
        G.onayla(self.k,self.a)
        self.assertEqual(len(G.ara(self.k,"mil")),1)
        self.assertEqual(len(G.ara(self.k,"DÖNÜŞ")),1)
        self.assertEqual(len(list((self.k/"onayli").iterdir())),3)
        (self.a/"modern.pdf").write_bytes(b"degisti")
        with self.assertRaises(ValueError):
            G.onayla(self.k,self.a)

    def test_sekil_kendi_icinde_tamamlanmali(self):
        self.assertFalse(G.bagimsiz_svg('<svg><use href="#mide"/></svg>'))
        self.assertFalse(G.bagimsiz_svg('<svg><path marker-end="url(#ok)"/></svg>'))
        self.assertTrue(G.bagimsiz_svg('<svg><defs><path id="mide"/></defs><use href="#mide"/></svg>'))

    def test_eksik(self):
        for html in ('<svg></svg>', '<img src="https://example.com/a.png" alt="a">','<img src="../a.png">'):
            with self.assertRaises(ValueError):
                G.topla(self.k,html,self.a,"test")
