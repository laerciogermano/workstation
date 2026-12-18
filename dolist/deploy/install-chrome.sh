#!/usr/bin/env bash
# Instala Google Chrome + Xvfb no Contabo (Ubuntu).
set -euo pipefail
: "${SSHPASS:?defina SSHPASS}"
HOST="${HOST:-77.216.233.161}"
export SSHPASS

sshpass -e ssh -o StrictHostKeyChecking=no "root@$HOST" bash -s <<'REMOTE'
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq xvfb fonts-liberation ca-certificates wget gnupg
if ! command -v google-chrome-stable >/dev/null 2>&1; then
  wget -q -O /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  apt-get install -y -qq /tmp/chrome.deb || apt-get -f install -y -qq
  rm -f /tmp/chrome.deb
fi
google-chrome-stable --version
Xvfb -help 2>&1 | head -1 || true
REMOTE
