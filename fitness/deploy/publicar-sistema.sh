#!/usr/bin/env bash
# Publica o app (front + API + Postgres) em https://fitness.laerciogermano.com/sistema/
# Uso: SSHPASS='senha Contabo 77' bash deploy/publicar-sistema.sh
# Antes: só o protótipo estático. Rollback: ver deploy/README.md
set -euo pipefail
: "${SSHPASS:?defina SSHPASS com a senha do Contabo 77}"
HOST="${HOST:-77.216.233.161}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export SSHPASS
SSH=(sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST")

"${SSH[@]}" 'mkdir -p /opt/fitness-src /opt/fitness-app/api /opt/fitness-app/sistema /srv/fitness'

sshpass -e rsync -az --delete \
  --exclude node_modules --exclude dist --exclude .env --exclude coverage --exclude '.DS_Store' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$ROOT/app/" "root@$HOST:/opt/fitness-src/"

sshpass -e rsync -az \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$ROOT/deploy/fitness-api.service" "root@$HOST:/tmp/fitness-api.service"

"${SSH[@]}" bash -s <<'REMOTE'
set -euo pipefail
if [[ ! -s /srv/fitness/.env ]]; then
  PASS="$(openssl rand -hex 16)"
  sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'fitness') THEN
    CREATE ROLE fitness LOGIN PASSWORD '${PASS}';
  ELSE
    ALTER ROLE fitness LOGIN PASSWORD '${PASS}';
  END IF;
END
\$\$;
SELECT 'CREATE DATABASE fitness OWNER fitness'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'fitness')\gexec
GRANT ALL PRIVILEGES ON DATABASE fitness TO fitness;
SQL
  cat >/srv/fitness/.env <<EOF
NODE_ENV=production
PORT=3334
HOST=127.0.0.1
DATABASE_URL=postgres://fitness:${PASS}@127.0.0.1:5432/fitness
LOG_LEVEL=info
CORS_ORIGINS=https://fitness.laerciogermano.com
EOF
  chmod 600 /srv/fitness/.env
fi

cd /opt/fitness-src
pnpm install --frozen-lockfile
pnpm --filter @fitness/api build
VITE_BASE=/sistema/ pnpm --filter @fitness/web build

rm -rf /opt/fitness-app/sistema
mkdir -p /opt/fitness-app/sistema
cp -a apps/web/dist/. /opt/fitness-app/sistema/

set -a
# shellcheck disable=SC1091
source /srv/fitness/.env
set +a
# dist fica no monorepo: o Node resolve `pg` em apps/api/node_modules
node /opt/fitness-src/apps/api/dist/migrate.js
node /opt/fitness-src/apps/api/dist/seed.js

install -m 644 /tmp/fitness-api.service /etc/systemd/system/fitness-api.service
systemctl daemon-reload
systemctl enable --now fitness-api
systemctl restart fitness-api
for i in 1 2 3 4 5 6 7 8 9 10; do
  curl -sS --max-time 3 http://127.0.0.1:3334/health/ready && break
  sleep 1
done
curl -sS --max-time 10 http://127.0.0.1:3334/health/ready
echo
REMOTE

# nginx (inclui /sistema, /v1, /health) + protótipo atualizado
bash "$ROOT/deploy/publicar.sh"

curl -sS --max-time 20 --resolve "fitness.laerciogermano.com:443:$HOST" \
  -o /dev/null -w "sistema %{http_code}\n" https://fitness.laerciogermano.com/sistema/
curl -sS --max-time 15 --resolve "fitness.laerciogermano.com:443:$HOST" \
  https://fitness.laerciogermano.com/health/ready
echo
