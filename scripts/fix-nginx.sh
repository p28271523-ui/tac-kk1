#!/bin/bash
# Fix nginx container: add volume mount for /home/ubuntu/www/tacwebsite → /usr/share/nginx/html
set -e
echo "1. rename old container"
docker rename nginx nginx-old 2>/dev/null || true
echo "2. create new nginx with volume mount"
docker run -d --name nginx \
  --restart unless-stopped \
  -p 80:80 -p 442:442 -p 443:443 -p 444:444 \
  -v /etc/localtime:/etc/localtime \
  -v /home/ubuntu/nginx/nginx.conf:/etc/nginx/nginx.conf \
  -v /home/ubuntu/nginx/conf.d:/etc/nginx/conf.d \
  -v /home/ubuntu/nginx/log:/var/log/nginx \
  -v /etc/letsencrypt/:/etc/letsencrypt \
  -v /home/ubuntu/www/tacwebsite:/usr/share/nginx/html \
  nginx
sleep 2
echo "3. verify"
docker ps --format '{{.Names}} {{.Status}}' | grep nginx
echo "4. verify mount"
docker exec nginx ls /usr/share/nginx/html/index.html
echo "5. cleanup old container"
docker rm -f nginx-old 2>/dev/null || true
echo "done - nginx now serves from /home/ubuntu/www/tacwebsite"
