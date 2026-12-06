# Technical beta launch guide

Phase 8 is a controlled technical beta. It is not a commercial or unrestricted public launch.

## Deferred launch capabilities

- Phase 6 payments, invoices, purchases, wallets, revenue sharing, and payouts.
- Phase 7 500 CCU certification, production-scale load reports, full isolation/adversarial tests,
  automated restore drills, and regional failover.
- Production-region legal/privacy approval and any claim of regulatory compliance.

The `/api/v1/launch/readiness` endpoint must display these blockers. `ready` must be `false` until
they receive verified evidence. A successful deployment is not evidence that a deferred gate passed.

## Approved technical-beta scope

- Adults 18+ only.
- Free developer/tester access by application review.
- One approved technical region (`sea-sin-1` default) and no claim of residency compliance.
- Published browser/downloadable titles that have passed package scanning and approval.
- Platform-hosted and external server onboarding with monitored health and short-lived credentials.
- Turn-based/browser/Unity/custom-engine SDK integration.
- No real-money transactions, virtual currency, subscriptions, rewards, refunds, or payouts.

## Launch preparation

1. Set `LAUNCH_MODE=technical-beta` and an immutable `BETA_MINIMUM_BUILD_TAG`.
2. Set `BETA_WAITLIST_ENABLED=true` only when support capacity is available.
3. Configure `TECHNICAL_BETA_REGIONS` from approved operational regions.
4. Run migrations, quality gates, SDK checks, frontend/API image scans, and `npm run launch:smoke`.
5. Capture the readiness JSON with the build tag and deployment artifact digest.
6. Canary the release, validate dashboards, perform a game-independent smoke, and confirm rollback.
7. Record unresolved blockers and known limitations in the launch report.

## Developer onboarding

Applicants use `/beta`. Support administrators review applications through
`/api/v1/admin/beta/applications/{id}/review`. Approved studios create an account, register a
studio/game, upload a scanned package, complete approval, configure hosting, and run an initial
self-hosted or platform-hosted session test.

## Tester onboarding

Testers receive account access only after review. They can browse approved games and submit in-app
feedback tied to the running build. No age-unverified, child-directed, paid, or recommendation
features are enabled.

## Release decision

Release an image only from the protected release workflow. Technical-beta deployment requires:

- CI and dependency/container scans green;
- backup snapshot/PITR configuration and a documented restore owner, while automated restore
  certification remains explicitly deferred;
- incident commander and support contact;
- no open critical vulnerabilities or unreviewed package-scanner failures;
- readiness blockers acknowledged in the launch report;
- rollback image digest and database expand-compatibility review.
