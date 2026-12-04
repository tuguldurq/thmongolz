# Regional compliance and data-retention baseline

## Scope and status

Initial engineering baseline targets Singapore, Japan, and South Korea. This is an implementation
baseline, **not legal advice or a declaration of compliance**. Before enabling a launch country,
qualified local counsel/privacy counsel must approve the jurisdiction checklist, payment/tax model,
age gate, consumer terms, breach deadlines, data residency, and cross-border transfer mechanism.

## Launch-region checklist

| Gate                                      | Singapore                  | Japan                                   | South Korea                   | Phase 1 decision                                   |
| ----------------------------------------- | -------------------------- | --------------------------------------- | ----------------------------- | -------------------------------------------------- |
| DPO/privacy contact and records inventory | Required review            | Required review                         | Required review               | Name before beta                                   |
| Lawful basis / consent taxonomy           | Define                     | Define, including APPI                  | Define, including PIPA        | Separate account, analytics, advertising, child    |
| Cross-border transfer mechanism           | Assess                     | APPI transfer review                    | PIPA overseas-transfer review | No transfer until approved map                     |
| Security breach process                   | Local deadlines to approve | Local deadlines to approve              | Local deadlines to approve    | 24/7 incident contact and evidence preservation    |
| Child age and consent                     | Determine service age      | Determine service age                   | Determine service age         | Launch 18+ unless specialist child-safety approval |
| Game ratings/content classification       | Assess                     | CERO/operator duties                    | GRAC/operator duties          | Per-title review gate                              |
| Payments, tax, refunds, invoices          | Assess GST and PSP         | Consumption tax/Japanese payment duties | VAT and local PSP duties      | Start one approved PSP and limited currencies      |
| Language, consumer terms, support         | English plus market        | Japanese review                         | Korean review                 | localize legally material surfaces                 |
| Data residency/storage/provider DPA       | cloud region review        | cloud region review                     | cloud region review           | region map and subprocessors required              |

## Data minimization

Collect email, pseudonymous account ID, username, display name, authentication state, consent state,
purchase record, and required security/audit events. Do not retain raw IP addresses in application
logs; hash with a rotating keyed hash for abuse investigations. Do not collect identity documents in
Phase 1. Access game files and telemetry only for the documented service purpose.

## Retention baseline

Retention starts at the triggering event and is reviewed at least annually and whenever a launch
region or payment method changes.

| Data class                                  | Default                                            | Trigger / deletion                                                    |
| ------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------- |
| Active profile                              | life of account + 30 days                          | deletion workflow removes direct identifiers after legal hold check   |
| Authentication/security event               | 180 days                                           | shorten for routine failures if still sufficient                      |
| Administrative audit event                  | 2 years                                            | no update/delete; access restricted and policy export                 |
| General application logs                    | 30 days                                            | central retention and deletion                                        |
| Game-server logs                            | 30 days                                            | 7 days for high-volume debug logs where allowed                       |
| Consent record                              | account lifetime + 5 years                         | immutable version/effective date                                      |
| Session credential/token hash               | expires/7 days                                     | expiry job deletes hash                                               |
| Multiplayer session telemetry               | 90 days aggregated, 30 days identifiable           | pseudonymize after 30 days                                            |
| Game package / unpublished builds           | 90 days after rejection; active life for published | content-addressed and legal hold aware                                |
| Purchases, invoices, tax, payout and ledger | 7 years provisional                                | final period set by launch-region specialist                          |
| Customer support case                       | 2 years after closure                              | redact unrelated personal data                                        |
| Backups                                     | rolling 35 days                                    | no direct selective deletion; restored records obey policy on restore |

## User and operator controls

- Provide authenticated export and verified deletion requests with status and completion evidence.
- Suspend hard deletion when there is an approved fraud, dispute, financial, or legal retention
  obligation; report scope and reason to the operator.
- Process erasure across primary stores, search index, analytics, support, and approved processors.
- Store consent version, time, locale, policy version, and withdrawal. Child/age state must not be
  inferred from raw content.
- Advertising and non-essential analytics are disabled until consent and regional review are
  complete.

## Age-safety baseline

Default the initial beta to adults (18+) unless local counsel approves a lower age and a child-safe
feature profile. Age-sensitive data is minimized; if younger players are later supported, implement
verified parental consent where required, safer communication defaults, restricted purchases,
moderation, and a documented escalation route before enabling the market.
