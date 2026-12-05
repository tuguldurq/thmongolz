import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import { Environment } from '../config/env';
import { DatabaseService } from '../infrastructure/database.service';
import { StudioAccessService } from '../studios/studio-access.service';
import { ProvisionServerDto, RegisterServerDto, ServerHeartbeatDto } from './multiplayer.dto';
import { ServerSecurityService } from './server-security.service';
import { SessionTokenService } from './session-token.service';
import { HostingService } from '../hosting/hosting.service';

interface GameOwnershipRow {
  id: string;
  studio_id: string;
  status: string;
  server_mode: 'PLATFORM_HOSTED' | 'EXTERNAL';
  published_version_id: string | null;
}

interface ServerRow {
  id: string;
  game_id: string;
  game_version_id: string;
  region_id: string;
  endpoint: string;
  capability_token_hash: string;
  lifecycle_status: string;
  healthy: boolean;
  max_players: number;
}

@Injectable()
export class ServerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ServerService.name);
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly database: DatabaseService,
    private readonly studioAccess: StudioAccessService,
    private readonly security: ServerSecurityService,
    private readonly sessionTokens: SessionTokenService,
    private readonly config: ConfigService<Environment, true>,
    private readonly hosting: HostingService,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      void this.markStaleServers().catch((error: unknown) => {
        this.logger.error({ err: error }, 'Server health monitor failed');
      });
    }, 30_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async register(
    accountId: string,
    dto: RegisterServerDto,
  ): Promise<{ serverId: string; capabilitySecret: string; heartbeatIntervalSeconds: number }> {
    const game = await this.requireGame(dto.gameId, dto.gameVersionId);
    if (game.server_mode !== 'EXTERNAL') {
      throw new ConflictException('Only externally hosted games register server endpoints');
    }
    await this.studioAccess.requireRole(game.studio_id, accountId, 'DEVELOPER');
    await this.security.validateEndpoint(dto.endpoint);
    if (dto.callbackUrl) await this.security.validateEndpoint(dto.callbackUrl);
    await this.requireRegion(dto.regionId);
    const capabilitySecret = randomBytes(48).toString('base64url');
    const result = await this.database.query<ServerRow>(
      `INSERT INTO server_registrations
         (game_id, game_version_id, region_id, mode, endpoint, capability_token_hash,
          capabilities, max_players, callback_url, health_interval_seconds)
       VALUES ($1, $2, $3, 'EXTERNAL', $4, $5, $6::text[], $7, $8, $9)
       RETURNING *`,
      [
        dto.gameId,
        dto.gameVersionId,
        dto.regionId,
        dto.endpoint,
        this.hash(capabilitySecret),
        dto.capabilities,
        dto.maxPlayers,
        dto.callbackUrl ?? null,
        dto.healthIntervalSeconds ?? 90,
      ],
    );
    const row = result.rows[0];
    if (!row) throw new Error('Server registration insert did not return a row');
    return {
      serverId: row.id,
      capabilitySecret,
      heartbeatIntervalSeconds: dto.healthIntervalSeconds ?? 90,
    };
  }

  async provision(accountId: string, gameId: string, dto: ProvisionServerDto): Promise<unknown> {
    const game = await this.requireGame(gameId, dto.gameVersionId);
    if (game.server_mode !== 'PLATFORM_HOSTED') {
      throw new ConflictException('Externally hosted games cannot request platform provisioning');
    }
    await this.studioAccess.requireRole(game.studio_id, accountId, 'DEVELOPER');
    await this.hosting.enforceProvisioningQuota(gameId, game.studio_id);
    const policy = await this.hosting.provisioningPolicy(gameId, dto.regionId);
    const endpoint = this.config.get('SERVER_ORCHESTRATOR_ENDPOINT', { infer: true });
    const token = this.config.get('SERVER_ORCHESTRATOR_TOKEN', { infer: true });
    if (!endpoint || !token) {
      throw new ConflictException('Platform server orchestrator is not configured');
    }
    const capabilitySecret = this.createCapability();
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
        'idempotency-key': randomBytes(16).toString('hex'),
      },
      body: JSON.stringify({
        gameId,
        gameVersionId: dto.gameVersionId,
        regionId: dto.regionId,
        maxPlayers: policy.targetPlayersPerInstance,
        capabilitySecret,
        runtimeProfile: policy.resources,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      throw new ConflictException('Platform server orchestrator rejected provisioning');
    }
    const payload = (await response.json()) as {
      serverId: unknown;
      endpoint: unknown;
      capabilitySecret: unknown;
    };
    if (typeof payload.endpoint !== 'string' || payload.capabilitySecret !== capabilitySecret) {
      throw new ConflictException('Orchestrator returned an invalid server contract');
    }
    await this.security.validateEndpoint(payload.endpoint);
    await this.database.query(
      `INSERT INTO server_registrations
         (game_id, game_version_id, region_id, mode, endpoint, capability_token_hash,
          capabilities, max_players, lifecycle_status, last_health_payload, runtime_profile)
       VALUES ($1, $2, $3, 'PLATFORM_HOSTED', $4, $5,
               ARRAY['realtime-ws','turn-based']::text[], $7, 'PROVISIONING', $6::jsonb, $8::jsonb)`,
      [
        gameId,
        dto.gameVersionId,
        dto.regionId,
        payload.endpoint,
        this.hash(capabilitySecret),
        JSON.stringify({ orchestratorServerId: payload.serverId }),
        policy.targetPlayersPerInstance,
        JSON.stringify(policy.resources),
      ],
    );
    return { status: 'PROVISIONING', endpoint: payload.endpoint };
  }

  async rotateCapability(
    serverId: string,
    accountId: string,
  ): Promise<{ capabilitySecret: string }> {
    const server = await this.requireServer(serverId);
    const game = await this.requireGame(server.game_id, server.game_version_id);
    await this.studioAccess.requireRole(game.studio_id, accountId, 'ADMIN');
    const capabilitySecret = randomBytes(48).toString('base64url');
    await this.database.query(
      'UPDATE server_registrations SET capability_token_hash = $2, updated_at = now() WHERE id = $1',
      [serverId, this.hash(capabilitySecret)],
    );
    return { capabilitySecret };
  }

  async heartbeat(
    serverId: string,
    capabilitySecret: string,
    dto: ServerHeartbeatDto,
  ): Promise<void> {
    const server = await this.authenticateServer(serverId, capabilitySecret);
    if (dto.playerCount > server.max_players) {
      throw new ConflictException('Server player count exceeds registered capacity');
    }
    await this.database.transaction(async (client) => {
      await client.query(
        `UPDATE server_registrations
         SET healthy = true, lifecycle_status = 'HEALTHY', active_players = $2,
             last_health_at = now(), last_health_payload = $3::jsonb,
             bandwidth_bytes = bandwidth_bytes + $4, updated_at = now()
         WHERE id = $1`,
        [serverId, dto.playerCount, JSON.stringify(dto), dto.bandwidthBytes ?? 0],
      );
      await client.query(
        `INSERT INTO server_health_events
           (server_id, active_sessions, player_count, cpu_percent, memory_bytes,
            incident_nonce, bandwidth_bytes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          serverId,
          dto.activeSessions,
          dto.playerCount,
          dto.cpuPercent ?? null,
          dto.memoryBytes ?? null,
          dto.incidentNonce ?? null,
          dto.bandwidthBytes ?? 0,
        ],
      );
    });
  }

  async introspect(serverId: string, capabilitySecret: string, token: string): Promise<unknown> {
    await this.authenticateServer(serverId, capabilitySecret);
    const claims = await this.sessionTokens.verify(token, serverId);
    return this.database.transaction(async (client) => {
      const result = await client.query<{
        id: string;
        status: string;
        credential_jti: string | null;
        credential_consumed_at: Date | null;
        game_status: string;
        account_status: string;
      }>(
        `SELECT gs.id, gs.status, gs.credential_jti, gs.credential_consumed_at,
                g.status AS game_status, a.status AS account_status
         FROM game_sessions gs
         JOIN games g ON g.id = gs.game_id
         JOIN accounts a ON a.id = gs.account_id
         WHERE gs.id = $1 AND gs.account_id = $2
           AND gs.game_id = $3 AND gs.game_version_id = $4
           AND gs.server_id = $5 AND gs.region_id = $6
           AND gs.expires_at > now() AND gs.status IN ('PENDING', 'ACTIVE')
         FOR UPDATE`,
        [
          claims.sessionId,
          claims.accountId,
          claims.gameId,
          claims.versionId,
          claims.serverId,
          claims.regionId,
        ],
      );
      const row = result.rows[0];
      if (!row) {
        throw new UnauthorizedException('Session credential is inactive or replayed');
      }
      if (
        row.credential_jti !== claims.jti ||
        row.credential_consumed_at ||
        row.game_status !== 'PUBLISHED' ||
        row.account_status !== 'ACTIVE'
      ) {
        throw new UnauthorizedException('Session credential is inactive or replayed');
      }
      await client.query(
        `UPDATE game_sessions
         SET status = 'ACTIVE', connected_at = COALESCE(connected_at, now()),
             credential_consumed_at = now()
         WHERE id = $1`,
        [row.id],
      );
      await client.query(
        `UPDATE session_participants
         SET connected_at = COALESCE(connected_at, now())
         WHERE session_id = $1 AND account_id = $2`,
        [row.id, claims.accountId],
      );
      return {
        active: true,
        accountId: claims.accountId,
        gameId: claims.gameId,
        versionId: claims.versionId,
        sessionId: claims.sessionId,
        regionId: claims.regionId,
        serverId: claims.serverId,
        jti: claims.jti,
      };
    });
  }

  private async requireGame(gameId: string, gameVersionId: string): Promise<GameOwnershipRow> {
    const result = await this.database.query<GameOwnershipRow>(
      `SELECT g.id, g.studio_id, g.status, g.server_mode, g.published_version_id
       FROM games g
       JOIN game_versions gv ON gv.id = $2 AND gv.game_id = g.id
       WHERE g.id = $1 AND g.status = 'PUBLISHED'
         AND gv.status = 'PUBLISHED' AND g.published_version_id = gv.id`,
      [gameId, gameVersionId],
    );
    const row = result.rows[0];
    if (!row) throw new NotFoundException('Published game version not found');
    return row;
  }

  private async requireRegion(regionId: string): Promise<void> {
    const result = await this.database.query<{ id: string }>(
      'SELECT id FROM regions WHERE id = $1 AND enabled = true',
      [regionId],
    );
    if (!result.rows[0]) throw new NotFoundException('Region is unavailable');
  }

  private async markStaleServers(): Promise<void> {
    await this.database.query(
      `UPDATE server_registrations
       SET healthy = false, lifecycle_status = 'FAILED', updated_at = now()
       WHERE healthy = true
         AND last_health_at < now() -
           (health_interval_seconds * 3) * interval '1 second'`,
    );
  }

  private createCapability(): string {
    return randomBytes(48).toString('base64url');
  }

  private async requireServer(serverId: string): Promise<ServerRow> {
    const result = await this.database.query<ServerRow>(
      'SELECT * FROM server_registrations WHERE id = $1',
      [serverId],
    );
    const row = result.rows[0];
    if (!row) throw new NotFoundException('Server not found');
    return row;
  }

  private async authenticateServer(serverId: string, capabilitySecret: string): Promise<ServerRow> {
    const server = await this.requireServer(serverId);
    if (server.capability_token_hash !== this.hash(capabilitySecret)) {
      throw new ForbiddenException('Server capability is invalid');
    }
    return server;
  }

  private hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }
}
