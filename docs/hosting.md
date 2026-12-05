# Automated hosting contract

Phase 5 separates the platform hosting control plane from the infrastructure runtime. The platform
owns authorization, policy, quotas, lifecycle state, allocation, metering, and audit. The configured
orchestrator owns admission, image execution, cluster networking, persistent volume policy, and
physical termination.

## Developer configuration

1. Publish an approved platform-hosted game version.
2. Select a hosting plan and spending limit for the studio.
3. Configure min/max instances, players per instance, scale threshold, idle timeout, and enabled
   regions.
4. Save the game policy. Resource limits come from the validated package manifest and cannot be
   increased by a browser client.
5. Provision manually or allow the autoscaler to reconcile desired capacity.
6. Drain unused or unhealthy servers through the hosting dashboard.

## Orchestrator request

The platform sends the orchestrator:

```json
{
  "gameId": "uuid",
  "gameVersionId": "uuid",
  "regionId": "sea-sin-1",
  "maxPlayers": 32,
  "capabilitySecret": "one-time deployment secret",
  "runtimeProfile": {
    "cpuMilli": 500,
    "memoryMiB": 512,
    "storageMiB": 1024,
    "maxProcesses": 64,
    "egressAllowlist": ["https://telemetry.example.com"],
    "nonRoot": true,
    "readOnlyRootFilesystem": true,
    "allowPrivilegeEscalation": false,
    "droppedCapabilities": ["ALL"],
    "metadataEndpointsDenied": true
  }
}
```

The response must echo the capability secret and provide a public endpoint and orchestrator server
ID. The platform rejects private or malformed endpoints.

Lifecycle callbacks use `POST /api/v1/orchestrator/servers/{serverId}/lifecycle` with the configured
`SERVER_ORCHESTRATOR_TOKEN`. All transitions are recorded with previous and next state.

## Metering

Platform-hosted usage is created from authenticated heartbeat events. Each measurement has:

- server, game, studio, region, and immutable source health-event ID;
- measured interval and timestamp;
- CPU millicore-seconds, memory MiB-seconds, storage MiB-seconds, bandwidth bytes, active sessions;
- plan rate inputs for non-billing estimated cost.

Duplicate source event IDs are rejected by a unique constraint. Actual invoices and ledger entries
remain Phase 6.

## Required production controls

- Kubernetes/admission or equivalent policy enforcement for the runtime profile.
- Isolated node pool or equivalent boundary between untrusted games.
- Default-deny ingress and egress, including metadata IP/hostname denial.
- Seccomp/AppArmor policy, non-root execution, read-only root, dropped capabilities.
- Bounded image size, process count, disk, CPU, memory, bandwidth, and instance lifetime.
- Credential delivery through workload secrets, never package contents or logs.
- Health, allocation, drain, forced termination, volume cleanup, and callback reconciliation tests.
