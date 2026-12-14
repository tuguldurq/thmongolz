import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { unzipSync } from 'fflate';
import { Environment } from '../config/env';
import { DatabaseService } from '../infrastructure/database.service';
import { PackageManifest } from '../publishing/package-manifest';
import { PackageStorageService } from '../publishing/package-storage.service';
import { StudioAccessService } from '../studios/studio-access.service';
import { HostingResourceProfile } from './hosting.types';
import {
  HostingLifecycleDto,
  RuntimeLaunchDto,
  UpdateSubscriptionDto,
  UpsertHostingPolicyDto,
  UsageSummaryQueryDto,
} from './hosting.dto';

interface PolicyRow {
  game_id: string;
  game_version_id: string;
  min_instances: number;
  max_instances: number;
  target_players_per_instance: number;
  scale_up_threshold_percent: number;
  scale_down_idle_seconds: number;
  max_lifetime_seconds: number;
  drain_timeout_seconds: number;
  cpu_milli: number;
  memory_mib: number;
  storage_mib: number;
  max_processes: number;
  egress_allowlist: string[];
  enabled_regions: string[];
}

interface GameRow {
  id: string;
  studio_id: string;
  status: string;
  published_version_id: string | null;
  server_mode: string;
  manifest: PackageManifest;
}

interface SubscriptionRow {
  studio_id: string;
  plan_id: string;
  spending_limit_cents: number;
  alert_threshold_percent: number;
  max_platform_servers: number;
}

@Injectable()
export class HostingService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: StudioAccessService,
    @Optional() private readonly packageStorage?: PackageStorageService,
    @Optional() private readonly config?: ConfigService<Environment, true>,
  ) {}

  async plans(): Promise<unknown[]> {
    const result = await this.database.query<{
      id: string;
      name: string;
      billing_cycle: string;
      monthly_price_cents: number;
      max_platform_servers: number;
    }>(
      `SELECT id, name, billing_cycle, monthly_price_cents, max_platform_servers
       FROM hosting_plans ORDER BY monthly_price_cents`,
    );
    return result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      billingCycle: row.billing_cycle,
      monthlyPriceCents: row.monthly_price_cents,
      maxPlatformServers: row.max_platform_servers,
    }));
  }

  async subscription(studioId: string, accountId: string): Promise<unknown> {
    await this.access.requireRole(studioId, accountId, 'VIEWER');
    const result = await this.database.query<SubscriptionRow>(
      `SELECT s.studio_id, s.plan_id, s.spending_limit_cents,
              s.alert_threshold_percent, p.max_platform_servers
       FROM studio_hosting_subscriptions s
       JOIN hosting_plans p ON p.id = s.plan_id
       WHERE s.studio_id = $1`,
      [studioId],
    );
    const row = result.rows[0];
    return row
      ? this.publicSubscription(row)
      : {
          studioId,
          planId: 'free-monthly',
          spendingLimitCents: 0,
          alertThresholdPercent: 80,
          maxPlatformServers: 1,
        };
  }

  async updateSubscription(
    studioId: string,
    accountId: string,
    dto: UpdateSubscriptionDto,
  ): Promise<unknown> {
    await this.access.requireRole(studioId, accountId, 'OWNER');
    const result = await this.database.query<SubscriptionRow>(
      `INSERT INTO studio_hosting_subscriptions
         (studio_id, plan_id, spending_limit_cents, alert_threshold_percent)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (studio_id) DO UPDATE
         SET plan_id = EXCLUDED.plan_id,
             spending_limit_cents = COALESCE($3, studio_hosting_subscriptions.spending_limit_cents),
             alert_threshold_percent = COALESCE(
               $4, studio_hosting_subscriptions.alert_threshold_percent
             ),
             updated_at = now()
       RETURNING studio_id, plan_id, spending_limit_cents, alert_threshold_percent,
                 (SELECT max_platform_servers FROM hosting_plans WHERE id = $2)
                   AS max_platform_servers`,
      [studioId, dto.planId, dto.spendingLimitCents, dto.alertThresholdPercent],
    );
    const row = result.rows[0];
    if (!row) throw new Error('Hosting subscription upsert did not return a row');
    return this.publicSubscription(row);
  }

  async upsertPolicy(
    gameId: string,
    accountId: string,
    dto: UpsertHostingPolicyDto,
  ): Promise<unknown> {
    const game = await this.requireGame(gameId);
    await this.access.requireRole(game.studio_id, accountId, 'DEVELOPER');
    if (game.server_mode !== 'PLATFORM_HOSTED') {
      throw new ConflictException('Hosting policy is only valid for platform-hosted games');
    }
    if (dto.minInstances > dto.maxInstances) {
      throw new BadRequestException('minInstances cannot exceed maxInstances');
    }
    await this.requireRegions(dto.enabledRegions);
    const resources = this.resourcesFromManifest(game.manifest, dto.egressAllowlist ?? []);
    const result = await this.database.query<PolicyRow>(
      `INSERT INTO game_hosting_policies
         (game_id, game_version_id, min_instances, max_instances,
          target_players_per_instance, scale_up_threshold_percent,
          scale_down_idle_seconds, cpu_milli, memory_mib, storage_mib,
          max_processes, egress_allowlist, enabled_regions)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::text[], $13::text[])
       ON CONFLICT (game_id) DO UPDATE
         SET game_version_id = EXCLUDED.game_version_id,
             min_instances = EXCLUDED.min_instances,
             max_instances = EXCLUDED.max_instances,
             target_players_per_instance = EXCLUDED.target_players_per_instance,
             scale_up_threshold_percent = EXCLUDED.scale_up_threshold_percent,
             scale_down_idle_seconds = EXCLUDED.scale_down_idle_seconds,
             cpu_milli = EXCLUDED.cpu_milli,
             memory_mib = EXCLUDED.memory_mib,
             storage_mib = EXCLUDED.storage_mib,
             max_processes = EXCLUDED.max_processes,
             egress_allowlist = EXCLUDED.egress_allowlist,
             enabled_regions = EXCLUDED.enabled_regions,
             updated_at = now()
       RETURNING *`,
      [
        game.id,
        game.published_version_id,
        dto.minInstances,
        dto.maxInstances,
        dto.targetPlayersPerInstance,
        dto.scaleUpThresholdPercent ?? 75,
        dto.scaleDownIdleSeconds ?? 600,
        resources.cpuMilli,
        resources.memoryMiB,
        resources.storageMiB,
        resources.maxProcesses,
        resources.egressAllowlist,
        dto.enabledRegions,
      ],
    );
    const row = result.rows[0];
    if (!row) throw new Error('Hosting policy upsert did not return a row');
    return this.publicPolicy(row);
  }

  async policy(gameId: string, accountId: string): Promise<unknown> {
    const game = await this.requireGame(gameId);
    await this.access.requireRole(game.studio_id, accountId, 'VIEWER');
    const result = await this.database.query<PolicyRow>(
      'SELECT * FROM game_hosting_policies WHERE game_id = $1',
      [gameId],
    );
    const row = result.rows[0];
    if (!row) throw new NotFoundException('Hosting policy not found');
    return this.publicPolicy(row);
  }

  async runtimeLaunch(gameId: string, accountId: string, dto: RuntimeLaunchDto): Promise<unknown> {
    const game = await this.requireGame(gameId);
    const manifestPlatforms = game.manifest.platforms;
    if (!manifestPlatforms.includes(dto.platform)) {
      throw new ConflictException('Platform is not supported by the published version');
    }
    const runtimeKind = dto.platform === 'web' ? 'BROWSER' : 'DOWNLOADABLE';
    const token = randomBytes(32).toString('base64url');
    const launch = await this.database.query<{ id: string }>(
      `INSERT INTO runtime_launches
         (game_id, game_version_id, account_id, runtime_kind, platform, launch_token_hash, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, now() + interval '10 minutes')
       RETURNING id`,
      [
        game.id,
        game.published_version_id,
        accountId,
        runtimeKind,
        dto.platform,
        createHash('sha256').update(token).digest('hex'),
      ],
    );
    const row = launch.rows[0];
    if (!row) throw new Error('Runtime launch insert did not return a row');
    return {
      launchId: row.id,
      runtimeKind,
      platform: dto.platform,
      entrypoint: game.manifest.entrypoint,
      version: game.manifest.version,
      token,
      expiresIn: 600,
      download: runtimeKind === 'DOWNLOADABLE',
      launchUrl:
        runtimeKind === 'BROWSER'
          ? `/api/backend/runtime/${row.id}/${token}/${game.manifest.entrypoint}`
          : null,
    };
  }

  async runtimeAsset(launchId: string, token: string, requestedPath: string) {
    if (!this.packageStorage) throw new NotFoundException('Runtime package storage is unavailable');
    const result = await this.database.query<{
      package_key: string;
      manifest: PackageManifest;
      launch_token_hash: string;
      expires_at: Date;
      runtime_kind: string;
      game_id: string;
      account_id: string;
    }>(
      `SELECT gv.package_key, gv.manifest, rl.launch_token_hash, rl.expires_at, rl.runtime_kind,
              rl.game_id, rl.account_id
       FROM runtime_launches rl
       JOIN game_versions gv ON gv.id = rl.game_version_id
       WHERE rl.id = $1`,
      [launchId],
    );
    const row = result.rows[0];
    if (
      !row?.package_key ||
      row.runtime_kind !== 'BROWSER' ||
      row.expires_at <= new Date() ||
      row.launch_token_hash !== createHash('sha256').update(token).digest('hex')
    ) {
      throw new NotFoundException('Runtime launch not found');
    }

    const requested = requestedPath.replace(/^\/+/, '');
    if (requested === 'platform-config.json') {
      return {
        contents: Buffer.from(
          JSON.stringify({
            gameId: row.game_id,
            version: row.manifest.version,
            apiBase: '/api/backend',
            ranked: true,
          }),
        ),
        mediaType: 'application/json',
      };
    }
    if (
      requested.includes('..') ||
      !row.manifest.artifacts.some((artifact) => artifact.path === requested)
    ) {
      throw new NotFoundException('Runtime asset not found');
    }
    const archive = unzipSync(await this.packageStorage.read(row.package_key));
    const asset = archive[requested];
    if (!asset) throw new NotFoundException('Runtime asset not found');
    return {
      contents: Buffer.from(asset),
      mediaType: row.manifest.artifacts.find((artifact) => artifact.path === requested)?.mediaType,
    };
  }

  async recordLifecycle(
    serverId: string,
    suppliedToken: string,
    expectedToken: string,
    dto: HostingLifecycleDto,
  ): Promise<void> {
    if (!suppliedToken || !expectedToken) {
      throw new BadRequestException('Orchestrator authorization is required');
    }
    const supplied = Buffer.from(suppliedToken);
    const expected = Buffer.from(expectedToken);
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      throw new BadRequestException('Orchestrator authorization is required');
    }
    await this.database.transaction(async (client) => {
      const server = await client.query<{
        id: string;
        game_id: string;
        lifecycle_status: string;
      }>(
        'SELECT id, game_id, lifecycle_status FROM server_registrations WHERE id = $1 FOR UPDATE',
        [serverId],
      );
      const row = server.rows[0];
      if (!row) throw new NotFoundException('Server not found');
      await client.query(
        `UPDATE server_registrations
         SET lifecycle_status = $2::text::"ServerLifecycleStatus",
             desired_state = $2::text::"HostingServerState",
             orchestrator_id = $3,
             started_at = CASE WHEN $2::text = 'HEALTHY' THEN COALESCE(started_at, now()) ELSE started_at END,
             terminated_at = CASE WHEN $2::text IN ('STOPPED','FAILED') THEN COALESCE(terminated_at, now()) ELSE terminated_at END,
             healthy = $2::text = 'HEALTHY',
             updated_at = now()
         WHERE id = $1`,
        [serverId, dto.state, dto.orchestratorId],
      );
      await client.query(
        `INSERT INTO hosting_lifecycle_events
           (server_id, game_id, previous_state, next_state, reason, metadata)
         VALUES ($1, $2, $3::text::"HostingServerState", $4, $5, $6::jsonb)`,
        [
          serverId,
          row.game_id,
          row.lifecycle_status,
          dto.state,
          dto.reason ?? `orchestrator:${dto.state.toLowerCase()}`,
          JSON.stringify({ orchestratorId: dto.orchestratorId }),
        ],
      );
    });
  }

  async drainServer(
    serverId: string,
    gameId: string,
    accountId: string,
    requestId: string,
  ): Promise<void> {
    const game = await this.requireGame(gameId);
    await this.access.requireRole(game.studio_id, accountId, 'ADMIN');
    const orchestrator = await this.database.query<{ orchestrator_id: string | null }>(
      `SELECT orchestrator_id FROM server_registrations
       WHERE id = $1 AND game_id = $2`,
      [serverId, gameId],
    );
    const orchestratorId = orchestrator.rows[0]?.orchestrator_id ?? null;
    if (!orchestrator.rows[0]) throw new NotFoundException('Server not found');
    await this.notifyOrchestrator({
      action: 'drain',
      serverId,
      orchestratorId,
      idempotencyKey: requestId,
    });
    await this.database.transaction(async (client) => {
      const server = await client.query<{ id: string; lifecycle_status: string }>(
        `SELECT id, lifecycle_status FROM server_registrations
         WHERE id = $1 AND game_id = $2 FOR UPDATE`,
        [serverId, gameId],
      );
      const row = server.rows[0];
      if (!row) throw new NotFoundException('Server not found');
      if (row.lifecycle_status === 'STOPPED') {
        throw new ConflictException('Server is already stopped');
      }
      await client.query(
        `UPDATE server_registrations
         SET lifecycle_status = 'DRAINING', desired_state = 'DRAINING',
             healthy = false, drain_started_at = now(), updated_at = now()
         WHERE id = $1`,
        [serverId],
      );
      await client.query(
        `INSERT INTO hosting_lifecycle_events
           (server_id, game_id, previous_state, next_state, reason, actor_account_id, request_id)
         VALUES ($1, $2, $3::text::"HostingServerState",
                 'DRAINING', 'developer-requested drain', $4, $5)`,
        [serverId, gameId, row.lifecycle_status, accountId, requestId],
      );
    });
  }

  async usage(studioId: string, accountId: string, query: UsageSummaryQueryDto): Promise<unknown> {
    await this.access.requireRole(studioId, accountId, 'VIEWER');
    const result = await this.database.query<{
      cpu_millicore_seconds: string;
      memory_mib_seconds: string;
      storage_mib_seconds: string;
      bandwidth_bytes: string;
      active_sessions: number;
      estimated_cents: string;
      spending_limit_cents: number;
    }>(
      `WITH selected AS (
         SELECT hum.*, hs.plan_id, hs.spending_limit_cents
         FROM hosting_usage_measurements hum
         LEFT JOIN studio_hosting_subscriptions hs ON hs.studio_id = hum.studio_id
         WHERE hum.studio_id = $1
           AND ($2::date IS NULL OR hum.measured_at >= $2::date)
           AND ($3::date IS NULL OR hum.measured_at < $3::date + interval '1 day')
       ), prices AS (
         SELECT s.*, p.cpu_millicore_second_price, p.memory_mib_second_price,
                p.bandwidth_byte_price, p.storage_mib_second_price
         FROM selected s
         LEFT JOIN hosting_plans p ON p.id = COALESCE(s.plan_id, 'free-monthly')
       )
       SELECT COALESCE(sum(cpu_millicore_seconds),0)::text AS cpu_millicore_seconds,
              COALESCE(sum(memory_mib_seconds),0)::text AS memory_mib_seconds,
              COALESCE(sum(storage_mib_seconds),0)::text AS storage_mib_seconds,
              COALESCE(sum(bandwidth_bytes),0)::text AS bandwidth_bytes,
              COALESCE(sum(active_sessions),0)::int AS active_sessions,
              COALESCE(sum(
                cpu_millicore_seconds * cpu_millicore_second_price +
                memory_mib_seconds * memory_mib_second_price +
                bandwidth_bytes * bandwidth_byte_price +
                storage_mib_seconds * storage_mib_second_price
              ) * 100,0)::text AS estimated_cents,
              max(COALESCE(spending_limit_cents,0))::int AS spending_limit_cents
       FROM prices`,
      [studioId, query.from ?? null, query.to ?? null],
    );
    const row = result.rows[0];
    return {
      studioId,
      cpuMillicoreSeconds: Number(row?.cpu_millicore_seconds ?? 0),
      memoryMiBSeconds: Number(row?.memory_mib_seconds ?? 0),
      storageMiBSeconds: Number(row?.storage_mib_seconds ?? 0),
      bandwidthBytes: Number(row?.bandwidth_bytes ?? 0),
      activeSessionSamples: row?.active_sessions ?? 0,
      estimatedCents: Math.round(Number(row?.estimated_cents ?? 0)),
      spendingLimitCents: row?.spending_limit_cents ?? 0,
    };
  }

  async servers(gameId: string, accountId: string): Promise<unknown[]> {
    const game = await this.requireGame(gameId);
    await this.access.requireRole(game.studio_id, accountId, 'VIEWER');
    const result = await this.database.query<{
      id: string;
      region_id: string;
      mode: string;
      endpoint: string;
      lifecycle_status: string;
      healthy: boolean;
      active_players: number;
      max_players: number;
      last_health_at: Date | null;
      desired_state: string;
      orchestrator_id: string | null;
    }>(
      `SELECT id, region_id, mode, endpoint, lifecycle_status, healthy,
              active_players, max_players, last_health_at, desired_state,
              orchestrator_id
       FROM server_registrations WHERE game_id = $1
       ORDER BY created_at DESC`,
      [gameId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      regionId: row.region_id,
      mode: row.mode,
      endpoint: row.endpoint,
      lifecycleStatus: row.lifecycle_status,
      desiredState: row.desired_state,
      healthy: row.healthy,
      activePlayers: row.active_players,
      maxPlayers: row.max_players,
      lastHealthAt: row.last_health_at,
      orchestratorId: row.orchestrator_id,
    }));
  }

  async enforceProvisioningQuota(gameId: string, studioId: string): Promise<void> {
    const subscription = await this.database.query<SubscriptionRow>(
      `SELECT s.studio_id, s.plan_id, s.spending_limit_cents,
              s.alert_threshold_percent, p.max_platform_servers
       FROM studio_hosting_subscriptions s
       JOIN hosting_plans p ON p.id = s.plan_id
       WHERE s.studio_id = $1`,
      [studioId],
    );
    const current = subscription.rows[0] ?? {
      studio_id: studioId,
      plan_id: 'free-monthly',
      spending_limit_cents: 0,
      alert_threshold_percent: 80,
      max_platform_servers: 1,
    };
    const running = await this.database.query<{ count: string }>(
      `SELECT count(*)::text AS count
       FROM server_registrations sr
       JOIN games g ON g.id = sr.game_id
       WHERE g.studio_id = $1 AND sr.mode = 'PLATFORM_HOSTED'
         AND sr.lifecycle_status NOT IN ('STOPPED','FAILED')`,
      [studioId],
    );
    if (Number(running.rows[0]?.count ?? 0) >= current.max_platform_servers) {
      throw new ConflictException('Studio hosting plan server limit has been reached');
    }
    if (current.spending_limit_cents > 0) {
      const spend = await this.database.query<{ estimated_cents: string }>(
        `SELECT round(sum(
           hum.cpu_millicore_seconds * p.cpu_millicore_second_price +
           hum.memory_mib_seconds * p.memory_mib_second_price +
           hum.bandwidth_bytes * p.bandwidth_byte_price +
           hum.storage_mib_seconds * p.storage_mib_second_price
         ) * 100)::text AS estimated_cents
         FROM hosting_usage_measurements hum
         JOIN hosting_plans p ON p.id = $2
         WHERE hum.studio_id = $1 AND hum.measured_at >= date_trunc('month', now())`,
        [studioId, current.plan_id],
      );
      if (Math.round(Number(spend.rows[0]?.estimated_cents ?? 0)) >= current.spending_limit_cents) {
        throw new ConflictException('Studio hosting spending limit has been reached');
      }
    }

    if (current.spending_limit_cents === 0 && current.plan_id === 'free-monthly') {
      const policy = await this.database.query<PolicyRow>(
        'SELECT * FROM game_hosting_policies WHERE game_id = $1',
        [gameId],
      );
      if (policy.rows[0]?.min_instances && policy.rows[0].min_instances > 0) {
        throw new ConflictException('Free hosting cannot reserve minimum instances');
      }
    }
  }

  async provisioningPolicy(
    gameId: string,
    regionId: string,
  ): Promise<{
    targetPlayersPerInstance: number;
    resources: HostingResourceProfile;
  }> {
    const result = await this.database.query<PolicyRow>(
      'SELECT * FROM game_hosting_policies WHERE game_id = $1',
      [gameId],
    );
    const row = result.rows[0];
    if (!row) throw new ConflictException('Configure a hosting policy before provisioning');
    if (!row.enabled_regions.includes(regionId)) {
      throw new ConflictException('Region is not enabled by the game hosting policy');
    }
    return {
      targetPlayersPerInstance: row.target_players_per_instance,
      resources: {
        cpuMilli: row.cpu_milli,
        memoryMiB: row.memory_mib,
        storageMiB: row.storage_mib,
        maxProcesses: row.max_processes,
        egressAllowlist: row.egress_allowlist,
        nonRoot: true,
        readOnlyRootFilesystem: true,
        allowPrivilegeEscalation: false,
        droppedCapabilities: ['ALL'],
        metadataEndpointsDenied: true,
      },
    };
  }

  private async requireGame(gameId: string): Promise<GameRow> {
    const result = await this.database.query<GameRow>(
      `SELECT g.id, g.studio_id, g.status, g.published_version_id,
              g.server_mode, gv.manifest
       FROM games g
       JOIN game_versions gv ON gv.id = g.published_version_id
       WHERE g.id = $1 AND g.status = 'PUBLISHED'`,
      [gameId],
    );
    const row = result.rows[0];
    if (!row) throw new NotFoundException('Published game not found');
    return row;
  }

  private async requireRegions(regionIds: string[]): Promise<void> {
    const result = await this.database.query<{ id: string }>(
      'SELECT id FROM regions WHERE id = ANY($1::text[]) AND enabled = true',
      [regionIds],
    );
    if (result.rows.length !== new Set(regionIds).size) {
      throw new BadRequestException('One or more hosting regions are unavailable');
    }
  }

  private async notifyOrchestrator(input: {
    action: 'drain';
    serverId: string;
    orchestratorId: string | null;
    idempotencyKey: string;
  }): Promise<void> {
    const endpoint = this.config?.get('SERVER_ORCHESTRATOR_ENDPOINT', { infer: true });
    const token = this.config?.get('SERVER_ORCHESTRATOR_TOKEN', { infer: true });
    if (!endpoint || !token) return;
    if (!input.orchestratorId) {
      throw new ConflictException('Server has no orchestrator lifecycle identifier');
    }
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
        'idempotency-key': input.idempotencyKey,
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      throw new ConflictException('Orchestrator rejected server drain');
    }
  }

  private resourcesFromManifest(
    manifest: PackageManifest,
    egressAllowlist: string[],
  ): HostingResourceProfile {
    for (const url of egressAllowlist) {
      const hostname = new URL(url).hostname.toLowerCase();
      if (
        hostname === 'localhost' ||
        hostname.endsWith('.internal') ||
        hostname.endsWith('.local') ||
        hostname.includes('metadata')
      ) {
        throw new BadRequestException('Egress allowlist contains a restricted destination');
      }
    }
    return {
      ...manifest.resources,
      egressAllowlist,
      nonRoot: true,
      readOnlyRootFilesystem: true,
      allowPrivilegeEscalation: false,
      droppedCapabilities: ['ALL'],
      metadataEndpointsDenied: true,
    };
  }

  private publicPolicy(row: PolicyRow): Record<string, unknown> {
    return {
      gameId: row.game_id,
      gameVersionId: row.game_version_id,
      minInstances: row.min_instances,
      maxInstances: row.max_instances,
      targetPlayersPerInstance: row.target_players_per_instance,
      scaleUpThresholdPercent: row.scale_up_threshold_percent,
      scaleDownIdleSeconds: row.scale_down_idle_seconds,
      maxLifetimeSeconds: row.max_lifetime_seconds,
      drainTimeoutSeconds: row.drain_timeout_seconds,
      resources: {
        cpuMilli: row.cpu_milli,
        memoryMiB: row.memory_mib,
        storageMiB: row.storage_mib,
        maxProcesses: row.max_processes,
        egressAllowlist: row.egress_allowlist,
      },
      enabledRegions: row.enabled_regions,
    };
  }

  private publicSubscription(row: SubscriptionRow): Record<string, unknown> {
    return {
      studioId: row.studio_id,
      planId: row.plan_id,
      spendingLimitCents: row.spending_limit_cents,
      alertThresholdPercent: row.alert_threshold_percent,
      maxPlatformServers: row.max_platform_servers,
    };
  }
}
