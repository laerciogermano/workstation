#!/usr/bin/env bash
# Publica prototipo/ em https://plans.laerciogermano.com
# Uso: SSHPASS='senha Contabo 77' bash deploy/publicar.sh
# DNS: A plans em laerciogermano.com → este host (senão o certbot não emite).
set -euo pipefail
: "${SSHPASS:?defina SSHPASS com a senha do Contabo 77}"
HOST="${HOST:-77.216.233.161}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/prototipo"
export SSHPASS

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" 'mkdir -p /opt/plans /var/www/html'

TMP_CONF="$(mktemp)"
if sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" \
  'test -s /etc/letsencrypt/live/plans.laerciogermano.com/fullchain.pem'; then
  cp "$ROOT/deploy/nginx-plans.conf" "$TMP_CONF"
else
  cat >"$TMP_CONF" <<'HTTPONLY'
server {
    listen 80;
    listen [::]:80;
    server_name plans.laerciogermano.com plans.lesgerman.com;
    root /opt/plans;
    index index.html;
    location ^~ /.well-known/acme-challenge/ { root /var/www/html; }
    location / { try_files $uri $uri/ /index.html; }
}
HTTPONLY
fi

sshpass -e rsync -az --delete \
  --exclude '.DS_Store' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$SRC/" "root@$HOST:/opt/plans/"

sshpass -e rsync -az \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$TMP_CONF" "root@$HOST:/tmp/nginx-plans.conf"
rm -f "$TMP_CONF"

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" HOST_IP="$HOST" bash -s <<'REMOTE'
set -euo pipefail
chown -R www-data:www-data /opt/plans
install -m 644 /tmp/nginx-plans.conf /etc/nginx/sites-available/plans
ln -sfn /etc/nginx/sites-available/plans /etc/nginx/sites-enabled/plans
nginx -t
systemctl reload nginx

# dig @8.8.8.8 na VPS pode ficar com A antigo em cache; aceita também o resolver local.
dns_ok=0
dig +short plans.laerciogermano.com A @8.8.8.8 | grep -q "$HOST_IP" && dns_ok=1
dig +short plans.laerciogermano.com A | grep -q "$HOST_IP" && dns_ok=1
if [[ ! -s /etc/letsencrypt/live/plans.laerciogermano.com/fullchain.pem ]] && [[ "$dns_ok" -eq 1 ]]; then
  certbot --nginx --cert-name plans.laerciogermano.com \
    -d plans.laerciogermano.com \
    --non-interactive --agree-tos -m laerciogermanoo@gmail.com --redirect || true
fi
REMOTE

if sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" \
  'test -s /etc/letsencrypt/live/plans.laerciogermano.com/fullchain.pem'; then
  sshpass -e rsync -az \
    -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
    "$ROOT/deploy/nginx-plans.conf" "root@$HOST:/tmp/nginx-plans.conf"
  sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" bash -s <<'REMOTE'
set -euo pipefail
install -m 644 /tmp/nginx-plans.conf /etc/nginx/sites-available/plans
nginx -t && systemctl reload nginx
REMOTE
fi

curl -sS --max-time 20 --resolve "plans.laerciogermano.com:443:$HOST" \
  -o /dev/null -w "https %{http_code}\n" https://plans.laerciogermano.com/ \
  || curl -sS --max-time 15 --resolve "plans.laerciogermano.com:80:$HOST" \
  -o /dev/null -w "http %{http_code}\n" http://plans.laerciogermano.com/ || true
