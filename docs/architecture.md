# Phase 1 architecture

## Decision summary

Phase 1 adopts a modular monolith for transactional workloads and reserves clear process boundaries
for WebSocket/matchmaking and untrusted game workloads. This is the smallest design that preserves
security and scale boundaries without forcing a solo developer to operate a premature service mesh.

```mermaid
flowchart LR
  P[Player / browser] -->|TLS REST| E[Edge WAF / CDN]
  D[Developer / SDK] -->|TLS REST| E
  E --> A[Platform API]
  E --> W[Realtime gateway]
  A --> DB[(PostgreSQL)]
  A --> R[(Redis)]
  A --> O[(S3-compatible packages)]
  A --> Q[Durable work queue]
  W --> R
  Q --> OCH[Hosting controller]
  OCH --> H[Isolated platform-hosted game pool]
  A --> X[External server validation]
  H -->|mTLS / short-lived token| A
  A -. logs, metrics, traces .-> OBS[OpenTelemetry / Prometheus / logs]
```

## Service and module boundaries

| Boundary               | Responsibility                                                  | Initial form                         | Ownership rule                                  |
| ---------------------- | --------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------- |
| Platform control plane | identity, studios, catalog, publishing, billing, administration | Modular monolith                     | No gameplay authority                           |
| Realtime plane         | WebSocket presence, events, room fan-out                        | Separate deployable service          | Stateless; Redis as distributed state           |
| Matchmaking            | queue, policy evaluation, allocation                            | Separate deployable worker later     | No direct database writes outside its aggregate |
| Hosting control        | package scanning, scheduling, lifecycle, metering               | Worker and controller                | Never runs uploaded code in control plane       |
| Game execution pool    | developer server processes                                      | Kubernetes namespace / hardened VMs  | No control-plane network trust                  |
| External server        | developer-managed endpoint                                      | Independently registered integration | Explicit registration and continuous validation |

Module dependencies must point inward through interfaces. Controllers may depend on application
services, but must not query persistence directly. A future module may become a service by replacing
its interface with a versioned client without changing its domain contract.

## Data and traffic boundaries

- PostgreSQL is the authoritative transactional store. All timestamps are UTC.
- Redis stores expiring coordination data, throttles, and presence. It is not the system of record.
- Object storage holds content-addressed game archives; hashes are checked before deployment.
- The platform never gives browser clients, package workers, or game servers database credentials.
- Regional preferences are hints; session allocation requires an enabled `regionId`, compatible game
  version, healthy endpoint, and server capacity.
- All external endpoints require TLS 1.2 or newer. Game-server control callbacks use mTLS when the
  endpoint supports it, plus a separately scoped short-lived server capability.

## Authentication and authorization model

1. A user token authenticates an account. It does not imply studio access.
2. Studio membership supplies `OWNER`, `ADMIN`, `DEVELOPER`, or `VIEWER`; each operation checks the
   target `studioId`.
3. Administrative roles are platform-scoped capabilities, never inferred from studio roles.
4. Game/session tokens contain `aud`, `iss`, `sub`, `gameId`, `versionId`, `sessionId`, `regionId`,
   and `exp`; servers reject wrong audience, expired, cancelled, or version-mismatched tokens.
5. Server registration capabilities can only register/heartbeat the matching server and cannot
   access player or developer APIs.
6. Sensitive administrative and financial operations append an immutable audit event containing
   actor, tenant, resource, request ID, outcome, and reduced metadata.

## Availability and scaling

The API is stateless and horizontally scalable. PostgreSQL begins as a managed multi-AZ service;
read replicas and partitioning are enabled from measured need, not as Phase 1 complexity.
500 CCU is modeled as sessions and server load, not one 500-player process. Autoscaling targets are
per game and region. Game execution pools use quotas so a crash, package, or hot game cannot exhaust
the control plane.

Platform quality gates are p95 API ≤ 300 ms, authentication ≤ 500 ms, matchmaking ≤ 3 s, lobby
operations ≤ 500 ms, realtime processing ≤ 100 ms, 99.9% availability, RPO ≤ 15 minutes, and RTO
≤ 4 hours. Phase 1 establishes the tests and instrumentation; Phases 3 and 7 produce load evidence.

## Deployment environments

| Environment | Isolation                                                | Data                      | Deployment                             |
| ----------- | -------------------------------------------------------- | ------------------------- | -------------------------------------- |
| Development | Local Compose or disposable namespace                    | Synthetic data only       | developer-triggered                    |
| Staging     | Separate account/project, database, registry and secrets | Anonymized seed data      | automatic after approved CI            |
| Production  | Separate account/project and least-privilege identities  | protected production data | reviewed tag and protected environment |

No environment shares database, storage bucket, encryption key, identity provider, or game-server
credential with another environment. Schema changes use expand/migrate/contract and every production
release must have a tested rollback or forward-fix procedure.

## Phase 1 architecture decisions

1. **ADR-001 Modular monolith first:** maximize transactional consistency and solo-developer
   operability; extract only measured boundaries.
2. **ADR-002 PostgreSQL is authoritative:** strong constraints and append-only audit behavior matter
   more than eventual consistency for tenancy and commerce.
3. **ADR-003 OpenAPI 3 is canonical:** public endpoints are `/api/v1`, semantically versioned, and
   generated for drift checking.
4. **ADR-004 Uploaded executables are hostile:** game packages never enter the API or PostgreSQL
   process; immutable, scanned, content-addressed artifacts enter isolated workers.
5. **ADR-005 Regional capabilities are explicit:** game support and server health are region-aware;
   IP-derived location is never retained as identity data.
6. **ADR-006 Observability is mandatory at baseline:** structured logs, Prometheus metrics and
   OpenTelemetry are included before feature modules exist.
