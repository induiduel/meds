"""Renk değişimini ders verisi olmadan gerçek baskıda sına."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import json
import pymupdf

import alt_pdf as AP
import palet


class Palet(unittest.TestCase):
    def test_renkler(self):
        self.assertEqual(palet.css("astra"),"")
        self.assertIn("#932161",palet.css("mor-beyaz-pembe"))
        with TemporaryDirectory() as d:
            f=Path(d)/"renk.json"
            f.write_text('{"cobalt":"#372366"}')
            self.assertIn("#372366",palet.css(str(f)))
            for ayar in ({"navy":"#ffffff"},{"ice":"url(b)"},{"font":"#abcdef"},{}):
                f.write_text(json.dumps(ayar))
                with self.assertRaises(ValueError):
                    palet.css(str(f))

    @unittest.skipUnless(AP.CHROME,"Chrome yok")
    def test_baski(self):
        with TemporaryDirectory() as d, patch.object(AP,"ad",return_value=Path(d)):
            a=Path(d)
            AP._stil(a)
            h=a/"birlesik.html"
            h.write_text("""<!doctype html><meta charset="UTF-8">
<link rel="stylesheet" href="astra-stil/tablet.css"><style>.atlas u[data-cikmis]{background:linear-gradient(transparent 34%,#ffe39a 34%,#ffe39a 94%,transparent 94%)}</style><body class="atlas">
<section class="sayfa"><h1>Renk testi</h1>
<div class="kart mekanizma" data-iz="1"><h2>Başlık</h2>Birinci satır</div>
<div class="kart bilgi" data-iz="2" data-bilgi><h2>Örnek</h2>
<u data-cikmis="2.1">İkinci satır</u> <mark>Not</mark> <mark data-kritik>Kritik</mark> <mark data-hoca="01:12">Vurgu</mark></div></section></body>""")
            self.assertEqual(AP.bas("test",str(h)),0)
            asil=a/"modern.pdf"
            with pymupdf.open(asil) as pdf:
                page=pdf[0]
                self.assertNotIn(b"/Pattern CS", page.read_contents())
                self.assertTrue(any(d["fill"] and all(abs(a*255-b)<1 for a,b in zip(d["fill"],(238,228,255)))
                                    for d in page.get_drawings()))
            once=asil.read_bytes()
            tema="mor-beyaz-pembe"
            self.assertEqual(AP.bas("test",str(h),tema,True),0)
            kopya=a/f"modern-{tema}.pdf"
            self.assertEqual(once,asil.read_bytes())
            self.assertEqual(AP._yerlesim(asil),AP._yerlesim(kopya))
            with pymupdf.open(kopya) as doc:
                renkler={s["color"] for b in doc[0].get_text("dict")["blocks"] for l in b["lines"] for s in l["spans"]}
                self.assertTrue({0x59258e,0x502282,0x332600,0x98102a,0x00564d}.issubset(renkler),renkler)
            h.write_text(h.read_text().replace("Birinci","Yeni"))
            with self.assertRaises(ValueError):
                AP.bas("test",str(h),tema,True)
