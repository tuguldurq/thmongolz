#!/usr/bin/env bash
set -euo pipefail

archive="${1:?Pass the compressed pg_dump archive}"
database="${RESTORE_TEST_DATABASE:-themongolz_restore_test}"

test -f "${archive}"
docker compose -f compose.yaml -f deploy/control-plane/compose.production.yaml \
  exec -T postgres dropdb -U themongolz --if-exists "${database}"
docker compose -f compose.yaml -f deploy/control-plane/compose.production.yaml \
  exec -T postgres createdb -U themongolz "${database}"
gunzip -c "${archive}" | docker compose -f compose.yaml -f deploy/control-plane/compose.production.yaml \
  exec -T postgres pg_restore \
    --clean --if-exists --no-owner --no-acl \
    --dbname="${database}" \
    --username=themongolz

docker compose -f compose.yaml -f deploy/control-plane/compose.production.yaml \
  exec -T postgres psql -U themongolz -d "${database}" -c \
  'select count(*) as account_rows from accounts; select count(*) as migration_rows from platform_migrations;'

echo "Restore smoke completed against isolated database ${database}. Delete it after verification."
