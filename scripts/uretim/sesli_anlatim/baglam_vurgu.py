"""Konum kanıtı olan kelimeleri işaretle. Girdi ve çıktı kutuları sayfa oranıdır."""
from collections import defaultdict


def icinde(kutu, alan):
    x, y, u, v = kutu
    return alan[0] <= (x+u)/2 <= alan[2] and alan[1] <= (y+v)/2 <= alan[3]


def kelimeler(tk, sy, alanlar=()):
    """Cümle ve satırdaki komşularla tekrarlı kökü ayırt et. Eşit adayda atla."""
    aday = defaultdict(list)
    satir = defaultdict(list)
    for k, m, kutu in sy.kelimeler:
        r = sy.n(kutu)
        if alanlar and not any(icinde(r, a) for a in alanlar):
            continue
        aday[k].append((m, len(satir[m]), r))
        satir[m].append(k)
    sonuc, kullanilan = [], set()
    soz = [k for k, _, _ in tk]
    for i, (k, b, e) in enumerate(tk):
        if not aday[k] or (sonuc and b < sonuc[-1][1]):
            continue
        cevre = set(soz[max(0, i-5):i+6]) - {k}
        puanlar = []
        for m, j, r in aday[k]:
            s = satir[m]
            yakin = cevre.intersection(s[max(0, j-5):j+6])
            komsu = sum(0 <= i+d < len(soz) and 0 <= j+d < len(s) and
                        soz[i+d] == s[j+d] != k for d in (-1, 1))
            puanlar.append((len(yakin) + 2*komsu, r))
        puanlar.sort(reverse=True)
        puan, r = puanlar[0]
        if len(puanlar) > 1 and (not puan or puan == puanlar[1][0]):
            continue
        if not puan and (not alanlar or k.startswith("#") or len(k) < 4):
            continue
        if tuple(r) not in kullanilan:
            sonuc.append([b, e, *r])
            kullanilan.add(tuple(r))
    return sonuc


def daralt(x, metin, sy, tokenler):
    """Eski eşlemenin sayfa ve çizim kararını koru. Ek açıklamada hayali kelime yok."""
    if not sy or x.get("t") not in ("metin", "tablo", "kelime"):
        return
    tk = tokenler(metin)
    # Birden fazla satırdaki ortak terim tek başına konum kanıtı değildir.
    alan = x.get("l") or []
    sonuc = kelimeler(tk, sy, alan)
    if not alan:
        # Özgün eşlemenin hiç seçmediği başka bir maddeye geçilmez.
        eski = {tuple(w[2:6]) for w in x.get("w", [])}
        sonuc = [w for w in sonuc if tuple(w[2:]) in eski]
    x["w"] = sonuc
    if not alan and not sonuc:
        x["t"] = "sayfa"
