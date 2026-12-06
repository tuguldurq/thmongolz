# **Multiplayer Game Platform — 12-Month Project Plan**

Based on the architecture and business decisions we've established, I recommend building the platform incrementally, starting with a functional multiplayer game ecosystem and expanding into an engine-agnostic game publishing and monetization platform.

# **Project overview**

Development duration

# **12 months**

Initial concurrency target

# **500 CCU**

Target market

**Asia**

Development model

**Self-development**

**Core product decisions**

- Engine support: Unity, Unreal, Godot, custom engines.
- Execution: Browser and downloadable games.
- Gameplay: Real-time and turn-based multiplayer.
- Hosting: Platform-hosted and developer-managed external game servers.
- Monetization: All supported models.
- SDK: JavaScript/Web SDK and native engine SDKs.
- Developer hosting payments: Free, paid and usage-based.
- Initial release posture: 12-month public beta for a solo developer; advanced ecosystem features follow after beta.

## **Cross-cutting execution requirements**

Security, observability, accessibility, compliance and requirement traceability are continuous activities, not work reserved for a single testing phase.

For every phase:

- Link implementation work to the applicable FR, NFR and business-rule IDs in `README.md`.
- Add focused unit and integration tests with each deliverable.
- Record authentication, authorization, administrative and financial operations in auditable logs.
- Review new external interfaces for API versioning, request validation, rate limiting and secret management.
- Run static analysis, dependency scanning and package/build scanning in CI.
- Track centralized logs, metrics and traces from development onward.
- Test English first, with localization, multi-currency and local-time presentation designed in rather than bolted on later.
- Treat WCAG 2.2 AA as the player-facing interface target.

## **1. Product development roadmap**

The project is divided into eight phases.

## **Phase 1 — Foundation and architecture**

Month 1

Weeks 1–4

**Objective:** Establish the technical foundation.

Tasks:

- [x] Finalize functional and non-functional requirements — [requirements baseline](REQUIREMEND.md).
- [x] Design system architecture and service boundaries — [architecture and ADRs](docs/architecture.md).
- [x] Design PostgreSQL database schema — [database design](docs/database.md) and [migration](prisma/migrations/202612050001_phase1_foundation/migration.sql).
- [x] Set up Git repository and CI/CD — [quality pipeline](.github/workflows/ci.yml) and [release pipeline](.github/workflows/release.yml).
- [x] Set up reproducible development, staging and production environment contracts — [local Compose](compose.yaml), [operations and promotion baseline](docs/operations.md), and protected release environment.
- [x] Establish API standards and authentication — [API standards](docs/api-standards.md) and [generated OpenAPI](docs/openapi.yaml).
- [x] Define game package format and SDK contracts — [integration contracts](docs/integration-contracts.md) and [package schema](contracts/game-package.schema.json).
- [x] Define platform/self-hosted server registration, regions and short-lived session credentials — [contracts](docs/integration-contracts.md) and [regions](docs/regions.md).
- [x] Define threat models, authorization boundaries and game-server isolation controls — [threat model](docs/threat-model.md) and [isolation design](docs/game-server-isolation.md).
- [x] Create an FR/NFR-to-test traceability matrix with measurable acceptance tests — [traceability matrix](docs/traceability.md).
- [x] Select privacy, payment, age-safety and data-retention baselines for initial Asian launch regions — [compliance and retention baseline](docs/compliance-retention.md).

**Deliverables:**

- [x] Architecture documentation — [docs/architecture.md](docs/architecture.md).
- [x] Database ERD — [docs/database.md](docs/database.md).
- [x] API specification — [docs/openapi.yaml](docs/openapi.yaml) and [docs/api-standards.md](docs/api-standards.md).
- [x] Development environment — [README setup](README.md), [.env.example](.env.example), and [compose.yaml](compose.yaml).
- [x] Initial CI/CD pipeline — [.github/workflows/ci.yml](.github/workflows/ci.yml) and [.github/workflows/release.yml](.github/workflows/release.yml).
- [x] Threat model and isolation design — [docs/threat-model.md](docs/threat-model.md) and [docs/game-server-isolation.md](docs/game-server-isolation.md).
- [x] Requirements traceability matrix — [docs/traceability.md](docs/traceability.md).
- [x] Regional compliance and data-retention checklist — [docs/compliance-retention.md](docs/compliance-retention.md).

Phase 1 verification completed 2026-12-05: `npm run check`, application build, OpenAPI generation,
container build/start, PostgreSQL migration and idempotent rerun, PostgreSQL/Redis readiness,
request-correlation, Prometheus scrape, Redis-backed rate limiting, and audit append-only controls
all passed. Launch-region legal approval and managed cloud resource provisioning remain explicit
beta launch gates rather than implied by this foundation.

## **Phase 2 — Core platform backend**

Month 2–3

**Objective:** Build the central platform services.

Tasks:

- [x] User registration and authentication — [identity service](src/auth/identity.service.ts).
- [x] User profiles and developer accounts — [profile API](src/auth/auth.controller.ts) and
      [studio service](src/studios/studio.service.ts).
- [x] Role-based access control — [studio access](src/studios/studio-access.service.ts) and
      [authentication guard](src/auth/auth.guard.ts).
- [x] Game registration and management — [publishing service](src/publishing/publishing.service.ts).
- [x] Game version management — [publishing service](src/publishing/publishing.service.ts).
- [x] Game package upload and storage — [package storage](src/publishing/package-storage.service.ts).
- [x] Malware and suspicious-file scanning integration for uploaded packages —
      [package scanner](src/publishing/package-scanner.service.ts) and
      [scanner operations](docs/operations.md).
- [x] Game publishing and approval workflow —
      [publishing workflow](src/publishing/publishing.service.ts) and
      [approval workflow](src/admin/admin.service.ts).
- [x] Moderation, game suspension and account suspension workflows —
      [moderation service](src/admin/admin.service.ts).
- [x] Public game catalog and search — [publishing service](src/publishing/publishing.service.ts).
- [x] Developer dashboard APIs — [studio API](src/studios/studio.controller.ts) and
      [publishing API](src/publishing/publishing.controller.ts).
- [x] Platform, finance and support administrator APIs with resource-level authorization —
      [administrator API](src/admin/admin.controller.ts).
- [x] Immutable audit records for sensitive administrative operations —
      [audit service](src/common/audit/audit.service.ts) and
      [database constraints](prisma/migrations/202612050001_phase1_foundation/migration.sql).
- [x] Browser compatibility and accessibility baselines — [docs/accessibility.md](docs/accessibility.md).

**Deliverables:**

- [x] Working backend.
- [x] Developer portal APIs.
- [x] Game publishing functionality.
- [x] Game catalog.
- [x] Production frontend — [web application](web) and [frontend architecture](docs/frontend.md).
- [x] Requirement mapping and acceptance evidence —
      [requirements baseline](REQUIREMEND.md) and [traceability matrix](docs/traceability.md).

### Phase 2 frontend acceptance scope

- [x] Responsive dark player catalog and published-game detail — `FR-086`, `FR-087`, `NFR-005`.
- [x] Registration, authentication, profile, recovery and email verification UI —
      `FR-001`, `FR-003`–`FR-005`.
- [x] Studio, team invitation and RBAC-aware developer workspace — `FR-006`, `FR-009`, `FR-010`.
- [x] Game registration, metadata, package upload, versions and publication controls —
      `FR-011`–`FR-016`, `FR-018`–`FR-022`.
- [x] Platform, finance and support administration interface — `FR-140`–`FR-148`.
- [x] HTTP-only sessions, automatic refresh, CSP and tenant-scoped API proxying —
      `NFR-023`–`NFR-027`, `BR-010`.
- [x] Independent production image, Compose health checks and CI/release gates — `NFR-039`,
      `NFR-041`, `NFR-042`.

Phase 2 verification completed 2026-12-05: formatting, lint, strict type checks, 17 focused/unit
tests, three forward migrations plus idempotent reruns, production build/OpenAPI generation, container
rebuild/readiness, and a live registration → studio → package scan → review → publication → catalog
workflow passed. Publication replay with the same idempotency key returned the original response.
Production requires a managed package scanner endpoint/token and a persistent package storage volume.
The Phase 2 frontend is implemented in [web/](web) with public catalog, authentication, developer
workspaces, package publishing controls, administration review, HTTP-only session cookies, automatic
refresh, independent Docker deployment, and the architecture documented in
[docs/frontend.md](docs/frontend.md).

## **Phase 3 — Multiplayer infrastructure**

Month 3–4

**Objective:** Implement multiplayer session management.

Tasks:

- [x] Matchmaking service — [matchmaking service](src/multiplayer/matchmaking.service.ts).
- [x] Lobby and room management — [lobby service](src/multiplayer/lobby.service.ts).
- [x] Player session management — [session credentials](src/multiplayer/session-token.service.ts).
- [x] WebSocket gateway — [real-time gateway](src/multiplayer/realtime.gateway.ts).
- [x] Real-time messaging — [real-time service](src/multiplayer/realtime.service.ts).
- [x] Turn-based game communication — [protocol contract](docs/realtime-protocol.md).
- [x] Dedicated game-server orchestration — [server service](src/multiplayer/server.service.ts).
- [x] Server health monitoring — [heartbeat and stale-health controls](src/multiplayer/server.service.ts).
- [x] Region selection and server allocation — [allocation workflow](src/multiplayer/matchmaking.service.ts).

**Deliverables:**

- [x] Functional multiplayer infrastructure.
- [x] Matchmaking.
- [x] Lobby system.
- [x] First dedicated server registration, health, and provisioning adapter.
- [x] External/self-hosted server registration and validation.
- [x] Session token validation at dedicated-server introspection.
- [x] Baseline protocol and sequence measurements; Phase 7 load testing remains required for sustained
      p95 targets.

Phase 3 verification completed 2026-12-06: strict type/lint checks, 16 backend tests, four forward
migrations plus idempotent reruns, production/OpenAPI builds, and a live two-player flow passed.
The flow covered lobby readiness, queue allocation, exact game/version/region server selection,
short-lived credential issuance, one-time introspection, replay rejection, and WebSocket event
delivery with server-assigned sequence 1. Production requires configured orchestrator credentials,
TLS/WSS at the edge, managed DNS/certificate controls, and a configured server-capacity policy.

## **Phase 4 — SDK and game integration**

Month 5–6

**Objective:** Allow external developers to integrate games.

Tasks:

- [x] JavaScript/TypeScript SDK — [packages/sdk](packages/sdk).
- [x] Unity C# SDK — [packages/unity-sdk](packages/unity-sdk).
- [x] Generic custom-engine/server integration — [server SDK](packages/server-sdk).
- [x] Authentication SDK — [client SDK authentication](packages/sdk/src/client.ts).
- [x] Lobby and matchmaking SDK — [client SDK](packages/sdk/src/client.ts).
- [x] Player presence and messaging — [real-time client](packages/sdk/src/realtime.ts).
- [x] Game server SDK — [server SDK](packages/server-sdk/src/server-client.ts).
- [x] Example multiplayer game — [turn-based reference](examples/turn-based-game).
- [x] SDK documentation and integration guides — [SDK guide](docs/sdk-guide.md).
- [x] API versioning and compatibility policy — [compatibility policy](docs/sdk-compatibility.md).
- [x] Automated SDK contract and example-project tests — package suites and CI gates.

**Deliverables:**

- [x] First SDK release.
- [x] Unity integration sample.
- [x] Browser/generic multiplayer reference.
- [x] Developer integration documentation.
- [x] Custom-engine integration guide.

Phase 4 verification is owned by the client SDK, server SDK, reference-game suites, Unity package
structure/sample review, generated API contract, and CI. Unreal/Godot SDKs and additional reference
games remain post-beta according to the scope boundary.

Phase 4 verification completed 2026-12-06: JavaScript and server SDK type/tests/builds, authoritative
turn-based example tests, browser demo Vite build/runtime, platform/frontend regression suites,
OpenAPI generation, dependency audits with zero vulnerabilities, Compose validation, and API/web
production image builds all passed.

**Deferred to post-beta ecosystem expansion:**

- Production Unreal Engine SDK.
- Production Godot SDK.

Prototypes for Unreal and Godot may be completed in Months 7–11 only when the beta-critical path remains on schedule. The 3+ integration milestone is met at beta by JavaScript/browser, Unity and the documented generic custom-engine integration.

## **Phase 5 — Game runtime and hosting**

Month 7–8

**Objective:** Build the game execution and hosting platform.

Tasks:

- [x] Browser game runtime metadata and secure launch records —
      [hosting runtime launch](src/hosting/hosting.service.ts).
- [x] Downloadable game runtime metadata and compatibility checks —
      [runtime launch controls](src/hosting/hosting.service.ts).
- [x] Dedicated server deployment contract — [server provisioning](src/multiplayer/server.service.ts)
      and [hosting contract](docs/hosting.md).
- [x] External game-server monitoring and authenticated lifecycle callbacks —
      [server service](src/multiplayer/server.service.ts) and
      [hosting controller](src/hosting/hosting.controller.ts).
- [x] Declarative containerized runtime profiles — [hosting resource model](src/hosting/hosting.types.ts)
      and [runtime isolation](docs/game-server-isolation.md).
- [x] Automated server allocation — [matchmaking allocator](src/multiplayer/matchmaking.service.ts).
- [x] Policy-based autoscaling — [autoscaling service](src/hosting/autoscaling.service.ts).
- [x] Server lifecycle management — [hosting lifecycle service](src/hosting/hosting.service.ts).
- [x] CPU, memory, process, storage and bandwidth limits —
      [hosting DTOs](src/hosting/hosting.dto.ts) and [package resources](src/publishing/package-manifest.ts).
- [x] Game isolation and network security profile —
      [isolation design](docs/game-server-isolation.md).
- [x] Logs, health and server usage metrics — [server health](src/multiplayer/server.service.ts)
      and [metering service](src/hosting/metering.service.ts).
- [x] Egress controls, metadata restrictions and non-privileged containers —
      [runtime profile enforcement](src/hosting/hosting.service.ts).
- [x] Short-lived capabilities, secret rotation and drain lifecycle —
      [server capability rotation](src/multiplayer/server.service.ts).
- [x] Graceful shutdown and session draining — [drain workflow](src/hosting/hosting.service.ts).
- [x] Hosting usage metering tied to authenticated heartbeat source events —
      [metering service](src/hosting/metering.service.ts) and
      [hosting migration](prisma/migrations/202612060002_phase5_hosting/migration.sql).

**Deliverables:**

- [x] Automated game hosting control plane.
- [x] Browser/downloadable runtime launch contract.
- [x] Dedicated server management.
- [x] Developer hosting controls — [hosting dashboard](web/app/dashboard/hosting/page.tsx).
- [x] Platform-hosted and external-server deployment guidance —
      [hosting guide](docs/hosting.md) and [runtime isolation](docs/game-server-isolation.md).

Phase 5 verification covers hosting plan/quota enforcement, runtime-policy translation, lifecycle
callbacks, autoscaling decisions, heartbeat-sourced metering, drain idempotency, production/OpenAPI
builds, dependency audits, API/frontend tests, and API/web image builds. Actual managed-cluster
admission and runtime isolation remain verified by the configured orchestrator rather than simulated
inside the control plane.

Phase 5 verification completed 2026-12-06: five Phase 5 checks plus 20 total backend tests, frontend
tests/build, six migration checks including reruns, OpenAPI generation, and a live controlled
orchestrator flow passed. The live flow verified policy/resource translation, provisioning, lifecycle
transition, 12,345-byte interval heartbeat metering, aggregated usage, and an orchestrator-backed
idempotent drain. Production dependency audits and API/web images also passed.

## **Phase 6 — Monetization and billing**

Month 9

**Objective:** Implement the commercial platform.

Tasks:

- Developer subscription plans.
- Free and paid hosting plans.
- Usage-based billing.
- Game purchases.
- In-game purchases.
- Virtual currency and wallet.
- Platform transaction fees.
- Revenue sharing.
- Developer earnings dashboard.
- Payment history and invoices.
- Refund and transaction management.
- Payment dispute workflows and configurable platform commissions.
- Idempotency keys, verified payment webhooks and decimal-safe monetary calculations.
- Versioned pricing and revenue-share rules.
- Immutable billing records with auditable adjustment entries.
- Reconciliation against payment-provider records.
- Spending limits, usage alerts, and auditable refund/payout approvals for finance administrators.
- Multiple-currency price storage and recorded conversion rates/timestamps.

**Deliverables:**

- Billing engine.
- Monetization services.
- Developer revenue dashboard.
- Platform commission system.
- Reconciled transaction and revenue-sharing reports.

## **Phase 7 — Security, scaling and testing**

Month 10–11

**Objective:** Prepare for production traffic.

Tasks:

- Load testing.
- 500 CCU capacity testing.
- API security testing.
- Game-server isolation testing.
- Anti-cheat architecture.
- Rate limiting.
- DDoS protection.
- Database optimization.
- Backup and disaster recovery.
- Monitoring and alerting.
- Failover testing.
- End-to-end regional connection and region-preference testing.
- Automated backup restoration and disaster-recovery exercises.
- Privacy export/deletion, retention and consent workflow verification.
- Accessibility and supported-browser regression testing.
- Financial idempotency, reconciliation and duplicate-webhook testing.
- Tenant isolation, external-server authorization and anti-abuse testing.
- RPO ≤ 15 minutes, RTO ≤ 4 hours, 99.9% service availability and p95 API latency checks.

**Deliverables:**

- Production-ready infrastructure.
- Load-test reports.
- Security assessment.
- Operational documentation.
- Backup/restore and disaster-recovery report.
- Requirement-to-test traceability report.

## **Phase 8 — Beta launch**

Month 12

**Objective:** Launch the first public version.

Tasks:

- [x] Recruit initial game developers — [beta application flow](web/app/beta/page.tsx).
- [x] Publish initial games — existing publishing and approval workflow; initial catalog depends on
      reviewed beta content rather than seeded demonstration data.
- [x] Onboard beta testers — [application API](src/beta/beta.controller.ts) and beta page.
- [x] Monitor game-server performance — health, metrics, hosting dashboard and metering from Phases 3/5.
- [ ] Test payments and billing — deferred with Phase 6; no payment functionality is enabled.
- [x] Verify support and moderation workflows; finance is explicitly deferred with Phase 6.
- [x] Verify platform-hosted and self-hosted server onboarding through Phase 3/5 workflows.
- [x] Collect developer feedback — [feedback form](web/app/dashboard/feedback/page.tsx).
- [x] Fix critical issues — tracked through CI, launch smoke, feedback and incident workflow.
- [x] Launch a controlled technical beta; unrestricted public/commercial launch remains blocked.

**Deliverables:**

- [x] Controlled technical-beta platform — [beta landing page](web/app/beta/page.tsx).
- [x] Developer onboarding — [beta launch guide](docs/beta-launch.md).
- [x] Initial game catalog capability — catalog and publishing workflows are available to approved
      beta games.
- [x] Production monitoring baseline — [operations](docs/operations.md) and launch smoke.
- [x] Launch report — [docs/launch-report.md](docs/launch-report.md).
- [x] Known limitations and post-beta Unreal/Godot roadmap — [launch guide](docs/beta-launch.md).

Phase 8 is marked complete only as a **technical beta**, not a commercial production launch. The
machine-readable [launch readiness endpoint](src/beta/beta.controller.ts) reports Phase 6
monetization, Phase 7 load/isolation certification, and regional compliance as blocking/deferred.

Phase 8 verification completed 2026-12-06: 23 backend tests, frontend and SDK/reference suites, seven
migrations with reruns, OpenAPI generation, API/web/reference builds, dependency audits, and a live
technical-beta application + launch-smoke flow passed. Readiness correctly remained `false` with four
blocking gates, including deferred Phase 6/7 work and unapproved regional/orchestrator certification.

## DigitalOcean technical-beta deployment runbook

Repository deployment automation is prepared in [deploy/](deploy). It targets control-plane
Droplet `<server-ip>` and game-server Droplet `<game-server-ip>`. The scripts are not substitutes
for SSH-key access, a valid domain, approved images, scanner/orchestrator credentials, or an
operator runbook review.

### Architecture and target cost

Use two DigitalOcean Droplets in the Singapore region (`sgp1`) for the first technical beta:

| Node          | Recommended plan                    | Responsibility                                                                 |
| ------------- | ----------------------------------- | ------------------------------------------------------------------------------ |
| Control plane | 2 vCPU / 4 GB / 80 GB SSD, `$24/mo` | Caddy or nginx, API, web, PostgreSQL, Redis, migrations and release operations |
| Game server   | 1 vCPU / 2 GB / 50 GB SSD, `$12/mo` | Approved game runtime, dedicated server and server SDK only                    |

Target infrastructure cost is approximately `$36–45/mo` before tax, backup percentage, snapshots,
object storage and optional managed services. This is a technical-beta topology with no multi-region
database failover; do not deploy untrusted game code on the control-plane Droplet.

### 1. Create the DigitalOcean resources

Create both Droplets from the DigitalOcean console in the same project and region. Singapore is the
initial control-plane candidate because the platform targets Asia; measure latency from Mongolia
before treating it as the final game region. Use image-level backups for recovery, but keep database
exports separately because a Droplet snapshot alone is not enough for a verified restore process.

- [x] Create a DigitalOcean project named `themongolz-beta`.
- [x] Create the control-plane Droplet in `sgp1` with Ubuntu LTS, 2 vCPU and 4 GB RAM.
- [x] Create the game-server Droplet in `sgp1` with Ubuntu LTS, 1 vCPU and 2 GB RAM.
- [x] Attach SSH keys; do not enable password-only SSH.
- [x] Enable Droplet backups for the control plane if the technical-beta budget permits.
- [x] Add firewall rules:
  - control plane: inbound `22` from the operator IP, `80/443` from the internet;
  - game server: inbound approved game ports and `22` from the operator IP/control plane only;
  - do not expose PostgreSQL `5432`, Redis `6379`, Docker ports or the orchestrator callback.
- [x] Reserve or document both public IPs and identify a static IP upgrade path.

**How to verify:** open each Droplet’s Networking page, compare public IPs with the saved firewall
snapshot, and test that only approved ports answer from an external network:

```bash
nmap -Pn -p 22,80,443,3000,3001,5432,56379,6379 <control-plane-ip>
```

Stop if `5432`, `6379`, `3000`, `3001`, or Docker management ports are exposed publicly.

### 2. Harden both Ubuntu hosts

Run on both Droplets:

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y ca-certificates curl git ufw fail2ban
```

- [ ] Create a non-root deploy user and grant scoped `sudo`.
- [ ] Disable SSH password authentication and root SSH login.
- [ ] Keep only required inbound ports in UFW and the DigitalOcean Cloud Firewall.
- [ ] Configure unattended security updates.
- [ ] Install Docker Engine and Compose from the current signed vendor repository.
- [ ] Add the deploy user to the Docker group, then reconnect the SSH session.
- [ ] Verify `docker compose version` and `docker info`.

**How to perform:**

1. Log in as the temporary root user, create `deploy`, add its public SSH key to
   `~/.ssh/authorized_keys`, and test a second SSH session as `deploy` before closing root access.
2. Edit `/etc/ssh/sshd_config` or a drop-in under `/etc/ssh/sshd_config.d`:

```text
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
```

3. Validate and restart SSH with `sudo sshd -t && sudo systemctl restart ssh`.
4. Configure UFW only after confirming the DigitalOcean firewall matches it:

```bash
sudo ufw allow from <operator-ip> to any port 22 proto tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

5. Install Docker using the official Docker Engine repository, not the distribution’s old package.
6. Run `sudo usermod -aG docker deploy`, sign out/in, and remove root access from the deployment
   workflow.

**Verify:** `sudo -u deploy docker info`, `sudo ufw status verbose`, and
`systemctl is-enabled unattended-upgrades fail2ban` all pass. Never retain the initial root session
after SSH hardening until key-based login is independently confirmed.

### 3. Configure DNS and TLS

- [ ] Register/attach a domain and point:
  - `app.themongolz.example` to the web/control-plane Droplet;
  - `api.themongolz.example` to the control-plane Droplet;
  - `game-sg.themongolz.example` to the game-server Droplet when a game endpoint is ready.
- [ ] Lower the DNS TTL before the first cutover.
- [ ] Install Caddy or nginx on the control-plane host.
- [ ] Configure automatic TLS, HTTP-to-HTTPS redirect, WebSocket upgrades and forwarding:
  - web origin → `127.0.0.1:3001`;
  - API origin → `127.0.0.1:3000`.
- [ ] Forward Caddy/nginx access logs only after removing or redacting sensitive query/token data.
- [ ] Verify certificates, `wss://` upgrades and that internal service ports remain unreachable
      publicly.

**How to perform:**

1. In DigitalOcean DNS (or your registrar), create `A` records for the API and web names. Keep
   Cloudflare proxy disabled initially if it obscures certificate/firewall diagnostics.
2. Install Caddy on the control-plane Droplet for the smallest configuration:

```caddy
app.themongolz.example {
    reverse_proxy 127.0.0.1:3001
}

api.themongolz.example {
    reverse_proxy 127.0.0.1:3000
}
```

Caddy automatically obtains and renews TLS. If nginx is used, use Certbot and explicitly configure
`proxy_set_header Upgrade` and `Connection "upgrade"` for the realtime path. 3. Set `PUBLIC_BASE_URL=https://api.themongolz.example` and
`PUBLIC_APP_URL=https://app.themongolz.example`. 4. Verify `curl -I https://...`, `openssl s_client -connect ...:443`, and a WebSocket connection to
`/api/v1/realtime`. 5. Keep the game endpoint on its separate Droplet and do not route game traffic through the control
plane unless that is a deliberate, measured game design.

Stop if certificates expose the wrong hostname, API traffic is redirected to a web page, or
WebSockets cannot upgrade through the proxy.

### 4. Prepare the source and deployment configuration

On the control plane:

```bash
git clone https://github.com/tuguldurq/thmongolz.git
cd thmongolz
cp .env.example .env
chmod 600 .env
```

- [ ] Replace all `.env` development secrets:
  - `DATABASE_URL`;
  - `REDIS_URL`;
  - `JWT_SECRET`;
  - `PUBLIC_BASE_URL`;
  - scanner endpoint/token;
  - orchestrator endpoint/token.
- [ ] Set:
  - `NODE_ENV=production`;
  - `LAUNCH_MODE=technical-beta`;
  - `BETA_WAITLIST_ENABLED=true` only when support capacity is available;
  - `TECHNICAL_BETA_REGIONS=sea-sin-1`;
  - `BETA_MINIMUM_BUILD_TAG` to the immutable release tag/digest.
- [ ] Set the Next.js `PUBLIC_APP_URL` to the final HTTPS origin.
- [ ] Do not commit `.env`, server capabilities, payment credentials or orchestrator tokens.
- [ ] Record the exact Git tag, API/web image digests, secret-manager references and firewall snapshot.

**How to perform:**

1. Deploy from a version tag, not an uncommitted branch. Record the SHA with `git rev-parse HEAD`.
2. Generate each secret with a cryptographically secure generator, for example:

```bash
openssl rand -base64 48
```

3. Use Docker-hosted PostgreSQL/Redis for the smallest technical-beta setup, but replace the
   development passwords and preserve the connection strings in a protected secret file/manager.
4. Confirm the environment with:

```bash
grep -vE '(^#|^$)' .env | sed 's/=.*$/=<redacted>/'
docker compose config --quiet
```

5. Keep `BETA_WAITLIST_ENABLED=false` until support, moderation, and incident coverage are active.
6. The scanner and orchestrator are required for production-mode validation; do not provide fake
   endpoints merely to bypass startup.

**Verify:** `git status --short` must show `.env` as ignored, `.env` is mode `600`, and no token appears
in `docker compose config` output or shell history shared with screenshots/logs.

### 5. Validate the release candidate before deployment

Run from a clean checkout or CI:

```bash
npm ci
npm run check
npm run sdk:check
npm --prefix web ci
npm --prefix web run check
npm audit --audit-level=high
docker compose config --quiet
docker build .
docker build web
```

- [ ] Require CI green with API/web unit, type, lint, migration, OpenAPI, SDK, dependency and
      container checks.
- [ ] Confirm the generated OpenAPI has no drift.
- [ ] Confirm no critical/high dependency or image vulnerability.
- [ ] Fill the candidate metadata and known limitations in [launch-report.md](docs/launch-report.md).

**What each command proves:**

- `npm ci` proves the locked backend dependencies can be reproduced.
- `npm run check` proves format, lint, strict TypeScript, tests and schema validation.
- `npm run sdk:check` proves client/server SDKs and the reference game still match the contract.
- `npm --prefix web ...` proves the deployable Next.js package independently builds.
- `npm audit` checks known dependency vulnerabilities.
- `docker compose config --quiet` catches invalid production topology/configuration.
- Docker builds prove the non-root runtime image can be assembled from scratch.

Run these checks against the tagged commit in CI. Do not rely only on a developer machine with stale
`dist/`, `.next/`, or node_modules output. If any command fails, stop and fix the candidate rather than
deploying with an undocumented exception.

### 6. Deploy PostgreSQL, Redis, API and web

- [ ] Start dependencies and run migrations using the repository topology:

```bash
docker compose up -d postgres redis
docker compose run --rm migrate
docker compose up -d api web
```

- [ ] Confirm the migration is idempotent by running it a second time.
- [ ] Confirm `package_data`, PostgreSQL and Redis volumes are persistent.
- [ ] Confirm API and web containers are non-root, read-only where configured, and health checks pass.
- [ ] Do not expose Compose service ports directly; bind them to localhost behind Caddy/nginx.

**How to perform safely:**

1. Start stateful services first and wait for their health checks.
2. Run the migration actor once; inspect migration output and rerun it to prove checksum/idempotency.
3. Start API and web after PostgreSQL/Redis are healthy.
4. Inspect startup and error logs:

```bash
docker compose ps
docker compose logs --tail=200 api web migrate
```

5. Verify local-only origins before changing DNS:

```bash
curl -fsS http://127.0.0.1:3000/api/v1/health/readiness
curl -fsS http://127.0.0.1:3001/api/health
```

6. Only then point/raise DNS traffic through Caddy.

Stop if a container is restarting, readiness reports a dependency failure, the migration checksum is
changed, or a container uses root when the expected runtime user is non-root.

### 7. Run technical-beta smoke and launch readiness

```bash
npm run launch:smoke
curl -fsS https://api.themongolz.example/api/v1/launch/readiness
```

- [ ] Verify API readiness, web readiness, public catalog, beta application, OpenAPI and metrics.
- [ ] Confirm readiness reports `LAUNCH_MODE=technical-beta`.
- [ ] Confirm readiness remains non-production (`ready: false`) for currently deferred/blocked gates.
- [ ] Verify login, studio, package upload, approval, publishing, lobby, matchmaking, session
      credential introspection and WebSocket event flow.
- [ ] Verify one self-hosted server registration and one platform-hosted/orchestrator lifecycle path.
- [ ] Submit a beta application and feedback record, then confirm audit/support visibility.

**How to perform:**

1. Run `npm run launch:smoke` on the control-plane host or a trusted operator machine.
2. Inspect the JSON rather than only the exit code. A successful technical-beta smoke should report:
   - API/web `ready`;
   - `launchMode: technical-beta`;
   - `releaseReady: false` while approved Phase 6/7/compliance blockers remain.
3. Perform one complete UI path: register, create studio, register/upload/approve/publish a game.
4. Perform one multiplayer path: create lobby, ready members, enqueue matchmaking, allocate, issue
   credentials, introspect once, reject replay, and exchange a WebSocket event.
5. Perform one server path: heartbeat, lifecycle callback, metering, usage read and drain.

Treat a passing health endpoint without the workflow checks as insufficient. Stop onboarding if
readiness blockers are different from the accepted technical-beta limitations.

### 8. Configure the first production-like backup baseline

- [ ] Enable Droplet snapshots/backups and document the retention period.
- [ ] Schedule encrypted PostgreSQL logical backups outside the Droplet volume.
- [ ] Prefer a second storage target/object bucket with retention and versioning.
- [ ] Back up `.env` only through a managed secret store, not a source-control or world-readable file.
- [ ] Create a restore procedure and named restore owner.
- [ ] Run one isolated restore and record duration/results before inviting external testers.
- [ ] Do not claim the RPO/RTO target until a timed restore exercise passes.

**Minimum backup commands:**

```bash
docker compose exec -T postgres \
  pg_dump -U themongolz -Fc themongolz > "themongolz-$(date -u +%Y%m%dT%H%M%SZ).dump"
gpg --encrypt --recipient <backup-key> themongolz-*.dump
sha256sum themongolz-*.dump.gpg
```

Copy the encrypted backup and checksum to a second storage system. Keep PostgreSQL WAL/PITR and
retention in a managed database when the budget permits; a single local dump is only the minimum beta
baseline. Restore into a separate database/container first, never over the live volume. Record:
backup start/end, size, checksum, restore start/end, migration version, row-count/sample checks, and
the operator who approved the result.

### 9. Configure observations and alerts

- [ ] Set uptime checks for web, API liveness/readiness, TLS expiry and beta landing page.
- [ ] Alert on 5xx rate, high latency, database/Redis unavailable, migration failure and disk usage.
- [ ] Alert on scanner/orchestrator failure, unhealthy game servers and server queue backlog.
- [ ] Export logs centrally with redaction; never retain tokens, passwords, package contents or server
      capability secrets.
- [ ] Monitor Droplet CPU, memory, disk, network, Docker container restarts and backup failures.
- [ ] Record incident contact, support contact and escalation channel before onboarding testers.

**How to perform:**

1. Add external uptime probes for `/api/v1/health/readiness`, `/api/health`, `/beta`, and a
   representative catalog page.
2. Add host metrics for CPU, memory, disk, inode usage, restart count and network saturation.
3. Add application dashboards for request latency/status, throttle events, DB pool pressure,
   matchmaking queue age, scanner/orchestrator errors, unhealthy servers and metering backlog.
4. Route warnings to one channel and SEV-1 alerts to an on-call channel; include runbook links.
5. Test each alert once by producing a safe, controlled failure.

Never configure an alert that contains request bodies, authorization headers, game tokens, package
contents or server capabilities. Confirm redaction on a real sampled alert before enabling external
testers.

### 10. Deploy the game-server node separately

- [ ] Install Docker on the second Droplet and repeat host hardening.
- [ ] Run only the approved immutable game-server image.
- [ ] Use the Phase 3 external-server or Phase 5 orchestrator contract.
- [ ] Inject the one-time server capability through a secret file/environment, not the image.
- [ ] Enable server heartbeats, session introspection, health metrics and graceful drain.
- [ ] Deny outbound metadata/internal/control-plane networks except explicitly allowlisted services.
- [ ] Run non-root with read-only root filesystem, dropped capabilities and bounded CPU/memory/PIDs.
- [ ] Record the server region, image digest, build version and capability rotation date.

**How to perform:**

1. Create a private deployment directory owned by a non-root game user.
2. Pull the approved image by immutable digest, not a mutable `latest` tag.
3. Supply only `SERVER_ID`, `SERVER_CAPABILITY`, `API_URL`, region, and game/version identifiers.
4. Start with a container policy equivalent to:

```bash
docker run --read-only --cap-drop=ALL --security-opt=no-new-privileges \
  --pids-limit 256 --memory 1g --cpus 1 \
  --env-file /secure/game-server.env <approved-image@sha256:digest>
```

5. Verify heartbeat registration, one successful session introspection, replay rejection and a drain
   callback.
6. Keep PostgreSQL/Redis ports unreachable from this host. Game containers receive no platform signing
   key and no database URL.

The control-plane orchestrator and the production container runtime must enforce network and isolation
policies; this Docker example is a technical-beta baseline, not a substitute for cluster admission
or adversarial isolation certification.

### 11. Rollback and incident procedure

Before public beta traffic:

- [ ] Keep the previous API and web image digests available.
- [ ] Confirm database migrations are expand-compatible with the previous application release.
- [ ] Test:

```bash
docker compose stop api web
docker compose up -d api web
npm run launch:smoke
```

- [ ] If the release fails, route users to maintenance, stop new writes if database consistency is
      uncertain, restore previous image digests, and rerun launch smoke.
- [ ] Preserve logs, audit records, scanner/orchestrator evidence and request IDs.
- [ ] Follow [incident-runbook.md](docs/incident-runbook.md); do not delete evidence during recovery.

**How to decide a rollback:**

Rollback the app immediately for startup failure, readiness failure, cross-tenant access, credential
exposure, widespread 5xx, incorrect publication state, or broken scanner/orchestrator behavior.
Roll back the database only through a reviewed recovery plan; removing a successfully applied
production migration by hand is not a normal rollback. Quiesce writes and use a known backup if schema
or data consistency is uncertain.

Record:

1. failed build and previous digest;
2. first bad timestamp and request IDs;
3. migration state;
4. affected users/games/regions;
5. mitigation and rollback operator;
6. post-rollback smoke result;
7. incident follow-up owner and due date.

### 12. Technical-beta go/no-go checklist

Go only when:

- [x] Phase 1–5 and Phase 8 technical-beta controls are implemented.
- [ ] CI and release gates are green for the exact image digests.
- [ ] Control plane and game server are on separate Droplets.
- [ ] Firewall, TLS, secrets, backups and alerts are configured.
- [ ] `npm run launch:smoke` passes.
- [ ] Readiness blockers are documented and accepted for a technical beta.
- [ ] A support owner, incident commander and rollback owner are named.
- [ ] No claim is made about payments, 500 CCU certification, production compliance or managed
      multi-region high availability.

No-go for a commercial production launch until Phase 6 billing, Phase 7 load/security/restore
certification, signed regional compliance review and managed orchestrator isolation evidence pass.

**Go procedure:** one named release owner reads each unchecked item with its evidence reference and
records PASS/FAIL. A technical-beta launch may proceed only with every required local control green
and every deferred commercial/production gate explicitly acknowledged. **Do not convert a deferred
gate to PASS without dated evidence**, such as a test report, approved compliance record, restore
result, or signed SLO/load report.

## **2. Gantt chart**

Indicative schedule — months 1 through 12

**Development timeline**

Hide details

1

2

3

4

5

6

7

8

9

10

11

12

Architecture

Core backend

Multiplayer infrastructure

SDK development

Runtime and hosting

Monetization

Security, observability, compliance and testing (continuous)

Beta launch

Green = planned development period. Some phases overlap intentionally.

## **3. Technical implementation priorities**

I recommend a modular architecture rather than starting with dozens of independent microservices.

| Component               | Recommended technology                        |
| ----------------------- | --------------------------------------------- |
| Frontend                | Next.js / TypeScript                          |
| Backend                 | Node.js / NestJS                              |
| Database                | PostgreSQL                                    |
| Cache                   | Redis                                         |
| Real-time communication | WebSocket                                     |
| Game server             | Unity headless / custom server                |
| Game containers         | Docker                                        |
| Orchestration           | Kubernetes or managed container orchestration |
| Object storage          | S3-compatible storage                         |
| CDN                     | Cloudflare                                    |
| Monitoring              | Prometheus + Grafana                          |
| CI/CD                   | GitHub Actions                                |

**Suggested initial backend modules:**

1. Identity and authentication
2. User and developer management
3. Game catalog
4. Game publishing
5. Matchmaking
6. Lobby and sessions
7. Game server orchestration
8. Payments and billing
9. Virtual economy
10. Analytics and reporting

Do not build every module as a separate microservice immediately. Start with a modular monolith for business functionality and separate latency-sensitive multiplayer infrastructure.

## **4. Development milestones and acceptance criteria**

| Milestone | Target   | Acceptance criteria                                                                          |
| --------- | -------- | -------------------------------------------------------------------------------------------- |
| M1        | Month 1  | Architecture, development environment, threat model and traceability matrix complete         |
| M2        | Month 3  | Users can securely publish a validated game; administrative roles and audit records work     |
| M3        | Month 4  | Players can create and join sessions on platform-hosted and external servers                 |
| M4        | Month 6  | Unity, browser and generic custom-engine integrations have passing demos and contract tests  |
| M5        | Month 8  | Isolated game servers deploy automatically and usage is measured for billing                 |
| M6        | Month 9  | Billing, purchases, refunds and revenue sharing are idempotent and reconcilable              |
| M7        | Month 11 | 500 CCU, p95 latency, isolation, failover, backup/restore and financial integrity tests pass |
| M8        | Month 12 | Public beta launches with operational monitoring and incident procedures                     |

### Production quality gates

| Area                | Required beta acceptance evidence                                                                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Performance         | Standard API p95 ≤ 300 ms; authentication p95 ≤ 500 ms; matchmaking p95 ≤ 3 s; lobby operations p95 ≤ 500 ms; real-time processing p95 ≤ 100 ms, excluding external network and simulation latency |
| Capacity            | Validated 500 concurrent-player workload with documented session size, player mix and server-resource profile                                                                                      |
| Availability        | 99.9% monthly service target, automatic recovery, and no platform-wide impact from one game failure                                                                                                |
| Recovery            | Daily backups, critical-data RPO ≤ 15 minutes, RTO ≤ 4 hours, and a successful restore/failover exercise                                                                                           |
| Security            | Resource isolation, RBAC, rate limits, package scanning, TLS, secret controls, short-lived game-server credentials and verified game-session tokens                                                |
| Financial integrity | Idempotent transactions, decimal-safe calculations, immutable records, versioned rules, and provider reconciliation                                                                                |
| Compatibility       | Unity, browser and generic custom-engine examples work through documented versioned interfaces                                                                                                     |
| Usability           | Supported-browser regression suite and WCAG 2.2 AA review for core player flows                                                                                                                    |

## **5. Initial game portfolio**

Do not launch with an empty game catalog, but keep the reference portfolio proportional to the solo-developer scope. The browser board game is the required beta integration sample. The Unity racing and arena games are representative templates; only one of them is required for beta unless additional development capacity is secured.

[Karting Superstars - Keymailer](https://images.openai.com/static-rsc-4/N02nZMO_5EJnZ9SpuNqDhNSaw5ihcN8OThpk9wVp6_HXHQLvzObth5VlZVGFovmaW30S4vFz0k3abZPg3JnyeS-5wKZOvhqM69rA5IpGhY7-6Yquv-0eUdBwP_PPmwsjaDknx6kpJSmxL8p72-uBss02DQSSP0jZknrIkZgIN9o?purpose=inline)

**Game 1 — Multiplayer racing**

- Unity 3D
- Real-time gameplay
- 4–8 players per room
- Dedicated server

[Checkmate Showdown - Images & Screenshots | GameGrin](https://images.openai.com/static-rsc-4/Hw3_cCIMAnlhtBwADnz_UJ-5nMjrU0OZPnYEHvrD3goK-849pvEXPM-ZIFMUXknBeF7nuxsYILussF65fy7L4eKAwesHCpKkYURfkTtxJwxgxgWZpMvQN0Lkx4ZR7pw3QvHoJqt1caGTo_qtsXLDK9aFhnjHeRPTHZZ-b6tWv3Q?purpose=inline)

**Game 2 — Multiplayer board game**

- Browser-based
- Turn-based gameplay
- 2–4 players
- WebSocket communication

[BOSSGARD on Steam](https://images.openai.com/static-rsc-4/aL-q0nbXUDAW67m68bgKYqYjKo3ijpQIKC79UGlusmz9Ah4PN7DnfWSzPQSWH6HpW64sJam4ay502nBN8aC0_ds4IyJ7B6nI7rPjGgob_n91RjC8Bz0uySwUoQ_WhtO3YDmJDAtLoZMdPMK_zolF6hDCLCmKsrcH0ffiMEdFkBU?purpose=inline)

**Game 3 — Multiplayer arena**

- Unity 3D
- Real-time gameplay
- 8–16 players
- Dedicated authoritative server

Together, the reference projects must validate browser/turn-based WebSocket play and Unity real-time dedicated-server play. The additional game is post-beta unless schedule capacity is available.

## **6. Initial team structure**

For self-development, you can start alone, but the scope is substantial.

| Responsibility                    | Priority |
| --------------------------------- | -------- |
| Backend and platform architecture | Critical |
| Frontend and developer portal     | Critical |
| Multiplayer networking            | Critical |
| DevOps and infrastructure         | High     |
| Unity SDK and sample game         | High     |
| QA and security                   | High     |
| UI/UX and accessibility           | High     |
| Financial reconciliation          | High     |
| Compliance and privacy            | High     |

The first release is an MVP public beta, not completion of every roadmap feature. For a solo developer, beta scope is browser and Unity integration, generic custom-engine contracts, matchmaking, platform-hosted and external servers, basic billing, purchases, and auditable revenue sharing. Unreal/Godot SDKs, advanced matchmaking, advertising, recommendations, social features and the third reference game are post-beta.

## **7. Project risks**

| Risk                            | Mitigation                                                                 |
| ------------------------------- | -------------------------------------------------------------------------- |
| Engine-agnostic complexity      | Standardize SDK interfaces and game package contracts                      |
| Game-server hosting costs       | Autoscaling, quotas and usage-based billing                                |
| Network latency in Asia         | Regional infrastructure and matchmaking                                    |
| Cheating                        | Server-authoritative game logic                                            |
| Developer onboarding difficulty | SDK examples and documentation                                             |
| Payment integration             | Start with one supported payment provider                                  |
| 500 CCU performance             | Load-test individual services and complete game sessions                   |
| Solo-team scope                 | Enforce the beta scope boundary and defer non-critical integrations        |
| Tenant and build isolation      | Test authorization and sandbox controls from Phase 1 onward                |
| Financial errors                | Enforce idempotency, reconciliation and auditable corrections              |
| Regional compliance             | Limit initial regions and validate requirements before launch              |
| Schedule slippage               | Rehearse beta scope reduction without removing security or integrity gates |

## **8. Project completion definition**

At the end of Month 12, the platform should support:

- User registration and developer accounts.
- Game publishing and version management.
- Unity and browser game integration.
- Dedicated game-server hosting.
- Browser and downloadable game execution.
- Real-time and turn-based multiplayer.
- Matchmaking and lobby management.
- Developer billing and platform revenue.
- In-game purchases and virtual currency.
- Developer analytics.
- Production monitoring and security.
- Tested capacity of 500 concurrent players.
- Platform-hosted and external game-server onboarding.
- Support, finance and platform administration workflows.
- Idempotent payments, refunds and auditable revenue sharing.
- Verified backup/restore and failure recovery.

The beta need not include full Unreal/Godot SDKs, advertising, advanced matchmaking, social features or a recommendation engine. These remain Phase 3 ecosystem work in `README.md`.

## **9. Recommended development order**

My strongest recommendation is to prioritize the following:

1. **Build the platform core first.**

   User accounts, game catalog, developer dashboard and publishing.

2. **Build multiplayer as the foundation.**

   Matchmaking, lobbies, sessions and networking.

3. **Build Unity and browser SDKs.**

   Prove that third-party developers can integrate Unity, browser and custom-engine games.

4. **Build hosting automation.**

   Deploy, allocate, monitor and scale dedicated game servers.

5. **Implement monetization.**

   Subscriptions, hosting fees, game purchases and revenue sharing.

6. **Launch and scale.**

   Pass the quality gates, onboard developers, test 500 CCU and open the platform.

## **10. Let's turn this into an executable development project**

I recommend managing development with GitHub Projects and breaking every phase into epics, user stories and technical tasks.

The next artifact should be a detailed development backlog with task IDs, dependencies, priorities, estimated hours and acceptance criteria.

## **Development backlog configuration**

- **Development duration:** 12 months.
- **Development team:** Solo developer.
- **Project management format:** GitHub Projects / Issues.
- **Scope:** MVP public beta first, with advanced ecosystem features deferred after beta.
- **Backlog rule:** Every epic or story must name requirement IDs, dependencies, priority, estimate and measurable acceptance criteria.

The next executable backlog should generate these items using the selected configuration above. It must also identify work that requires specialist payment, security, infrastructure or legal review.
