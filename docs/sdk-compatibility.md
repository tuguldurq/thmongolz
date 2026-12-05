# SDK and API compatibility

## Versioning policy

- Platform REST uses `/api/v1`; WebSocket protocol envelopes declare `specVersion`.
- The TypeScript and Unity packages use semantic versioning independently from the platform image.
- Patch releases may fix defects without changing request/response behavior.
- Minor releases may add optional request fields, response fields, event types, and SDK methods.
- Major releases are required for removed/renamed operations, required request fields, incompatible
  response shapes, or realtime envelope semantics.
- Deprecations must be documented with an announced sunset and retained for at least one minor
  release where operationally practical.

## Support matrix

| Client                   | API v1 | Realtime spec 1 | Runtime baseline          |
| ------------------------ | ------ | --------------- | ------------------------- |
| `@themongolz/sdk`        | 1.x    | 1               | Node 20+, modern browsers |
| `@themongolz/server-sdk` | 1.x    | N/A             | Node 20+                  |
| `com.themongolz.sdk`     | 1.x    | 1               | Unity 2022.3+             |

New SDK minor versions are tested against the checked-in OpenAPI and realtime protocol. CI executes
client and server SDK contract/unit suites plus the reference example. Published artifacts must
include changelog entries, API version, supported Node/Unity ranges, and WebSocket spec versions.

## Security compatibility

- SDKs never log credentials, refresh tokens, capability secrets, or game-session tokens.
- Browser clients keep secrets outside local storage. Web hosts should use server-side HTTP-only
  cookies as demonstrated by the Phase 2 frontend.
- Unity integrations use platform secure storage; the SDK accepts session state injection rather
  than prescribing plaintext storage.
- Server capabilities are never embedded in client game packages. The dedicated server receives
  them through deployment secrets.
- Session credentials remain short-lived, server-bound, and one-use; clients must request a fresh
  credential after rejection.

## Integration breaking-change checklist

1. Add a new API major and retain the prior route during migration.
2. Increment the WebSocket `specVersion` if envelope semantics change.
3. Produce compatibility notes for JS/TS, Unity, and generic server integrations.
4. Run the TypeScript SDK suites, Unity compile/sample gate, and reference game tests.
5. Publish a migration guide with old/new DTOs and a rollback procedure.
