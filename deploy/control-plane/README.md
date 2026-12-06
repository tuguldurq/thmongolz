# DigitalOcean control-plane deployment

Target: `<control-plane-id>` (Singapore control plane).

## Preparation

1. Add your operator public IP to the command environment. Never use `0.0.0.0/0` for SSH.
2. Copy `deploy/control-plane/.env.deploy.example` to `.env.deploy` in the checkout.
3. Copy `production.env.example` to `/opt/themongolz/.env` on the Droplet and replace all secrets.
4. Choose `WEB_DOMAIN`, `API_DOMAIN`, and `ACME_EMAIL`.
5. Create immutable API/web images and fill `API_IMAGE`/`WEB_IMAGE` before deploy.

## Host bootstrap

Run as root through the DigitalOcean console or initial SSH session:

```bash
export OPERATOR_IP='<your-public-ip>'
export AUTHORIZED_KEYS_FILE='/root/deploy-authorized-keys'
bash deploy/control-plane/bootstrap-host.sh
```

Test a new SSH session as `deploy` before closing the root session.

## First deploy

```bash
cd /opt/themongolz
cp deploy/control-plane/.env.deploy.example .env.deploy
cp deploy/control-plane/production.env.example .env
chmod 600 .env .env.deploy

# Edit both files and set domains/images/release tag/secrets.
sudo bash deploy/control-plane/install-caddy.sh
sudo bash deploy/control-plane/render-caddy.sh
bash deploy/control-plane/deploy.sh
bash deploy/control-plane/verify.sh
```

The deploy script requires prebuilt image references. It does not build on the Droplet, mutate
migrations, or claim a production readiness state.

If you do not have a domain yet, do not run `render-caddy.sh`. Keep the control plane bound to
`127.0.0.1`, validate via SSH port-forwarding, then add DNS/domains before external traffic:

```bash
ssh -L 3000:127.0.0.1:3000 -L 3001:127.0.0.1:3001 deploy@<control-plane-ip>
```

Visit `http://127.0.0.1:3001` locally. Do not expose HTTP directly by changing the Compose port to
`0.0.0.0` without the HTTPS reverse proxy.

## Routine release

1. Update `.env.deploy` with immutable image references and Git ref.
2. Keep release records from `/opt/themongolz/releases`.
3. Run `bash deploy/control-plane/deploy.sh`.
4. Verify `bash deploy/control-plane/verify.sh` and external TLS/launch smoke.

## Backup and rollback

```bash
bash deploy/control-plane/backup-database.sh
bash deploy/control-plane/restore-test.sh /opt/themongolz/backups/<file>.dump.gz
bash deploy/control-plane/rollback.sh /opt/themongolz/releases/<release>.env
```

Restore testing uses an isolated database. Do not restore over the live database without an approved
incident/recovery decision.
