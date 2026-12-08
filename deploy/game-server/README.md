# DigitalOcean game-server node

Target: `<game-server-ip>`.

## Bootstrap

```bash
export OPERATOR_IP='<your-public-ip>'
export AUTHORIZED_KEYS_FILE='/root/deploy-authorized-keys'
bash deploy/game-server/bootstrap-host.sh
```

Then sign in as `deploy`, clone the full repository, and create the game-server configuration:

```bash
cd /opt
git clone https://github.com/tuguldurq/thmongolz.git themongolz-game
cd /opt/themongolz-game
cp deploy/game-server/.env.example .env
chmod 600 .env
```

The full checkout is required because CI checks out the release commit and deploys with the Compose
file under `deploy/game-server`.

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

## GitHub Actions deployment

Pushing a semantic release tag, such as `v1.2.3`, runs the game-server deployment job when
`ENABLE_GAME_SERVER_DEPLOY` is `true`. The job is independent from control-plane deployment and uses
the GitHub environment `game-server-production`.

Configure these secrets in `game-server-production`:

| Secret                               | Value                                            |
| ------------------------------------ | ------------------------------------------------ |
| `GAME_SERVER_DEPLOY_HOST`            | Game-server hostname or public IP                |
| `GAME_SERVER_DEPLOY_USER`            | Deployment user, normally `deploy`               |
| `GAME_SERVER_DEPLOY_PORT`            | Optional SSH port; defaults to `22`              |
| `GAME_SERVER_DEPLOY_SSH_PRIVATE_KEY` | Unencrypted private key authorized for the user  |
| `GAME_SERVER_DEPLOY_KNOWN_HOSTS`     | Output of `ssh-keyscan` for the game-server host |

Configure these repository variables:

| Variable                        | Value                                                  |
| ------------------------------- | ------------------------------------------------------ |
| `ENABLE_GAME_SERVER_DEPLOY`     | `true` to enable deployment                            |
| `GAME_SERVER_DEPLOY_APP_DIR`    | Optional; defaults to `/opt/themongolz-game`           |
| `GAME_SERVER_PRODUCTION_RUNNER` | Optional self-hosted runner label with host SSH access |

The release workflow builds `ghcr.io/tuguldurq/thmongolz/game-server`, resolves its immutable digest,
and passes it to the game-server deployment. The host's `.env` retains its server ID, capability,
region, game/version IDs, API URL, and port. CI updates only `GAME_SERVER_IMAGE`, validates Compose,
pulls the immutable image, recreates the container, confirms it is running, and records the release under
`/opt/themongolz-game/releases`.

Do not reuse the control-plane SSH secrets for this environment.
