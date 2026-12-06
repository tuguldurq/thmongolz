#!/usr/bin/env bash
set -euo pipefail

umask 077
backup_dir="${BACKUP_DIR:-/opt/themongolz/backups}"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
dump="${backup_dir}/themongolz-${timestamp}.dump"

mkdir -p "${backup_dir}"
docker compose -f compose.yaml -f deploy/control-plane/compose.production.yaml \
  exec -T postgres pg_dump -U themongolz -Fc themongolz > "${dump}"
gzip -n "${dump}"
sha256sum "${dump}.gz" > "${dump}.gz.sha256"
find "${backup_dir}" -type f -name 'themongolz-*.dump.gz*' -mtime +14 -delete
echo "Backup created: ${dump}.gz"
