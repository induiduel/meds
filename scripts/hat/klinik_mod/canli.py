#!/usr/bin/env python3
"""Klinik mod K7: yerelde yayımlanmış dersi canlıya (Oracle) taşır — elle yapılan adımların tek komutu (H790, H820, H831).
LLM çağırmaz. Dağıtım YALNIZ kullanıcı komutuyla koşulur (AGENTS 15/20); varsayılan KURU koşudur, hiçbir şey göndermez.

  canli.py <k>            → ne gönderilecek, ne eksik: listeler (kuru)
  canli.py <k> --uygula   → rsync + Oracle dersler.json / kayit.json kaydı (yedekli, atomik) + dosya doğrulaması

<k>: k3-05 (→ <tam anahtar>-klinik) ya da k3-05-ag-<etiket>. Ön koşul: yerel takip kapısı 0 HATA; metin/zaman dosyaları commit
commit edilmeli (betik dosyayı kendisi taşır; ama git'te eski kalan metni sonraki `dagit.sh` geri alabilir — H820).
Gönderilen ses yalnız varsayılan (kayıtta ilk) varyanttır; eski varyantlar taşınmaz.
"""
from __future__ import annotations
import argparse, hashlib, json, subprocess, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import klinik as KL  # noqa: E402

MEDS = KL.MEDS
SA = MEDS / "data/sesli_anlatim"
UZAK_ANA, UZAK = "medsor-oracle", "/home/ubuntu/medsor/meds/data/sesli_anlatim"
KATMAN = ["v2", "metin", "hizalama", "capa", "vurgu", "cumle_zaman", "kelime_zaman", "klip_zaman", "isaret", "alt_pdf", "cikmis_konum"]
ZORUNLU = ["v2", "cumle_zaman", "kelime_zaman", "isaret"]


def anahtar(k: str) -> str:
    return KL.yayin_anahtari(k, KL.tam_anahtar(k))


def dosyalar(a: str) -> tuple[list[str], list[str], dict, list]:
    """(gönderilecek göreli yollar, eksikler, yerel dersler.json kaydı, yerel kayit.json varyantları)."""
    dersler = json.loads((SA / "dersler.json").read_text(encoding="utf-8"))
    ders = next((d for d in dersler if d.get("key") == a), None)
    kayit = json.loads((SA / "kayit.json").read_text(encoding="utf-8")).get(a) or []
    L, eksik = [], []
    if not ders:
        eksik.append("yerel dersler.json kaydı yok (önce `klinik.py yayinla <k> --yerel`)")
    for kat in KATMAN:
        f = sorted(p for p in (SA / kat).glob(f"{a}.*") if p.is_file()) if (SA / kat).is_dir() else []
        L += [str(p.relative_to(SA)) for p in f]
        if not f and kat in ZORUNLU:
            eksik.append(f"{kat}/{a}.json yok (ses.sh zinciri tamamlanmamış)")
    if not kayit:
        eksik.append("yerel kayit.json'da ses yok (ses.sh koşulmamış)")
    else:
        vid = kayit[0]["id"]
        ses = [p for p in (SA / "ses" / a).glob(f"{vid}.*")] if (SA / "ses" / a).is_dir() else []
        if not ses:
            eksik.append(f"varsayılan ses dosyası yok: ses/{a}/{vid}.*")
        L += [str(p.relative_to(SA)) for p in ses]
        L += [str(p.relative_to(SA)) for p in (SA / "ses_dusuk" / a).glob(f"{vid}*")] if (SA / "ses_dusuk" / a).is_dir() else []
    return L, eksik, ders or {}, kayit[:1]


UZAK_KAYIT = r'''
import json, os, shutil, sys, time
kok, a = sys.argv[1], sys.argv[2]
ders, kayit = json.loads(sys.stdin.read())
damga = time.strftime("%Y%m%d-%H%M%S")
def yaz(ad, veri):
    p = os.path.join(kok, ad)
    shutil.copy2(p, f"{p}.yedek-klinik-{damga}")
    with open(p + ".tmp", "w", encoding="utf-8") as f:
        json.dump(veri, f, ensure_ascii=False, indent=1)
    os.replace(p + ".tmp", p)
D = json.load(open(os.path.join(kok, "dersler.json"), encoding="utf-8"))
eski = next((d for d in D if d.get("key") == a), None)
if eski is None:
    ders["sira"] = max((d.get("sira") or 0) for d in D) + 1
    D.append(ders); yaz("dersler.json", D); print("dersler.json: eklendi, sira", ders["sira"])
else:
    print("dersler.json: kayıt var, dokunulmadı")
K = json.load(open(os.path.join(kok, "kayit.json"), encoding="utf-8"))
v = kayit[0]
K[a] = [v] + [x for x in (K.get(a) or []) if x.get("id") != v["id"]]
yaz("kayit.json", K); print("kayit.json: varsayılan ses", v["id"], "· varyant", len(K[a]))
'''


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("ders")
    ap.add_argument("--uygula", action="store_true", help="gerçekten gönder (yoksa kuru koşu)")
    ap.add_argument("--kapisiz", action="store_true", help="takip kapısını yeniden koşma (az önce 0 HATA verdiyse)")
    o = ap.parse_args()
    a = anahtar(o.ders)
    L, eksik, ders, kayit = dosyalar(a)
    if a.endswith("-klinik") and (KL.kd(o.ders)/"konusma_v2.json").exists():
        from soru_sesi import sorular
        for klip, _ in sorular(a):
            if not klip.is_file() or not klip.stat().st_size:
                eksik.append("Soru sesi eksik: "+klip.name)
    if KL.SURUM in {"astra", "astra-v2", "astra-v3"}:
        KL._yayin_on_kosul(o.ders, a)
        work = KL.kd(o.ders)
        alt = work / "alt_pdf"
        for ext in ("json", "pdf"):
            if f"alt_pdf/{a}.{ext}" not in L:
                eksik.append(f"ASTRA modern PDF katmanı eksik ({ext})")
        if not eksik:
            pdf = SA / "alt_pdf" / f"{a}.pdf"
            rapor = json.loads((alt / "kapi_rapor.json").read_text())
            karar = json.loads((alt / "denetim.json").read_text())
            sha = hashlib.sha1(pdf.read_bytes()).hexdigest()
            if (rapor.get("hata") != 0 or rapor.get("yatay") is not True or rapor.get("pdfSha") != sha
                    or karar.get("karar") != "GEÇER" or karar.get("pdf") != sha[:12]):
                eksik.append("ASTRA PDF denetimi veya kapısı yayımlanacak sürümle uyuşmuyor")
            metin = json.loads((work / "konusma_v2.json").read_text())
            aday = json.loads((SA / "v2" / f"{a}.json").read_text())
            if KL._metin_sha(metin) != KL._metin_sha(aday):
                eksik.append("ASTRA yayın metni denetlenen sürümle uyuşmuyor")
    if (not o.kapisiz or KL.SURUM in {"astra", "astra-v2", "astra-v3"}) and not eksik:
        r = subprocess.run([str(MEDS / ".venv-ocr/bin/python"), str(KL.SA / "takip_kapisi.py"), a], capture_output=True, text=True, cwd=MEDS)
        son = (r.stdout.strip().splitlines() or ["(çıktı yok)"])[-1]
        print("takip kapısı:", son)
        if r.returncode != 0 or "0 HATA" not in son:
            eksik.append("yerel takip kapısı 0 HATA değil")
    git = [f"data/sesli_anlatim/{x}" for x in L if x.split("/")[0] in ("v2", "metin", "hizalama", "capa")]
    kirli = subprocess.run(["git", "status", "--short", "--", *git], capture_output=True, text=True, cwd=MEDS).stdout.strip() if git else ""
    if kirli:   # engel değil: dosyalar zaten rsync ile gider; ama git'te eski kalırsa sonraki dagit canlı metni geri alabilir (H820)
        print("UYARI: commit edilmemiş metin dosyası (göndermeden sonra `git commit --only` ile işle):\n    " + kirli.replace("\n", "\n    "))
    if not any(x.startswith("alt_pdf/") for x in L):   # engel değil (ses önce çıkabilir); ama ders tamamlanmış sayılmaz (AGENTS 33)
        print("UYARI: modern (alternatif) PDF yok — ders TAMAMLANMADI; rapora 'modern PDF bekliyor' yazılır (docs/ALT_PDF.md)")
    boyut = sum((SA / x).stat().st_size for x in L)
    print(f"{a}: {len(L)} dosya, {boyut / 1e6:.1f} MB → {UZAK_ANA}:{UZAK}/")
    if eksik:
        print("EKSİK:\n  - " + "\n  - ".join(eksik))
        return 1
    if not o.uygula:
        print("\n".join("  " + x for x in L))
        print("KURU KOŞU — göndermek için: --uygula (yalnız kullanıcı komutuyla)")
        return 0
    r = subprocess.run(["rsync", "-az", "--rsync-path=sudo rsync", "--chown=ubuntu:ubuntu", "--files-from=-", f"{SA}/", f"{UZAK_ANA}:{UZAK}/"],
                       input="\n".join(L), text=True)
    if r.returncode:
        print("HATA: rsync başarısız — kayıt yapılmadı"); return 1
    r = subprocess.run(["ssh", UZAK_ANA, "python3", "-c", "'" + UZAK_KAYIT.replace("'", "'\\''") + "'", UZAK, a],
                       input=json.dumps([ders, kayit], ensure_ascii=False), text=True)
    if r.returncode:
        print("HATA: Oracle kaydı yazılamadı (dosyalar gönderildi; yedekler *.yedek-klinik-*)"); return 1
    # doğrulama: uzak dosya sayısı ve toplam boyut yerelle aynı mı
    q = subprocess.run(["ssh", UZAK_ANA, "cd", UZAK, "&&", "stat", "-c", "%s", *[f"'{x}'" for x in L]], capture_output=True, text=True)
    uz = sum(int(x) for x in q.stdout.split()) if q.returncode == 0 else -1
    print(f"doğrulama: yerel {boyut} bayt · uzak {uz} bayt → {'TAMAM' if uz == boyut else 'HATA: boyut tutmuyor'}")
    print(f"son adım: canlı API takibi → .venv-ocr/bin/python scripts/uretim/sesli_anlatim/takip_kapisi.py {a} --api <canlı API kökü>")
    return 0 if uz == boyut else 1


if __name__ == "__main__":
    t = time.time()
    kod = main()
    print(f"[canli {time.time() - t:.0f} sn · çıkış {kod}]")
    sys.exit(kod)
