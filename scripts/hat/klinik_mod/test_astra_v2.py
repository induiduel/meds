"""Sentetik anlatım → tasarım aktarımı ve gerçek çevrimdışı baskı."""
import contextlib
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import pymupdf
import adim
import alt_pdf as AP
import astra_v2 as V
import klinik as K


class Sade(unittest.TestCase):
    def test_aktarim(self):
        with tempfile.TemporaryDirectory() as d, contextlib.ExitStack() as stack:
            a = Path(d)
            for ad in ("kd","kaynak"):
                stack.enter_context(patch.object(K,ad,return_value=a))
            stack.enter_context(patch.object(K,"tam_anahtar",return_value={"key":"k9-99-test"}))
            stack.enter_context(patch.object(K,"_v1_uyari",return_value={}))
            stack.enter_context(patch.object(AP,"ARSIV",a/"arsiv"))
            stack.enter_context(contextlib.redirect_stdout(io.StringIO()))
            (a/"plan.json").write_text('{"parcalar":[[1]],"baslik":"Test","dogrulanmis_cikmis":[]}')
            (a/"sayfalar.json").write_text('{"1":"Kısa bir deneme."}')
            (a/"parca_01.md").write_text("# B: Test\n## S: 1 | akis+resim\nKısa bir deneme.\n## S: 1 cikmis x,y | cozum\nBaşka bir örnek.")
            K.birlestir("k9-99")
            metin=(a/"konusma_v2.json").read_text()
            self.assertNotIn("akis",metin)
            self.assertNotIn("_goster",metin)
            self.assertEqual(json.loads(metin)["bolumler"][0]["paragraflar"][1]["kaynak_cikmis"],["x","y"])
            AP.hazirla("k9-99")
            g=(a/"alt_pdf/girdi_01.md").read_text()
            self.assertIn("⟨akis+resim⟩",g)
            self.assertIn("⟨cozum⟩",g)

    def test_uyum(self):
        self.assertEqual(V.ayir("vaka"),("vaka",""))
        self.assertEqual(V.ayir("atla: a|b"),("atla: a|b",""))
        with self.assertRaises(ValueError):
            V.ayir("vaka | bilinmeyen")
        with self.assertRaises(ValueError):
            V.sayfalar('<v2 metin ad="x"><par 1>test</v2>')
        self.assertIn('data-iz="2.3-4" data-bilgi',V.sayfalar('<v2 tablo ad="x"><par 2.3-4 bilgi>test</par></v2>'))

    @unittest.skipUnless(AP.CHROME,"Chrome yok")
    def test_on_bir_sayfa(self):
        with tempfile.TemporaryDirectory() as d,patch.object(AP,"ad",return_value=Path(d)),patch.object(AP,"ARSIV",Path(d)/"arsiv"):
            a=Path(d)
            AP._stil(a)
            (a/"girdi_01.md").touch()
            html=[]
            for i,tur in enumerate(V.TURLER):
                x=i*2+1
                icerik = {"tablo":"<table><thead><tr><th>Ölçüt</th><th>Değer</th></tr></thead><tbody><tr><td>Birinci</td><td>25</td></tr></tbody></table>",
                          "resim":'<svg viewBox="0 0 200 90" aria-label="İki eş parçaya ayrılan çizgi"><path stroke="currentColor" d="M10 45H190M100 30V60"/></svg>',
                          "grafik":'Deneme %25<span class="cubuk" style="--pay:25%"></span>',
                          "madde":"<ul><li>Birinci</li><li>İkinci</li></ul>"}.get(tur,"Birinci örnek")
                html.append(f'<v2 {tur} ad="Başlık {i+1}"><par {x} ad="İlk ayrım">{icerik}</par><par {x+1} spot ad="Sonuç">İkinci örnek</par></v2>')
            (a/"kart_01.html").write_text("".join(html))
            h=adim.birlestir(a)
            self.assertEqual(AP.bas("test",str(h),"mor"),0)
            with pymupdf.open(a/"modern.pdf") as doc:
                self.assertEqual(len(doc),11)
                self.assertEqual([k[1] for k in AP.IZ.oku(doc)],list(map(str,range(1,23))))
                self.assertTrue(all("İkinci örnek" in pg.get_text() for pg in doc))
                self.assertTrue(all(min(w[0],w[1],pg.rect.width-w[2],pg.rect.height-w[3])>=0 for pg in doc for w in pg.get_text("words")))
            self.assertEqual(AP.bas("test",str(h),"astra",True),0)
