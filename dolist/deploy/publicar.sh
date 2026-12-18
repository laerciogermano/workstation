#!/usr/bin/env bash
# Sobe código + resultados parciais para Contabo /opt/dolist
# Uso: SSHPASS='…' bash deploy/publicar.sh
set -euo pipefail
: "${SSHPASS:?defina SSHPASS}"
HOST="${HOST:-77.216.233.161}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export SSHPASS

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" 'mkdir -p /opt/dolist'

# Código sobe sempre; resultados/ e run.log NÃO sobrescrevem o remoto (fonte da verdade = Contabo).
sshpass -e rsync -az \
  --exclude '.DS_Store' \
  --exclude 'resultados/' \
  --exclude 'scrape/run.log' \
  --exclude 'node_modules/' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$ROOT/" "root@$HOST:/opt/dolist/"
# primeira vez: sobe resultados locais só se remoto ainda não tiver cidades_concluidas
sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" \
  'test -s /opt/dolist/resultados/cidades_concluidas.txt' || \
sshpass -e rsync -az \
  --exclude 'chrome-profile/' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$ROOT/resultados/" "root@$HOST:/opt/dolist/resultados/"

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" 'chmod +x /opt/dolist/deploy/*.sh /opt/dolist/scrape/*.mjs 2>/dev/null || true'
echo "publicado em root@$HOST:/opt/dolist"
