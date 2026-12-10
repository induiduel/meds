#!/usr/bin/env bash
# Yalın içerik oturumu (H814): tam hat / klinik mod yönetici oturumunu bağlayıcısız, skill listesiz, dar araç setiyle açar.
# Ölçüm 2026-12-10 (açılış bağlamı): masaüstü uygulaması ~99k · düz CLI ~70k · bu betik ~36k token. Yönetici oturumun
# maliyeti bağlam × tur olduğu için (8–9 Aralık: 797 tur, ortalama 222k) açılış yükü her turda yeniden ödenir.
# Kullanıcı ayarları (geçit, izinler, kancalar) AYNEN geçerlidir; yalnız MCP sunucuları, skill listesi ve kullanılmayan
# araçlar yüklenmez. Oturumu KULLANICI başlatır (kural 20); her ders için YENİ oturum açılır (bağlam birikmesin).
#   bash meds/scripts/hat/tam_hat/yalin_oturum.sh            # etkileşimli
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")/../../../.."
exec claude --strict-mcp-config --mcp-config '{"mcpServers":{}}' --disable-slash-commands \
  --tools "Bash,Read,Write,Edit,Agent,Grep,Glob" "$@"
