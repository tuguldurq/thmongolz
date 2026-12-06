#!/usr/bin/env bash
set -euo pipefail

source_file="${1:-/opt/themongolz/deploy/control-plane/Caddyfile}"
target_file="${2:-/etc/caddy/Caddyfile}"
deploy_env="${3:-/opt/themongolz/.env.deploy}"

if [[ ! -f "${deploy_env}" ]]; then
  echo "Missing ${deploy_env}" >&2
  exit 1
fi
set -a
source "${deploy_env}"
set +a

: "${WEB_DOMAIN:?WEB_DOMAIN is required}"
: "${API_DOMAIN:?API_DOMAIN is required}"
: "${ACME_EMAIL:?ACME_EMAIL is required}"

sed \
  -e "s/{\\$WEB_DOMAIN}/${WEB_DOMAIN}/g" \
  -e "s/{\\$API_DOMAIN}/${API_DOMAIN}/g" \
  -e "s/{\\$ACME_EMAIL}/${ACME_EMAIL}/g" \
  "${source_file}" > /tmp/themongolz.Caddyfile
caddy validate --config /tmp/themongolz.Caddyfile
install -m 0644 /tmp/themongolz.Caddyfile "${target_file}"
systemctl reload caddy
