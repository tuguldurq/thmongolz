# API and integration standards

## Versioning and compatibility

- The public REST root is `/api/v1`; the API package remains independently versioned.
- Additive fields, optional request properties, and new events are backward compatible.
- Breaking request/response changes require `/api/v2` or a new event major version. Deprecations need
  an announced sunset date and `Deprecation`/`Sunset` headers.
- OpenAPI 3.1 is the canonical REST contract. SDK generators and contract tests consume the checked-in
  [OpenAPI document](openapi.yaml).
- WebSocket and generic SDK event envelopes use `{specVersion, type, id, occurredAt, data}` and a
  separate monotonically increasing event schema version.

## Request conventions

- JSON UTF-8, UUID identifiers, ISO 8601 UTC timestamps, and stable snake_case error codes.
- Resource-level endpoints include tenant resource identifiers. Authorization always verifies the
  caller's permission on that resource (BR-010).
- Mutations that can be retried accept `Idempotency-Key` with a 24-hour uniqueness scope by actor and
  endpoint. Keys are mandatory for later billing and publication transitions.
- Lists use cursor pagination (`limit`, `after`) with deterministic ordering. Limits are capped and
  validated before query construction.
- `Accept: application/problem+json` is supported for all errors. Responses contain `type`, `title`,
  `status`, `detail`, `code`, `instance`, and non-sensitive `traceId`.
- Request IDs are accepted from trusted clients but replaced at the edge for public requests.
  Internal correlation values are propagated in traces and logs.

## Security controls

Bearer tokens use HTTPS only, have an explicit audience, issuer, expiry, scope, and key ID. Password
hashing uses Argon2id and never logs passwords or tokens. Refresh tokens are rotated and stored as
hashes. Public APIs are rate-limited by user, network, endpoint, and abuse risk; denied requests are
measured and audited where sensitive.

Game session credentials are opaque or signed DPoP-style capabilities with 300-second default TTL,
single session, single game/version, and explicit audience. They cannot be used for developer or
administrative endpoints. The server must call the platform introspection/validation contract
before accepting a player when offline signature verification is insufficient.

## Contract families

| Contract            | Canonical artifact                                                | Owner               |
| ------------------- | ----------------------------------------------------------------- | ------------------- |
| Package manifest    | [game-package.schema.json](../contracts/game-package.schema.json) | Publishing          |
| Server registration | [integration-contracts.md](integration-contracts.md)              | Hosting             |
| Session credentials | [integration-contracts.md](integration-contracts.md)              | Sessions            |
| Regions             | [regions.md](regions.md)                                          | Platform operations |
| REST                | [openapi.yaml](openapi.yaml)                                      | API owner           |

## Acceptance examples

- Unknown JSON request fields return `422 VALIDATION_FAILED`.
- Concurrent requests with the same financial or publication idempotency key execute once.
- A session token for game A is rejected by game B's endpoint with an auditable `403`.
- A request without membership in studio A returns the same `404` externally as a missing studio.
- Generated OpenAPI must match the committed document in CI.
