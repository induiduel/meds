#!/usr/bin/env python3
"""Kurul 2 blok özet parça kapısı. Kullanım: dogrula.py <branş klasörü> <k2-xx> [...] | --hepsi"""
import json, re, sys
from pathlib import Path
KOK = Path(__file__).resolve().parent / sys.argv[1]
AY = json.loads((KOK / 'ayar.json').read_text())
MEDS = Path('/home/indu/medsor/meds')
sys.path.insert(0, str(MEDS / 'scripts'))
try:
    import turkce_uslup as TU
except Exception:
    TU = None
YASAK_IC = re.compile(r'\b(slaytta|slayttaki|PDF|havuz|katalog|kaynakta|özet dosyası|bu derste|ders notunda)\b', re.I)
YASAK_IS = re.compile(r'[%/+→≥≤±()\[\]"“”;*…]')
RAKAM_SERBEST = re.compile(r'[A-Za-zÇĞİÖŞÜçğıöşü]+-?\d+[A-Za-z0-9-]*|\d+-[A-Za-z]+')

def kontrol(k):
    H, U = [], []
    p = KOK / 'parca' / f'{k}.json'
    if not p.exists():
        return [f'{k}: dosya yok'], U, 0
    d = json.loads(p.read_text())
    oz = json.loads((MEDS / 'src/data/ders_ozet/k2' / f'{k}.json').read_text())
    tum = {c['id'] for c in oz.get('cikmis', [])}
    S = d.get('slaytlar') or []
    if not AY['slayt'][0] <= len(S) <= AY['slayt'][1]: H.append(f'slayt sayısı {len(S)} {AY["slayt"]}')
    kel = 0
    slayt_cik = set()
    for i, s in enumerate(S, 1):
        y = f'{k} s{i}'
        M = s.get('maddeler') or []
        if not s.get('baslik') or len(s['baslik']) > 60: H.append(f'{y}: başlık boş/uzun')
        if not 2 <= len(M) <= 7: H.append(f'{y}: madde {len(M)} (2–7)')
        for m in M:
            if len(m) > 120: H.append(f'{y}: madde >120 karakter: {m[:40]}')
            if re.search(r'(^|[^*])\*([^*]|$)', m.replace('**', '')) : H.append(f'{y}: tekil yıldız: {m[:40]}')
        A = s.get('anlatim') or []
        if not 2 <= len(A) <= 9: H.append(f'{y}: anlatım cümlesi {len(A)} (2–9)')
        anlatilan = set()
        for c in A:
            t = c.get('t', '').strip()
            mm = c.get('m') or []
            if not mm or any(not isinstance(x, int) or not 0 <= x < len(M) for x in mm): H.append(f'{y}: geçersiz m: {t[:40]}')
            anlatilan |= set(x for x in mm if isinstance(x, int))
            w = len(t.split()); kel += w
            if not 5 <= w <= 40: H.append(f'{y}: cümle {w} kelime: {t[:50]}')
            if not re.search(r'[.?!]$', t): H.append(f'{y}: cümle sonu: {t[-30:]}')
            if re.search(r'[.?!]\s+[A-ZÇĞİÖŞÜ]', t[:-1]): H.append(f'{y}: tek kayıtta birden çok cümle: {t[:50]}')
            if t[:1].islower(): H.append(f'{y}: küçük harfle başlıyor: {t[:30]}')
            if YASAK_IS.search(t): H.append(f'{y}: yasak işaret: {t[:60]}')
            if re.search(r'\d', RAKAM_SERBEST.sub('', t)): H.append(f'{y}: yazıyla olmayan sayı: {t[:60]}')
            if YASAK_IC.search(t): H.append(f'{y}: iç süreç dili: {t[:60]}')
            if '...' in t: H.append(f'{y}: üç nokta')
            if TU:
                try:
                    for b in (TU.denetle(t, y) or []): H.append(f'üslup: {b}')
                except Exception:
                    pass
        eksik = set(range(len(M))) - anlatilan
        if eksik: H.append(f'{y}: anlatılmayan madde {sorted(eksik)}')
        slayt_cik |= set(s.get('cikmis') or [])
    kar = set(d.get('karsilanan_cikmis') or [])
    atl = d.get('atlanan_cikmis') or {}
    yab = (kar | set(atl)) - tum
    if yab: H.append(f'{k}: ders_ozet dışı çıkmış kimliği {sorted(yab)[:3]}')
    eks = tum - kar - set(atl)
    if eks: H.append(f'{k}: kapsanmayan çıkmış {len(eks)}: {sorted(eks)[:4]}')
    if tum and len(atl) > max(1, int(len(tum) * AY['atla_oran'])): H.append(f'{k}: atlanan çıkmış {len(atl)}/{len(tum)} > {AY["atla_oran"]}')
    if kar - slayt_cik: U.append(f'{k}: slayta bağlanmamış karşılanan çıkmış {len(kar - slayt_cik)}')
    a, b = AY['kelime']
    if not a <= kel <= b + 30: H.append(f'{k}: anlatım {kel} kelime ({a}–{b})')
    return H, U, kel

if __name__ == '__main__':
    ks = sys.argv[2:]
    if ks == ['--hepsi']:
        ks = sorted(AY['sira'])
    top = 0; tk = 0
    for k in ks:
        H, U, kel = kontrol(k); top += len(H); tk += kel
        for h in H: print('HATA', h)
        for u in U: print('UYARI', u)
        print(f'{k}: {len(H)} HATA, {kel} kelime')
    if ks == sorted(AY['sira']) and tk > AY['toplam_max']:
        top += 1; print(f'HATA toplam {tk} kelime > {AY["toplam_max"]} (süre sınırı)')
    print(f'TOPLAM {top} HATA, {tk} kelime (~{tk/137:.0f} dk)')
    sys.exit(1 if top else 0)
