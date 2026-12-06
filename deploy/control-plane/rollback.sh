#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "${script_dir}/../.." && pwd)"
release_file="${1:?Pass the release record to restore}"

if [[ ! -f "${release_file}" ]]; then
  echo "Release record not found: ${release_file}" >&2
  exit 1
fi

set -a
source "${release_file}"
source "${repo_root}/.env.deploy"
set +a

: "${API_IMAGE:?API_IMAGE missing in release record}"
: "${WEB_IMAGE:?WEB_IMAGE missing in release record}"

docker pull "${API_IMAGE}"
docker pull "${WEB_IMAGE}"
API_IMAGE="${API_IMAGE}" WEB_IMAGE="${WEB_IMAGE}" docker compose \
  -f compose.yaml \
  -f deploy/control-plane/compose.production.yaml \
  up -d --no-build api web

"${script_dir}/verify.sh"
echo "Rolled back to ${GIT_SHA:-unknown} (${API_IMAGE}, ${WEB_IMAGE})"
