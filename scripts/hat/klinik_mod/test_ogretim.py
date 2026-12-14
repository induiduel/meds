"""Çalıştırma: .venv-ocr/bin/python scripts/hat/klinik_mod/test_ogretim.py"""
import json
import io
from pathlib import Path
from contextlib import redirect_stdout
from tempfile import TemporaryDirectory
from unittest.mock import patch
import unittest
import pymupdf
import klinik
import alt_pdf
from tur_olcumu import rapor


class Ogretim(unittest.TestCase):
    def test_birlesim(self):
        with TemporaryDirectory() as d, patch.object(klinik, "kd", return_value=Path(d)), \
                patch.object(klinik, "birlestir", side_effect=lambda k: print("uzun günlük")), \
                patch.object(klinik, "kapi", return_value=1), redirect_stdout(io.StringIO()):
            self.assertEqual(klinik.birlestir_kapi("test"), 1)
            self.assertIn("uzun günlük", (Path(d)/"birlesim_kapi.log").read_text())

    def test_istem(self):
        with TemporaryDirectory() as d, patch.object(klinik, "kd", return_value=Path(d)), \
                patch.object(alt_pdf, "ad", return_value=Path(d)), redirect_stdout(io.StringIO()):
            p = Path(d)
            (p/"plan.json").write_text(json.dumps({"baslik":"test", "parcalar":[[1]]}))
            (p/"parca_01.girdi.md").write_text("TEST_GIRDI")
            (p/"girdi_01.md").write_text("TEST_PDF")
            klinik.istem("test", 1)
            alt_pdf.istem("test", 1)
            self.assertEqual((p/"parca_01.istem.md").read_text().count("TEST_GIRDI"), 1)
            metin = (p/"istem_01.md").read_text()
            self.assertIn("TEST_PDF", metin)
            self.assertNotIn("KARAKTER TARİFİ", metin)
            self.assertIn("Yatay 1194 × 834", metin)
            self.assertIn("astra-stil/tablet.css", metin)

    def test_astra_hazirlik(self):
        v2 = {"baslik": "Test", "bolumler": [{"baslik":"B", "paragraflar":[
            {"sayfa":5, "tur":"vaka", "cumleler":[{"ses":"Bir"}]},
            {"sayfa":8, "tur":"cikmis", "cumleler":[{"ses":"İki"}, {"ses":"Üç", "cikmis":["a"]}]}]}]}
        with TemporaryDirectory() as d, patch.object(klinik, "kd", return_value=Path(d)), \
                patch.object(alt_pdf, "ARSIV", Path(d)/"arsiv"), patch.object(alt_pdf, "_v2", return_value=v2), redirect_stdout(io.StringIO()):
            alt_pdf.hazirla("test")
            a = Path(d) / "alt_pdf"
            metin = (a/"girdi_01.md").read_text()
            self.assertIn("[1 · s5 · olgu] Bir", metin)
            self.assertIn("[2 · s8 · ayrım] İki ★ Üç", metin)
            stil = a/"astra-stil"
            self.assertIn("1194px 834px", (stil/"tablet.css").read_text())
            self.assertTrue((stil/"tasarim.css").is_file())
            self.assertEqual(len(list((stil/"yazitipi").glob("*.woff2"))), 6)

    def test_sinav_etiketi(self):
        def kontrol(yildiz, sayfalar):
            return alt_pdf._sinav_etiketi(sayfalar, [{"cikmis":[False, yildiz]}],
                                           {0:[{"s":1},{"s":2}]})
        self.assertEqual(kontrol(False, ["İpucu"]), ([], []))
        self.assertTrue(kontrol(False, ["Sınavda soruldu"])[0])
        self.assertTrue(kontrol(True, ["İpucu"])[0])
        self.assertEqual(kontrol(True, ["SINAVDA\nSORULDU", ""]), ([], []))
        self.assertTrue(kontrol(True, ["", "", "Sınavda soruldu"])[1])

    def test_gecis(self):
        kaynak = {1:"eski", 2:"önceki", 3:"", 4:"konu", 5:"sonraki", 6:"uzak"}
        bag = klinik._komsu(kaynak,[4])
        self.assertTrue("önceki" in bag and "sonraki" in bag)
        self.assertFalse("eski" in bag or "uzak" in bag or "konu" in bag)
        self.assertEqual(klinik._komsu(kaynak, [1,6]), "")

    def test_kararlar(self):
        def kontrol(durum):
            return klinik._kapsam_kontrol({"karar":"GEÇER", "kapsam":durum},4)
        self.assertFalse(kontrol("VBKİ"))
        for x in ("VBKE","V","VBKKK","VBBB!",{},[{}]*4):
            self.assertTrue(kontrol(x),x)
        self.assertFalse(kontrol([{"durum":"var"}]*4))
        self.assertTrue(kontrol([{"durum":"eksik"}]*4))

    def test_dik_kare_yatay_ve_yogun(self):
        with pymupdf.open() as d:
            for w,h in [(768,576),(600,800),(500,500)]:
                d.new_page(width=w,height=h)
            self.assertEqual(alt_pdf._tablet(d,["a "*111,"b "*110,""]),([2,3],[1]))

    def test_tekrar_sayilmaz(self):
        def kayit(t, g=0, h=0, c=0):
            return json.dumps(dict(type="event_msg",payload=dict(type=t,info=dict(
                total_token_usage=dict(input_tokens=g,cached_input_tokens=h,output_tokens=c)))))
        a,b = kayit("task_started"),kayit("token_count",100,80,10)
        sonuc = rapor([a,b,b,a,kayit("token_count",250,200,15)])
        self.assertEqual(sonuc[1]["cagri"],1)
        self.assertEqual([sonuc[2][k] for k in ("yeni","onbellek","cikti")],[30,120,5])


if __name__ == "__main__":
    unittest.main()
