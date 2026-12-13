# DigitalOcean control-plane deployment

This runbook deploys the website, API, PostgreSQL, Redis, migrations, and Caddy to one Ubuntu
Droplet. The application ports stay bound to `127.0.0.1`; Caddy is the only public application entry
point.

Do not use this Droplet for untrusted game binaries. Deploy the game server separately using the
[game-server guide](../game-server/README.md).

## 0. What you need

Before starting, have:

- one Ubuntu LTS Droplet, preferably 2 vCPU / 4 GB in `sgp1`;
- its public IPv4 address;
- an SSH key attached to the Droplet;
- the operator's current public IP;
- prebuilt API and web image references;
- optionally, DNS names for the web app and API.

Get the operator IP from the computer doing the deployment:

```bash
curl -4 https://api.ipify.org
```

Do not use `0.0.0.0/0` as the SSH source.

### Required values

You will configure two files in `/opt/themongolz`:

| File          | Purpose                                                     |
| ------------- | ----------------------------------------------------------- |
| `.env`        | Runtime application, PostgreSQL, and Redis secrets          |
| `.env.deploy` | Git ref, image references, domains, and deployment metadata |

The API and web images must already exist in a registry. For a release tag such as `v0.1.0`, the
GitHub Actions release workflow publishes:

```text
ghcr.io/tuguldurq/thmongolz/api:0.1.0
ghcr.io/tuguldurq/thmongolz/web:0.1.0
```

Prefer immutable image digests for routine production deployments:

```text
ghcr.io/tuguldurq/thmongolz/api@sha256:<digest>
ghcr.io/tuguldurq/thmongolz/web@sha256:<digest>
```

## 1. Bootstrap the Droplet as root

Connect with the root account only for initial setup:

```bash
ssh -i ~/digital-oceean root@<control-plane-ip>
```

Download the deployment scripts:

```bash
git clone https://github.com/tuguldurq/thmongolz.git /root/thmongolz
cd /root/thmongolz
```

Copy the SSH public keys installed by DigitalOcean so the `deploy` user receives the same access:

```bash
cp /root/.ssh/authorized_keys /root/deploy-authorized-keys
chmod 600 /root/deploy-authorized-keys
```

Run the bootstrap script:

```bash
export OPERATOR_IP='<operator-public-ip>'
export AUTHORIZED_KEYS_FILE='/root/deploy-authorized-keys'
sudo -E bash deploy/control-plane/bootstrap-host.sh
```

The script installs Docker, hardens SSH, creates `deploy`, configures UFW, and creates `/opt/themongolz`.
It also disables root SSH and password SSH.

**Keep the root session open.** In a second terminal, verify the new account:

```bash
ssh -i ~/digital-oceean deploy@<control-plane-ip>
docker info
docker compose version
```

If either command fails, do not close the root session. Fix the SSH key, Docker group membership, or
firewall first. If the Docker group was just added, reconnect:

```bash
exit
ssh -i ~/digital-oceean deploy@<control-plane-ip>
```

Once the `deploy` checks work, the root session can be closed.

## 2. Install the application checkout

Run as `deploy`. The bootstrap script creates `/opt/themongolz` but does not clone the application
there.

```bash
cd /opt
git clone https://github.com/tuguldurq/thmongolz.git themongolz
cd /opt/themongolz
```

If a failed clone already created files:

```bash
git remote -v
git status
```

Do not run the next copy command from `~`; the path must exist under
`/opt/themongolz/deploy/control-plane`.

## 3. Create configuration files

Copy the examples:

```bash
cd /opt/themongolz
cp deploy/control-plane/production.env.example .env
cp deploy/control-plane/.env.deploy.example .env.deploy
chmod 600 .env .env.deploy
```

Generate strong, URL-safe secrets:

```bash
openssl rand -hex 32  # JWT_SECRET
openssl rand -hex 32  # PostgreSQL password
openssl rand -hex 32  # Redis password
```

Edit runtime settings:

```bash
nano .env
```

At minimum, set:

```dotenv
NODE_ENV=production
PUBLIC_BASE_URL=https://api.example.com
PUBLIC_APP_URL=https://app.example.com
SESSION_COOKIE_SECURE=true
JWT_SECRET=<generated-jwt-secret>
POSTGRES_PASSWORD=<generated-postgres-password>
REDIS_PASSWORD=<generated-redis-password>
DATABASE_URL=postgresql://themongolz:<generated-postgres-password>@postgres:5432/themongolz?schema=public
REDIS_URL=redis://:<generated-redis-password>@redis:6379
BETA_MINIMUM_BUILD_TAG=<release-tag>
```

`POSTGRES_PASSWORD` must exactly match the password embedded in `DATABASE_URL`. The same rule applies
to `REDIS_PASSWORD` and `REDIS_URL`. Replace scanner and orchestrator values only when those services
are configured.

Edit release settings:

```bash
nano .env.deploy
```

Set:

```dotenv
DEPLOY_USER=deploy
APP_DIR=/opt/themongolz
GIT_REPOSITORY=https://github.com/tuguldurq/thmongolz.git
GIT_REF=<tag-or-commit>
WEB_DOMAIN=app.example.com
API_DOMAIN=api.example.com
ACME_EMAIL=operator@example.com
RELEASE_TAG=<release-tag>
API_IMAGE=ghcr.io/tuguldurq/thmongolz/api@sha256:<digest>
WEB_IMAGE=ghcr.io/tuguldurq/thmongolz/web@sha256:<digest>
CONTROL_PLANE_IP=<current-control-plane-ip>
GAME_SERVER_IP=<current-game-server-ip>
```

Never commit `.env` or `.env.deploy`.

If the images are private, authenticate Docker as `deploy` before deployment:

```bash
printf '%s' '<github-token>' | docker login ghcr.io -u '<github-user>' --password-stdin
```

Use a token with only package-read permission for the production host.

## 4. Validate without opening the application to the internet

Validate Compose:

```bash
cd /opt/themongolz
docker compose \
  -f compose.yaml \
  -f deploy/control-plane/compose.production.yaml \
  config --quiet
```

Deploy the containers and migrations:

```bash
bash deploy/control-plane/deploy.sh
```

The script:

1. checks out `GIT_REF`;
2. pulls the configured images;
3. applies database migrations;
4. starts the API and web services;
5. runs health verification;
6. records the release under `/opt/themongolz/releases`.

Do not interrupt a running migration.

If no domain is ready, validate locally through an SSH tunnel:

```bash
ssh -L 3000:127.0.0.1:3000 -L 3001:127.0.0.1:3001 \
  -i ~/digital-oceean deploy@<control-plane-ip>
```

On the operator computer, visit:

```text
http://127.0.0.1:3001
```

Check API readiness:

```bash
curl -fsS http://127.0.0.1:3000/api/v1/health/readiness
```

The application ports must not be changed to `0.0.0.0`.

## 5. Configure DNS and HTTPS

Create both DNS `A` records:

```text
app.example.com  -> <control-plane-ip>
api.example.com  -> <control-plane-ip>
```

Confirm DNS from the operator computer:

```bash
dig +short app.example.com
dig +short api.example.com
```

Only after both records return the Droplet IP, install and configure Caddy:

```bash
cd /opt/themongolz
sudo bash deploy/control-plane/install-caddy.sh
sudo bash deploy/control-plane/render-caddy.sh
```

Verify HTTPS and WebSocket-capable API routes:

```bash
curl -fsS https://api.example.com/api/v1/health/readiness
curl -I https://app.example.com
sudo systemctl status caddy --no-pager
```

## 6. Verify the deployment

Run the repository checks on the Droplet:

```bash
cd /opt/themongolz
bash deploy/control-plane/verify.sh
docker compose \
  -f compose.yaml \
  -f deploy/control-plane/compose.production.yaml \
  ps
```

Confirm database and Redis connectivity directly:

```bash
docker compose -f compose.yaml -f deploy/control-plane/compose.production.yaml \
  exec postgres pg_isready -U themongolz -d themongolz

docker compose -f compose.yaml -f deploy/control-plane/compose.production.yaml \
  exec redis redis-cli -a "$(
    sed -n 's/^REDIS_PASSWORD=//p' .env
  )" ping
```

Expected results are `accepting connections` and `PONG`.

## 7. Routine releases

Pushing a `v*` tag starts the GitHub Actions `Release and deploy` workflow. It publishes the API and
web images, records their immutable digests, and, when production deployment is enabled, connects to
the Droplet over SSH. Deployment tags must use semantic version format, such as `v1.2.3`. The
deployment job backs up PostgreSQL, updates the deployment references, runs migrations, starts the
services, and verifies local readiness.

Configure the GitHub `control-plane-production` environment with these secrets:

| Secret                   | Value                                              |
| ------------------------ | -------------------------------------------------- |
| `DEPLOY_HOST`            | Control-plane hostname or public IP                |
| `DEPLOY_USER`            | Deployment user, normally `deploy`                 |
| `DEPLOY_PORT`            | Optional SSH port; defaults to `22`                |
| `DEPLOY_SSH_PRIVATE_KEY` | Unencrypted private key authorized for `deploy`    |
| `DEPLOY_KNOWN_HOSTS`     | Output of `ssh-keyscan` for the control-plane host |

Set the repository variable `ENABLE_PRODUCTION_DEPLOY` to `true` to enable the deployment job.
Optionally set:

- `DEPLOY_APP_DIR` when the checkout is not `/opt/themongolz`;
- `PRODUCTION_RUNNER` to a self-hosted runner label that can reach the Droplet.

The control-plane firewall must allow SSH from the selected runner. Prefer a self-hosted runner in a
trusted network over opening port 22 to every GitHub-hosted runner. The `deploy` account must already
have read access to GHCR so Docker can pull private images.

To release manually without GitHub CD, follow the existing flow:

1. Publish and test immutable API/web images.
2. Back up the database.
3. Update `GIT_REF`, `RELEASE_TAG`, `API_IMAGE`, and `WEB_IMAGE` in `.env.deploy`.
4. Run:

   ```bash
   cd /opt/themongolz
   bash deploy/control-plane/backup-database.sh
   bash deploy/control-plane/deploy.sh
   ```

5. Run an external health request and the release smoke test:

   ```bash
   bash deploy/control-plane/verify.sh
   npm run launch:smoke
   ```

Release records are stored in `/opt/themongolz/releases`.

## Backup, restore test, and rollback

Create a PostgreSQL backup:

```bash
cd /opt/themongolz
bash deploy/control-plane/backup-database.sh
```

Test a backup in a separate restore-test database:

```bash
bash deploy/control-plane/restore-test.sh \
  /opt/themongolz/backups/<backup-file>.dump.gz
```

Do not restore over the live database during a routine rollback. Restore to production only as an
approved data-recovery operation.

To roll application images back to a previous release record:

```bash
ls -1 /opt/themongolz/releases
bash deploy/control-plane/rollback.sh \
  /opt/themongolz/releases/<release>.env
```

## Troubleshooting

### `cannot stat 'deploy/control-plane/.env.deploy.example'`

You are not in `/opt/themongolz`, or the repository was never cloned:

```bash
pwd
cd /opt/themongolz
ls deploy/control-plane/.env.deploy.example
```

If `/opt/themongolz` is empty, clone the repository as `deploy`, as described in step 2.

### `Permission denied` while accessing Docker

Reconnect after bootstrap so the `docker` group membership is loaded:

```bash
exit
ssh -i ~/digital-oceean deploy@<control-plane-ip>
```

### An image cannot be pulled

Check the reference and registry authentication:

```bash
docker pull "$(
  sed -n 's/^API_IMAGE=//p' /opt/themongolz/.env.deploy
)"
```

Private GHCR images require a read token on the Droplet.

### PostgreSQL or API is unhealthy

```bash
cd /opt/themongolz
docker compose -f compose.yaml -f deploy/control-plane/compose.production.yaml ps
docker compose -f compose.yaml -f deploy/control-plane/compose.production.yaml \
  logs --tail=200 postgres migrate api
```

Recheck that the URL passwords and Compose passwords match in `.env`.

### The SSH connection times out

Get the current operator IP and add it to the DigitalOcean Cloud Firewall and UFW SSH rule. Also verify
port 22 before debugging keys:

```bash
nc -vz -G 10 <control-plane-ip> 22
```

### Ports that must remain private

Do not expose these publicly:

- `3000` API;
- `3001` web;
- `5432` PostgreSQL;
- `6379` Redis;
- Docker management ports.

Public control-plane ingress should be limited to SSH from the operator IP and HTTP/HTTPS.
