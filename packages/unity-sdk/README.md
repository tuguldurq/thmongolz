# The Mongolz Unity SDK

Install with Unity Package Manager using the repository path:

```text
/path/to/themongolz/packages/unity-sdk
```

Requires Unity 2022.3 or later and `com.unity.nuget.newtonsoft-json`.

The package exposes `ThemongolzClient`, typed request DTOs, bearer-token storage hooks, lobby and
matchmaking methods, session credentials, and a reconnecting WebSocket transport. Store refresh
tokens through platform-secure storage; never embed them in a game package.

## Threading

Unity HTTP calls use `Task<T>` and do not capture a game-thread context. WebSocket events are queued
and drained with `DrainEvents()` on the Unity main thread.

## Basic flow

1. Configure `ApiBaseUrl` and the game/version IDs.
2. Register or login, then create/join a lobby.
3. Mark members ready and enqueue matchmaking.
4. Poll ticket status until `MATCHED`.
5. Request session credentials and connect the engine-specific dedicated server.
6. Connect `RealtimeClient` for control-plane turn/presence events.

See the sample under `Samples~/TurnBasedClient`.
