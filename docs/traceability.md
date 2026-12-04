# Requirement traceability and Phase 1 acceptance matrix

Requirement IDs originate in [REQUIREMEND.md](../REQUIREMEND.md). Phase numbers refer to
[PLAN.md](../PLAN.md). Every row names a verification type and a measurable acceptance target.
“Phase 1” means the contract/test is established now; functional evidence remains phase-owned where
shown. The matrix deliberately includes deferred Should requirements so they cannot be lost.

## Functional requirement matrix

| Requirement IDs | Scope                                                       | Evidence phase | Verification and acceptance                                                                                         |
| --------------- | ----------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------- |
| FR-001–FR-010   | Accounts, OAuth, sessions, RBAC and studios                 | 2              | unit/contract/integration; 100% role/resource cases, Argon2id, email/reset abuse limits, suspension/delete          |
| FR-011–FR-022   | Game creation, package/version/publish workflow             | 2              | integration/E2E; one owner, content/version immutability, validation required, review transition and audit          |
| FR-023–FR-032   | Browser/downloadable execution and launch config/tokens     | 4–5            | integration/E2E; browser + downloadable targets, TTL ≤ 300 s, wrong version token denied                            |
| FR-033–FR-048   | REST/realtime and engine SDK contracts                      | 1, 4           | schema/contract; generated OpenAPI drift-free; JS/Unity/generic examples pass version matrix                        |
| FR-049–FR-062   | Realtime, turn-based, authoritative sessions and encryption | 3              | protocol/load/security; p95 ≤ 100 ms internal, TLS, heartbeat, reconnect policy, 100% negative authority cases      |
| FR-063–FR-073   | Lobby, queue and server allocation                          | 3              | integration/load; private/public/region rules, cancellation, ≤ 3 s matchmaking p95 at modeled load                  |
| FR-074–FR-085   | External/platform server registration, health and usage     | 3, 5           | integration/isolation/metering; ownership proof, wrong tenant/region denial, drain and usage source checks          |
| FR-086–FR-096   | Catalog, launch, ratings, favorites, history and discovery  | 2, 4           | API/accessibility/E2E; discovery p95 ≤ 500 ms, no draft leakage, launch path and locale behavior                    |
| FR-097–FR-114   | Player monetization and financial workflows                 | 6              | deterministic/security/integration; decimal arithmetic, idempotency, signed webhook, exact commission/rule version  |
| FR-115–FR-123   | Developer plans, metering and limits                        | 5–6            | integration/reconciliation; trace every usage charge to source measurement; alert/limit boundary tests              |
| FR-124–FR-131   | Analytics and exports                                       | 6–8            | data-quality/security; documented grain/window, tenant isolation, export authorization and consistency              |
| FR-132–FR-139   | Social, leaderboards, reporting and moderation              | 6, 8           | API/E2E/abuse; tenant/game scoping, rate limits, report disposition and audit evidence                              |
| FR-140–FR-148   | Platform/support/finance administration and operations      | 2, 7           | RBAC/audit/integration; 100% negative role matrix, immutable event per sensitive action, health alert and dashboard |

## Non-functional requirement matrix

| ID(s)                     | Phase 1 control or target                         | Verification type / acceptance                                                                  |
| ------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| NFR-001                   | standard API baseline and metrics                 | load test; standard p95 ≤ 300 ms at 500 CCU profile in Phase 7                                  |
| NFR-002                   | secure auth interface baseline                    | load/security; auth p95 ≤ 500 ms and no secret timing oracle                                    |
| NFR-003                   | matchmaking separate boundary                     | load; p95 ≤ 3 s under normal modeled demand                                                     |
| NFR-004                   | lobby service boundary                            | load; p95 ≤ 500 ms                                                                              |
| NFR-005                   | indexed catalog design                            | load; p95 ≤ 500 ms and no draft records                                                         |
| NFR-006                   | separate realtime plane                           | protocol/load; internal processing p95 ≤ 100 ms                                                 |
| NFR-007                   | PostgreSQL indexed paths                          | DB test; common indexed query p95 ≤ 100 ms                                                      |
| NFR-008                   | 500 CCU architecture budget                       | Phase 7 load evidence; documented mix and resources                                             |
| NFR-009, NFR-013          | stateless API and explicit scaling boundaries     | resilience/load; additional replicas and game capacity without schema/code fork                 |
| NFR-010                   | per-game/region game scaling contract             | orchestration test; independent min/max scaling                                                 |
| NFR-011, NFR-012          | managed PostgreSQL/object storage extension paths | architecture review; failover/replica and storage growth plan                                   |
| NFR-014–NFR-016           | 99.9% service targets                             | SLO/synthetic; monthly evidence after production                                                |
| NFR-017, NFR-021, NFR-022 | process recovery and game fault bulkheads         | chaos test; one API/task recovers, one game cannot fail platform, critical play degrades safely |
| NFR-018–NFR-020           | backups, RPO/RTO                                  | restore exercise; PITR RPO ≤ 15 min and RTO ≤ 4 h                                               |
| NFR-023                   | TLS baseline                                      | external scan/config test; no TLS < 1.2                                                         |
| NFR-024                   | password hash decision                            | unit/config; Argon2id with reviewed parameters                                                  |
| NFR-025                   | rotating token design                             | contract/security; expiry, rotation, replay/revocation tests                                    |
| NFR-026                   | RBAC + tenant resource authorization              | authorization test; all sensitive endpoints have positive and cross-tenant negative cases       |
| NFR-027                   | strict validation/rate limiting                   | integration/abuse; malformed/unknown fields rejected, 429 under limit                           |
| NFR-028                   | isolation design                                  | adversarial infra test; host/control plane/other game inaccessible                              |
| NFR-029                   | env/secret baseline                               | secret scan/startup; committed secret count 0; missing secret fails                             |
| NFR-030                   | package validation/scanning design                | security integration; each package has verdict, hash, scanner/version                           |
| NFR-031                   | network deny baseline                             | isolation test; metadata/internal/egress probes fail unless approved                            |
| NFR-032                   | idempotent signed financial contract              | finance/security; duplicate webhook/transaction cannot duplicate ledger                         |
| NFR-033                   | append-only audit schema                          | DB/integration; updates/deletes fail and every sensitive operation has one event                |
| NFR-034                   | encryption controls                               | config/audit; TLS plus managed at-rest keys and rotation record                                 |
| NFR-035                   | server authority and anti-abuse design            | protocol/security; clients cannot assert authoritative state                                    |
| NFR-036                   | modular boundaries                                | architecture/static; module ownership/dependency check                                          |
| NFR-037                   | `/api/v1` and OpenAPI generation                  | CI drift; generated contract equals committed document                                          |
| NFR-038                   | compatibility policy                              | contract matrix; supported releases tested before minor updates                                 |
| NFR-039                   | deployment/integration docs                       | review/rehearsal; new environment/developer follows docs with no undocumented secret            |
| NFR-040                   | logs, metrics, traces enabled                     | smoke/observability; request produces correlated log/metric/trace when enabled                  |
| NFR-041                   | automated test policy                             | CI; new functional behavior has focused tests and command fails on regression                   |
| NFR-042                   | CI/CD workflow                                    | CI/CD audit; protected branch/tags gate release and generate immutable image                    |
| NFR-043                   | environment validation                            | unit/startup; missing/invalid configuration exits before listening                              |
| NFR-044                   | pluggable engines/payments boundary               | architecture/contract; new engine/provider needs adapter, not core redesign                     |
| NFR-045                   | multi-region deployment model                     | deployment test; independent regional endpoint/capability record                                |
| NFR-046–NFR-047           | explicit region selection and matchmaking         | contract/integration; preference/fallback/disabled region behavior                              |
| NFR-048                   | localization extension point                      | E2E/i18n; English baseline and no timestamp/currency assumptions in APIs                        |
| NFR-049                   | multi-currency                                    | finance; ISO currency/minor unit precision and rule version                                     |
| NFR-050                   | UTC storage/local display                         | unit/integration; all persisted timestamps UTC and display tests by zone                        |
| NFR-051                   | regional launch controls                          | legal/privacy review; no region enabled without signed checklist                                |

## Business-rule acceptance

| Rule   | Acceptance assertion                                                                                |
| ------ | --------------------------------------------------------------------------------------------------- |
| BR-001 | Creating/publishing a game without an existing authorized studio fails transactionally.             |
| BR-002 | Game cannot enter `PUBLISHED` without a referenced published version.                               |
| BR-003 | Publication transition requires a current successful package validation result.                     |
| BR-004 | Game configuration has exactly one server mode and matching registration/allocation path.           |
| BR-005 | Platform usage emits metering records with game, server, region, resource, and plan attribution.    |
| BR-006 | Developer product price is independently versioned from hosting-plan price.                         |
| BR-007 | Commission configuration is versioned, effective-dated, and never mutates prior calculations.       |
| BR-008 | Protected server requests require an active, unexpired session bound to caller and game.            |
| BR-009 | Server rejects invalid, wrong-audience, expired, replayed, cancelled, or version-mismatched tokens. |
| BR-010 | Every studio-scoped endpoint has cross-tenant negative tests.                                       |
| BR-011 | Duplicate financial event/key produces one immutable transaction.                                   |
| BR-012 | Every session stores the exact game version ID accepted by the server.                              |
| BR-013 | Suspended game cannot create a new session while existing sessions use defined drain behavior.      |
| BR-014 | Every billed resource value traces to a timestamped, authenticated meter source.                    |
| BR-015 | Administrative override produces reason, approver, previous/new state, request ID, and audit event. |

## Phase 1 executable checks

| Check               | Command                                     | Pass condition                          |
| ------------------- | ------------------------------------------- | --------------------------------------- |
| Reproducible format | `npm run format`                            | no differences                          |
| Static analysis     | `npm run lint` and `npm run typecheck`      | exit 0                                  |
| Focused behavior    | `npm run test`                              | all tests pass                          |
| Schema validity     | `npm run db:validate`                       | valid Prisma/PostgreSQL schema          |
| OpenAPI drift       | `npm run build && npm run openapi:generate` | committed generated document unchanged  |
| Local topology      | `docker compose config`                     | valid with no missing production secret |
| Image               | `docker build .`                            | non-root, buildable runtime image       |
| Dependency risk     | `npm audit --audit-level=high`              | zero unaccepted high/critical           |
