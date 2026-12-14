"""Yerel ASTRA renkleri. Özel dosyadan yalnız renk değeri kabul edilir."""
import json
import re
from pathlib import Path

MOR_PEMBE = {
    "white": "#ffffff", "navy": "#291739", "slate": "#59455f",
    "line": "#d9c8e5", "ice": "#faf6fd",
    "cobalt": "#59258e", "lavender": "#f1e8ff",
    "teal": "#932161", "aqua": "#ffeaf5",
    "amber": "#863855", "brown": "#53203e", "peach": "#fff2f8",
    "crimson": "#a4143d", "rose": "#ffe5ed",
    "emerald": "#55398b", "mint": "#eeeaff",
    "panel": "#f5edff", "secenek": "#fbf1fa",
    "altyazi": "#422158", "altcizgi": "#ac226b",
}


MOR = {
    "white":"#ffffff", "navy":"#201829", "slate":"#4a4453",
    "line":"#ccc3d6", "ice":"#fbf0ff", "cobalt":"#420093",
    "lavender":"#f7edff", "teal":"#b81059", "aqua":"#ffecef",
    "amber":"#910945", "brown":"#66002d", "peach":"#ffecef",
    "crimson":"#930009", "rose":"#ffdad5", "emerald":"#00553f",
    "mint":"#e2fff3", "panel":"#fbf0ff", "secenek":"#f7edff",
    "altyazi":"#420093", "altcizgi":"#b81059",
}


def parlaklik(renk):
    kanallar = [int(renk[i:i+2],16)/255 for i in (1,3,5)]
    return sum(w*(x/12.92 if x<=0.04045 else ((x+0.055)/1.055)**2.4)
               for w,x in zip((.2126,.7152,.0722),kanallar))


def css(ad):
    if ad == "astra":
        return ""
    renk = MOR.copy() if ad == "mor" else MOR_PEMBE.copy()
    if ad not in ("mor","mor-beyaz-pembe"):
        yol = Path(ad)
        if yol.suffix != ".json":
            raise ValueError("Palet astra, mor, mor-beyaz-pembe veya yerel .json olmalı.")
        ek = json.loads(yol.read_text(encoding="utf-8"))
        if not isinstance(ek,dict) or not ek or any(
                k not in renk or not isinstance(v,str) or not re.fullmatch(r"#[0-9a-fA-F]{6}",v)
                for k,v in ek.items()):
            raise ValueError("Palet anahtarı veya #RRGGBB değeri geçersiz.")
        renk.update(ek)
    zeminler = ("white","ice","lavender","aqua","peach","rose","mint","panel","secenek")
    for metin in ("navy","slate","cobalt","teal","amber","brown","crimson","emerald","altyazi","altcizgi"):
        for zemin in zeminler:
            a,b = sorted((parlaklik(renk[metin]),parlaklik(renk[zemin])))
            if (b+.05)/(a+.05) < (3 if metin=="altcizgi" else 4.5):
                raise ValueError(f"Yetersiz kontrast: {metin}/{zemin}")
    return "<style>:root{"+"".join(f"--{k}:{v}!important;" for k,v in renk.items())+"""}
.sinav>div{background:var(--secenek)}
.tibbi-paneller figure{background:var(--panel)}
.tibbi-paneller figcaption{color:var(--altyazi)}
u[data-cikmis]{text-decoration-color:var(--altcizgi)}
</style>"""
