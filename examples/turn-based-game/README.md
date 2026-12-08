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

## DigitalOcean game-server image

Build the reference game-server image from the repository root:

```bash
docker build \
  -f examples/turn-based-game/Dockerfile \
  -t ghcr.io/tuguldurq/thmongolz/game-server:v0.1.0 \
  .
```

The container listens for TCP connections on `GAME_SERVER_PORT` (default `7777`) and provides:

- `GET /health`;
- `POST /sessions/accept`;
- `GET /sessions/:sessionId`;
- `POST /sessions/:sessionId/moves`.

The release workflow builds and publishes this image automatically. To publish it manually:

```bash
docker push ghcr.io/tuguldurq/thmongolz/game-server:v0.1.0
docker buildx imagetools inspect ghcr.io/tuguldurq/thmongolz/game-server:v0.1.0
```

The GitHub deployment job resolves the published image to its immutable digest and updates
`GAME_SERVER_IMAGE` on the Droplet.

Required runtime environment variables are `API_URL`, `SERVER_ID`, and `SERVER_CAPABILITY`. The
`GAME_SERVER_PORT` and `GAME_HEALTH_INTERVAL_SECONDS` variables are optional and default to `7777`
and `90`.
