import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import pymupdf

import alt_pdf as AP
import soru_sayfasi as S


class SpotOzet(unittest.TestCase):
    def test_konum_ve_kaynak(self):
        def kontrol(s, iz="spot:2 4"):
            kart = [s, iz, False, "", True, [0,0,1,1]]
            return AP.IZ.spot_kontrol([kart], 5, 4)

        self.assertFalse(kontrol(5))
        self.assertTrue(kontrol(4))
        self.assertTrue(kontrol(5, "spot:5"))
        self.assertTrue(AP.IZ.spot_kontrol([],5,4))

    @unittest.skipUnless(AP.CHROME, "Chrome yok")
    def test_son_sayfa_ve_soru_oncesi(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(AP,"ad",return_value=Path(tmp)), \
                patch.object(AP,"ARSIV",Path(tmp)/"arsiv"):
            a = Path(tmp)
            AP._stil(a)
            h = a/"test.html"
            ana = '<section class="sayfa"><article data-iz="1">Anlatım</article></section>'
            q = dict(no=1,p=2,kok="Hangisi?",sec=["İlk","Son"],harf="B")
            soru = S.ac('<soru no="1"/>',[q])+'<section class="sayfa"><article data-iz="2">Çözüm</article></section>'
            spot = """<section class="sayfa atlas spot-ozet"><article data-spot="1">
                <svg width="100" height="100" aria-label="Özet görseli"><circle cx="50" cy="50" r="40"/></svg>
                Spot bilgiler</article></section>"""
            h.write_text(ana)
            with self.assertRaisesRegex(ValueError,"spot.html"):
                AP.bas("k3-01",str(h))
            (a/"spot.html").write_text(spot)
            for ek in ("",soru):
                h.write_text('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="astra-stil/tablet.css"><body>'+ana+ek+'</body>')
                self.assertEqual(AP.bas("k3-01",str(h)),0)
                with pymupdf.open(a/"modern.pdf") as d:
                    self.assertEqual([x[0] for x in AP.IZ.oku(d)],[1,4] if ek else [1])
                    self.assertEqual(AP.IZ.spotlar(d)[0][:2],[2,"spot:1"])
                    self.assertEqual(len(d),4 if ek else 2)
                    self.assertTrue(d[1].search_for("Spot bilgiler"))
                g=AP.Y.oku(a/"gorsel_kayit.json")["gorseller"]
                self.assertEqual((g[0]["sayfa"],g[0]["iz"]),(2,"spot:1"))
