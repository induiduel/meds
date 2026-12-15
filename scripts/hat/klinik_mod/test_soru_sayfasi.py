import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import pymupdf
import alt_pdf as AP
import soru_sayfasi as S


class Soru(unittest.TestCase):
    def setUp(self):
        self.q = dict(no=1,p=3,kok="A < B & C?",sec=["İlk","Son"],harf="B")
        self.t = " ".join(S.satirlar(self.q))
        self.c = "Çözüm 1 İpucu Metin Eleme Neden Yanıt B) Gerekçe"

    def hata(self,t,c):
        return S.kontrol([self.q],[t,c],[(2,"3.1")])[1]

    def test_kalin_kok(self):
        self.q["kok"] = "A < B **yanlış** mı?"
        html = S.ac('<soru no="1"/>', [self.q])
        self.assertIn("A &lt; B <strong>yanlış</strong> mı?", html)
        t = " ".join(S.satirlar(self.q)).replace("**", "")
        self.assertFalse(self.hata(t, self.c))
        self.assertTrue(self.hata(t.replace("yanlış", "doğru"), self.c))

    def test_sira(self):
        self.assertFalse(self.hata(self.t,self.c))
        for t in (self.t[:-2],self.t+" B",self.t.replace("İlk","Son")):
            self.assertTrue(self.hata(t,self.c))
        for c in ("",self.c.replace("B)","A)"),self.c.replace("Eleme","")):
            self.assertTrue(self.hata(self.t,c))
        self.assertTrue(S.kontrol([self.q],[self.t,self.c],[(2,"4")])[1])

    def test_baska_kimlik_ayni_soru(self):
        v=dict(bolumler=[dict(paragraflar=[dict(cumleler=[dict(cikmis=["a","b"])])])])
        b=dict(self.q,sec=["Son","İlk"],harf="A")
        havuz=dict(sorular={"a":self.q,"b":b})
        self.assertEqual(len(S.secim(v,havuz)),1)
        b["harf"]="B"
        with self.assertRaises(ValueError):
            S.secim(v,havuz)

    def test_veri(self):
        q=S.kayit(dict(stem="x"*540,options=[dict(text="x"*155),dict(text="y",isCorrect=True)]))
        self.assertEqual((len(q["kok"]),len(q["sec"][0]),q["harf"]),(540,155,"B"))
        v=dict(bolumler=[dict(paragraflar=[dict(cumleler=[dict(cikmis=["a","b"])])])])
        self.assertEqual(len(S.secim(v,dict(sorular={"a":q},temsil={"b":"a"}))),1)
        with self.assertRaises(ValueError):
            S.secim(v,dict(sorular={}))
        self.assertEqual(S.hedef(20),(23,24,38))

    @unittest.skipUnless(AP.CHROME,"Chrome yok")
    def test_baski(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(AP,"ad",return_value=Path(tmp)):
            a=Path(tmp)
            AP._stil(a)
            h=a/"test.html"
            h.write_text('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="astra-stil/tablet.css"><body>'+
                         S.ac('<soru no="1"/>',[self.q])+'<section class="sayfa"><div data-iz="3.1">'+self.c.replace("Gerekçe",'<u data-cikmis="3.2">Gerekçe</u>')+'</div></section>')
            self.assertEqual(AP.bas("test",str(h)),0)
            with pymupdf.open(a/"modern.pdf") as d:
                self.assertEqual(len(d),2)
                P = [{},{},{"cikmis":[False,True],"cumleler":["a","b"]}]
                P[0]=P[1]={"cikmis":[]}
                self.assertEqual(AP.IZ.sinav_cizgileri(d,P),([[2,"3.2","Gerekçe"]],[]))
                self.assertTrue(d[1].search_for("Gerekçe"))
                # Çıkmış soru çizgisinin üç kanalını da doğrula.
                self.assertIn((116,65,173), {
                    tuple(round(255*c) for c in rgb)
                    for x in d[1].get_drawings()
                    for rgb in (x.get("color"), x.get("fill")) if rgb
                })
                P[2]["cikmis"]=[False,False]
                self.assertTrue(AP.IZ.sinav_cizgileri(d,P)[1])
                P[2]["cikmis"]=[True,True]
                self.assertTrue(AP.IZ.sinav_cizgileri(d,P)[1])
                self.assertEqual(S.kontrol([self.q],[p.get_text() for p in d],AP.IZ.oku(d)),({1},[]))
