#!/usr/bin/env bash
# Sobe Xvfb + Chrome CDP + scrape + serve progresso no Contabo.
# Uso: SSHPASS='…' bash deploy/start-remote.sh
# Env opcional: CONCURRENCY=5 MAX_RESULTS=50
set -euo pipefail
: "${SSHPASS:?defina SSHPASS}"
HOST="${HOST:-77.216.233.161}"
CONCURRENCY="${CONCURRENCY:-5}"
MAX_RESULTS="${MAX_RESULTS:-50}"
export SSHPASS

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" \
  "CONCURRENCY='$CONCURRENCY' MAX_RESULTS='$MAX_RESULTS' bash -s" <<'REMOTE'
set -euo pipefail
cd /opt/dolist
mkdir -p resultados scrape
npm install --omit=dev --no-audit --no-fund || echo 'aviso: npm install falhou; envio de e-mail indisponível'

pkill -f 'scrape/papelarias.mjs' 2>/dev/null || true
pkill -f 'serve-progresso.mjs' 2>/dev/null || true
pkill -f 'Xvfb :99' 2>/dev/null || true
pkill -f 'remote-debugging-port=9222' 2>/dev/null || true
sleep 1

if ! pgrep -f 'Xvfb :99' >/dev/null; then
  Xvfb :99 -screen 0 1440x900x24 -ac +extension GLX +render -noreset >/var/log/dolist-xvfb.log 2>&1 &
  sleep 1
fi

nohup env PORT=8787 BIND=0.0.0.0 node scrape/serve-progresso.mjs >/var/log/dolist-progresso.log 2>&1 &
echo $! >/var/run/dolist-progresso.pid

# limpa log novo (progresso já feito fica em resultados/)
: > scrape/run.log
nohup env DISPLAY=:99 DOLIST_HOST=contabo-77 \
  node scrape/papelarias.mjs \
    --concurrency "${CONCURRENCY:-5}" \
    --max-results "${MAX_RESULTS:-50}" \
    --port 9222 \
    --chrome /usr/bin/google-chrome-stable \
  >>scrape/run.log 2>&1 &
echo $! >/var/run/dolist-scrape.pid
sleep 3
echo "pids: scrape=$(cat /var/run/dolist-scrape.pid) progresso=$(cat /var/run/dolist-progresso.pid)"
ss -ltnp | grep -E '9222|8787' || true
tail -n 8 scrape/run.log || true
REMOTE
