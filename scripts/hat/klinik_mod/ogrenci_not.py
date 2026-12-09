#!/usr/bin/env python3
"""Öğrenci notu (okul slaytının çıktısına pembe kalemle yazılmış PDF) → yalnız mürekkepli sayfaların PNG'si.
Kullanım: .venv-ocr/bin/python ogrenci_not.py <orijinal.pdf> <not.pdf> <klinik/ogrenci_not>  (docs/KLINIK_MOD.md §4b)"""
import sys, subprocess, tempfile, json, os
from PIL import Image
org, notp, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
t = tempfile.mkdtemp()


def say(p):
    im = Image.open(p).convert('RGB')
    n = sum(1 for r, g, b in im.get_flattened_data() if r > 150 and g < 120 and b > 90 and r - g > 80)  # pembe/eflatun mürekkep
    return n / (im.size[0] * im.size[1])


subprocess.run(['pdftoppm', '-r', '30', '-png', org, t + '/o'], check=True)
subprocess.run(['pdftoppm', '-r', '30', '-png', notp, t + '/n'], check=True)
sonuc = {}
for f in sorted(os.listdir(t)):
    if not f.startswith('n'):
        continue
    i = int(f.split('-')[-1].split('.')[0])
    sonuc[i] = round(say(t + '/' + f) - say(t + '/o' + f[1:]), 4)
json.dump(sonuc, open(out + '/fark.json', 'w'))
isaret = [i for i, o in sonuc.items() if o > 0.0003]
for i in isaret:
    subprocess.run(['pdftoppm', '-r', '60', '-png', '-singlefile', '-f', str(i), '-l', str(i), notp, f'{out}/not_s{i:02d}'])
print(len(sonuc), 'sayfa, işaretli', len(isaret))
