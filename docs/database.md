# Phase 1 database design

The schema source of truth is the versioned PostgreSQL migration history, beginning with
[the Phase 1 migration](../prisma/migrations/202612050001_phase1_foundation/migration.sql).

## Entity relationship diagram

```mermaid
erDiagram
  ACCOUNT ||--o{ STUDIO_MEMBERSHIP : has
  STUDIO ||--o{ STUDIO_MEMBERSHIP : contains
  STUDIO ||--o{ GAME : owns
  GAME ||--o{ GAME_REGION : supports
  REGION ||--o{ GAME_REGION : selected_for
  GAME ||--o{ GAME_VERSION : versions
  GAME ||--o{ SERVER_REGISTRATION : registers
  REGION ||--o{ SERVER_REGISTRATION : hosts
  ACCOUNT ||--o{ GAME_SESSION : creates
  GAME ||--o{ GAME_SESSION : scoped_to
  GAME_VERSION ||--o{ GAME_SESSION : pins
  SERVER_REGISTRATION o|--o{ GAME_SESSION : accepts
  ACCOUNT o|--o{ AUDIT_EVENT : acts
  STUDIO o|--o{ AUDIT_EVENT : scopes
```

## Integrity and authorization rules

- `games.studio_id` establishes the tenant boundary; a studio slug is not an authorization token.
- Unique `(studio_id, slug)` allows the same game slug for different tenants.
- Published versions are immutable. Corrections create a new version or an auditable rollback event.
- Sessions pin `game_version_id`; active sessions remain traceable after a later publication
  (BR-012).
- Session tokens are stored as hashes only. Registration capability tokens are also hashes.
- Deletes are restricted for games and versions referenced by sessions. Privacy deletion
  pseudonymizes account data while retaining legally required, immutable financial records.
- Audit events are append-only at the database level and have a reduced metadata allowlist.
- PostgreSQL foreign keys enforce lifecycle relationships; application authorization still runs
  before every read and mutation because database rows are not an authorization system.

## Indexing and retention

Indexes target tenant lookups, publication discovery, game/region allocation, server health, session
expiry, and audit-resource investigation. Financial, purchase, and detailed gameplay tables are
deferred to later phases rather than prematurely represented here.

Apply least-privilege database roles per workload:

| Role           | Access                                            |
| -------------- | ------------------------------------------------- |
| `api_app`      | DML on business tables; append-only audit insert  |
| `migrate`      | temporary DDL only; not available to runtime pods |
| `audit_reader` | read-only approved audit export                   |
| `backup`       | physical/logical backup operations only           |

Backups are daily full snapshots plus continuous WAL/PITR to meet RPO ≤ 15 minutes. Restore drills are
evidence in Phase 7, with documented RTO ≤ 4 hours.
