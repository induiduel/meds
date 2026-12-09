#!/usr/bin/env bash
# Klinik mod K6: EMA sesi GPU'da (kural 10, docs/KLINIK_MOD.md §6) + cümle/kelime zamanı + PDF işaret + takip kapısı.
# Kullanım: ses.sh <tam anahtar>-klinik [...]   (önce `klinik.py yayinla <k> --yerel` ses işini kuyruğa koymuş olmalı)
# meds-ema Oracle'ı dinler; yerel kuyruğu yerel GPU işçisi tüketir, bitince PID ile durdurulur (pkill -f kendi kabuğunu öldürür).
set -uo pipefail
cd "$(dirname "$0")/../../.."   # meds/
M=$PWD
L=$(mktemp -d)
n=$#
systemctl --user stop meds-ema
MEDS_EMA_SUNUCU=http://127.0.0.1:3000 bash scripts/uretim/patoloji_cozucu/cozucu_ses_gpu.sh "$M/scripts/uretim/sesli_anlatim/ema_isci.py" bekle > "$L/ema.log" 2>&1 &
EP=$!
until [ "$(grep -c 'bitti ✔' "$L/ema.log")" -ge "$n" ] || ! kill -0 $EP 2>/dev/null; do sleep 15; done
grep -E "yeni klip|bitti|HATA" "$L/ema.log" | tail -n $((n * 3))
pkill -P $EP; kill $EP 2>/dev/null; sleep 2; pgrep -f "ema_isci.py bekle" | xargs -r kill; systemctl --user start meds-ema
# H792: kelime zamanı GPU'da yalnız xtts venv'inin CUDA kitaplıklarıyla; yoksa sessizce CPU'ya düşer
NV=$(ls -d "$HOME"/.local/share/meds-xtts/venv/lib/python3*/site-packages/nvidia 2>/dev/null | head -1)
LDP=$(printf '%s:' "$NV"/{cublas,cudnn,cuda_runtime,cuda_nvrtc}/lib)
S=scripts/uretim/sesli_anlatim
for k in "$@"; do
  python3 $S/cumle_zaman.py --key "$k" 2>&1 | tail -1
  LD_LIBRARY_PATH="$LDP${LD_LIBRARY_PATH:-}" .venv-hizala/bin/python $S/kelime_zaman.py --key "$k" --gpu 2>&1 | tail -1
  .venv-ocr/bin/python $S/pdf_isaret.py --key "$k" --zorla 2>&1 | tail -1
  .venv-ocr/bin/python $S/takip_kapisi.py "$k" 2>&1 | tail -1
done
