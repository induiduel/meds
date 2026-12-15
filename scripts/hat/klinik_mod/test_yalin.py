"""Yalnız geçici dizinde sentetik işçi sözleşmeleri."""
import contextlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

import adim
import alt_pdf
import klinik as K
import yalin as Y


class Yalin(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.d = Path(tmp.name)
        for ad in ("kd","kaynak"):
            p = patch.object(K,ad,return_value=self.d)
            p.start()
            self.addCleanup(p.stop)
        c = contextlib.redirect_stdout(io.StringIO())
        c.__enter__()
        self.addCleanup(c.__exit__, None,None,None)

    def test_hazirlik(self):
        d = self.d
        (d/"orijinal.pdf").write_bytes(b"test")
        Y.yaz(d/"plan.json", {"kaynak_sha":Y.damga("test")})
        (d/"gorsel").mkdir()
        (d/"ogrenci_not").mkdir()
        for s in (1,2):
            (d/f"gorsel/s{s:02d}.png").write_bytes(b"ayni")
            (d/f"ogrenci_not/not_s{s:02d}.png").write_bytes(bytes([s]))
        Y.yaz(d/"sayfalar.json", {"1":"alpha betta gamma delta", "2":"gamma delta"})
        Y.yaz(d/"hoca.json",{"segmentler":[{"metin":"Sesim geliyor mu?"},{"metin":"alpha betta gamma delta"},{"metin":"Olmaz!"}]})
        with patch.object(K,"tam_anahtar",return_value={"baslik":"A"}), patch.object(K,"DEPO",d), \
                patch.object(K,"_gorsel_sayfalar",return_value={1,2}),patch.object(K,"_ilgili_cikmis",return_value=[]):
            K.hazirla("k9-99")
        g = (d/"parca_01.girdi.md").read_text()
        self.assertEqual(Y.oku(d/"plan.json")["sablon"],"stitch-1")
        self.assertIn("Radyoloji 18",g)
        self.assertEqual(g.count(".png"),3)
        self.assertIn("Olmaz!",g)
        self.assertNotIn("Sesim",g)
        self.assertIn("=== SAYFA 2 ===",(d/"kaynak.md").read_text())
        self.assertEqual(Y.oku(d/"bilgi.json")["parcalar"][0]["sayfalar"][1]["medya"][0]["ilk"],1)
        self.assertEqual(Y.medya(d,[2],{2},[])[2][0]["ilk"],2)

    def test_kaynak(self):
        s = "satır "*45
        veri = "".join(f"=== SAYFA {i} ===\n## Sayfa {i}\n{satir}\n" for i,satir in enumerate([s,s,s+"5 mg",s+"5 g","[A1] "+s],1))
        k = Y.kisa_kaynak(veri)
        self.assertLess(len(k),len(veri))
        for t in ("s1 ile aynı","5 mg","5 g","[A1]","=== SAYFA 5 ==="):
            self.assertIn(t,k)

    def test_odak(self):
        def dene(a, b, red=True, anahtar="s"):
            return Y.odak(self.d/"i.json",{"karar":"KALIR" if red else "GEÇER","metin":a,"bulgular":[1]},
                          "metin",b,anahtar,list(b),[{c} for c in "abcda"])
        self.assertFalse(dene("","abcde"))
        self.assertIn("Değişen 1. Komşu ve ilişkili 2, 5",dene("abcde","zbcde")["bilgi"])
        self.assertFalse(dene("zbcde","abcde",False))
        self.assertFalse(dene("abcde","zxvde"))
        self.assertFalse(dene("zxvde","zxvdf",anahtar="t"))
        self.assertFalse(dene("farklı","zzvdf",anahtar="t"))

    def test_denetim(self):
        d = self.d
        (d/"kaynak.md").write_text("=== SAYFA 1 ===\nTest\n")
        v = {"baslik":"B","bolumler":[{"baslik":"A","paragraflar":[
            {"sayfa":1,"cumleler":[{"id":"k9-99-c0001","ses":"Test 5 mg."},{"id":"k9-99-c0002","ses":"Test 5 g."},
                                   {"id":"k9-99-c0003","ses":"Gebelik dönemi."}]}]}]}
        r = {"hata":0,"metin":K._metin_sha(v)}
        K._denetim_girdi("k9-99",v,r)
        g = (d/"denetim_girdi.md").read_text()
        self.assertIn("1.1,1.2",g)
        self.assertIn("c0003",g)
        self.assertFalse((d/"denetim.json").exists())
        Y.yaz(d/"konusma_v2.json",v)
        Y.yaz(d/"kapi_rapor.json",r)
        Y.yaz(d/"denetim.json",{"karar":"GEÇER","metin":"eski","bulgular":[],"kapsam":""})
        self.assertTrue(K._denetim_oku("k9-99")[1])
        with patch.object(alt_pdf,"ARSIV",self.d/"arsiv"):
            alt_pdf.hazirla("k9-99")
        self.assertIn("1.3 güvenlik",(d/"alt_pdf/girdi_01.md").read_text())
        K._denetim_girdi("k9-99",v,{"hata":1})
        self.assertFalse((d/"denetim_girdi.md").exists())

    def test_kart(self):
        for tur in Y.KART:
            html = Y.kartlar(f'<k-{tur} iz="3.2-4" ad="Başlık"><b>Öğe</b></k-{tur}>')
            self.assertIn('data-iz="3.2-4"',html)
            self.assertIn("<b>Öğe</b>",html)
            self.assertEqual("data-bilgi" in html,tur in ("hoca","spot"))
        with self.assertRaises(ValueError):
            Y.kartlar('<k-spot iz="3">x</k-spot>')
        self.assertEqual(Y.kartlar("<section>Özgün</section>"),"<section>Özgün</section>")

    def test_ozet(self):
        f = self.d/"adimlar.jsonl"
        f.write_text("".join(json.dumps(dict(asama=a,kod=k,sonuc="özet",uyari=0))+"\n"
                             for a,k in [("hazirla",0),("anlatim",1),("anlatim",0),("tasarim",1)]))
        self.assertEqual(adim.adim("k9-99","ozet"),1)

    def test_olcum(self):
        ana, alt = self.d/"a",self.d/"b"
        for f in (ana,alt):
            f.write_text(json.dumps(dict(type="event_msg",payload=dict(type="token_count",info=dict(
                total_token_usage=dict(input_tokens=50,cached_input_tokens=40,output_tokens=5)))))+"\n")
        sonuc = json.loads(subprocess.check_output([sys.executable,str(Path(__file__).with_name("tur_olcumu.py")),
            str(ana),"--tur","0","--asama","K5",str(alt),"--json"]))
        self.assertEqual(sonuc["yeni_ve_cikti"],30)
        self.assertEqual(sonuc["asamalar"]["K5"]["onbellek"],40)

    def test_ikinci_okuma(self):
        f = self.d/"denetim_girdi.md"
        bolum = [f"P{i} değer" for i in range(10)]
        Y.brif(f,["Kapsam","## D. Metin",*bolum],dict(secim=[1,2,3],onceki=["Bulgu"]),bolum,"paragraf")
        kisa = self.d/"yeniden_incele.md"
        self.assertIn("P9",f.read_text())
        self.assertNotIn("P9",kisa.read_text())
        self.assertIn("P2",kisa.read_text())
        self.assertIn("Bulgu",kisa.read_text())
        Y.brif(f,["tam"],None,bolum,"paragraf")
        self.assertFalse(kisa.exists())

    def test_dokum(self):
        Y.yaz(self.d/"hoca.json",dict(segmentler=[{"metin":"Kısa ama önemli."}]))
        sonuc, sayim = K._hoca_dagit(self.d,{1:"farklı"},[[1]])
        self.assertEqual(sonuc,{})
        self.assertEqual(sayim["eslesmeyen"],3)
        self.assertIn("önemli",(self.d/"dokum_kalan.md").read_text())

    def test_son_kontrol(self):
        import hashlib
        a = self.d/"alt_pdf"
        a.mkdir()
        v = {"bolumler":[{"baslik":"A","paragraflar":[{"sayfa":1,"cumleler":[{"ses":"A"}]}]}]}
        sha = K._metin_sha(v)
        Y.yaz(self.d/"konusma_v2.json",v)
        Y.yaz(self.d/"kapi_rapor.json",dict(metin=sha,hata=0))
        Y.yaz(self.d/"denetim.json",dict(metin=sha,karar="GEÇER",kapsam="",bulgular=[]))
        (a/"modern.pdf").write_bytes(b"ornek")
        pdf = hashlib.sha1(b"ornek").hexdigest()
        Y.yaz(a/"kapi_rapor.json",dict(hata=0,kart=1,yatay=True,pdfSha=pdf,v2Sha=alt_pdf._sha('[["A"]]')))
        with self.assertRaises(ValueError):
            adim.adim("k9-99","kontrol")
        Y.yaz(a/"denetim.json",dict(pdf=pdf[:12],karar="GEÇER",bulgular=[]))
        self.assertEqual(adim.adim("k9-99","kontrol"),0)
        (a/"modern.pdf").write_bytes(b"farkli")
        with self.assertRaises(ValueError):
            adim.adim("k9-99","kontrol")
