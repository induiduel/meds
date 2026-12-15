from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import klinik


class DersBaglami(unittest.TestCase):
    def test_vakasiz_parca_ve_kurgu(self):
        with TemporaryDirectory() as dizin:
            k = Path(dizin)
            metin = "Ders boyunca gramajlar önemsiz."
            (k / "ders_baglami.md").write_text(metin)
            plan = {"baglam_damga": klinik.Y.damga(metin)}
            self.assertEqual(klinik._baglam_hatalari(k, plan, []), [])
            self.assertIn("[vaka]", klinik._baglam_hatalari(k, plan, [{"tur":"vaka"}])[0])

    def test_eksik_ve_degisik_not(self):
        with TemporaryDirectory() as dizin:
            k = Path(dizin)
            plan = {"baglam_damga": klinik.Y.damga("Eski")}
            self.assertTrue(klinik._baglam_hatalari(k, plan, []))
            (k / "ders_baglami.md").write_text("Yeni")
            self.assertTrue(klinik._baglam_hatalari(k, plan, []))

    def test_tali_ayrinti_eksik_kazanimi_gizlemez(self):
        self.assertFalse(klinik._kapsam_kontrol({"karar":"GEÇER", "kapsam":"TV"}, 2))
        self.assertTrue(klinik._kapsam_kontrol({"karar":"GEÇER", "kapsam":"TE"}, 2))
