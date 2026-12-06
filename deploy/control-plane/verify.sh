#!/usr/bin/env bash
set -euo pipefail

api_url="${API_URL:-http://127.0.0.1:3000/api/v1}"
web_url="${WEB_URL:-http://127.0.0.1:3001}"
expected_mode="${LAUNCH_MODE:-technical-beta}"

api_readiness="$(curl -fsS --max-time 10 "${api_url}/health/readiness")"
web_readiness="$(curl -fsS --max-time 10 "${web_url}/api/health")"
launch_readiness="$(curl -fsS --max-time 10 "${api_url}/launch/readiness")"

node -e '
  const [api, web, launch, expectedMode] = process.argv.slice(1);
  const a = JSON.parse(api);
  const w = JSON.parse(web);
  const l = JSON.parse(launch);
  if (a.status !== "ready") throw new Error("API is not ready");
  if (w.status !== "ready") throw new Error("Web is not ready");
  if (l.mode !== expectedMode) throw new Error(`Expected launch mode ${expectedMode}, got ${l.mode}`);
  if (!Array.isArray(l.gates) || !Array.isArray(l.blocking)) throw new Error("Invalid readiness payload");
' "${api_readiness}" "${web_readiness}" "${launch_readiness}" "${expected_mode}"

curl -fsS --max-time 10 "${web_url}/beta" >/dev/null
curl -fsS --max-time 10 "${web_url}/catalog" >/dev/null
curl -fsS --max-time 10 "http://127.0.0.1:3000/api/openapi.json" >/dev/null
echo "${launch_readiness}"
