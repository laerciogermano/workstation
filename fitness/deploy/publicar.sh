#!/usr/bin/env bash
# Publica prototipos/v1/ em https://fitness.laerciogermano.com
# Uso: SSHPASS='senha Contabo 77' bash deploy/publicar.sh
# DNS: A fitness em laerciogermano.com → este host (senão o certbot não emite).
set -euo pipefail
: "${SSHPASS:?defina SSHPASS com a senha do Contabo 77}"
HOST="${HOST:-77.216.233.161}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/prototipos/v1"
export SSHPASS

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" 'mkdir -p /opt/fitness /var/www/html'

TMP_CONF="$(mktemp)"
if sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" \
  'test -s /etc/letsencrypt/live/fitness.laerciogermano.com/fullchain.pem'; then
  cp "$ROOT/deploy/nginx-fitness.conf" "$TMP_CONF"
else
  cat >"$TMP_CONF" <<'HTTPONLY'
server {
    listen 80;
    listen [::]:80;
    server_name fitness.laerciogermano.com;
    root /opt/fitness;
    index index.html;
    location ^~ /.well-known/acme-challenge/ { root /var/www/html; }
    location / { try_files $uri $uri/ /index.html; }
}
HTTPONLY
fi

sshpass -e rsync -az --delete \
  --exclude '.DS_Store' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$SRC/" "root@$HOST:/opt/fitness/"

sshpass -e rsync -az \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$TMP_CONF" "root@$HOST:/tmp/nginx-fitness.conf"
rm -f "$TMP_CONF"

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" HOST_IP="$HOST" bash -s <<'REMOTE'
set -euo pipefail
chown -R www-data:www-data /opt/fitness
install -m 644 /tmp/nginx-fitness.conf /etc/nginx/sites-available/fitness
ln -sfn /etc/nginx/sites-available/fitness /etc/nginx/sites-enabled/fitness
nginx -t
systemctl reload nginx

if [[ ! -s /etc/letsencrypt/live/fitness.laerciogermano.com/fullchain.pem ]] \
  && dig +short fitness.laerciogermano.com A @8.8.8.8 | grep -q "$HOST_IP"; then
  certbot --nginx --cert-name fitness.laerciogermano.com \
    -d fitness.laerciogermano.com \
    --non-interactive --agree-tos -m laerciogermanoo@gmail.com --redirect || true
fi
REMOTE

if sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" \
  'test -s /etc/letsencrypt/live/fitness.laerciogermano.com/fullchain.pem'; then
  sshpass -e rsync -az \
    -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
    "$ROOT/deploy/nginx-fitness.conf" "root@$HOST:/tmp/nginx-fitness.conf"
  sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" bash -s <<'REMOTE'
set -euo pipefail
install -m 644 /tmp/nginx-fitness.conf /etc/nginx/sites-available/fitness
nginx -t && systemctl reload nginx
REMOTE
fi

curl -sS --max-time 20 --resolve "fitness.laerciogermano.com:443:$HOST" \
  -o /dev/null -w "https %{http_code}\n" https://fitness.laerciogermano.com/ \
  || curl -sS --max-time 15 --resolve "fitness.laerciogermano.com:80:$HOST" \
  -o /dev/null -w "http %{http_code}\n" http://fitness.laerciogermano.com/ || true
