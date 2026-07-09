#!/usr/bin/env bash
set -euo pipefail

HOST="${1:-ubuntu@107.150.110.195}"
TARGET="${2:-/home/ubuntu/www/tacwebsite}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v rsync >/dev/null 2>&1; then
  echo "rsync is required but not installed." >&2
  exit 1
fi

echo "Deploying website to ${HOST}:${TARGET}"
ssh "$HOST" "mkdir -p '$TARGET'"
rsync -av --delete \
  --exclude '.git' \
  --exclude 'node_modules' \
  --exclude '.DS_Store' \
  "$ROOT_DIR"/ "$HOST:$TARGET/"

echo "Deployment finished."
echo "If your Nginx container serves this directory, reload it with:"
echo "  ssh $HOST 'docker ps --format {{.Names}}'"
echo "  ssh $HOST 'docker exec <nginx-container> nginx -s reload'"
