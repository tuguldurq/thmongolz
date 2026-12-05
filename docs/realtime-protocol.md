# Multiplayer and real-time protocol

## REST allocation lifecycle

1. A player creates a public or private lobby for an exact published game version and region.
2. Members join and report `READY`; private lobbies require the one-time invitation code.
3. The owner enqueues the lobby. The platform requires the manifest minimum player count and all
   active members to be ready.
4. A worker selects a healthy server with enough capacity for the exact game, version, and region.
5. The platform creates one authoritative game session per participant, marks the ticket `MATCHED`,
   and returns a short-lived, audience-bound credential through the session credential endpoint.
6. Servers introspect and consume each credential before accepting the player. Reuse returns `401`.

Queue tickets expire after three minutes. The worker reopens expired lobbies and removes unhealthy
servers from allocation after three missed heartbeat intervals.

## WebSocket connection

Endpoint:

```text
wss://platform.example/api/v1/realtime?token=<platform-access-token>
```

After connection, subscribe to an allocated session:

```json
{
  "event": "session.subscribe",
  "data": {
    "sessionId": "uuid"
  }
}
```

The gateway verifies the session participant, active game, active account, and session expiry. It
does not trust a client-supplied account ID.

## Event envelope

Client events accepted after subscription:

```json
{
  "event": "session.event",
  "data": {
    "sessionId": "uuid",
    "type": "player.move",
    "data": { "x": 10, "y": 24 }
  }
}
```

Server events:

```json
{
  "specVersion": 1,
  "type": "player.move",
  "id": "uuid",
  "occurredAt": "2026-12-06T00:00:00.000Z",
  "sequence": 42,
  "sessionId": "uuid",
  "accountId": "uuid",
  "data": { "x": 10, "y": 24 }
}
```

Accepted event types begin with `player.`, `turn.`, or `game.`. Server-assigned monotonically
increasing sequence numbers provide turn/event ordering. Redis pub/sub fanout keeps connected
clients synchronized across horizontally scaled API replicas.

## Security limits

- 16 KB maximum inbound WebSocket message.
- 30-second server ping; clients that do not answer are terminated.
- Session-scoped publish authorization on every message.
- JSON event payloads only; binary game simulation traffic remains on the dedicated server.
- Access tokens are only for the control-plane WebSocket. Dedicated servers receive separate
  300-second, server-audience credentials.
- Do not put a game session credential in logs, analytics, URLs, or browser local storage.
