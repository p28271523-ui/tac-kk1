#!/bin/bash
set -e
echo "=== Install pm2 ==="
sudo npm install -g pm2
echo "=== Install website deps ==="
cd /home/ubuntu/www/tacwebsite && npm install --production
echo "=== Create .env if missing ==="
test -f .env || cp .env.example .env
echo "=== Start admin server ==="
pm2 start server/index.js --name tacwebsite --cwd /home/ubuntu/www/tacwebsite
pm2 save
pm2 startup systemd -u ubuntu --hp /home/ubuntu || true
echo "=== Status ==="
pm2 status
