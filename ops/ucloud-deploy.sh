#!/usr/bin/env bash
set -Eeuo pipefail

sha=${1:?missing commit SHA}
[[ $sha =~ ^[A-Za-z0-9._-]+$ ]] || { echo 'invalid release id' >&2; exit 2; }

root=/opt/personal-site
site=$root/site
releases=$root/releases
backups=$root/backups
mkdir -p "$releases" "$backups"

incoming=$(mktemp -d "$root/.incoming.XXXXXX")
backup="$backups/${sha}-$(date -u +%Y%m%dT%H%M%SZ).tar.gz"
cleanup() { rm -rf "$incoming" "$root/.site-stage"; }
trap cleanup EXIT

tar -xzf - -C "$incoming"
test -s "$incoming/index.html"
test -s "$incoming/blog/index.html"
test -s "$incoming/academic/index.html"

if [[ -d "$site" ]]; then
  tar -czf "$backup" -C "$site" .
fi

release="$releases/$sha"
rm -rf "$release"
mv "$incoming" "$release"
mkdir -p "$root/.site-stage"
cp -a "$release"/. "$root/.site-stage"/

sudo -n docker rm -f personal-site-web >/dev/null 2>&1 || true
rm -rf "$site"
mv "$root/.site-stage" "$site"
start_site() {
  sudo -n docker run -d --name personal-site-web --restart unless-stopped \
    --network personal-site-net \
    -v "$site:/usr/share/nginx/html:ro" nginx:alpine >/dev/null
  sleep 2
  sudo -n docker exec personal-site-web test -s /usr/share/nginx/html/index.html
  sudo -n docker exec personal-site-web test -s /usr/share/nginx/html/blog/index.html
  sudo -n docker exec personal-site-web nginx -t >/dev/null
}
restore_previous() {
  echo 'new release failed local validation, restoring previous release' >&2
  sudo -n docker rm -f personal-site-web >/dev/null 2>&1 || true
  rm -rf "$site"
  mkdir -p "$site"
  if [[ -f "$backup" ]]; then tar -xzf "$backup" -C "$site"; fi
  start_site
}
if ! start_site; then
  restore_previous
  exit 1
fi

find "$releases" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' | sort -nr | tail -n +6 | cut -d' ' -f2- | xargs -r rm -rf
find "$backups" -mindepth 1 -maxdepth 1 -type f -name '*.tar.gz' -printf '%T@ %p\n' | sort -nr | tail -n +6 | cut -d' ' -f2- | xargs -r rm -f
echo "deployed $sha"
