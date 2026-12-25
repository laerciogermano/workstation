#!/usr/bin/env bash
# Publica o app (SPA + API) em https://clozzy.chat/
# Uso: SSHPASS='senha Contabo 77' bash deploy/publicar-app.sh
set -euo pipefail
: "${SSHPASS:?defina SSHPASS com a senha do Contabo 77}"
HOST="${HOST:-77.216.233.161}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
API="$ROOT/src/api"
WEB="$ROOT/src/web"
RSH='sshpass -e ssh -o StrictHostKeyChecking=no -o PreferredAuthentications=password -o PubkeyAuthentication=no'
export SSHPASS

echo "==> build web"
(
  cd "$WEB"
  STORAGE_ORIGIN=https://clozzy.chat/s3 npm run build
)

echo "==> build api"
(
  cd "$API"
  npm run build
)

echo "==> env no VPS"
$RSH "root@$HOST" 'mkdir -p /srv/clozzy /opt/clozzy/app /opt/clozzy-api /opt/clozzy-stack /usr/local/lib/nodejs'
if ! $RSH "root@$HOST" 'test -f /srv/clozzy/.env'; then
  BADGE="$($RSH "root@$HOST" 'openssl rand -base64 32')"
  JWT="$($RSH "root@$HOST" 'openssl rand -base64 32')"
  PG="$($RSH "root@$HOST" 'openssl rand -base64 24 | tr -d "/+=" | head -c 24')"
  S3USER=clozzy
  S3PASS="$($RSH "root@$HOST" 'openssl rand -base64 32')"
  $RSH "root@$HOST" "cat > /srv/clozzy/.env <<EOF
PORT=3010
DATABASE_URL=postgres://clozzy:${PG}@127.0.0.1:5433/clozzy
BADGE_SECRET=${BADGE}
JWT_SECRET=${JWT}
JWT_ACCESS_TTL=15m
JWT_DEVICE_TTL=400d
WEB_ORIGIN=https://clozzy.chat
S3_ENDPOINT=http://127.0.0.1:9002
S3_PUBLIC_ENDPOINT=https://clozzy.chat/s3
S3_BUCKET=clozzy-media
S3_REGION=us-east-1
S3_ACCESS_KEY=${S3USER}
S3_SECRET_KEY=${S3PASS}
GLOBAL_RATE_LIMIT=100
SESSIONS_RATE_LIMIT=10
BADGE_RATE_LIMIT=5
TRUST_PROXY=true
LOG_LEVEL=info
RANDOM_CALL_ENABLED=true
RANDOM_CALL_ICE_POLICY=all
NEARBY_CALL_ENABLED=true
CALL_LIKE_ENABLED=true
TURN_HOST=
TURN_SECRET=
FEATURES=profile,direct,content,commerce,rooms,calls,lives,randomlike,assistant
PAYMENT_PROVIDER=
POSTGRES_PASSWORD=${PG}
EOF
chmod 600 /srv/clozzy/.env"
fi
# .env antigo: liga as áreas da 1.6.0 se ainda não estiverem no arquivo
$RSH "root@$HOST" 'bash -s' <<'REMOTE'
set -euo pipefail
ENV=/srv/clozzy/.env
grep -q '^NEARBY_CALL_ENABLED=' "$ENV" || echo 'NEARBY_CALL_ENABLED=true' >> "$ENV"
grep -q '^CALL_LIKE_ENABLED=' "$ENV" || echo 'CALL_LIKE_ENABLED=true' >> "$ENV"
grep -q '^FEATURES=' "$ENV" || echo 'FEATURES=profile,direct,content,commerce,rooms,calls,lives,randomlike,assistant' >> "$ENV"
grep -q '^PAYMENT_PROVIDER=' "$ENV" || echo 'PAYMENT_PROVIDER=' >> "$ENV"
REMOTE

# compose precisa das chaves S3/Postgres
sshpass -e rsync -az -e "$RSH" \
  "$ROOT/deploy/docker-compose.app.yml" "root@$HOST:/opt/clozzy-stack/docker-compose.yml"

echo "==> Node 26 no VPS (se faltar)"
$RSH "root@$HOST" 'bash -s' <<'REMOTE'
set -euo pipefail
apt-get install -y -qq libatomic1 >/dev/null
if [[ ! -x /usr/local/bin/node ]] || ! /usr/local/bin/node -v | grep -q '^v26\.'; then
  curl -fsSL https://nodejs.org/dist/v26.12.1/node-v26.12.1-linux-x64.tar.xz -o /tmp/node26.tar.xz
  tar -xJf /tmp/node26.tar.xz -C /usr/local/lib/nodejs
  ln -sfn /usr/local/lib/nodejs/node-v26.12.1-linux-x64/bin/node /usr/local/bin/node
  ln -sfn /usr/local/lib/nodejs/node-v26.12.1-linux-x64/bin/npm /usr/local/bin/npm
  ln -sfn /usr/local/lib/nodejs/node-v26.12.1-linux-x64/bin/npx /usr/local/bin/npx
fi
/usr/local/bin/node -v
REMOTE

echo "==> postgres + minio"
$RSH "root@$HOST" 'bash -s' <<'REMOTE'
set -euo pipefail
cd /opt/clozzy-stack
set -a
# shellcheck disable=SC1091
source /srv/clozzy/.env
set +a
docker compose up -d --wait
REMOTE

echo "==> rsync app"
sshpass -e rsync -az --delete \
  --exclude '.DS_Store' \
  -e "$RSH" \
  "$WEB/dist/" "root@$HOST:/opt/clozzy/app/"

sshpass -e rsync -az --delete \
  --exclude 'node_modules' --exclude '.env' --exclude 'coverage' --exclude 'test' \
  -e "$RSH" \
  "$API/dist/" "root@$HOST:/opt/clozzy-api/dist/"
sshpass -e rsync -az \
  -e "$RSH" \
  "$API/package.json" "$API/package-lock.json" "root@$HOST:/opt/clozzy-api/"

echo "==> deps + migration + systemd"
sshpass -e rsync -az -e "$RSH" \
  "$ROOT/deploy/clozzy-api.service" "root@$HOST:/tmp/clozzy-api.service"
sshpass -e rsync -az -e "$RSH" \
  "$ROOT/deploy/nginx-clozzy.conf" "$ROOT/deploy/nginx-clozzy-app.conf" \
  "root@$HOST:/tmp/"

$RSH "root@$HOST" 'bash -s' <<'REMOTE'
set -euo pipefail
cd /opt/clozzy-api
# sharp nativo: instalar no Linux
ok=0
for i in 1 2 3; do
  if /usr/local/bin/npm ci --omit=dev; then ok=1; break; fi
  sleep 3
done
[[ "$ok" == 1 ]]
cp -f /srv/clozzy/.env .env
/usr/local/bin/npx typeorm -d dist/database/data-source.js migration:run
chown -R www-data:www-data /opt/clozzy/app

install -m 644 /tmp/clozzy-api.service /etc/systemd/system/clozzy-api.service
systemctl daemon-reload
systemctl enable --now clozzy-api
systemctl restart clozzy-api
ok=0
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fsS http://127.0.0.1:3010/health/live >/dev/null; then ok=1; break; fi
  sleep 1
done
systemctl is-active clozzy-api
[[ "$ok" == 1 ]]
curl -fsS http://127.0.0.1:3010/health/live

install -m 644 /tmp/nginx-clozzy.conf /etc/nginx/sites-available/clozzy-proto
install -m 644 /tmp/nginx-clozzy-app.conf /etc/nginx/sites-available/clozzy-app
ln -sfn /etc/nginx/sites-available/clozzy-proto /etc/nginx/sites-enabled/clozzy-proto
ln -sfn /etc/nginx/sites-available/clozzy-app /etc/nginx/sites-enabled/clozzy-app
# placeholder 404 do apex, anterior ao app
rm -f /etc/nginx/sites-enabled/clozzy-chat
nginx -t
systemctl reload nginx
REMOTE

echo "==> checagem"
curl -sS -o /dev/null -w "site %{http_code}\n" "https://clozzy.laerciogermano.com/" || true
curl -sS -o /dev/null -w "app %{http_code}\n" "https://clozzy.chat/" || true
curl -sS -o /dev/null -w "health %{http_code}\n" "https://clozzy.chat/health/live" || true
curl -sS -o /dev/null -w "features %{http_code}\n" "https://clozzy.chat/v1/features" || true
curl -sS -o /dev/null -w "sessions %{http_code}\n" \
  -X POST "https://clozzy.chat/v1/sessions" -H 'content-type: application/json' \
  -d '{"deviceToken":"deploy-smoke-'$(date +%s)'","reactivate":false}' || true
