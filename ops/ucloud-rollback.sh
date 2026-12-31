#!/usr/bin/env bash
set -Eeuo pipefail

root=/opt/personal-site
site=$root/site
backup=$(find "$root/backups" -mindepth 1 -maxdepth 1 -type f -name '*.tar.gz' -printf '%T@ %p\n' | sort -nr | head -n 1 | cut -d' ' -f2-)
test -n "$backup" && test -f "$backup" || { echo 'no backup available' >&2; exit 1; }

sudo -n docker rm -f personal-site-web >/dev/null 2>&1 || true
rm -rf "$site"
mkdir -p "$site"
tar -xzf "$backup" -C "$site"
sudo -n docker run -d --name personal-site-web --restart unless-stopped \
  --network personal-site-net \
  -v "$site:/usr/share/nginx/html:ro" nginx:alpine >/dev/null
sleep 2
sudo -n docker exec personal-site-web test -s /usr/share/nginx/html/index.html
sudo -n docker exec personal-site-web nginx -t >/dev/null
echo "rolled back to $(basename "$backup")"
