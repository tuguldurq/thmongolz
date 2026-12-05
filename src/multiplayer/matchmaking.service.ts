import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { PoolClient } from 'pg';
import { DatabaseService } from '../infrastructure/database.service';
import { PackageManifest } from '../publishing/package-manifest';
import { JoinQueueDto } from './multiplayer.dto';
import { RedisCoordinationService } from './redis-coordination.service';
import { SessionTokenService } from './session-token.service';

interface QueueLobbyRow {
  id: string;
  game_id: string;
  game_version_id: string;
  owner_account_id: string;
  region_id: string;
  status: string;
  max_players: number;
  manifest: PackageManifest;
}

interface TicketRow {
  id: string;
  lobby_id: string;
  game_id: string;
  game_version_id: string;
  region_id: string;
  player_count: number;
  status: string;
  expires_at: Date;
}

interface ServerRow {
  id: string;
  endpoint: string;
  max_players: number;
  active_players: number;
}

@Injectable()
export class MatchmakingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MatchmakingService.name);
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly database: DatabaseService,
    private readonly coordination: RedisCoordinationService,
    private readonly sessionTokens: SessionTokenService,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      void this.processExpiredAndPending().catch((error: unknown) => {
        this.logger.error({ err: error }, 'Matchmaking worker iteration failed');
      });
    }, 5_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async enqueue(accountId: string, dto: JoinQueueDto): Promise<unknown> {
    return this.coordination.withLock(`lobby:${dto.lobbyId}`, 15, () =>
      this.database.transaction(async (client) => {
        const lobbyResult = await client.query<QueueLobbyRow>(
          `SELECT l.*, gv.manifest
           FROM lobbies l
           JOIN game_versions gv ON gv.id = l.game_version_id
           WHERE l.id = $1 FOR UPDATE`,
          [dto.lobbyId],
        );
        const lobby = lobbyResult.rows[0];
        if (!lobby) throw new NotFoundException('Lobby not found');
        if (lobby.owner_account_id !== accountId) {
          throw new ConflictException('Only the lobby owner can start matchmaking');
        }
        if (lobby.status !== 'OPEN') {
          throw new ConflictException('Lobby is not open for matchmaking');
        }
        const members = await client.query<{ count: string; ready: string }>(
          `SELECT count(*)::text AS count,
                  count(*) FILTER (WHERE status = 'READY')::text AS ready
           FROM lobby_members
           WHERE lobby_id = $1 AND status <> 'LEFT'`,
          [lobby.id],
        );
        const playerCount = Number(members.rows[0]?.count ?? 0);
        const readyCount = Number(members.rows[0]?.ready ?? 0);
        if (playerCount < lobby.manifest.multiplayer.minPlayers) {
          throw new ConflictException('Lobby does not have enough players');
        }
        if (playerCount !== readyCount) {
          throw new ConflictException('All lobby members must be ready');
        }
        const existing = await client.query<{ id: string }>(
          `SELECT id FROM matchmaking_tickets
           WHERE lobby_id = $1 AND status = 'QUEUED'`,
          [lobby.id],
        );
        if (existing.rows[0]) throw new ConflictException('Lobby is already queued');

        const ticket = await client.query<TicketRow>(
          `INSERT INTO matchmaking_tickets
             (lobby_id, game_id, game_version_id, region_id, player_count, expires_at)
           VALUES ($1, $2, $3, $4, $5, now() + interval '3 minutes')
           RETURNING *`,
          [lobby.id, lobby.game_id, lobby.game_version_id, lobby.region_id, playerCount],
        );
        const row = ticket.rows[0];
        if (!row) throw new Error('Matchmaking ticket insert did not return a row');
        await client.query(
          "UPDATE lobbies SET status = 'MATCHING', updated_at = now() WHERE id = $1",
          [lobby.id],
        );
        await this.coordination.queueTicket(
          row.id,
          Date.now(),
          `${row.game_id}:${row.game_version_id}:${row.region_id}`,
        );
        return {
          ticketId: row.id,
          lobbyId: row.lobby_id,
          status: row.status,
          expiresAt: row.expires_at,
        };
      }),
    );
  }

  async cancel(ticketId: string, accountId: string): Promise<void> {
    const ticket = await this.database.query<TicketRow & { owner_account_id: string }>(
      `SELECT mt.*, l.owner_account_id
       FROM matchmaking_tickets mt
       JOIN lobbies l ON l.id = mt.lobby_id
       WHERE mt.id = $1`,
      [ticketId],
    );
    const row = ticket.rows[0];
    if (!row) throw new NotFoundException('Matchmaking ticket not found');
    if (row.owner_account_id !== accountId) {
      throw new NotFoundException('Matchmaking ticket not found');
    }
    await this.database.transaction(async (client) => {
      const updated = await client.query<TicketRow>(
        `UPDATE matchmaking_tickets
         SET status = 'CANCELLED', cancelled_at = now()
         WHERE id = $1 AND status = 'QUEUED'
         RETURNING *`,
        [ticketId],
      );
      const cancelled = updated.rows[0];
      if (!cancelled) throw new ConflictException('Ticket cannot be cancelled');
      await client.query(`UPDATE lobbies SET status = 'OPEN', updated_at = now() WHERE id = $1`, [
        cancelled.lobby_id,
      ]);
      await this.coordination.removeTicket(
        ticketId,
        `${cancelled.game_id}:${cancelled.game_version_id}:${cancelled.region_id}`,
      );
    });
  }

  async status(ticketId: string, accountId: string): Promise<unknown> {
    const result = await this.database.query<
      TicketRow & { owner_account_id: string; session_id: string | null }
    >(
      `SELECT mt.*, l.owner_account_id,
              (SELECT gs.id FROM game_sessions gs
                WHERE gs.match_id = mt.match_id AND gs.account_id = $2
                LIMIT 1) AS session_id
       FROM matchmaking_tickets mt
       JOIN lobbies l ON l.id = mt.lobby_id
       WHERE mt.id = $1`,
      [ticketId, accountId],
    );
    const row = result.rows[0];
    if (!row) throw new NotFoundException('Matchmaking ticket not found');
    const membership = await this.database.query<{ account_id: string }>(
      `SELECT account_id FROM lobby_members
       WHERE lobby_id = $1 AND account_id = $2 AND status <> 'LEFT'`,
      [row.lobby_id, accountId],
    );
    if (!membership.rows[0]) throw new NotFoundException('Matchmaking ticket not found');
    return {
      ticketId: row.id,
      lobbyId: row.lobby_id,
      status: row.status,
      expiresAt: row.expires_at,
      sessionId: row.session_id,
    };
  }

  async processExpiredAndPending(): Promise<void> {
    const result = await this.database.query<TicketRow>(
      `SELECT * FROM matchmaking_tickets
       WHERE status = 'QUEUED' AND expires_at > now()
       ORDER BY enqueue_at LIMIT 25`,
    );
    for (const ticket of result.rows) {
      await this.allocate(ticket.id).catch((error: unknown) => {
        if (!(error instanceof ConflictException)) {
          this.logger.warn({ err: error, ticketId: ticket.id }, 'Unable to allocate match');
        }
      });
    }
    await this.database.transaction(async (client) => {
      await client.query(
        `UPDATE matchmaking_tickets SET status = 'EXPIRED'
         WHERE status = 'QUEUED' AND expires_at <= now()`,
      );
      await client.query(
        `UPDATE lobbies l SET status = 'OPEN', updated_at = now()
         FROM matchmaking_tickets mt
         WHERE mt.lobby_id = l.id AND mt.status = 'EXPIRED' AND l.status = 'MATCHING'`,
      );
    });
  }

  async allocate(ticketId: string): Promise<string | null> {
    return this.coordination.withLock(`ticket:${ticketId}`, 15, () =>
      this.database.transaction(async (client) => {
        const ticketResult = await client.query<TicketRow>(
          'SELECT * FROM matchmaking_tickets WHERE id = $1 FOR UPDATE',
          [ticketId],
        );
        const ticket = ticketResult.rows[0];
        if (ticket?.status !== 'QUEUED') return null;
        const serverResult = await client.query<ServerRow>(
          `SELECT id, endpoint, max_players, active_players
           FROM server_registrations
           WHERE game_id = $1 AND game_version_id = $2 AND region_id = $3
             AND healthy = true AND lifecycle_status = 'HEALTHY'
             AND active_players + $4 <= max_players
           ORDER BY active_players ASC, last_health_at DESC NULLS LAST
           LIMIT 1 FOR UPDATE SKIP LOCKED`,
          [ticket.game_id, ticket.game_version_id, ticket.region_id, ticket.player_count],
        );
        const server = serverResult.rows[0];
        if (!server) return null;

        const members = await client.query<{ account_id: string }>(
          `SELECT account_id FROM lobby_members
           WHERE lobby_id = $1 AND status = 'READY'
           ORDER BY joined_at`,
          [ticket.lobby_id],
        );
        if (members.rows.length !== ticket.player_count) {
          throw new ConflictException('Lobby readiness changed before allocation');
        }
        const matchId = randomUUID();
        const issued = [];
        for (const member of members.rows) {
          const session = await this.insertSession(
            client,
            ticket,
            server,
            member.account_id,
            matchId,
          );
          issued.push(session);
        }
        await client.query(
          `UPDATE matchmaking_tickets
           SET status = 'MATCHED', matched_at = now(), match_id = $2
           WHERE id = $1`,
          [ticket.id, matchId],
        );
        await client.query(
          `UPDATE lobbies SET status = 'ACTIVE', updated_at = now() WHERE id = $1`,
          [ticket.lobby_id],
        );
        await client.query(
          `UPDATE server_registrations
           SET active_players = active_players + $2, updated_at = now()
           WHERE id = $1`,
          [server.id, ticket.player_count],
        );
        await this.coordination.removeTicket(
          ticket.id,
          `${ticket.game_id}:${ticket.game_version_id}:${ticket.region_id}`,
        );
        return issued[0]?.credential.sessionId ?? null;
      }),
    );
  }

  async credentials(accountId: string, sessionId: string): Promise<unknown> {
    const result = await this.database.query<{
      id: string;
      game_id: string;
      game_version_id: string;
      server_id: string;
      region_id: string;
      match_id: string | null;
    }>(
      `SELECT id, game_id, game_version_id, server_id, region_id, match_id
       FROM game_sessions
       WHERE id = $1 AND account_id = $2 AND status IN ('PENDING', 'ACTIVE')
         AND expires_at > now()`,
      [sessionId, accountId],
    );
    const row = result.rows[0];
    if (!row?.server_id || !row.region_id) throw new NotFoundException('Game session not found');
    const credentials = await this.sessionTokens.issue({
      accountId,
      gameId: row.game_id,
      versionId: row.game_version_id,
      sessionId: row.id,
      regionId: row.region_id,
      serverId: row.server_id,
      matchId: row.match_id,
    });
    await this.database.query(
      `UPDATE game_sessions
       SET token_hash = $2, credential_jti = $3,
           expires_at = now() + $4 * interval '1 second'
       WHERE id = $1`,
      [
        row.id,
        createHash('sha256').update(credentials.token).digest('hex'),
        credentials.jti,
        credentials.expiresIn,
      ],
    );
    const server = await this.database.query<{ endpoint: string }>(
      'SELECT endpoint FROM server_registrations WHERE id = $1',
      [row.server_id],
    );
    return {
      sessionId: row.id,
      matchId: row.match_id,
      token: credentials.token,
      expiresIn: credentials.expiresIn,
      endpoint: server.rows[0]?.endpoint ?? null,
    };
  }

  private async insertSession(
    client: PoolClient,
    ticket: TicketRow,
    server: ServerRow,
    accountId: string,
    matchId: string,
  ): Promise<{ credential: { sessionId: string } }> {
    const placeholder = createHash('sha256').update(randomUUID()).digest('hex');
    const inserted = await client.query<{ id: string }>(
      `INSERT INTO game_sessions
         (game_id, game_version_id, account_id, server_id, region_id, lobby_id, match_id,
          status, token_hash, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING', $8, now() + interval '15 minutes')
       RETURNING id`,
      [
        ticket.game_id,
        ticket.game_version_id,
        accountId,
        server.id,
        ticket.region_id,
        ticket.lobby_id,
        matchId,
        placeholder,
      ],
    );
    const sessionId = inserted.rows[0]?.id;
    if (!sessionId) throw new Error('Session insert did not return a row');
    await client.query(
      `INSERT INTO session_participants (session_id, account_id) VALUES ($1, $2)`,
      [sessionId, accountId],
    );
    return { credential: { sessionId } };
  }
}
