# Phase 1 threat model

## Scope and method

The model covers API edge, control plane, PostgreSQL/Redis/object storage, publishing pipeline,
platform-hosted game pool, external developer servers, SDK clients, and administrative users. Threats
are ranked by impact and exploitability using the controls below. This is a baseline review, not a
substitute for the specialist penetration test required before public launch.

## Assets and trust boundaries

Critical assets: account credentials, access/refresh keys, studio permissions, server signing keys,
session capabilities, unpublished builds, player personal data, financial records, audit records,
platform configuration, and package-scanning results.

Trust boundaries:

1. Internet browser/SDK to CDN and API edge.
2. Public API to transactional stores and secret manager.
3. Control plane to background workers.
4. Upload validation worker to developer archive.
5. Hosting controller to orchestrator and game pool.
6. Game pool/external server to platform introspection and lifecycle APIs.
7. Administrators/finance/support to protected operations.

## Threats and controls

| ID     | Threat                                | Key controls                                                                                                   | Residual / validation owner           |
| ------ | ------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| TM-001 | Credential stuffing and session theft | Argon2id, TLS, refresh rotation, rate limits, breached-password checks, device/session revocation              | Phase 2 security tests                |
| TM-002 | Tenant BOLA/IDOR                      | Resource policies include `studioId`; deny by default; membership status; integration negatives                | Phase 2 automated authorization tests |
| TM-003 | Admin privilege misuse                | separate roles, step-up controls for finance/payout, immutable audit, quarterly access review                  | platform security owner               |
| TM-004 | Malicious package / scanner bypass    | isolated stateless scanner, anti-zip-bomb and file checks, multiple signatures, content hash, no direct deploy | upload/hosting owner                  |
| TM-005 | Container escape and lateral movement | non-root, seccomp, caps drop, read-only FS, namespaces, egress deny, separate nodes, metadata block            | Phase 7 penetration/isolation         |
| TM-006 | Session token theft/replay            | 300s TTL, audience/game/version binding, jti, replay policy, TLS, no logs, suspension check                    | Phase 3 contract tests                |
| TM-007 | External server impersonation         | proof of control, TLS certificate and DNS validation, rotate capability, health continuity, disable/quarantine | Phase 3/7 abuse tests                 |
| TM-008 | SSRF from callback/endpoints          | URL allowlist process, resolve/ban internal ranges, redirect disabled or rechecked, outbound proxy             | network security review               |
| TM-009 | API injection and mass assignment     | validation pipes, allowlists, typed queries, parameterized ORM, no raw input-to-SQL                            | CI static and integration tests       |
| TM-010 | Denial of service / hot game          | WAF, per-user/network/route limits, quotas, queue backpressure, bulkhead per game, degraded mode               | Phase 7 load tests                    |
| TM-011 | Secret exposure in logs/artifacts     | secret scanner, Pino redaction, no `.env`, managed secret store, short-lived workload identity                 | CI and incident response tests        |
| TM-012 | Supply-chain compromise               | lockfile, protected branches, reviewed actions, pinned images, SBOM/provenance, dependency/image scans         | CI release evidence                   |
| TM-013 | Database exfiltration/corruption      | managed encryption, private network, least privilege, PITR, tested restore, append-only audit                  | Phase 7 restore exercise              |
| TM-014 | Duplicate financial requests/webhooks | verified webhook signature, idempotency, versioned event handling, decimal-safe ledger                         | Phase 6 reconciliation tests          |
| TM-015 | Privacy/child-safety violation        | minimization, consent state, age gate, deletion/export, regional retention and restricted analytics            | launch legal/privacy review           |
| TM-016 | Observability evasion                 | tamper-resistant central storage, request ID, actor/resource audit, clock sync, alerting gaps                  | Phase 7 operational exercise          |

## Abuser stories

- A developer uploads a game manifest referencing `../../etc/passwd`, an internal URL, or an archive
  bomb; validation rejects and preserves only non-sensitive diagnostics.
- A studio member changes the studio ID on a request to another studio; resource authorization and
  row constraints deny access.
- An external game server reuses a token for a different player, game, region, or expired session;
  platform/server validation rejects.
- A support administrator attempts a payout; the payout capability is denied and the attempt is
  audited.
- A game process writes to the host, contacts the metadata endpoint, or forks indefinitely; runtime
  policy prevents or bounds impact.

## Launch blockers

No public beta may proceed without package scan evidence, external penetration testing, a 500 CCU
and denial-of-service rehearsal, tenant-isolation tests, secret rotation rehearsal, restore/failover
evidence, finance integrity review, privacy/age-safety approval, and an accepted incident response
plan.
