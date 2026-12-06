# **Multiplayer Game Platform — Final Functional & Non-Functional Requirements**

Final requirements baseline

Version 1.0

December 2026

## **1. Project overview**

The platform will be an **engine-agnostic, 3D multiplayer game distribution and hosting platform** that allows independent developers and studios to publish, integrate, host, monetize, and manage multiplayer games.

The platform will provide the infrastructure and services needed to operate multiplayer games without requiring developers to build their own complete backend infrastructure.

### **1.1 Confirmed business and technical decisions**

| Requirement                | Final decision                                               |
| -------------------------- | ------------------------------------------------------------ |
| Target market              | Asia                                                         |
| Game engines               | Engine-agnostic (Unity, Unreal, Godot, custom engines, etc.) |
| Game execution             | Browser-based and downloadable                               |
| Gameplay model             | Real-time and turn-based                                     |
| Integration                | SDK and hosted game integration                              |
| Hosting                    | Cloud                                                        |
| Initial concurrency target | 500 CCU                                                      |
| Hosting payment            | Free/self-hosted and platform-hosted                         |
| Monetization               | All supported models                                         |
| SDK distribution           | Platform SDK and engine-specific SDKs                        |

### **1.2 Platform objectives**

1. Allow developers to publish games without building their own distribution platform.
2. Support multiplayer games developed using different engines.
3. Provide managed dedicated game-server hosting.
4. Provide matchmaking, lobbies, sessions and player management.
5. Support browser and downloadable game experiences.
6. Provide developer billing, subscriptions and revenue sharing.
7. Support multiple monetization methods.
8. Provide analytics and operational monitoring.
9. Establish an extensible ecosystem for third-party developers.
10. Scale from 500 concurrent players to significantly larger workloads.

## **2. System users and roles**

The platform must support the following user categories.

| Role                   | Responsibilities                                   |
| ---------------------- | -------------------------------------------------- |
| Guest                  | Browse games and public information                |
| Player                 | Register, play games, manage profile and purchases |
| Game Developer         | Create, upload, configure and publish games        |
| Studio Owner           | Manage studio, team members and game projects      |
| Game Administrator     | Manage individual game settings and operations     |
| Platform Administrator | Manage the entire platform                         |
| Support Administrator  | Handle player and developer support                |
| Finance Administrator  | Manage transactions, payouts and billing           |

# **3. Functional requirements (FR)**

Functional requirements define what the platform must do.

## **FR-01: User authentication and account management**

| ID     | Requirement                                                                | Priority |
| ------ | -------------------------------------------------------------------------- | -------- |
| FR-001 | Users shall be able to register using email and password.                  | Must     |
| FR-002 | Users shall be able to authenticate using supported OAuth providers.       | Should   |
| FR-003 | Users shall be able to verify their email addresses.                       | Must     |
| FR-004 | Users shall be able to reset forgotten passwords.                          | Must     |
| FR-005 | Users shall be able to manage profiles, avatars and usernames.             | Must     |
| FR-006 | The platform shall support role-based access control (RBAC).               | Must     |
| FR-007 | Users shall be able to manage active sessions and devices.                 | Should   |
| FR-008 | The platform shall support account suspension and deletion.                | Must     |
| FR-009 | Developers shall be able to create and manage organizations or studios.    | Must     |
| FR-010 | Studio owners shall be able to invite team members and assign permissions. | Must     |

## **FR-02: Game management and publishing**

The platform shall provide a developer portal for managing games.

| ID     | Requirement                                                                             | Priority |
| ------ | --------------------------------------------------------------------------------------- | -------- |
| FR-011 | Developers shall be able to create game projects.                                       | Must     |
| FR-012 | Developers shall be able to provide game metadata, descriptions, icons and screenshots. | Must     |
| FR-013 | Developers shall be able to upload game builds and server packages.                     | Must     |
| FR-014 | Developers shall be able to configure game categories, tags and supported platforms.    | Must     |
| FR-015 | Developers shall be able to configure game execution modes.                             | Must     |
| FR-016 | Developers shall be able to configure multiplayer settings.                             | Must     |
| FR-017 | Developers shall be able to maintain development, staging and production environments.  | Should   |
| FR-018 | Developers shall be able to publish, update, unpublish and archive games.               | Must     |
| FR-019 | The platform shall maintain game version history.                                       | Must     |
| FR-020 | The platform shall support rollback to previously published versions.                   | Must     |
| FR-021 | The platform shall validate uploaded game packages before publication.                  | Must     |
| FR-022 | Platform administrators shall approve or reject games based on platform policies.       | Must     |

## **FR-03: Game execution and compatibility**

The platform shall support multiple game engines and execution environments.

| ID     | Requirement                                                                    | Priority |
| ------ | ------------------------------------------------------------------------------ | -------- |
| FR-023 | The platform shall support browser-based game execution.                       | Must     |
| FR-024 | The platform shall support downloadable game execution.                        | Must     |
| FR-025 | The platform shall support Unity game integration.                             | Must     |
| FR-026 | The platform shall support Unreal Engine integration.                          | Should   |
| FR-027 | The platform shall support Godot integration.                                  | Should   |
| FR-028 | The platform shall provide a generic integration interface for custom engines. | Must     |
| FR-029 | The platform shall support WebGL and compatible browser technologies.          | Must     |
| FR-030 | The platform shall support game-specific launch configurations.                | Must     |
| FR-031 | The platform shall provide secure game launch tokens.                          | Must     |
| FR-032 | The platform shall support game version compatibility checks.                  | Should   |

**Important architectural requirement:** The platform must not depend on a single game engine. Multiplayer services must communicate through engine-independent APIs and network protocols.

## **FR-04: SDK and developer integration**

The platform shall provide SDKs and APIs for integrating external games.

| ID     | Requirement                                                                    | Priority |
| ------ | ------------------------------------------------------------------------------ | -------- |
| FR-033 | The platform shall provide a REST API.                                         | Must     |
| FR-034 | The platform shall provide real-time communication APIs.                       | Must     |
| FR-035 | The platform shall provide a JavaScript/TypeScript SDK.                        | Must     |
| FR-036 | The platform shall provide a Unity SDK.                                        | Must     |
| FR-037 | The platform shall provide an Unreal Engine SDK.                               | Should   |
| FR-038 | The platform shall provide a Godot SDK.                                        | Should   |
| FR-039 | The platform shall provide a generic server-side SDK.                          | Must     |
| FR-040 | SDKs shall support authentication and player identity.                         | Must     |
| FR-041 | SDKs shall support lobby and matchmaking operations.                           | Must     |
| FR-042 | SDKs shall support session creation and termination.                           | Must     |
| FR-043 | SDKs shall support player connection and disconnection events.                 | Must     |
| FR-044 | SDKs shall support player statistics and leaderboards.                         | Should   |
| FR-045 | SDKs shall support in-game purchases and monetization.                         | Must     |
| FR-046 | The platform shall provide API keys and project credentials.                   | Must     |
| FR-047 | Developers shall be able to configure API permissions and rotate credentials.  | Must     |
| FR-048 | The platform shall provide SDK documentation, examples and integration guides. | Must     |

## **FR-05: Multiplayer and networking**

This is one of the platform's core capabilities.

| ID     | Requirement                                                                  | Priority |
| ------ | ---------------------------------------------------------------------------- | -------- |
| FR-049 | The platform shall support real-time multiplayer games.                      | Must     |
| FR-050 | The platform shall support turn-based multiplayer games.                     | Must     |
| FR-051 | The platform shall support WebSocket communication.                          | Must     |
| FR-052 | The platform shall support UDP-based game networking where required.         | Should   |
| FR-053 | The platform shall support dedicated game servers.                           | Must     |
| FR-054 | The platform shall support server-authoritative gameplay.                    | Must     |
| FR-055 | The platform shall provide player connection management.                     | Must     |
| FR-056 | The platform shall support automatic reconnection where the game permits it. | Should   |
| FR-057 | The platform shall support heartbeat and connection health monitoring.       | Must     |
| FR-058 | The platform shall support network session management.                       | Must     |
| FR-059 | The platform shall support configurable maximum players per game session.    | Must     |
| FR-060 | The platform shall support regional server selection.                        | Must     |
| FR-061 | The platform shall support network traffic encryption.                       | Must     |
| FR-062 | The platform shall provide network event logging and diagnostics.            | Should   |

## **FR-06: Lobby and matchmaking**

| ID     | Requirement                                                                             | Priority |
| ------ | --------------------------------------------------------------------------------------- | -------- |
| FR-063 | Players shall be able to create private and public lobbies.                             | Must     |
| FR-064 | Players shall be able to join available lobbies.                                        | Must     |
| FR-065 | Players shall be able to invite friends to private lobbies.                             | Should   |
| FR-066 | The platform shall support matchmaking queues.                                          | Must     |
| FR-067 | Developers shall be able to configure matchmaking rules.                                | Must     |
| FR-068 | Matchmaking shall support skill-based matching.                                         | Should   |
| FR-069 | Matchmaking shall support region-based matching.                                        | Must     |
| FR-070 | Matchmaking shall support party-based matching.                                         | Should   |
| FR-071 | The platform shall allocate a game server after a successful match.                     | Must     |
| FR-072 | The platform shall provide players with connection information and session credentials. | Must     |
| FR-073 | The platform shall handle matchmaking timeouts and cancellations.                       | Must     |

## **FR-07: Dedicated game-server management**

| ID     | Requirement                                                                                           | Priority |
| ------ | ----------------------------------------------------------------------------------------------------- | -------- |
| FR-074 | Developers shall be able to upload dedicated server builds.                                           | Must     |
| FR-075 | Developers shall be able to configure server CPU, RAM and storage requirements.                       | Must     |
| FR-076 | Developers shall be able to configure minimum and maximum server instances.                           | Must     |
| FR-077 | The platform shall provision dedicated game-server instances.                                         | Must     |
| FR-078 | The platform shall automatically start and stop game servers based on demand and configured policies. | Must     |
| FR-079 | The platform shall monitor server health and resource utilization.                                    | Must     |
| FR-080 | The platform shall restart unhealthy game-server instances.                                           | Must     |
| FR-081 | The platform shall support multiple server regions.                                                   | Must     |
| FR-082 | Developers shall be able to select platform-hosted or external/self-hosted server infrastructure.     | Must     |
| FR-083 | The platform shall provide server logs and operational metrics.                                       | Must     |
| FR-084 | The platform shall track server runtime and resource consumption for billing.                         | Must     |
| FR-085 | The platform shall support graceful server shutdown and session draining.                             | Should   |

## **FR-08: Game discovery and player experience**

| ID     | Requirement                                                            | Priority |
| ------ | ---------------------------------------------------------------------- | -------- |
| FR-086 | Players shall be able to browse published games.                       | Must     |
| FR-087 | Players shall be able to search games by title.                        | Must     |
| FR-088 | Players shall be able to filter games by category, genre and platform. | Must     |
| FR-089 | The platform shall display game details and requirements.              | Must     |
| FR-090 | Players shall be able to launch browser-based games.                   | Must     |
| FR-091 | Players shall be able to download supported game builds.               | Must     |
| FR-092 | Players shall be able to rate and review games.                        | Should   |
| FR-093 | Players shall be able to add games to favorites.                       | Should   |
| FR-094 | The platform shall maintain player game history.                       | Should   |
| FR-095 | The platform shall support featured games and recommendations.         | Should   |
| FR-096 | The platform shall support regional game discovery.                    | Should   |

## **FR-09: Monetization and payments**

The platform shall support multiple monetization models for both the platform and game developers.

| ID     | Requirement                                                                          | Priority |
| ------ | ------------------------------------------------------------------------------------ | -------- |
| FR-097 | Developers shall be able to configure free-to-play games.                            | Must     |
| FR-098 | Developers shall be able to configure paid games.                                    | Must     |
| FR-099 | Developers shall be able to sell subscriptions.                                      | Must     |
| FR-100 | Developers shall be able to sell in-game items.                                      | Must     |
| FR-101 | Developers shall be able to configure downloadable content (DLC).                    | Must     |
| FR-102 | The platform shall support advertising-based monetization integrations.              | Should   |
| FR-103 | The platform shall support in-game purchases through a unified API.                  | Must     |
| FR-104 | The platform shall maintain player purchase history.                                 | Must     |
| FR-105 | The platform shall process payment transactions through supported payment providers. | Must     |
| FR-106 | The platform shall support refunds and payment dispute workflows.                    | Must     |
| FR-107 | The platform shall calculate platform commissions and developer revenue shares.      | Must     |
| FR-108 | Developers shall be able to view revenue reports.                                    | Must     |
| FR-109 | Developers shall be able to request payouts.                                         | Must     |
| FR-110 | The platform shall support developer billing for hosted game-server resources.       | Must     |
| FR-111 | The platform shall support free and paid developer plans.                            | Must     |
| FR-112 | The platform shall support usage-based billing.                                      | Must     |
| FR-113 | The platform shall provide invoices and transaction records.                         | Must     |
| FR-114 | The platform shall support configurable pricing and revenue-sharing policies.        | Must     |

## **FR-10: Developer billing and subscriptions**

The platform shall maintain a separate financial model for developer services.

| ID     | Requirement                                                                      | Priority |
| ------ | -------------------------------------------------------------------------------- | -------- |
| FR-115 | Developers shall be able to select a subscription plan.                          | Must     |
| FR-116 | The platform shall support monthly and annual subscriptions.                     | Should   |
| FR-117 | The platform shall calculate hosting costs based on actual resource consumption. | Must     |
| FR-118 | The platform shall track CPU, RAM, storage, bandwidth and server runtime usage.  | Must     |
| FR-119 | Developers shall be able to view current usage and estimated costs.              | Must     |
| FR-120 | The platform shall support prepaid credits or account balances.                  | Should   |
| FR-121 | The platform shall support configurable spending limits.                         | Must     |
| FR-122 | The platform shall notify developers when usage approaches configured limits.    | Should   |
| FR-123 | The platform shall maintain auditable billing records.                           | Must     |

## **FR-11: Analytics and reporting**

| ID     | Requirement                                                                | Priority |
| ------ | -------------------------------------------------------------------------- | -------- |
| FR-124 | Developers shall be able to view daily, weekly and monthly active players. | Must     |
| FR-125 | Developers shall be able to view concurrent players.                       | Must     |
| FR-126 | Developers shall be able to view game session statistics.                  | Must     |
| FR-127 | Developers shall be able to view player retention metrics.                 | Should   |
| FR-128 | Developers shall be able to view revenue and purchase analytics.           | Must     |
| FR-129 | Developers shall be able to view server utilization and hosting costs.     | Must     |
| FR-130 | Platform administrators shall be able to view platform-wide analytics.     | Must     |
| FR-131 | The platform shall support exporting reports.                              | Should   |

## **FR-12: Social and community features**

| ID     | Requirement                                                        | Priority |
| ------ | ------------------------------------------------------------------ | -------- |
| FR-132 | Players shall be able to add and manage friends.                   | Should   |
| FR-133 | Players shall be able to invite friends to games.                  | Should   |
| FR-134 | The platform shall support player presence status.                 | Should   |
| FR-135 | The platform shall support in-game text chat integration.          | Should   |
| FR-136 | The platform shall support leaderboards.                           | Must     |
| FR-137 | The platform shall support achievements.                           | Should   |
| FR-138 | Players shall be able to report inappropriate content or behavior. | Must     |
| FR-139 | Administrators shall be able to moderate user-generated content.   | Must     |

## **FR-13: Administration and platform operations**

| ID     | Requirement                                                                 | Priority |
| ------ | --------------------------------------------------------------------------- | -------- |
| FR-140 | Administrators shall be able to manage users and developers.                | Must     |
| FR-141 | Administrators shall be able to manage published games.                     | Must     |
| FR-142 | Administrators shall be able to manage developer subscriptions.             | Must     |
| FR-143 | Administrators shall be able to configure platform commissions.             | Must     |
| FR-144 | Administrators shall be able to manage payment and payout records.          | Must     |
| FR-145 | Administrators shall be able to suspend games and accounts.                 | Must     |
| FR-146 | Administrators shall be able to review audit logs.                          | Must     |
| FR-147 | Administrators shall be able to monitor platform services and game servers. | Must     |
| FR-148 | The platform shall provide operational alerts.                              | Must     |

# **4. Non-functional requirements (NFR)**

Non-functional requirements define how well and how securely the platform must operate.

The following values are proposed engineering acceptance targets. They must be validated through load testing and production measurements.

## **NFR-01: Performance**

| ID      | Requirement                  | Acceptance target                                            |
| ------- | ---------------------------- | ------------------------------------------------------------ |
| NFR-001 | API response time            | p95 ≤ 300 ms for standard APIs                               |
| NFR-002 | Authentication response time | p95 ≤ 500 ms                                                 |
| NFR-003 | Matchmaking response time    | p95 ≤ 3 seconds under normal load                            |
| NFR-004 | Lobby operations             | p95 ≤ 500 ms                                                 |
| NFR-005 | Game discovery response time | p95 ≤ 500 ms                                                 |
| NFR-006 | Real-time service processing | p95 ≤ 100 ms, excluding internet and game simulation latency |
| NFR-007 | Database query response time | p95 ≤ 100 ms for common indexed queries                      |

## **NFR-02: Scalability**

| ID      | Requirement                | Acceptance target                                                               |
| ------- | -------------------------- | ------------------------------------------------------------------------------- |
| NFR-008 | Initial concurrent players | 500 CCU                                                                         |
| NFR-009 | Horizontal scaling         | Stateless application services must support horizontal scaling                  |
| NFR-010 | Game-server scaling        | Server instances must scale independently by game and region                    |
| NFR-011 | Database scalability       | Support read replicas and database partitioning when required                   |
| NFR-012 | Storage scalability        | Game build storage must support independent horizontal growth                   |
| NFR-013 | Capacity expansion         | Architecture must support expansion beyond 500 CCU without fundamental redesign |

**Important distinction:** 500 CCU is the initial platform target, not necessarily 500 players on one dedicated server. Capacity must be calculated using concurrent sessions, players per session and per-game server resource consumption.

## **NFR-03: Availability and reliability**

| ID      | Requirement                    | Acceptance target                                                                   |
| ------- | ------------------------------ | ----------------------------------------------------------------------------------- |
| NFR-014 | Platform availability          | 99.9% monthly uptime                                                                |
| NFR-015 | Authentication availability    | 99.9%                                                                               |
| NFR-016 | Matchmaking availability       | 99.9%                                                                               |
| NFR-017 | Service recovery               | Critical services must automatically recover from instance failures                 |
| NFR-018 | Data backup                    | Automated daily backups, with more frequent backups for critical transactional data |
| NFR-019 | Recovery Point Objective (RPO) | ≤ 15 minutes for critical transactional data                                        |
| NFR-020 | Recovery Time Objective (RTO)  | ≤ 4 hours                                                                           |
| NFR-021 | Fault isolation                | Failure of one game must not cause platform-wide failure                            |
| NFR-022 | Graceful degradation           | Non-critical services must not interrupt core gameplay                              |

## **NFR-04: Security**

| ID      | Requirement          | Acceptance target                                                   |
| ------- | -------------------- | ------------------------------------------------------------------- |
| NFR-023 | Transport security   | TLS 1.2+ for external communications                                |
| NFR-024 | Password storage     | Strong salted password hashing                                      |
| NFR-025 | Authentication       | Secure access and refresh token mechanisms                          |
| NFR-026 | Authorization        | RBAC and resource-level authorization                               |
| NFR-027 | API security         | Rate limiting, request validation and abuse protection              |
| NFR-028 | Game-server security | Isolated execution environments                                     |
| NFR-029 | Secret management    | No hardcoded API keys, passwords or private credentials             |
| NFR-030 | Package security     | Scan uploaded builds for malware and suspicious files               |
| NFR-031 | Network security     | Restrict unnecessary inbound and outbound traffic                   |
| NFR-032 | Financial security   | Verify payment provider webhooks and prevent duplicate transactions |
| NFR-033 | Auditability         | Record sensitive administrative and financial operations            |
| NFR-034 | Data protection      | Encrypt sensitive data at rest and in transit                       |
| NFR-035 | Anti-cheat           | Provide server-side validation and anti-abuse mechanisms            |

## **NFR-05: Game-server isolation**

Game execution presents a major security risk because developers upload executable code.

The platform must:

- Run third-party game servers in isolated containers or equivalent sandboxed environments.
- Separate game-server workloads from core platform services.
- Apply CPU, memory, process and storage limits.
- Restrict privileged container operations.
- Prevent unauthorized access to host files and internal infrastructure.
- Use short-lived credentials for game-server communication.
- Restrict access to cloud metadata endpoints and sensitive internal networks.
- Support server termination and cleanup.
- Maintain logs for security investigation.

## **NFR-06: Maintainability and extensibility**

| ID      | Requirement       | Acceptance target                                                                              |
| ------- | ----------------- | ---------------------------------------------------------------------------------------------- |
| NFR-036 | Architecture      | Modular, independently deployable services                                                     |
| NFR-037 | API versioning    | Versioned public APIs                                                                          |
| NFR-038 | SDK compatibility | Backward-compatible SDK releases where practical                                               |
| NFR-039 | Documentation     | Documented APIs, SDKs and deployment procedures                                                |
| NFR-040 | Observability     | Centralized logs, metrics and distributed tracing                                              |
| NFR-041 | Automated testing | Unit, integration and end-to-end testing                                                       |
| NFR-042 | Deployment        | Automated CI/CD pipelines                                                                      |
| NFR-043 | Configuration     | Environment-based configuration management                                                     |
| NFR-044 | Extensibility     | New game engines and payment providers can be integrated without redesigning the core platform |

## **NFR-07: Regional performance and localization**

| ID      | Requirement             | Acceptance target                                                    |
| ------- | ----------------------- | -------------------------------------------------------------------- |
| NFR-045 | Regional infrastructure | Support deployment in multiple Asian cloud regions                   |
| NFR-046 | Region selection        | Players should connect to an appropriate available region            |
| NFR-047 | Regional matchmaking    | Prefer geographically suitable players and servers                   |
| NFR-048 | Localization            | Support English and additional Asian languages                       |
| NFR-049 | Currency                | Support multiple currencies                                          |
| NFR-050 | Time zones              | Store timestamps consistently in UTC and display local time          |
| NFR-051 | Regional compliance     | Support applicable regional privacy and data-protection requirements |

## **NFR-08: Usability and accessibility**

- Developer dashboard must provide a clear game publishing workflow.
- Players must be able to discover and launch games with minimal steps.
- Dashboard interfaces must be responsive on desktop and tablet.
- Errors must provide understandable explanations and recovery guidance.
- Important operations must provide confirmation and status feedback.
- Player-facing interfaces should follow applicable accessibility standards, targeting WCAG 2.2 AA.

## **NFR-09: Compatibility**

- Browser games must support agreed modern desktop browsers.
- Browser execution must use compatible web standards.
- Downloadable games must support the operating systems declared by developers.
- SDKs must support documented engine and runtime versions.
- API integrations must not depend on a particular frontend framework.
- The platform must support different game networking implementations through documented integration contracts.

## **NFR-10: Financial accuracy**

- All financial calculations must use decimal-safe monetary representations.
- Transactions must be idempotent.
- Revenue shares and commissions must be calculated using versioned pricing rules.
- Billing records must be immutable or corrected through auditable adjustment entries.
- Developer balances must be reconciled with payment provider records.
- Usage billing must have traceable source measurements.
- Currency conversion rates and applied timestamps must be recorded.

## **NFR-11: Privacy and compliance**

- Collect only necessary personal information.
- Provide account data export and deletion workflows.
- Define retention periods for logs, purchases and player information.
- Obtain appropriate consent for analytics and advertising integrations.
- Support applicable child-safety and age-related requirements where the platform operates.
- Maintain regional payment, tax and privacy compliance.

## **NFR-12: Disaster recovery**

- Maintain automated database backups.
- Maintain recoverable copies of published game builds.
- Test restoration procedures periodically.
- Document incident response and disaster recovery procedures.
- Provide backup and recovery mechanisms for critical configuration and credentials.
- Define recovery procedures for regional infrastructure outages.

# **5. Core platform business rules**

These rules govern how the functional modules interact.

| ID     | Business rule                                                                                  |
| ------ | ---------------------------------------------------------------------------------------------- |
| BR-001 | Every published game must belong to a registered developer or studio.                          |
| BR-002 | Every game must have at least one published version.                                           |
| BR-003 | A game cannot be published until package validation succeeds.                                  |
| BR-004 | Developers can choose platform-hosted or external game-server hosting.                         |
| BR-005 | Platform-hosted servers are billed according to the developer's plan and resource consumption. |
| BR-006 | Developers can configure game monetization independently of platform subscription plans.       |
| BR-007 | Platform revenue commissions must be configurable.                                             |
| BR-008 | A player must have a valid game session before joining a protected multiplayer server.         |
| BR-009 | A game server must validate session credentials before accepting players.                      |
| BR-010 | A developer cannot access another studio's private resources without authorization.            |
| BR-011 | Financial transactions must be uniquely identifiable and idempotent.                           |
| BR-012 | Game versions must be traceable for every active session.                                      |
| BR-013 | A suspended game cannot accept new sessions.                                                   |
| BR-014 | Hosting resource usage must be recorded for billing and reporting.                             |
| BR-015 | Platform administrators can override game publication and operational status.                  |

## **Implementation evidence: Phase 2 frontend**

This table records the frontend evidence for the production requirements above. API and database
implementation details are tracked separately in [docs/traceability.md](docs/traceability.md).

| Requirement(s)                | Phase 2 frontend evidence                                                                                                                     | Acceptance status                                                                |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| FR-001, FR-003–FR-005         | Registration, sign-in, password reset, email verification and profile pages in [web/app](web/app)                                             | Implemented; HTTP-only session cookies and backend validation                    |
| FR-006, FR-009, FR-010        | RBAC-aware studio workspace, membership display and team invitation UI in [web/app/dashboard/studios](web/app/dashboard/studios)              | Implemented; cross-tenant authorization remains enforced by the API              |
| FR-011–FR-016, FR-018–FR-022  | Game registration, metadata, ZIP upload, scan state, version submission and publication in [web/app/dashboard/games](web/app/dashboard/games) | Implemented; package must be clean and approved before publication               |
| FR-086–FR-087                 | Public catalog, search and published-game detail in [web/app/catalog](web/app/catalog) and [web/app/games](web/app/games)                     | Implemented; draft and suspended games are excluded by the catalog API           |
| FR-140–FR-148                 | Publishing review, moderation controls and finance audit in [web/app/dashboard/admin](web/app/dashboard/admin)                                | Implemented for Phase 2 platform/support/finance administration                  |
| NFR-005                       | Server-rendered catalog and search backed by indexed PostgreSQL queries                                                                       | Implemented; load target remains a Phase 7 measured gate                         |
| NFR-023–NFR-027               | HTTP-only sessions, automatic refresh, CSP/security headers and same-origin proxy in [web/lib/session.ts](web/lib/session.ts)                 | Implemented; TLS is required at the production edge                              |
| NFR-039, NFR-041, NFR-042     | Frontend setup and operations in [docs/frontend.md](docs/frontend.md), with unit tests, production build and CI/release jobs                  | Implemented; CI checks and independently deployable `api`/`web` images           |
| BR-001–BR-003, BR-010, BR-015 | Authorized tenant UI, scan/approval publication gates and audited administrative actions                                                      | Implemented; business rules are enforced server-side, not trusted to the browser |

## **Implementation evidence: Phase 3 multiplayer**

| Requirement(s)               | Phase 3 evidence                                                                                                                                                         | Acceptance status                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| FR-049–FR-052, FR-059–FR-062 | WebSocket gateway, ordered turn/event messages, short sessions and regional constraints in [src/multiplayer](src/multiplayer)                                            | Real-time WebSocket and control-plane turn communication implemented; UDP remains deferred |
| FR-063–FR-073                | Public/private lobbies, readiness, matchmaking queue, expiry, cancellation, allocation and credentials in [multiplayer services](src/multiplayer)                        | Implemented; parties are represented by ready lobby groups                                 |
| FR-074–FR-085                | External registration, platform provisioning adapter, health, capacity, introspection and stale-server removal in [server.service.ts](src/multiplayer/server.service.ts) | Implemented contract and control plane; production orchestrator remains infrastructure     |
| NFR-002–NFR-007              | Versioned REST and WebSocket paths with database indexes, Redis locks and sequence persistence                                                                           | Implemented functionally; Phase 7 load evidence still required                             |
| NFR-023–NFR-028              | HTTPS/WSS-only server endpoints, private-network rejection, audience-bound one-use credentials and Redis fanout                                                          | Implemented; TLS termination and network policy are deployment gates                       |
| BR-008–BR-010, BR-012–BR-013 | Exact session participant, game/version/server bindings and suspended-state checks                                                                                       | Implemented at issuance, subscription and introspection                                    |

## **Implementation evidence: Phase 4 SDK and game integration**

| Requirement(s)               | Phase 4 evidence                                                                             | Acceptance status                                                      |
| ---------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| FR-023–FR-025, FR-028–FR-032 | Browser/TypeScript SDK, Unity package and generic server integration in [packages](packages) | Contract implemented; engine networking remains a game responsibility  |
| FR-033–FR-042                | Typed authentication, lobby, matchmaking, session, realtime and server capability APIs       | Implemented across TypeScript, server and Unity SDKs                   |
| FR-035                       | JavaScript/TypeScript client package at [packages/sdk](packages/sdk)                         | Auth refresh, lobbies, queue, session credentials and WebSocket events |
| FR-036                       | Unity C# package at [packages/unity-sdk](packages/unity-sdk)                                 | HTTP DTOs, auth, matchmaking, session and WebSocket event queue        |
| FR-039                       | Generic server SDK at [packages/server-sdk](packages/server-sdk)                             | Scoped heartbeat and one-time credential introspection                 |
| NFR-037–NFR-039              | API versioning and compatibility in [docs/sdk-compatibility.md](docs/sdk-compatibility.md)   | Documented and represented in SDK CI                                   |
| NFR-041                      | Client/server SDK tests and authoritative reference-game tests                               | CI package checks added                                                |

## **Implementation evidence: Phase 5 runtime and hosting**

| Requirement(s)           | Phase 5 evidence                                                                                                         | Acceptance status                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| FR-023–FR-030            | Browser/downloadable launch records, supported-platform compatibility and immutable version manifests                    | Launch contract implemented; serving artifacts remains orchestrator/CDN |
| FR-074–FR-085            | Hosting policy, provisioning adapter, lifecycle callbacks, drain, heartbeat and fleet APIs in [src/hosting](src/hosting) | Control plane implemented; cluster admission is orchestrator-owned      |
| FR-115, FR-117–FR-123    | Hosting plans, spending limits, usage aggregation and estimated cost views                                               | Phase 5 usage foundation; payment/ledger execution remains Phase 6      |
| NFR-028, NFR-030–NFR-031 | Runtime profile constraints, metadata denial and validated egress allowlists                                             | Declarative profile and negative controls implemented                   |
| BR-005, BR-014           | Plan-bounded platform servers and health-event-linked measurements                                                       | Every measurement references one authenticated server health source     |

## **Implementation evidence: Phase 8 technical beta**

| Scope                        | Phase 8 evidence                                                                               | Acceptance status                                              |
| ---------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Developer/tester onboarding  | [beta application UI](web/app/beta/page.tsx) and [beta API](src/beta/beta.controller.ts)       | Implemented with adult, terms, privacy, and region gates       |
| Feedback                     | [feedback UI](web/app/dashboard/feedback/page.tsx) and persisted beta feedback API             | Implemented and linked to build tag                            |
| Launch readiness             | [readiness service](src/beta/beta.service.ts) and `/api/v1/launch/readiness`                   | Explicitly reports deferred/blocking Phase 6/7/compliance work |
| Operations and rollback      | [beta launch guide](docs/beta-launch.md), [launch report](docs/launch-report.md), launch smoke | Technical-beta runbook and placeholders completed              |
| Commercial scope             | Payment, payout, purchase, wallet, invoice and revenue-share requirements                      | Deferred with Phase 6; disabled from technical beta            |
| Production certification     | 500 CCU, adversarial isolation, failover and restore certification                             | Deferred with Phase 7; technical beta makes no such claim      |
| Regional compliance approval | [compliance baseline](docs/compliance-retention.md)                                            | Blocked until qualified review and signed evidence             |

# **6. Initial release scope**

Not every requirement needs to be implemented before the first public release. The following release strategy reduces development risk.

Phase 1

**MVP — Core platform**

- User registration and authentication
- Player and developer dashboards
- Game registration and publishing
- Browser and downloadable game support
- Unity SDK and generic REST API
- Game-server deployment
- Dedicated game servers
- Lobby and matchmaking
- Real-time and turn-based session support
- Basic developer billing
- Basic administration

Phase 2

**Commercial release**

- Developer subscriptions
- Usage-based hosting billing
- Payment integration
- Revenue sharing and payouts
- In-game purchases
- Leaderboards and achievements
- Game analytics
- Multi-region infrastructure
- Unreal and Godot SDKs

Phase 3

**Ecosystem expansion**

- Advertising monetization
- Advanced matchmaking
- Social and community features
- Advanced anti-cheat
- Recommendation engine
- Developer marketplace
- Advanced analytics
- Additional Asian regions
- Third-party integrations

# **7. Requirements traceability and acceptance criteria**

The platform should not be considered production-ready merely because individual features have been implemented.

The following acceptance conditions must be satisfied.

| Area                   | Acceptance condition                                                      |
| ---------------------- | ------------------------------------------------------------------------- |
| Authentication         | Players and developers can register, authenticate and manage permissions. |
| Game publishing        | A developer can upload, validate and publish a game.                      |
| Engine integration     | A Unity game can integrate with platform services through the SDK.        |
| Generic integration    | A custom-engine game can use documented platform APIs.                    |
| Browser execution      | A supported browser game can launch from the game portal.                 |
| Downloadable execution | Players can download and launch supported builds.                         |
| Multiplayer            | Players can create and join multiplayer sessions.                         |
| Matchmaking            | Players can be matched and assigned to a game server.                     |
| Dedicated hosting      | The platform can provision and terminate game servers.                    |
| Self-hosting           | Developers can connect external game servers.                             |
| Billing                | Resource consumption is recorded and billed correctly.                    |
| Monetization           | A player can complete a supported purchase.                               |
| Revenue sharing        | Developer revenue and platform commissions are calculated correctly.      |
| Analytics              | Developers can access game and server statistics.                         |
| Security               | Unauthorized users cannot access another developer's resources.           |
| Scalability            | The platform passes a 500 CCU load test under an agreed workload profile. |
| Reliability            | Critical services recover from simulated instance failures.               |

# **8. Explicit exclusions from the initial release**

The following are not required for the initial MVP unless separately approved:

- Building a proprietary game engine.
- Developing games on behalf of third-party developers.
- Building a complete desktop game launcher.
- Developing a proprietary payment processing network.
- Guaranteed compatibility with every game engine or engine version.
- Full protection against all forms of cheating.
- Global infrastructure deployment.
- Console certification and distribution.
- A proprietary voice-chat infrastructure.
- Blockchain or cryptocurrency integration.

# **9. Key architectural constraints**

The implementation must respect these constraints:

1. **Engine independence:** Core platform services must not depend on Unity, Unreal or another specific engine.
2. **Separation of concerns:** Player services, developer services, game execution, networking and billing must have clear boundaries.
3. **Game isolation:** Third-party executable code must never run directly inside core application services.
4. **Independent scaling:** Game servers must scale separately from web APIs and databases.
5. **Multi-tenancy:** Developer studios must have isolated data, permissions, billing and resources.
6. **API-first architecture:** All platform capabilities should be accessible through documented interfaces.
7. **Cloud-native infrastructure:** Services must support automated deployment, monitoring and horizontal scaling.
8. **Financial traceability:** Every charge, payment, commission and payout must be auditable.

# **10. Final project success criteria**

The first production release will be considered successful when:

# **500**

Concurrent players

Initial capacity target

# **99.9%**

Platform availability

Monthly target

# **3+**

Engine integrations

Initial ecosystem direction

# **2**

Execution models

Browser and downloadable

- Developers can publish and manage games independently.
- Players can discover and play multiplayer games.
- Platform-hosted and external dedicated servers work.
- Both real-time and turn-based gameplay are supported.
- Developer billing and revenue sharing work correctly.
- Platform monitoring and administration are operational.
- Security and isolation tests pass.
- Load testing validates the initial 500 CCU target.

# **11. Important decisions to freeze before implementation**

There are several technical details that need explicit definitions to avoid ambiguity during development.

| Decision                         | Proposed baseline                                                   |
| -------------------------------- | ------------------------------------------------------------------- |
| Game server runtime              | Linux containers, with other runtimes supported where necessary     |
| Game networking                  | WebSocket and UDP                                                   |
| Browser integration              | HTML5/WebGL with browser-compatible SDK                             |
| Dedicated server orchestration   | Kubernetes or a specialized game-server orchestrator such as Agones |
| Core database                    | PostgreSQL                                                          |
| Cache and real-time coordination | Redis                                                               |
| Game build storage               | S3-compatible object storage                                        |
| API architecture                 | REST + WebSocket                                                    |
| Authentication                   | OAuth 2.0 / OpenID Connect                                          |
| Infrastructure                   | Cloud-based, multi-region capable                                   |
| Monitoring                       | Metrics, centralized logs and distributed tracing                   |
| Deployment                       | Docker-based CI/CD                                                  |

These are proposed implementation choices, not additional confirmed business decisions.

## **12. Requirements baseline conclusion**

This document establishes the functional scope, operational quality targets, business rules and acceptance criteria for the multiplayer game platform.

The central product is not simply a website that hosts games. It is a **multiplayer game platform with distribution, developer tooling, game-server infrastructure, networking, billing and monetization capabilities**.

The architecture must support two distinct customers:

- **Players:** Discover, purchase and play games.
- **Developers:** Publish, integrate, host and monetize games.

The most important engineering objective is to build a reusable infrastructure layer that allows games developed with different engines to use the same platform services.

**Recommended next deliverable:** Convert these requirements into a formal Software Requirements Specification (SRS), with unique requirement IDs, detailed use cases, system boundary diagrams, requirement-to-test traceability and measurable acceptance tests. This should become the baseline for database design, API contracts, architecture and development estimation.
