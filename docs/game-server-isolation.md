# Game-server isolation design

## Threat assumption

Uploaded game-server code is untrusted, may be malicious, and must be assumed to attempt container
escape, credential theft, lateral movement, crypto-mining, abuse, and data exfiltration. Safety is
provided by overlapping controls rather than application-level trust.

## Control model

| Layer         | Required controls                                                                                                                                          |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build         | signed CI identity, dependency and secret scans, reproducible digest, malware/suspicious-file scan, SBOM                                                   |
| Admission     | immutable digest, per-game service account, policy engine, approved registry/region, resource bounds                                                       |
| Runtime       | non-root UID/GID, no privilege escalation, read-only root filesystem, dropped Linux capabilities, seccomp/AppArmor, PID/CPU/memory/storage/bandwidth quota |
| Filesystem    | ephemeral per-instance volume, explicit cache mount, no hostPath, encrypted persistent storage only through brokered interface                             |
| Network       | default-deny ingress/egress, allow only edge/game ports and brokered APIs, deny pod/service/control-plane ranges and metadata IPs/hostnames                |
| Credentials   | workload identity plus short-lived server capability; no database, registry, cloud-admin, or platform signing key                                          |
| Lifecycle     | maximum lifetime, active-session drain, bounded forced termination, volume and credential cleanup, immutable event log                                     |
| Observability | stdout/stderr metadata with tenant/game/session tags, resource metrics, security events, sampled network diagnostics                                       |
| Multi-tenancy | game/tenant isolated namespace and node pool; no two untrusted games share process or secrets                                                              |

## Failure and isolation tests

Phase 1 specifies tests; runtime implementation lands in Phases 3 and 5.

- Attempt privileged mode, host namespaces, host volume, capability addition: admission rejects.
- Attempt metadata service, platform subnet, Redis, PostgreSQL, Kubernetes API: network policy drops.
- Exhaust CPU, memory, PIDs, disk, bandwidth: quota terminates or throttles only the offending
  instance.
- Read another game's environment or volume: denied.
- Replay/extend a session or server token: rejected after expiry/audience mismatch.
- Kill game process abruptly: orchestrator recovers allocation and records lifecycle event without
  affecting the platform control plane.

## Operational boundary

The hosting controller can ask an orchestrator to start a digest with constraints but cannot be
instructed by package content to run shell commands. Package manifests use declarative fields only.
Shell entrypoints are fixed by supported build profiles; developer-supplied arbitrary command
arguments are allowlisted per engine/build type.

## Phase 5 runtime profile

The orchestrator receives a declarative `runtimeProfile` rather than arbitrary process settings:

- `cpuMilli`, `memoryMiB`, `storageMiB`, and `maxProcesses` originate from the validated manifest;
- `egressAllowlist` contains validated HTTPS/WSS destinations selected by the developer;
- `nonRoot`, `readOnlyRootFilesystem`, `allowPrivilegeEscalation: false`, and
  `droppedCapabilities: ["ALL"]` are platform-enforced;
- metadata endpoints, host networking, host paths, and cloud control planes remain outside the
  allowlist by design;
- an orchestration callback can only transition a pre-registered server and must authenticate with
  the platform orchestrator capability.

The database records lifecycle transitions, but process-level seccomp/AppArmor/container-runtime
admission remains the orchestrator's responsibility and must be verified with negative isolation
tests before production.
