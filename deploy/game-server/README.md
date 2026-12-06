# DigitalOcean game-server node

Target: `<game-server-ip>`.

## Bootstrap

```bash
export OPERATOR_IP='<your-public-ip>'
export AUTHORIZED_KEYS_FILE='/root/deploy-authorized-keys'
bash deploy/game-server/bootstrap-host.sh
```

Then sign in as `deploy`, copy the repository deployment folder or only this directory, and create:

```bash
cd /opt/themongolz-game
cp deploy/game-server/.env.example .env
chmod 600 .env
```

Set the image digest, API URL, region, game/version, server ID, capability, and approved game port.
The server capability comes from registration/orchestrator issuance and must be secret.

```bash
docker compose -f deploy/game-server/compose.yaml config
docker compose -f deploy/game-server/compose.yaml pull
docker compose -f deploy/game-server/compose.yaml up -d
docker compose -f deploy/game-server/compose.yaml ps
```

Verify heartbeat, session introspection, replay rejection, metrics, and a graceful drain through the
platform API before opening tester traffic. Never configure PostgreSQL, Redis, JWT signing, scanner,
or orchestrator administrator credentials on this host.
