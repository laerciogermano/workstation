#!/usr/bin/env bash
# Publica home + wireframes + prototipo-hifi + apresentacao + prototipo-v2 + marca
# Uso: SSHPASS='senha Contabo 185' bash deploy/publicar.sh
set -euo pipefail
: "${SSHPASS:?defina SSHPASS com a senha do Contabo 185}"
HOST="${HOST:-185.250.37.82}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SITE="$ROOT/docs/site"
PROTO="$ROOT/docs/prototipo-v2"
PROTO_HIFI="$ROOT/docs/prototipo-hifi"
WIRE="$ROOT/docs/wireframes"
APRES="$ROOT/docs/apresentacao"
MARCA="$ROOT/marca/identidade-verde-letras-redondas"
export SSHPASS

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" \
  'mkdir -p /opt/clozzy/prototipo /opt/clozzy/prototipo-hifi /opt/clozzy/wireframes /opt/clozzy/apresentacao /opt/clozzy/marca'

# Home (sem --delete na raiz: não apaga subpastas)
sshpass -e rsync -az \
  --exclude '.DS_Store' --exclude 'README.md' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$SITE/" "root@$HOST:/opt/clozzy/"

# Protótipo v2 em /prototipo/
sshpass -e rsync -az --delete \
  --exclude '.DS_Store' --exclude 'README.md' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$PROTO/" "root@$HOST:/opt/clozzy/prototipo/"

# Protótipo hi-fi em /prototipo-hifi/
sshpass -e rsync -az --delete \
  --exclude '.DS_Store' --exclude 'README.md' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$PROTO_HIFI/" "root@$HOST:/opt/clozzy/prototipo-hifi/"

# Wireframes em /wireframes/
sshpass -e rsync -az --delete \
  --exclude '.DS_Store' --exclude 'README.md' --exclude 'secoes' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$WIRE/" "root@$HOST:/opt/clozzy/wireframes/"

# Apresentação em /apresentacao/
sshpass -e rsync -az --delete \
  --exclude '.DS_Store' --exclude 'README.md' --exclude '_visao.html' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$APRES/" "root@$HOST:/opt/clozzy/apresentacao/"

# Manual da marca em /marca/
sshpass -e rsync -az --delete \
  --exclude '.DS_Store' --exclude 'README.md' --exclude '_build.py' --exclude 'svg' --exclude '__pycache__' \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$MARCA/" "root@$HOST:/opt/clozzy/marca/"

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" bash -s <<'REMOTE'
set -euo pipefail
if [[ -f /opt/clozzy/marca/identidade-verde-letras-redondas.html ]]; then
  cp -f /opt/clozzy/marca/identidade-verde-letras-redondas.html /opt/clozzy/marca/index.html
fi
chown -R www-data:www-data /opt/clozzy
REMOTE

sshpass -e rsync -az \
  -e 'sshpass -e ssh -o StrictHostKeyChecking=no' \
  "$ROOT/deploy/nginx-clozzy.conf" "root@$HOST:/tmp/nginx-clozzy.conf"

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" bash -s <<'REMOTE'
set -euo pipefail
install -m 644 /tmp/nginx-clozzy.conf /etc/nginx/sites-available/clozzy-proto
ln -sfn /etc/nginx/sites-available/clozzy-proto /etc/nginx/sites-enabled/clozzy-proto
nginx -t
systemctl reload nginx

# SAN: sub + apex + www (quando o DNS já aponta para este VPS)
DOMAINS=(-d clozzy.laerciogermano.com)
if dig +short clozzy.chat A | grep -q 185.250.37.82; then
  DOMAINS+=(-d clozzy.chat -d www.clozzy.chat)
fi
certbot --nginx "${DOMAINS[@]}" --expand --non-interactive --agree-tos -m laerciogermanoo@gmail.com --redirect || true
REMOTE

curl -sS -o /dev/null -w "home %{http_code}\n" "https://clozzy.laerciogermano.com/" || true
curl -sS -o /dev/null -w "proto %{http_code}\n" "https://clozzy.laerciogermano.com/prototipo/" || true
curl -sS -o /dev/null -w "hifi %{http_code}\n" "https://clozzy.laerciogermano.com/prototipo-hifi/" || true
curl -sS -o /dev/null -w "wire %{http_code}\n" "https://clozzy.laerciogermano.com/wireframes/completo.html" || true
curl -sS -o /dev/null -w "apres %{http_code}\n" "https://clozzy.laerciogermano.com/apresentacao/" || true
curl -sS -o /dev/null -w "marca %{http_code}\n" "https://clozzy.laerciogermano.com/marca/" || true
curl -sS -o /dev/null -w "chat %{http_code}\n" "https://clozzy.chat/" || true
curl -sS --resolve clozzy.chat:443:185.250.37.82 -o /dev/null -w "chat-ip %{http_code}\n" "https://clozzy.chat/" || true
