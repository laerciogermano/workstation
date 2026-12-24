#!/usr/bin/env bash
# Atualiza o backend na Contabo (src/ + OpenAPI + processos.html + sync.html + scripts). Não toca em .env nem nginx.
# Faz backup antes e restaura sozinho se o /health não responder depois do restart.
# Uso: ./deploy/atualizar-backend.sh   (pede a senha root; ou defina SSHPASS)
set -euo pipefail
HOST="${HOST:-77.216.233.161}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -z "${SSHPASS:-}" ]]; then
  read -rs -p "Senha root de $HOST: " SSHPASS; echo
fi
export SSHPASS
SSH=(sshpass -e ssh -o StrictHostKeyChecking=accept-new "root@$HOST")

TS="$(date +%Y%m%d-%H%M%S)"
BACKUP="/var/backups/connect-max-api/$TS.tgz"
echo "==> backup em $BACKUP"
"${SSH[@]}" "mkdir -p /var/backups/connect-max-api && tar -czf $BACKUP -C /opt/connect-max-api src scripts openapi.yaml openapi.json processos.html sync.html 2>/dev/null || tar -czf $BACKUP -C /opt/connect-max-api src openapi.yaml openapi.json"

echo "==> enviando src/, scripts/, OpenAPI, processos.html e sync.html"
STAGE="/tmp/connect-max-api-$TS"
"${SSH[@]}" "mkdir $STAGE"
tar -czf - --exclude .DS_Store -C "$ROOT" src scripts openapi.yaml openapi.json processos.html sync.html | "${SSH[@]}" "tar -xzf - -C $STAGE"

echo "==> validando, aplicando e reiniciando"
"${SSH[@]}" bash -s <<REMOTE
set -euo pipefail
for f in $STAGE/src/*.js; do node --check "\$f"; done
cp -R $STAGE/src/. /opt/connect-max-api/src/
cp -R $STAGE/scripts/. /opt/connect-max-api/scripts/
cp $STAGE/openapi.yaml $STAGE/openapi.json /opt/connect-max-api/
test -f $STAGE/processos.html && cp $STAGE/processos.html /opt/connect-max-api/
test -f $STAGE/sync.html && cp $STAGE/sync.html /opt/connect-max-api/
rm -rf $STAGE
systemctl restart connect-max-api
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fsS http://127.0.0.1:4182/health >/dev/null 2>&1; then echo "health ok"; exit 0; fi
  sleep 1
done
echo "health falhou: restaurando $BACKUP"
tar -xzf $BACKUP -C /opt/connect-max-api
systemctl restart connect-max-api
exit 1
REMOTE
echo "==> ok → https://connect-max-api.laerciogermano.com"
echo "    rollback: ssh root@$HOST 'tar -xzf $BACKUP -C /opt/connect-max-api && systemctl restart connect-max-api'"
