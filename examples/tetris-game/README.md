# Independent Tetris

Standalone browser falling-block game with no imports from the platform or control plane.

## Development

```bash
cd examples/tetris-game
npm run dev
```

Open `http://127.0.0.1:4173`.

## Validate

```bash
npm test
npm run build
```

## Create an upload package

First create the Tetris game in the platform dashboard. Then use that game UUID:

```bash
npm run package -- 00000000-0000-4000-8000-000000000000
```

The command creates:

- `upload/tetris-1.1.0.zip` — upload this in **Upload game version**
- `upload/manifest.json` — paste its contents into **Package manifest JSON**

For the next release, change `version` in `package.json` before rebuilding.

## To do

- ranking system
- create a lobby, lobby invite via code, ready to play in lobby, play in lobby (public, private)
- 1v1, ..., NvN
- league = ranking play
