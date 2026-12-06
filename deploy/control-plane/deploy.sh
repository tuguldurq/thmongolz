#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "${script_dir}/../.." && pwd)"
deploy_env="${DEPLOY_ENV:-${repo_root}/.env.deploy}"

if [[ ! -f "${deploy_env}" ]]; then
  echo "Missing ${deploy_env}. Copy deploy/control-plane/.env.deploy.example first." >&2
  exit 1
fi
set -a
source "${deploy_env}"
set +a

: "${APP_DIR:?APP_DIR is required}"
: "${GIT_REF:?GIT_REF is required}"
: "${API_IMAGE:?API_IMAGE is required}"
: "${WEB_IMAGE:?WEB_IMAGE is required}"

mkdir -p "${APP_DIR}/releases"
cd "${repo_root}"
git fetch --all --tags --prune
git checkout --detach "${GIT_REF}"
git --no-pager status --short

test -f .env
docker compose \
  -f compose.yaml \
  -f deploy/control-plane/compose.production.yaml \
  config --quiet

docker pull "${API_IMAGE}"
docker pull "${WEB_IMAGE}"
docker compose \
  -f compose.yaml \
  -f deploy/control-plane/compose.production.yaml \
  run --rm migrate
docker compose \
  -f compose.yaml \
  -f deploy/control-plane/compose.production.yaml \
  up -d --no-build api web

"${script_dir}/verify.sh"

git_sha="$(git rev-parse HEAD)"
release_record="${APP_DIR}/releases/$(date -u +%Y%m%dT%H%M%SZ).env"
{
  echo "GIT_SHA=${git_sha}"
  echo "GIT_REF=${GIT_REF}"
  echo "API_IMAGE=${API_IMAGE}"
  echo "WEB_IMAGE=${WEB_IMAGE}"
  echo "DEPLOYED_AT=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
} > "${release_record}"
chmod 0640 "${release_record}"
echo "Deployed ${git_sha} using ${API_IMAGE} and ${WEB_IMAGE}"
