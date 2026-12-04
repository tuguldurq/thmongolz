# Server, package and session contracts

## Game package format

A package is an immutable archive accompanied by `manifest.json`, which is validated against
[game-package.schema.json](../contracts/game-package.schema.json). The archive and manifest are
uploaded separately to pre-signed object-storage destinations, then queued for validation.

Package rules:

1. Reject archives larger than the current configured quota before upload completion.
2. Reject path traversal, absolute paths, symlinks, device files, duplicate normalized names,
   encrypted entries, and executable formats not permitted by the declared target.
3. Require SHA-256 over the exact archive bytes and every declared launch asset.
4. Permit one `browser`, `downloadable-client`, or `dedicated-server` artifact per explicit target.
5. Preserve content hashes, scanner versions/results, validator version, and request ID.
6. Publication requires `validated` state; no artifact is deployed directly from an upload URL.

## External server registration

Registration request:

```json
{
  "gameId": "uuid",
  "gameVersion": "1.2.0",
  "regionId": "sea-sin-1",
  "endpoint": "wss://game.example.net:443",
  "capabilities": ["realtime-ws", "turn-based"],
  "callbackUrl": "https://game.example.net/platform/callback",
  "maxPlayers": 64,
  "proofOfControl": "single-use challenge response"
}
```

The platform validates the developer's game ownership, endpoint DNS/IP restrictions, TLS
certificate, proof of control, advertised region, protocol capabilities, game-version compatibility,
and a health handshake. Private, loopback, link-local, cloud metadata, and internal platform
addresses are forbidden. Responses contain an opaque `serverId`, a hashed registration capability,
one-time capability secret, 90-second heartbeat interval, and health callback rules.

The registration secret is shown once, has a rotation endpoint, and authorizes only:

- this server's heartbeat;
- session credential validation for this server;
- lifecycle callbacks for sessions assigned to this server.

## Platform-issued session credential

Credential claims:

| Claim               | Requirement                                    |
| ------------------- | ---------------------------------------------- |
| `iss`               | The production platform issuer for this region |
| `aud`               | Exact registered server ID                     |
| `sub`               | Opaque account identifier                      |
| `gameId`            | Exact game                                     |
| `versionId`         | Exact immutable game version                   |
| `sessionId`         | Exact network session                          |
| `regionId`          | Allocation region                              |
| `iat`, `nbf`, `exp` | Default maximum lifetime 300 seconds           |
| `jti`               | Unique identifier for replay/audit checks      |

Servers reject if the game/version/server/audience differs, the TTL is exceeded, the player or game
is suspended, the session is not active, or the `jti` has already been consumed when one-use policy
is active. Introspection responses never include player email or studio secrets.

## Health and lifecycle callback

Server heartbeat includes `serverId`, version, clock, active sessions, player count, configured
maximum, CPU percentage, memory bytes, and a server-local incident nonce. A server is considered
unhealthy after three missed 90-second intervals and is removed from allocation; existing sessions
use drain or forced shutdown policy configured by the game.
