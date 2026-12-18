#!/usr/bin/env bash
set -euo pipefail
: "${SSHPASS:?defina SSHPASS}"
HOST="${HOST:-77.216.233.161}"
export SSHPASS
sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" bash -s <<'REMOTE'
pkill -f 'scrape/papelarias.mjs' 2>/dev/null || true
pkill -f 'serve-progresso.mjs' 2>/dev/null || true
pkill -f 'remote-debugging-port=9222' 2>/dev/null || true
pkill -f 'Xvfb :99' 2>/dev/null || true
rm -f /var/run/dolist-scrape.pid /var/run/dolist-progresso.pid
echo parado
REMOTE
