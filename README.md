# The Mongolz Multiplayer Platform

Production-oriented Phase 2 backend for an engine-agnostic multiplayer distribution and hosting
platform. The repository starts as a modular monolith for transactional platform services, with
latency-sensitive multiplayer and untrusted game-server execution deliberately separated at the
architecture boundary.

## Phase 1 status

Phase 1 is complete only when all commands in `npm run check` and the integration smoke test pass, and
the deliverables in [PLAN.md](PLAN.md) are checked. The requirements baseline is
[REQUIREMEND.md](REQUIREMEND.md).

## Phase 2 status

The core platform backend is complete. It includes:

- email/password registration, Argon2id verification, rotating refresh tokens, profile management,
  email verification/reset outbox records, and account deletion;
- studio creation/invitations, tenant-scoped RBAC, and public catalog search;
- game/version APIs, immutable package storage, manifest validation, package scanning, approval,
  publication, rollback state, and version history;
- resource-level platform, finance and support administration, suspension workflows, append-only
  audit records, and 24-hour idempotency for sensitive transitions.

Production startup requires `JWT_SECRET`, package scanner endpoint/token settings, and persistent
package storage. The local profile uses a non-production ZIP preflight scanner.

### Deliverables

| Artifact                                                               | Requirement links                                                              |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [Architecture](docs/architecture.md)                                   | NFR-009, NFR-013, NFR-021, NFR-036, NFR-040, NFR-044                           |
| [Database design](docs/database.md)                                    | FR-001–FR-020, FR-060, FR-074–FR-084, BR-001, BR-010, BR-012, NFR-007, NFR-026 |
| [API standard](docs/api-standards.md) and [OpenAPI](docs/openapi.yaml) | FR-033–FR-048, NFR-001, NFR-037–NFR-039, BR-008, BR-009                        |
| [Threat model](docs/threat-model.md)                                   | FR-021, FR-031, FR-061, FR-082, NFR-023–NFR-035, BR-009, BR-010                |
| [Isolation design](docs/game-server-isolation.md)                      | FR-053, FR-074–FR-085, NFR-021, NFR-028, NFR-031, NFR-035                      |
| [Traceability matrix](docs/traceability.md)                            | All FR-001–FR-148, NFR-001–NFR-051, BR-001–BR-015                              |
| [Compliance and retention](docs/compliance-retention.md)               | NFR-034, NFR-045–NFR-051, FR-008, FR-138, FR-139                               |
| [Operations](docs/operations.md)                                       | NFR-014–NFR-022, NFR-040–NFR-043                                               |

## Quick start

Prerequisites: Node.js 24, npm 11, and Docker Desktop.

```bash
cp .env.example .env
npm ci
docker compose up --build
```

- Liveness: `http://localhost:3000/api/v1/health/liveness`
- Readiness: `http://localhost:3000/api/v1/health/readiness`
- OpenAPI UI: `http://localhost:3000/api/docs`
- Metrics: `http://localhost:3000/metrics`
- Frontend: `http://localhost:3001`
- Registration: `POST http://localhost:3000/api/v1/auth/register`
- Catalog: `GET http://localhost:3000/api/v1/catalog/games`
- Multiplayer lobbies: `POST http://localhost:3000/api/v1/lobbies`
- Real-time WebSocket: `ws://localhost:3000/api/v1/realtime`
- TypeScript SDK: `packages/sdk`
- Generic game-server SDK: `packages/server-sdk`
- Unity UPM package: `packages/unity-sdk`
- Reference turn-based game: `examples/turn-based-game`

See the [SDK integration guide](docs/sdk-guide.md) and
[SDK compatibility policy](docs/sdk-compatibility.md).

## Technical beta

The Phase 8 release is a controlled technical beta, not a commercial public launch. Start at
`http://localhost:3001/beta`, review machine-readable launch blockers at
`http://localhost:3000/api/v1/launch/readiness`, and follow [docs/beta-launch.md](docs/beta-launch.md).
Payments and Phase 7 production/load certification are intentionally unavailable.

For host-based development, run `docker compose up postgres redis`, then `npm run db:migrate:dev`
and `npm run start:dev`. Secrets in `.env.example` are local-only development values and must be
replaced by a managed secret store outside development.

For independent frontend development, copy `web/.env.example` to `web/.env.local`, start the API on
port 3000, and run `npm run web:dev`. Browser traffic uses Next.js server routes so tokens remain in
HTTP-only cookies; the browser never stores bearer or refresh tokens in local storage.

The Phase 2 frontend includes:

- a responsive, dark player catalog with searchable discovery and published-game detail pages;
- sign-in, registration, profile management, and automatic token refresh;
- developer workspaces for studios, game registration, package upload, scanning verdicts, version
  submission, and publication;
- an administration queue for approval/rejection decisions;
- server-side API proxying, hardened security headers, noindex protected pages, a standalone image,
  health checks, and an independently deployable Next.js runtime.

## Quality gates

```bash
npm run check
docker compose config
docker build .
```

CI runs formatting, linting, strict type checks, schema validation, migrations, unit/integration
tests, coverage, OpenAPI drift checks, dependency audit, SBOM generation, and image scanning. Releases
publish a provenance- and SBOM-enabled image only from semantic-version tags through the protected
`production` GitHub environment.

## Architecture boundary

The initial runtime owns identity, studio, publishing, catalog, billing, and administration contracts.
A separate WebSocket/matchmaking runtime is planned at the latency boundary. Player and server tokens
are separate capabilities with short lifetimes, audience restrictions, and game/region/session
claims; neither token authorizes tenant administration. Third-party game servers always run outside
the platform control plane in separately isolated execution pools.

See [architecture](docs/architecture.md) for deployment topology, failure boundaries, and Phase 1
ADRs.
