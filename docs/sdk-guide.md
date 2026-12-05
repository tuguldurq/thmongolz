# SDK integration guide

## JavaScript/TypeScript client

```ts
import { ThemongolzClient } from '@themongolz/sdk';

const client = new ThemongolzClient({ baseUrl: 'https://api.example.com/api/v1' });
const session = await client.login(email, password);
client.setSession(session);

const lobby = await client.createLobby({
  gameId,
  gameVersionId,
  regionId: 'sea-sin-1',
  visibility: 'PRIVATE',
  maxPlayers: 2,
});

await client.setReady(lobby.id, true);
const ticket = await client.enqueue(lobby.id);
```

The SDK refreshes a rejected access token once, rotates refresh tokens through the response callback,
and adds idempotency keys to matchmaking mutations.

For real-time control events:

```ts
const realtime = client.realtime();
await realtime.connect();
realtime.subscribe(sessionId);
realtime.on('turn.action', (event) => applyServerState(event.data));
realtime.publish('turn.action', { move: 2 });
```

## Generic dedicated server

```ts
import { ThemongolzServer } from '@themongolz/server-sdk';

const platform = new ThemongolzServer({
  apiBaseUrl: 'https://api.example.com/api/v1',
  serverId: process.env.SERVER_ID!,
  capabilitySecret: process.env.SERVER_CAPABILITY!,
});

platform.startHeartbeat(() => ({
  activeSessions: sessions.size,
  playerCount: players.size,
}));

const player = await platform.introspect(playerCredential);
```

Do not accept a player until introspection succeeds. Each credential is consumed once; reconnects
must request a new credential from the authenticated client.

## Unity

Import [packages/unity-sdk](../packages/unity-sdk) through Unity Package Manager. Use
`ThemongolzClient` for REST flows and `ThemongolzRealtimeClient` for WebSocket events. Drain
WebSocket events in `Update()` so scene state changes remain on the Unity main thread.

## Troubleshooting

- `401`: access/session token is expired, replayed, wrong-audience, or the account/game is suspended.
- `403`: studio/server capability or resource authorization failed.
- `404`: resource is absent or hidden because the caller is not authorized.
- `409`: lobby/queue state changed, duplicate idempotency request, or publication state is invalid.
- `503`/timeout from heartbeat or introspection: do not admit new players; retain current sessions
  and retry according to the server's configured backoff.
