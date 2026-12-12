#!/usr/bin/env python3
"""Metin takipçisi kapısı (KURUL2_DERS_STANDARDI §5, kullanıcı kararı 2026-10-27: "metin takipçisinin doğru çalıştığından
daha garanti yollarla emin ol"). Yayından önce 0 HATA; LLM yok, yalnız veri tutarlılığı.

  T1  Kelime zamanı: paragraf başına zaman sayısı = ekrandaki kelime sayısı (istemci \\S+ ile böler); zamanlar artan.
  T2  Paragraflar arası: her paragrafın ilk kelimesi bir öncekinin son kelimesinden sonra; son zaman ses süresinin içinde.
  T3  Cümle zamanı: paragraf başına iç sınır sayısı = cümle sayısı − 1 (pdf_isaret.cumle_sonlari); sınırlar artan.
  T4  Kelime zamanı yoksa: cümle sınırları kelime akışıyla uyumlu (±0,6 sn). Kelime zamanı geçerliyse istemci cümle
      başlarını ondan türetir (canliDersStore.ts), cumle_zaman kullanılmaz.
  T6  --api verilirse: canlı /api/canli-ders/<key> varsayılan sesi için kelimeZaman'ı paragraf başına eksiksiz sunuyor.
  T5  PDF işareti: her cümlenin işareti var; çapa varsa işaretin sayfası çapadaki sayfa; "sayfa"/boş işaret oranı ≤ %5.
  T9  (H812) Paragraf penceresinde konuşma hızı 1,2–5 kelime/sn (≥12 kelime); dışı = ses o paragrafı okumuyor.
  T10 (H812) Paragrafta kelimelerin >%30'u art arda <60 ms (yığılma) ise HATA.
  T11 (H812) Varsayılan sesin metinHash'i bugünkü metinle tutmuyorsa UYARI. Denetlenen ses DAİMA sitede çalan varsayılandır.
  T7  "ek" (slaytta anlamca karşılığı olmayan, açıkça etiketlenen cümle) oranı > %20 ise UYARI.
  T8  PDF tarafı kapsamı (H805): slaytta yazan ve seste söylenen her madde işaretli (işaret dosyası `kapsam.kacan` boş);
      Kurul 3+ dersinde kapsam özeti zorunlu. Seste adıyla geçmeyen yazı maddesi payı > %25 ise UYARI (görsel yazısı ayrı sayılır, H808).
Kullanım: .venv-ocr/bin/python scripts/uretim/sesli_anlatim/takip_kapisi.py <key> [--kok data/sesli_anlatim] [--varyant ID]
Çıkış: 0 geçti, 1 HATA.
"""
from __future__ import annotations
# Konum-bağımsız kök (2026-11-16): sabit parents[N] yerine scripts/kok.py (dosya taşınsa da doğru).
import sys as _sys
from pathlib import Path as _Path
_d = _Path(__file__).resolve().parent
while not (_d / "kok.py").exists() and _d != _d.parent:
    _d = _d.parent
if str(_d) not in _sys.path:
    _sys.path.append(str(_d))
import kok as _kok  # noqa: E402

import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(_kok.SCRIPTS / "uretim" / "arsiv_25_26"))
from pdf_isaret import cumle_sonlari  # noqa: E402
from arsiv_yayinla import metin_paragraflari  # noqa: E402

PAY = 0.6


def oku(p: Path):
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("key")
    ap.add_argument("--kok", default=str(_kok.MEDS / "data" / "sesli_anlatim"))
    ap.add_argument("--varyant")
    ap.add_argument("--sure", type=float, help="ses süresi (sn); verilmezse kayit.json'dan")
    ap.add_argument("--api", help="canlı API kökü (ör. http://127.0.0.1:3310) — T6")
    a = ap.parse_args()
    K, k = Path(a.kok), a.key
    H: list[str] = []
    md = K / "metin" / f"{k}.md"
    if not md.exists():
        print(f"{k}: metin yok"); return 1
    pars = [p["t"] for p in metin_paragraflari(md.read_text(encoding="utf-8"))]
    kz, cz, isr, capa = (oku(K / d / f"{k}.json") for d in ("kelime_zaman", "cumle_zaman", "isaret", "capa"))
    for ad, v in (("kelime_zaman", kz), ("cumle_zaman", cz), ("isaret", isr)):
        if not v:
            H.append(f"{ad} dosyası yok")
    if H:
        print("\n".join("HATA " + h for h in H)); return 1
    # varsayılan ses = kayit.json'da ilk sıradaki (sitede çalan); zaman dosyasındaki ilk anahtar eski ses olabilir (H805)
    # H812: eskiden "kayıtta ilk olup kelime zamanı OLAN" varyant seçiliyordu → sitede çalan yeni ses zamansızken eski ses
    # denetlenip 0 HATA veriliyordu. Artık sunucunun varsayılanı (canliDers.ts varyantlar(): kayıt sırası, ses dosyası diskte).
    kay_v = [v for v in (oku(K / "kayit.json") or {}).get(k) or [] if re.fullmatch(r"[a-z0-9-]+", str(v.get("id")))
             and (K / "ses" / k / f"{v['id']}.mp3").exists()]
    vid = a.varyant or (kay_v[0]["id"] if kay_v else next(iter(kz["varyantlar"])))
    if vid not in kz["varyantlar"] or vid not in cz["varyantlar"]:
        H.append(f"varsayılan ses {vid} kelime/cümle zamanında yok (sitede kelime/cümle takibi çalışmaz): "
                 f"kelime_zaman.py + cumle_zaman.py --key {k}")
        print("\n".join("HATA " + h for h in H)); return 1
    KP, CP, CK = kz["varyantlar"][vid]["p"], cz["varyantlar"][vid]["p"], cz["varyantlar"][vid].get("k") or {}
    sure = a.sure
    if sure is None:
        kay = oku(K / "kayit.json") or {}
        sure = next((v.get("sureSn") for v in (kay.get(k) or []) if v.get("id") == vid), None)
    onceki_son = -1.0
    v0 = next((v for v in kay_v if v["id"] == vid), {})
    zaml = v0.get("zamanlama") if isinstance(v0.get("zamanlama"), list) and len(v0["zamanlama"]) == len(pars) else None
    import hashlib  # noqa: E402
    def _fnv(s_: str) -> str:  # sunucunun sesliAnlatim.ts hash()'i (FNV-1a, UTF-16 birimleri)
        h_ = 2166136261
        for c_ in s_.encode("utf-16-le").decode("utf-16-le"):
            for u in ([ord(c_)] if ord(c_) < 0x10000 else [0xD800 + ((ord(c_) - 0x10000) >> 10), 0xDC00 + ((ord(c_) - 0x10000) & 0x3FF)]):
                h_ = ((h_ ^ u) * 16777619) & 0xFFFFFFFF
        return format(h_, "x")
    if v0.get("metinHash") and v0["metinHash"] != _fnv(md.read_text(encoding="utf-8")):
        print(f"UYARI T11 varsayılan ses ({vid}) metnin eski hâliyle üretilmiş; paragraf hızı (T9) ve yığılma (T10) bu yüzden denetlenir")
    for pi, t in enumerate(pars):
        kel = re.findall(r"\S+", t)
        zt = KP.get(str(pi)) or []
        # T9 (H812): paragraf penceresindeki konuşma hızı. EMA ≈ 2,5–3,5 kelime/sn; çok dışı = ses o metni okumuyor
        # (metin sesten sonra değişmiş, paragraf eklenmiş/silinmiş → bütün pencereler kaymış).
        if zaml and len(kel) >= 12 and zaml[pi]:
            hz_ = len(kel) / max(zaml[pi][1] - zaml[pi][0], 0.1)
            if not 1.2 <= hz_ <= 5.0:
                H.append(f"T9 P{pi}: {len(kel)} kelime {zaml[pi][1] - zaml[pi][0]:.1f} sn'de ({hz_:.1f} kelime/sn) — ses bu "
                         f"paragrafı okumuyor; metin sesten sonra değiştiyse yeniden seslendir")
        # T10 (H812): kelime zamanları pencereye kenetlenip yığılmış (art arda <60 ms) → vurgu sıçrar
        if len(zt) >= 12:
            yig = sum(1 for x_, y_ in zip(zt, zt[1:]) if y_ - x_ < 0.06) / (len(zt) - 1)
            if yig > 0.3:
                H.append(f"T10 P{pi}: kelimelerin %{round(100 * yig)}'i üst üste yığılmış (kelime zamanı sesle hizalanamamış)")
        if len(zt) != len(kel):
            H.append(f"T1 P{pi}: {len(zt)} kelime zamanı ≠ {len(kel)} kelime")
        if any(b < a_ for a_, b in zip(zt, zt[1:])):
            H.append(f"T1 P{pi}: kelime zamanları artan değil")
        if zt:
            if zt[0] < onceki_son:
                H.append(f"T2 P{pi}: paragraf önceki paragrafın bitişinden önce başlıyor ({zt[0]} < {onceki_son})")
            onceki_son = zt[-1]
        sonlar = cumle_sonlari(t)
        cs = CP.get(str(pi)) or []
        if len(cs) != len(sonlar) - 1:
            H.append(f"T3 P{pi}: {len(cs)} cümle sınırı ≠ {len(sonlar)} cümle − 1")
        if any(b < a_ for a_, b in zip(cs, cs[1:])):
            H.append(f"T3 P{pi}: cümle sınırları artan değil")
        # T4: cümlenin ilk kelimesinin zamanı cümle aralığında
        if not zt and cs:  # kelime zamanı yoksa istemci cümle sınırlarına dayanır
            bas = [0] + sonlar[:-1]
            konum = [m.start() for m in re.finditer(r"\S+", t)]
            for ci, b in enumerate(bas):
                wi = next((j for j, c in enumerate(konum) if c >= b), None)
                if wi is None:
                    continue
                alt = cs[ci - 1] if ci else zt[0]
                ust = cs[ci] if ci < len(cs) else zt[-1]
                if not (alt - PAY <= zt[wi] <= ust + PAY):
                    H.append(f"T4 P{pi}.C{ci}: ilk kelime {zt[wi]} sn, cümle aralığı {round(alt, 2)}–{round(ust, 2)}")
        # T5: işaret
        il = (isr.get("c") or {}).get(str(pi)) or []
        cl = (capa or {}).get("p", [])[pi] if capa and pi < len(capa.get("p", [])) else None
        for ci in range(len(sonlar)):
            i = il[ci] if ci < len(il) else None
            if not i:
                H.append(f"T5 P{pi}.C{ci}: PDF işareti yok"); continue
            if cl and ci < len(cl) and cl[ci].get("sayfa") and i.get("s") != cl[ci]["sayfa"] and i.get("t") != "sayfa":
                H.append(f"T5 P{pi}.C{ci}: işaret s.{i.get('s')} ≠ çapa s.{cl[ci]['sayfa']}")
    if a.api:
        import urllib.request
        d = json.load(urllib.request.urlopen(urllib.request.Request(f"{a.api}/api/canli-ders/{k}", headers={"User-Agent": "medsor-kapi", **_kok.panel_basligi()}), timeout=30))
        v = next((x for x in d.get("varyantlar") or [] if x.get("id") == vid), None)
        kzc = (v or {}).get("kelimeZaman") or {}
        eksik = [pi for pi, t in enumerate(pars) if len(kzc.get(str(pi)) or []) != len(re.findall(r"\S+", t))]
        if not v:
            H.append(f"T6 canlı API'de {vid} sesi yok")
        elif eksik:
            H.append(f"T6 canlı API kelimeZaman eksik/uyumsuz paragraflar: {eksik[:8]}")
        sure = sure or v and v.get("sureSn")
    if sure and onceki_son > sure + 1:
        H.append(f"T2 son kelime {onceki_son} sn ses süresini ({sure} sn) aşıyor")
    tum = [x for v in (isr.get("c") or {}).values() for x in v]
    bos = sum(1 for x in tum if not x or x.get("t") == "sayfa")
    if tum and bos / len(tum) > 0.05:
        H.append(f"T5 işaretlerin %{round(100 * bos / len(tum))}'i yalnız sayfa/boş (üst %5)")
    # T7 (H655): "ek" = metinli slaytta anlamca hiçbir maddeyle örtüşmeyen cümle (hocanın slayt dışı açıklaması); hata değil,
    # açıkça etiketlenir. Oran yüksekse sayfa hizalaması ya da anlatım–slayt uyumu ayrıca incelenir.
    ek = sum(1 for x in tum if x and x.get("t") == "ek")
    if tum and ek / len(tum) > 0.20:
        print(f"UYARI T7 işaretlerin %{round(100 * ek / len(tum))}'i slayt dışı ek açıklama (>%20: hizalama/anlatım incelensin)")
    # T8 (H805): PDF tarafı kapsamı — slaytta yazan ve seste söylenen her madde işaretli olmalı. pdf_isaret kapsam özetini
    # işaret dosyasına yazar; "kacan" (söylendiği hâlde işaretsiz) > 0 HATA. Kurul 3+ dersinde özet yoksa (eski üretim) HATA.
    kap = (isr or {}).get("kapsam")
    if kap:
        for d_, s_, m_ in kap.get("kacan") or []:
            H.append(f"T8 s.{s_}: slayt maddesi seste söylendiği hâlde işaretsiz: {m_!r}")
        if kap.get("madde"):
            # yazı = metin katmanlı slayt maddesi; görsel yazısı (OCR'lı sayfa: kitap şekli, İngilizce başlık) ayrı (H808)
            gm, go = kap.get("gorsel_madde", 0), kap.get("gorsel_okunmayan", 0)
            ym, yo = kap["madde"] - gm, kap.get("okunmayan", 0) - go
            print(f"T8 slayt maddesi {kap['isaretli']}/{kap['madde']} işaretli (%{round(100 * kap['isaretli'] / kap['madde'])}); "
                  f"seste söylenmeyen: yazı {yo}/{ym}, görsel yazısı {go}/{gm}")
            if ym and yo / ym > 0.25:
                print("UYARI T8 slayt maddelerinin dörtte birinden fazlası seste adıyla geçmiyor (anlatım slaytın sözcüklerini kullanmıyor)")
    elif isr and re.match(r"(y25-)?k[3-9]-", k):
        H.append("T8 işaret dosyasında kapsam özeti yok (eski üretim): pdf_isaret.py --key <key> --zorla")
    for h in H:
        print("HATA", h)
    print(f"{k} [{vid}]: {len(pars)} paragraf · {sum(len(cumle_sonlari(t)) for t in pars)} cümle · {len(H)} HATA")
    return 1 if H else 0


if __name__ == "__main__":
    sys.exit(main())
