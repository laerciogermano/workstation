#!/usr/bin/env bash
# Túnel CDP + progresso: local 19222→9222, 8787→8787
# Uso: SSHPASS='…' bash deploy/tunnel-cdp.sh
set -euo pipefail
: "${SSHPASS:?defina SSHPASS}"
HOST="${HOST:-77.216.233.161}"
export SSHPASS
echo "CDP     http://127.0.0.1:19222  (chrome://inspect → 127.0.0.1:19222)"
echo "Progresso http://127.0.0.1:8787/"
echo "Ctrl+C encerra o túnel (scrape continua no Contabo)."
exec sshpass -e ssh -o StrictHostKeyChecking=no -N \
  -L 127.0.0.1:19222:127.0.0.1:9222 \
  -L 127.0.0.1:8787:127.0.0.1:8787 \
  "root@$HOST"
