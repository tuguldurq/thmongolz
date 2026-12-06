# Technical beta launch report

## Candidate

- Build tag: local verification `phase8-local-smoke`; release tag remains pending
- Release mode: technical beta only
- Deployment evidence: local Docker technical-beta smoke completed 2026-12-06
- Candidate images: API and web

## Implemented scope

- Account, studio, publishing, catalog, moderation, audit.
- Matchmaking, lobbies, session credentials, realtime messaging.
- JavaScript/TypeScript, Unity, and generic server integration.
- Hosting policy, quotas, autoscaling contract, lifecycle, metering, and drain.
- Public beta landing/application page and authenticated feedback.
- Health, metrics, launch readiness, CI scans, SBOM/provenance release jobs.

## Launch gates

Use `/api/v1/launch/readiness` as the current machine-readable status. Phase 6 and Phase 7 items must
remain visible as deferred/blocking gates.

## Known limitations

- No payments, subscriptions, purchases, wallets, payouts, refunds, or invoices.
- No 500 CCU performance claim.
- No production-region legal/privacy/compliance approval.
- No claim of managed-cluster isolation certification or tested recovery-time objective.
- Runtime isolation depends on the selected production orchestrator and must pass its admission tests.
- Unreal and Godot production SDKs remain post-beta.

## Rollback

1. Stop new ingress/canary traffic.
2. Keep database writes quiesced if migration compatibility is uncertain.
3. Restore the previous API/web image digests.
4. Confirm readiness, health, catalog, login, and database checks.
5. Preserve logs, audit, scanner, orchestrator, and incident evidence.
6. Publish operator status and root-cause ownership.

## Sign-off placeholders

The following names and evidence must be filled before a real technical-beta event:

- Engineering release owner:
- Support/incident commander:
- Privacy/regional reviewer:
- Hosting/orchestrator owner:
- Backup/restore owner:
- Approved deployment region:
- Rollback image digest:
- Incident communication channel:
