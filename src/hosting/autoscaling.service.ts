import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import { Environment } from '../config/env';
import { DatabaseService } from '../infrastructure/database.service';
import { HostingService } from './hosting.service';
import { ServerSecurityService } from '../multiplayer/server-security.service';

interface ScaleCandidate {
  game_id: string;
  studio_id: string;
  game_version_id: string;
  region_id: string;
  min_instances: number;
  max_instances: number;
  target_players_per_instance: number;
  scale_up_threshold_percent: number;
  desired: number;
  active: string;
  players: string;
  idle_since: Date | null;
  scale_down_idle_seconds: number;
}

@Injectable()
export class AutoscalingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AutoscalingService.name);
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly database: DatabaseService,
    private readonly hosting: HostingService,
    private readonly config: ConfigService<Environment, true>,
    private readonly security: ServerSecurityService,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      void this.reconcile().catch((error: unknown) => {
        this.logger.error({ err: error }, 'Autoscaling reconciliation failed');
      });
    }, 30_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async reconcile(): Promise<number> {
    const endpoint = this.config.get('SERVER_ORCHESTRATOR_ENDPOINT', { infer: true });
    const token = this.config.get('SERVER_ORCHESTRATOR_TOKEN', { infer: true });
    if (!endpoint || !token) return 0;

    const candidates = await this.database.query<ScaleCandidate>(
      `WITH per_region AS (
         SELECT ghp.game_id, g.studio_id, ghp.game_version_id,
                region.region_id, ghp.min_instances, ghp.max_instances,
                ghp.target_players_per_instance, ghp.scale_up_threshold_percent,
                ghp.scale_down_idle_seconds,
                count(sr.id) FILTER (
                  WHERE sr.lifecycle_status IN ('REQUESTED','PROVISIONING','HEALTHY','DRAINING')
                )::int AS desired,
                count(sr.id) FILTER (WHERE sr.healthy = true)::text AS active,
                COALESCE(sum(sr.active_players) FILTER (WHERE sr.healthy = true), 0)::text AS players,
                min(sr.last_health_at) FILTER (
                  WHERE sr.healthy = true AND sr.active_players = 0
                ) AS idle_since
         FROM game_hosting_policies ghp
         JOIN games g ON g.id = ghp.game_id AND g.status = 'PUBLISHED'
         CROSS JOIN unnest(ghp.enabled_regions) AS region(region_id)
         LEFT JOIN server_registrations sr
           ON sr.game_id = ghp.game_id
          AND sr.game_version_id = ghp.game_version_id
          AND sr.region_id = region.region_id AND sr.mode = 'PLATFORM_HOSTED'
         GROUP BY ghp.game_id, g.studio_id, ghp.game_version_id, region.region_id,
                  ghp.min_instances, ghp.max_instances,
                  ghp.target_players_per_instance, ghp.scale_up_threshold_percent,
                  ghp.scale_down_idle_seconds
       )
       SELECT * FROM per_region`,
    );
    let changes = 0;
    for (const candidate of candidates.rows) {
      const active = Number(candidate.active);
      const players = Number(candidate.players);
      const capacity = active * candidate.target_players_per_instance;
      const pressure = capacity === 0 ? 100 : (players / capacity) * 100;
      if (
        candidate.desired < candidate.min_instances ||
        (pressure >= candidate.scale_up_threshold_percent &&
          candidate.desired < candidate.max_instances)
      ) {
        await this.hosting.enforceProvisioningQuota(candidate.game_id, candidate.studio_id);
        const capabilitySecret = randomBytes(48).toString('base64url');
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${token}`,
            'idempotency-key': randomBytes(16).toString('hex'),
          },
          body: JSON.stringify({
            action: 'scale-up',
            gameId: candidate.game_id,
            gameVersionId: candidate.game_version_id,
            regionId: candidate.region_id,
            targetPlayers: candidate.target_players_per_instance,
            capabilitySecret,
          }),
          signal: AbortSignal.timeout(15_000),
        });
        if (!response.ok) {
          throw new Error(`Autoscaler request failed with ${String(response.status)}`);
        }
        const policy = await this.hosting.provisioningPolicy(
          candidate.game_id,
          candidate.region_id,
        );
        const provisioned = (await response.json()) as {
          serverId: unknown;
          endpoint: unknown;
          capabilitySecret: unknown;
        };
        if (
          typeof provisioned.endpoint !== 'string' ||
          provisioned.capabilitySecret !== capabilitySecret
        ) {
          throw new Error('Autoscaler returned an invalid server contract');
        }
        await this.security.validateEndpoint(provisioned.endpoint);
        await this.database.query(
          `INSERT INTO server_registrations
             (game_id, game_version_id, region_id, mode, endpoint, capability_token_hash,
              capabilities, max_players, lifecycle_status, desired_state, orchestrator_id,
              runtime_profile)
           VALUES ($1, $2, $3, 'PLATFORM_HOSTED', $4, $5,
                   ARRAY['realtime-ws','turn-based']::text[], $6,
                   'PROVISIONING', 'PROVISIONING', $7, $8::jsonb)`,
          [
            candidate.game_id,
            candidate.game_version_id,
            candidate.region_id,
            provisioned.endpoint,
            this.hash(capabilitySecret),
            candidate.target_players_per_instance,
            typeof provisioned.serverId === 'string' ? provisioned.serverId : null,
            JSON.stringify(policy.resources),
          ],
        );
        changes += 1;
      } else if (
        candidate.idle_since &&
        candidate.desired > candidate.min_instances &&
        Date.now() - candidate.idle_since.getTime() >= candidate.scale_down_idle_seconds * 1000
      ) {
        const idle = await this.database.query<{
          id: string;
          lifecycle_status: string;
          orchestrator_id: string | null;
        }>(
          `SELECT id, lifecycle_status, orchestrator_id FROM server_registrations
           WHERE game_id = $1 AND game_version_id = $2 AND region_id = $3
             AND mode = 'PLATFORM_HOSTED' AND healthy = true AND active_players = 0
           ORDER BY last_health_at ASC LIMIT 1`,
          [candidate.game_id, candidate.game_version_id, candidate.region_id],
        );
        const server = idle.rows[0];
        if (server) {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              authorization: `Bearer ${token}`,
              'idempotency-key': randomBytes(16).toString('hex'),
            },
            body: JSON.stringify({
              action: 'drain',
              serverId: server.id,
              orchestratorId: server.orchestrator_id,
            }),
            signal: AbortSignal.timeout(15_000),
          });
          if (!response.ok) {
            throw new Error(`Autoscaler drain request failed with ${String(response.status)}`);
          }
          await this.database.query(
            `UPDATE server_registrations
             SET lifecycle_status = 'DRAINING', desired_state = 'DRAINING',
                 healthy = false, drain_started_at = now(), updated_at = now()
             WHERE id = $1`,
            [server.id],
          );
          changes += 1;
        }
      }
    }
    return changes;
  }

  private hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }
}
