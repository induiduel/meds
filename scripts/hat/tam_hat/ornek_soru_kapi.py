#!/usr/bin/env python3
"""Örnek soru tek kapısı (genel + hoca üslubu soruları TEK kategori, 2026-11-17) — 4 kapıyı (soru_uslup + sik_aciklama + profil_kapisi + kaynak_kapisi) TEK çağrıda toplar.

Neden (kullanıcı kararı 2026-11-16, iterasyon azaltma): ajan bu 4 kapıyı ayrı Bash turlarında koşup her turda büyüyen
bağlamı yeniden işliyor; biri geçince öteki patlıyor → çok tur. Bu kapı hepsini bir kez koşup TÜM sorunları birlikte basar.
sik_aciklama.py'nin CLI'si yok (yalnız `denetle(metin, yer)`), bu yüzden her şık açıklaması tek tek buradan denetlenir.

  python3 scripts/hat/tam_hat/ornek_soru_kapi.py <ornek_sorular.json> --uslup <soru_uslubu.json> --ders "<ders>" --sayfalar <sayfalar.json>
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
import subprocess
import sys
from pathlib import Path

KOK = _kok.MEDS
PY = sys.executable


def _gate(ad: str, cmd: list[str]) -> list[str]:
    r = subprocess.run(cmd, cwd=KOK, capture_output=True, text=True)
    out = (r.stdout + "\n" + r.stderr)
    # Alt kapı çökerse (traceback/exception) çıkış 0 olsa bile HATA say — yoksa "0 HATA" yanılgısı doğar (kullanıcı gözlemi 2026-11-16).
    if "Traceback (most recent call last)" in out or r.returncode < 0:
        son = (out.strip().splitlines() or ["(çıktı yok)"])[-1]
        return [f"[{ad}] alt kapı çöktü (çıkış {r.returncode}): {son[:200]}"]
    if r.returncode == 0:
        return []
    satir = [f"[{ad}] {l.strip()}" for l in out.splitlines() if "HATA" in l or "hata" in l.lower()]
    return satir[:40] or [f"[{ad}] çıkış {r.returncode}: {out.strip()[:200]}"]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("dosya", type=Path)
    ap.add_argument("--uslup", type=Path, default=None, help="isteğe bağlı: soru_uslubu.json (yoksa yalnız soru düzeyi + hazır hoca profili)")
    ap.add_argument("--ders", required=True)
    ap.add_argument("--sayfalar", type=Path, required=True)
    ap.add_argument("--cozucu", default=None, metavar="BRANS:KOD", help="çözücünün metin kurallarını da uygula (k3farmakoloji:3f01): "
                    "açıklamalar çözücüye betikle taşınır (cozucu_turet.py, H810), bu yüzden burada bir kez doğru yazılmalıdır")
    ap.add_argument("--eski-standart", action="store_true", help="2026-12-12 öncesi üretilmiş dersi eski eşikle (20–55 kelime, 2–3 cümle) "
                    "denetle; yeni ders bu bayrakla geçirilemez (öğretici standart v2, SIK_ACIKLAMA_STANDARDI.md)")
    ap.add_argument("--pilot", action="store_true", help="pilot parti (H812): yalnız sorusu yazılmış kazanımlar denetlenir; dağılım (--uslup), "
                    "dizin ve doldurulmamış iskelet denetimi atlanır. İlk ~5 soru yazılınca koşulur, hatalar kalan yazımın brifine girer")
    a = ap.parse_args()
    if a.pilot:
        d0 = json.loads(a.dosya.read_text(encoding="utf-8"))
        d0["kazanimlar"] = [k for k in d0.get("kazanimlar", []) if k.get("sorular")]
        d0.pop("_iskelet", None)
        for n, q in enumerate((q for k in d0["kazanimlar"] for q in k["sorular"]), 1):
            q.setdefault("id", f"pilot-q{n:02d}")
        gecici = KOK.parent / "meds_temp" / "onarim" / f"pilot_{a.dosya.name}"
        gecici.parent.mkdir(parents=True, exist_ok=True)
        gecici.write_text(json.dumps(d0, ensure_ascii=False, indent=1), encoding="utf-8")
        a.dosya, a.uslup = gecici, None
    sys.path.insert(0, str(KOK / "scripts"))
    from sik_aciklama import denetle as sik_denetle, ogretici_denetle

    print(f"== Örnek soru kapısı · {a.dosya.name} ==")
    hata: list[str] = []
    hata += _gate("soru_uslup", [PY, "scripts/hat/tam_hat/soru_uslup.py", str(a.dosya)] + (["--uslup", str(a.uslup)] if a.uslup and a.uslup.exists() else []))
    hata += _gate("profil", [PY, "scripts/uretim/hoca_profili/profil_kapisi.py", str(a.dosya), "--ders", a.ders])
    hata += _gate("kaynak", [PY, "scripts/hat/tam_hat/kaynak_kapisi.py", str(a.dosya), str(a.sayfalar)])
    if "ornek_sorular" in a.dosya.resolve().parts:  # H623: kısa adlı / dizinsiz dosya sitede görünmez
        hata += _gate("dizin", [PY, "scripts/kapilar/ornek_soru_dizin.py", "--dosya", str(a.dosya)])

    # sik_aciklama: her kazanım → her soru → her şık açıklaması (CLI yok, fonksiyonla)
    d = json.loads(a.dosya.read_text(encoding="utf-8"))
    sik_n = 0
    for kz in d.get("kazanimlar", []):
        for q in kz.get("sorular", []):
            qid = q.get("id") or f"kz{kz.get('no')}"
            for h, t in (q.get("sik_aciklamalari") or {}).items():
                sik_n += 1
                bul = sik_denetle(t or "", f"{qid}.{h}") if a.eski_standart else ogretici_denetle(t or "", f"{qid}.{h}")
                for issue in (bul or []):
                    hata.append(f"[sik_aciklama] {issue}")
            if not a.eski_standart and q.get("aciklama") is not None:  # çözüm (çözücüde "Çözümü dinle") — v2
                for issue in ogretici_denetle(q.get("aciklama") or "", f"{qid}.cozum", tur="cozum"):
                    hata.append(f"[cozum] {issue}")
    # H810: çözücü kaydı bu dosyadan betikle türetilir; çözücü kapısının metin/okunuş kuralları (ipucu ve kontrol hariç — onları
    # çözücü yazarı doldurur) burada denetlenir ki aynı açıklama çözücü aşamasında yeniden yazılmasın.
    if a.cozucu:
        brans, kod = a.cozucu.split(":")
        gecici = KOK.parent / "meds_temp" / "spot_cozucu" / brans / "_on_kapi" / f"{kod}.json"
        r = subprocess.run([PY, "scripts/uretim/spot_cozucu/cozucu_turet.py", brans, kod, d.get("id") or "taslak", "--zorla", "--cikti", str(gecici), "--ornek", str(a.dosya.resolve())],
                           cwd=KOK, capture_output=True, text=True)
        if r.returncode:
            hata.append(f"[cozucu] türetilemedi: {(r.stdout + r.stderr).strip()[-200:]}")
        else:
            r = subprocess.run([PY, "scripts/uretim/spot_cozucu/cozucu_ders_dogrula.py", str(gecici)], cwd=KOK, capture_output=True, text=True)
            if "Traceback (most recent call last)" in r.stdout + r.stderr:
                hata.append(f"[cozucu] alt kapı çöktü: {(r.stdout + r.stderr).strip().splitlines()[-1][:200]}")
            hata += [f"[cozucu] {l.strip()}" for l in r.stdout.splitlines()
                     if l.startswith("HATA") and ".ipucu" not in l and "kontrol" not in l]
    # Boş/yarım iskelet (C7, iskelet.py) geçmesin: alt kapılar 0 soruda sessiz geçiyordu (ölçüm 2026-11-16, k2-28 iskeleti 0 HATA).
    import iskelet as ISK
    if not any(kz.get("sorular") for kz in d.get("kazanimlar", [])):
        hata.append("[iskelet] hiç soru yok (boş iskelet)")
    if not a.pilot:
        hata += [f"[iskelet] {x}" for x in ISK.denetle(d)]

    for x in hata[:200]:
        print(x)
    if a.pilot:
        print(f"PİLOT: {sum(len(k['sorular']) for k in d.get('kazanimlar', []))} soru denetlendi — hataları kalan yazımın brifine ekle; tam kapı --pilot'suz koşulur")
    print(f"ÖRNEK SORU KAPISI: {len(hata)} HATA  (şık açıklaması denetlenen: {sik_n})")
    return 1 if hata else 0


if __name__ == "__main__":
    sys.exit(main())
