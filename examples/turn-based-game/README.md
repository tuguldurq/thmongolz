# Turn-based reference game

This example verifies the Phase 4 generic server and TypeScript client contracts. The server accepts
a platform-issued player credential through `@themongolz/server-sdk` and runs a deterministic race.
Only the active player can move, each move advances 1–3 spaces, and the server publishes the winner.

The control-plane client uses `@themongolz/sdk` for login, lobby, matchmaking, session credentials,
and ordered `turn.action` WebSocket events. Production game simulation traffic belongs on the
dedicated server rather than the JSON control-plane gateway.

```bash
npm install
npm run check
```

Run the browser integration demo:

```bash
npm run dev
```

Open `http://localhost:3100`. The demo proxies `/api` to the local platform and walks through login,
lobby creation, readiness, matchmaking, session credential issuance, and realtime turn events.

Package a real implementation with this manifest shape:

- `kind`: `dedicated-server`
- `multiplayer.mode`: `turn-based`
- `multiplayer.protocol`: `websocket`
- `multiplayer.serverAuthority`: `true`

Use the exact published `gameId` and immutable `gameVersionId` returned by the publishing API.
