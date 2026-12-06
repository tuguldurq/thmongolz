# Technical beta incident runbook

## First 15 minutes

1. Page the named incident commander and support/hosting owners.
2. Classify severity:
   - SEV-1: credential exposure, active compromise, cross-tenant data access, or widespread outage.
   - SEV-2: core login/publishing/matchmaking unavailable with no safe workaround.
   - SEV-3: degraded or isolated game/region impact.
3. Open the incident timeline and record request IDs, build digest, region, and affected games.
4. Preserve audit, scanner, package, server health, orchestrator, and application logs.
5. Stop beta applications or route traffic to maintenance if impact is expanding.

## Containment

- Revoke compromised user/server signing or capability secrets.
- Suspend affected games/accounts through the audited administration endpoints.
- Drain affected servers; never delete evidence to restore availability.
- Disable an unhealthy external server or region from allocation.
- Roll back API/web images to the approved previous digest. Do not reverse an applied incompatible
  database migration.

## Recovery checks

Run:

```bash
npm run launch:smoke
curl -fsS "$API_URL/api/v1/launch/readiness"
curl -fsS "$API_URL/metrics"
```

Then verify login, catalog, package publishing status, one healthy match path, self-hosted server
registration, orchestrator lifecycle, and feedback submission.

## Communication

- Internal channel: owner, incident commander, engineering, support, privacy, hosting.
- Developer update: scope, affected games/regions, workaround, next update time.
- Tester status: no sensitive tenant, package, server-secret, or stack details.
- Privacy/security analysis before external regulatory or legal messaging.

## Closure

Capture timeline, trigger, blast radius, evidence, temporary controls, root cause, corrective owner,
verification, and follow-up due dates. Security incidents require credential rotation and evidence
retention confirmation. Publish known limitations and any beta scope changes in the launch report.
