#!/usr/bin/env python3
"""Kurul 2 blok özet: parca/*.json → özet slayt PDF'i (Chrome) + konuşma metni + hizalama + çapalar.
Çıktı: cikti/{ozet.html, ozet.pdf, metin.md, govde.json}. Kullanım: derle.py"""
import html, json, re, subprocess, sys
from pathlib import Path
K = Path(__file__).resolve().parent / sys.argv[1]
AY = json.loads((K / 'ayar.json').read_text())
SIRA, KEY, BR = AY['sira'], AY['key'], AY['brans']
BASLIK = f'{BR} · Blok Özet — sınava hazırlık ({len(SIRA)} ders)'
PDF_AD = f'{BR} Blok Özet.pdf'
R, RK = AY['renk'], AY['koyu']
O = K / 'cikti'; O.mkdir(exist_ok=True)

def md(s):  # **kalın** → <b>
    s = html.escape(s)
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)

dersler = [json.loads((K/'parca'/f'{k}.json').read_text()) for k in SIRA]
sayfalar_html, metin, hiz, capa = [], [f'# {BASLIK}', ''], [], []
toplam_cik = sum(len(d.get('karsilanan_cikmis') or []) for d in dersler)
# kapak + içindekiler (anlatılmaz)
icindekiler = ''.join(f'<li><span>{i}</span>{md(d["baslik"])}<em>{len(d["slaytlar"])} slayt · {len(d.get("karsilanan_cikmis") or [])} çıkmış</em></li>' for i, d in enumerate(dersler, 1))
sayfalar_html.append(f'''<section class="kapak"><div class="etk">MeDSor · Kurul 2 · {BR}</div><h1>{BR}<br>Blok Özet</h1>
<p>{len(SIRA)} dersin sınav odaklı özeti: çıkmışlarda sınanan bilgiler, hoca vurguları ve mutlaka bilinmesi gerekenler.</p>
<div class="sayilar"><b>{sum(len(d["slaytlar"]) for d in dersler)}</b> slayt · <b>{toplam_cik}</b> çıkmış soru karşılandı</div></section>''')
sayfalar_html.append(f'<section class="dizin"><h2>İçindekiler</h2><ol>{icindekiler}</ol></section>')
s_no = 2
for i, d in enumerate(dersler, 1):
    metin += [f'@@ {i} · {d["baslik"]}', '']
    for j, s in enumerate(d['slaytlar'], 1):
        s_no += 1
        cik = bool(s.get('cikmis'))
        mad = ''.join(f'<li>• {md(m)}</li>' for m in s['maddeler'])
        sayfalar_html.append(f'''<section class="slayt"><header><span class="no">{i}</span>{md(d["baslik"])}<span class="sag">{j}/{len(d["slaytlar"])}</span></header>
<h2>{md(s["baslik"])}{' <span class="cik">ÇIKMIŞ</span>' if cik else ''}</h2><ul>{mad}</ul>
<footer>{BR} Blok Özet · kaynak slayt s. {", ".join(map(str, s.get("kaynak_s") or [])) or "—"}<span>{s_no}</span></footer></section>''')
        metin += [' '.join(c['t'].strip() for c in s['anlatim']), '']
        hiz.append({'dosya': 0, 'sayfa': s_no, 'guven': 1})
        capa.append([{'ses': c['t'].strip(), 'sayfa': s_no, 'satir': [re.sub(r'\*\*', '', s['maddeler'][m]) for m in c['m']], 'sekil': None} for c in s['anlatim']])
CSS = ('''@page{size:1280px 720px;margin:0}*{box-sizing:border-box}body{margin:0;font-family:"Liberation Sans",Arial,sans-serif;color:#1b2430}
section{width:1280px;height:720px;page-break-after:always;position:relative;overflow:hidden;background:#fbfaf7}
.slayt{padding:0 72px}.slayt header{height:64px;display:flex;align-items:center;gap:14px;font-size:20px;color:#5b6675;border-bottom:3px solid #6d4bc4}
.slayt header .no{background:#6d4bc4;color:#fff;border-radius:8px;padding:4px 11px;font-weight:700}.slayt header .sag{margin-left:auto}
.slayt h2{font-size:40px;margin:34px 0 22px;color:#2a1d5c;line-height:1.15}.cik{font-size:16px;vertical-align:middle;background:#d9480f;color:#fff;border-radius:6px;padding:4px 9px;letter-spacing:.06em}
.slayt ul{list-style:none;padding:0;margin:0}.slayt li{font-size:27px;line-height:1.32;margin:0 0 15px;padding-left:4px}.slayt li b{color:#6d4bc4}
footer{position:absolute;left:72px;right:72px;bottom:18px;font-size:14px;color:#8a93a0;display:flex}footer span{margin-left:auto}
.kapak{background:#2a1d5c;color:#fff;padding:110px 96px}.kapak .etk{font-size:20px;opacity:.75;letter-spacing:.08em;text-transform:uppercase}
.kapak h1{font-size:96px;line-height:1;margin:28px 0}.kapak p{font-size:28px;max-width:860px;opacity:.9}.kapak .sayilar{margin-top:44px;font-size:24px}
.dizin{padding:56px 96px}.dizin h2{font-size:40px;margin:0 0 22px;color:#2a1d5c}.dizin ol{columns:2;column-gap:56px;list-style:none;padding:0;margin:0}
.dizin li{font-size:21px;margin:0 0 15px;break-inside:avoid}.dizin li span{display:inline-block;width:34px;color:#6d4bc4;font-weight:700}.dizin li em{display:block;margin-left:34px;font-size:15px;color:#8a93a0;font-style:normal}''').replace('#6d4bc4', R).replace('#2a1d5c', RK)
(O/'ozet.html').write_text(f'<!doctype html><html lang="tr"><meta charset="utf-8"><style>{CSS}</style><body>{"".join(sayfalar_html)}</body></html>')
subprocess.run(['google-chrome', '--headless=new', '--disable-gpu', '--no-pdf-header-footer', f'--print-to-pdf={O/"ozet.pdf"}', (O/'ozet.html').as_uri()], check=True, capture_output=True)
m = '\n'.join(metin).rstrip() + '\n'
(O/'metin.md').write_text(m)
govde = {'key': KEY, 'no': AY['no'], 'baslik': BASLIK, 'metin': m, 'yalnizEma': True,
         'hizalama': {'deckId': f'k2p-{KEY}', 'dosyalar': [{'path': f'Son Prova/{PDF_AD}', 'name': PDF_AD, 'pages': s_no}], 'paragraflar': hiz, 'kaynak': 'blok-ozet'},
         'capalar': capa}
(O/'govde.json').write_text(json.dumps(govde, ensure_ascii=False))
print(f'sayfa {s_no}, paragraf {len(hiz)}, kelime {len(m.split())}')
