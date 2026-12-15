#!/usr/bin/env bash
# Klinik mod K6: EMA sesi GPU'da (kural 10, docs/KLINIK_MOD.md §6) + cümle/kelime zamanı + PDF işaret + takip kapısı + modern PDF takibi.
# Kullanım: ses.sh <tam anahtar>-klinik [...]   (önce `klinik.py yayinla <k> --yerel` ses işini kuyruğa koymuş olmalı)
# meds-ema Oracle'ı dinler; yerel kuyruğu yerel GPU işçisi tüketir, bitince PID ile durdurulur (pkill -f kendi kabuğunu öldürür).
set -uo pipefail
cd "$(dirname "$0")/../../.."   # meds/
M=$PWD
L=$(mktemp -d)
n=$#
(( n > 0 )) || exit 2
for k in "$@"; do
  case "$k" in
    *-astra-v3) beklenen=astra-v3 ;;
    *-astra-v2) beklenen=astra-v2 ;;
    *-astra) beklenen=astra ;;
    *) beklenen='' ;;
  esac
  if [[ -n "$beklenen" && ${MEDS_KLINIK_SURUM:-} != "$beklenen" ]] ||
     [[ -z "$beklenen" && ${MEDS_KLINIK_SURUM:-} == astra* ]]; then
    echo "Ders anahtarı ve MEDS_KLINIK_SURUM uyumsuz: $k"; exit 2
  fi
done
# H871: dagit.sh ses kayıtlarını Oracle sırasına göre birleştirir.
# Yerel varsayılan, zamanlama ile takip doğrulanana kadar değişmemeli.
exec 9>"${XDG_RUNTIME_DIR:-/tmp}/medsor-deploy.lock" || exit 75
flock -n 9 || { echo "Dağıtım sürüyor. K6 ses işçisi başlamadı, dağıtım bitince yineleyin."; exit 75; }
echo "EMA günlüğü: $L/ema.log"
exec 8>"${XDG_RUNTIME_DIR:-/tmp}/meds-klinik-ema.lock"
flock -n 8 || exit 75
yeniden=0
systemctl --user is-active --quiet meds-ema && yeniden=1
temizle() {
  if [[ -n ${EP:-} ]] && kill -0 "$EP" 2>/dev/null; then
    pkill -TERM -P "$EP" 2>/dev/null || :
    kill "$EP" 2>/dev/null || :
    wait "$EP" 2>/dev/null || :
  fi
  if (( yeniden )); then systemctl --user start meds-ema; fi
}
trap temizle EXIT
trap 'exit 130' INT TERM
systemctl --user stop meds-ema || exit 75
MEDS_EMA_SUNUCU=http://127.0.0.1:3000 bash scripts/uretim/patoloji_cozucu/cozucu_ses_gpu.sh "$M/scripts/uretim/sesli_anlatim/ema_isci.py" bekle > "$L/ema.log" 2>&1 &
EP=$!
biten_say() {
  local adet=0 anahtar
  for anahtar in "$@"; do
    if grep -Fq "$anahtar bitti ✔" "$L/ema.log"; then ((adet+=1)); fi
  done
  echo "$adet"
}
until [ "$(biten_say "$@")" -ge "$n" ] || ! kill -0 "$EP" 2>/dev/null; do sleep 10; done
grep -E "yeni klip|bitti|HATA" "$L/ema.log" | tail -n $((n * 3))
BITEN=$(biten_say "$@")
temizle
trap - EXIT INT TERM
# H831: ses işi bitmeden işçi öldüyse zaman zinciri ESKİ sesle koşup "0 HATA" verirdi → burada dur
if [ "$BITEN" -lt "$n" ]; then
  echo "HATA: EMA işçisi $n dersten $BITEN tanesini bitirdi; zaman/takip zinciri koşulmadı. Günlük: $L/ema.log"; tail -n 5 "$L/ema.log"; exit 1
fi
# Son bölüm için yalnız doğrulanmış kök ve şıklar, yanıt sesinden ayrı.
for k in "$@"; do
  if [[ "$k" == *-klinik ]]; then
    bash scripts/uretim/patoloji_cozucu/cozucu_ses_gpu.sh "$M/scripts/hat/klinik_mod/soru_sesi.py" "$k" || exit $?
  fi
done
# H792: kelime zamanı GPU'da yalnız xtts venv'inin CUDA kitaplıklarıyla; yoksa sessizce CPU'ya düşer
NV=$(ls -d "$HOME"/.local/share/meds-xtts/venv/lib/python3*/site-packages/nvidia 2>/dev/null | head -1)
LDP=$(printf '%s:' "$NV"/{cublas,cudnn,cuda_runtime,cuda_nvrtc}/lib)
S=scripts/uretim/sesli_anlatim
PDFSIZ=""
KOD=0   # H831: `| tail -1` her adımın çıkış kodunu yutuyordu; kapı HATA verse de betik 0 dönüyordu
adim() { local ad=$1; shift; "$@" 2>&1 | tail -1; local c=${PIPESTATUS[0]}; [ "$c" -eq 0 ] || { echo "HATA: $ad (çıkış $c)"; KOD=1; }; }
for k in "$@"; do
  adim "cümle zamanı $k" python3 $S/cumle_zaman.py --key "$k"
  adim "kelime zamanı $k" env LD_LIBRARY_PATH="$LDP${LD_LIBRARY_PATH:-}" .venv-hizala/bin/python $S/kelime_zaman.py --key "$k" --gpu
  adim "PDF işareti $k" .venv-ocr/bin/python $S/pdf_isaret.py --key "$k" --zorla
  adim "takip kapısı $k" .venv-ocr/bin/python $S/takip_kapisi.py "$k"
  # alternatif (modern) PDF'in metin takibi (docs/ALT_PDF.md): PDF kapısı 0 HATA ise yayına kopyalanır, değilse "TAMAMLANMADI" yazar
  python3 scripts/hat/klinik_mod/alt_pdf.py isaret "$(echo "$k" | sed -E 's/^(k[0-9]-[0-9]{2})(-ag-[a-z0-9]{2,12}$)?.*/\1\2/')" 2>&1 | tail -1
  [ "${PIPESTATUS[0]}" -eq 0 ] || PDFSIZ="$PDFSIZ $k"
done
# ses zinciri ile modern PDF ayrı raporlanır: PDF sonradan da bağlanabilir (`alt_pdf.py isaret`), ama o olmadan ders TAMAM sayılmaz (AGENTS 33)
if [ "$KOD" -ne 0 ]; then echo "ses.sh: HATA var — ders tamamlanmadı"
elif [ -n "${PDFSIZ:-}" ]; then echo "ses.sh: SES TAMAM ($n ders) — modern PDF bağlı değil, ders TAMAMLANMADI:$PDFSIZ"
else echo "ses.sh: TAMAM ($n ders, ses + iki PDF takibi)"; fi
exit $KOD
