# Phase 1 operations baseline

## Local and environment configuration

Use `.env` only for development. Staging and production secrets come from the platform secret
manager and workload identity. Startup fails on missing or invalid configuration. Rotation does not
require image rebuilds.

Required production configuration:

- `DATABASE_URL`, `REDIS_URL`;
- public base URL and approved CORS origins;
- signing/encryption key references;
- OpenTelemetry endpoint and environment;
- rate-limit policy and session-token TTL (maximum 900 seconds).

## Signals and service levels

Structured JSON logs contain request ID, method/route, status, duration and low-cardinality resource
IDs. They never contain tokens, passwords, package contents, player chat, card data, or raw IP.
Traces propagate W3C trace context through queue and server callbacks. Metrics include request
count/duration, 4xx/5xx, throttling, database pool saturation, queue age, external server health,
package validation, session allocation, and per-environment build version.

Package publication in production requires a scanner service configured through
`PACKAGE_SCANNER_ENDPOINT` and `PACKAGE_SCANNER_TOKEN`. The endpoint receives a multipart package,
its SHA-256 value, and must return
`{"status":"CLEAN"|"SUSPICIOUS"|"FAILED","details":{...}}`. `FAILED` and `SUSPICIOUS` packages never
publish. Startup rejects production configuration without the scanner. Package files use the
persistent `package_data` volume in Compose; managed object storage is the production scale-out path.

Phase 3 platform-hosted servers require `SERVER_ORCHESTRATOR_ENDPOINT` and
`SERVER_ORCHESTRATOR_TOKEN`. The orchestrator must accept a game/version/region request plus a
single-use capability secret, then return `{serverId, endpoint, capabilitySecret}`. It owns
infrastructure provisioning; this API owns authorization, capacity, health, session allocation,
introspection, and audit state. External servers must heartbeat every configured interval; three
missed intervals remove them from allocation until a later successful heartbeat.

Dashboards and alerts begin in staging and production for:

- availability and synthetic health;
- 5xx, latency, database connections and readiness;
- sustained throttling or dependency saturation;
- failed migrations and scanner/queue backlog;
- game or server failure isolated from control-plane impact;
- backup/WAL failure and restoration schedule;
- audit export or sensitive-operation anomaly.

## Deployment

1. CI validates and scans the immutable candidate.
2. Deploy migration in expand-compatible form with migration actor credentials.
3. Deploy canary application; check health, error, and latency signals.
4. Increase traffic gradually; auto-roll back on agreed SLO breach.
5. Validate game-independent smoke and database checks.
6. Release the workload image and SBOM/provenance reference.

For a technical beta, run `npm run launch:smoke` after both images become healthy. Review
`/api/v1/launch/readiness` and attach its result plus the immutable image digests to the
[launch report](launch-report.md). A release cannot claim production readiness while any blocking
gate is `BLOCKED` or `DEFERRED`.

The release workflow publishes an image. A platform-specific Kubernetes/managed-service manifest will
be introduced in Phase 5 after the hosting provider and region are approved; production deployment
remains blocked on such manifests and environment secrets, rather than silently deploying to an
unreviewed target.

## Backup and recovery

- Managed PostgreSQL: encrypted daily full backup, continuous PITR/WAL, cross-region protected copy.
- Target RPO ≤ 15 minutes; target RTO ≤ 4 hours.
- Object storage: versioning, immutability for published packages, lifecycle and cross-region copy.
- Backup jobs are monitored and quarterly restore exercises use an isolated recovery account.
- Credentials and configuration have recoverable, separately encrypted exports/definitions.
- Regional incident: stop writes if consistency is uncertain, recover primary data, deploy a new
  region, validate traces, then redirect traffic.

## Incident response

Severity, incident commander, communications, evidence preservation, customer/developer updates,
regulatory analysis, root cause, and corrective action owners are documented before beta. Security
incidents immediately revoke affected signing/server credentials, quarantine game workloads, and
preserve audit/scan/orchestrator evidence. Never delete evidence to restore availability.
