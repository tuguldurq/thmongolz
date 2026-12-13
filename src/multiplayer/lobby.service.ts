import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PoolClient } from 'pg';
import { DatabaseService } from '../infrastructure/database.service';
import { PackageManifest } from '../publishing/package-manifest';
import { CreateLobbyDto, JoinLobbyDto, LobbyProgressDto, LobbyReadyDto } from './multiplayer.dto';
import { RedisCoordinationService } from './redis-coordination.service';

interface PublishedVersionRow {
  game_id: string;
  status: string;
  published_version_id: string | null;
  manifest: PackageManifest;
  game_status: string;
}

interface LobbyRow {
  id: string;
  game_id: string;
  game_version_id: string;
  owner_account_id: string;
  visibility: 'PUBLIC' | 'PRIVATE';
  status: string;
  region_id: string;
  invite_code_hash: string | null;
  max_players: number;
  created_at: Date;
}

interface LobbyMemberRow {
  account_id: string;
  status: 'READY' | 'NOT_READY' | 'LEFT';
  username: string;
  display_name: string;
  joined_at: Date;
  score: string;
  lines: number;
  level: number;
  board: number[][] | null;
  finished_at: Date | null;
}

@Injectable()
export class LobbyService {
  constructor(
    private readonly database: DatabaseService,
    private readonly coordination: RedisCoordinationService,
  ) {}

  async create(accountId: string, dto: CreateLobbyDto): Promise<unknown> {
    const published = await this.requirePublishedVersion(dto.gameId, dto.gameVersionId);
    await this.requireRegion(dto.regionId);
    if (
      dto.maxPlayers > published.manifest.multiplayer.maxPlayers ||
      dto.maxPlayers < published.manifest.multiplayer.minPlayers
    ) {
      throw new BadRequestException('Lobby size is outside the published game limits');
    }
    const inviteCode = dto.visibility === 'PRIVATE' ? randomBytes(12).toString('base64url') : null;
    const lobby = await this.database.transaction(async (client) => {
      const inserted = await client.query<LobbyRow>(
        `INSERT INTO lobbies
           (game_id, game_version_id, owner_account_id, visibility, region_id,
            invite_code_hash, max_players)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          dto.gameId,
          dto.gameVersionId,
          accountId,
          dto.visibility,
          dto.regionId,
          inviteCode ? this.hashInvite(inviteCode) : null,
          dto.maxPlayers,
        ],
      );
      const row = inserted.rows[0];
      if (!row) throw new Error('Lobby insert did not return a row');
      await client.query(
        `INSERT INTO lobby_members (lobby_id, account_id, status) VALUES ($1, $2, 'READY')`,
        [row.id, accountId],
      );
      return row;
    });
    return this.publicLobby(lobby, inviteCode);
  }

  async list(gameId: string, regionId: string): Promise<unknown[]> {
    const result = await this.database.query<LobbyRow & { player_count: string }>(
      `SELECT l.*, count(m.account_id)::text AS player_count
       FROM lobbies l
       LEFT JOIN lobby_members m ON m.lobby_id = l.id AND m.status <> 'LEFT'
       WHERE l.game_id = $1 AND l.region_id = $2
         AND l.visibility = 'PUBLIC' AND l.status = 'OPEN'
       GROUP BY l.id
       HAVING count(m.account_id) < max(l.max_players)
       ORDER BY l.created_at ASC
       LIMIT 100`,
      [gameId, regionId],
    );
    return result.rows.map((row) => ({
      ...this.publicLobby(row),
      playerCount: Number(row.player_count),
    }));
  }

  async join(lobbyId: string, accountId: string, dto: JoinLobbyDto): Promise<unknown> {
    return this.coordination.withLock(`lobby:${lobbyId}`, 10, () =>
      this.database.transaction(async (client) => {
        const lobby = await this.requireLobby(client, lobbyId, true);
        if (lobby.visibility === 'PRIVATE') {
          if (!dto.inviteCode || this.hashInvite(dto.inviteCode) !== lobby.invite_code_hash) {
            throw new ForbiddenException('Lobby invite code is invalid');
          }
        }
        const count = await client.query<{ count: string }>(
          `SELECT count(*)::text AS count FROM lobby_members
           WHERE lobby_id = $1 AND status <> 'LEFT'`,
          [lobbyId],
        );
        if (Number(count.rows[0]?.count ?? 0) >= lobby.max_players) {
          throw new ConflictException('Lobby is full');
        }
        await client.query(
          `INSERT INTO lobby_members (lobby_id, account_id, status)
           VALUES ($1, $2, 'NOT_READY')
           ON CONFLICT (lobby_id, account_id)
           DO UPDATE SET status = 'NOT_READY', updated_at = now()`,
          [lobbyId, accountId],
        );
        return this.lobbyState(client, lobby);
      }),
    );
  }

  async leave(lobbyId: string, accountId: string): Promise<void> {
    await this.coordination.withLock(`lobby:${lobbyId}`, 10, () =>
      this.database.transaction(async (client) => {
        const lobby = await this.requireLobby(client, lobbyId);
        await client.query(
          `UPDATE lobby_members SET status = 'LEFT', updated_at = now()
           WHERE lobby_id = $1 AND account_id = $2 AND status <> 'LEFT'`,
          [lobbyId, accountId],
        );
        if (lobby.owner_account_id === accountId) {
          const replacement = await client.query<{ account_id: string }>(
            `SELECT account_id FROM lobby_members
             WHERE lobby_id = $1 AND status <> 'LEFT'
             ORDER BY joined_at LIMIT 1`,
            [lobbyId],
          );
          const nextOwner = replacement.rows[0]?.account_id;
          if (nextOwner) {
            await client.query('UPDATE lobbies SET owner_account_id = $2 WHERE id = $1', [
              lobbyId,
              nextOwner,
            ]);
          } else {
            await client.query(
              `UPDATE lobbies SET status = 'CLOSED', closed_at = now() WHERE id = $1`,
              [lobbyId],
            );
          }
        }
      }),
    );
  }

  async ready(lobbyId: string, accountId: string, dto: LobbyReadyDto): Promise<unknown> {
    return this.coordination.withLock(`lobby:${lobbyId}`, 10, () =>
      this.database.transaction(async (client) => {
        const lobby = await this.requireLobby(client, lobbyId);
        const updated = await client.query(
          `UPDATE lobby_members SET status = $3, updated_at = now()
           WHERE lobby_id = $1 AND account_id = $2 AND status <> 'LEFT'`,
          [lobbyId, accountId, dto.ready ? 'READY' : 'NOT_READY'],
        );
        if (!updated.rowCount) throw new NotFoundException('Lobby membership not found');
        return this.lobbyState(client, lobby);
      }),
    );
  }

  async state(lobbyId: string, accountId: string): Promise<unknown> {
    const result = await this.database.query<{ account_id: string }>(
      `SELECT account_id FROM lobby_members
       WHERE lobby_id = $1 AND account_id = $2 AND status <> 'LEFT'`,
      [lobbyId, accountId],
    );
    if (!result.rows[0]) throw new NotFoundException('Lobby not found');
    const lobby = await this.requireLobby(this.database, lobbyId);
    return this.lobbyState(this.database, lobby);
  }

  async start(lobbyId: string, accountId: string): Promise<unknown> {
    return this.coordination.withLock(`lobby:${lobbyId}`, 10, () =>
      this.database.transaction(async (client) => {
        const lobby = await this.requireLobby(client, lobbyId);
        if (lobby.owner_account_id !== accountId) {
          throw new ForbiddenException('Only the lobby owner can start the game');
        }
        const members = await client.query<{ count: string; ready: string }>(
          `SELECT count(*)::text AS count,
                  count(*) FILTER (WHERE status = 'READY')::text AS ready
           FROM lobby_members
           WHERE lobby_id = $1 AND status <> 'LEFT'`,
          [lobbyId],
        );
        if (
          Number(members.rows[0]?.count ?? 0) !== lobby.max_players ||
          Number(members.rows[0]?.ready ?? 0) !== lobby.max_players
        ) {
          throw new ConflictException('All players must be present and ready');
        }
        await client.query(
          `UPDATE lobbies
           SET status = 'ACTIVE', updated_at = now()
           WHERE id = $1 AND status = 'OPEN'`,
          [lobbyId],
        );
        return this.lobbyState(client, { ...lobby, status: 'ACTIVE' });
      }),
    );
  }

  async progress(lobbyId: string, accountId: string, dto: LobbyProgressDto): Promise<unknown> {
    if (
      dto.board.length > 20 ||
      dto.board.some(
        (row) =>
          !Array.isArray(row) ||
          row.length !== 10 ||
          row.some((cell) => !Number.isInteger(cell) || cell < 0 || cell > 7),
      )
    ) {
      throw new BadRequestException('Board must be a valid Tetris state');
    }
    const lobby = await this.requireLobby(this.database, lobbyId);
    if (lobby.status !== 'ACTIVE') throw new ConflictException('Lobby is not active');
    const result = await this.database.query(
      `UPDATE lobby_members
       SET score = $3, lines = $4, level = $5, board = $6::jsonb,
           finished_at = CASE WHEN $7::boolean THEN COALESCE(finished_at, now()) ELSE null END,
           updated_at = now()
       WHERE lobby_id = $1 AND account_id = $2 AND status <> 'LEFT'
       RETURNING account_id`,
      [
        lobbyId,
        accountId,
        dto.score,
        dto.lines,
        dto.level,
        JSON.stringify(dto.board),
        dto.finished,
      ],
    );
    if (!result.rows[0]) throw new NotFoundException('Lobby membership not found');
    return this.lobbyState(this.database, lobby);
  }

  private async lobbyState(
    client: DatabaseService | PoolClient,
    lobby: LobbyRow,
  ): Promise<unknown> {
    const sql = `SELECT m.account_id, m.status, m.joined_at, m.score, m.lines, m.level,
                        m.board, m.finished_at, a.username, a.display_name
       FROM lobby_members m
       JOIN accounts a ON a.id = m.account_id
       WHERE m.lobby_id = $1 AND m.status <> 'LEFT'
       ORDER BY m.joined_at`;
    const members =
      client instanceof DatabaseService
        ? await client.query<LobbyMemberRow>(sql, [lobby.id])
        : await client.query<LobbyMemberRow>(sql, [lobby.id]);
    return {
      ...this.publicLobby(lobby),
      members: members.rows.map((member) => ({
        accountId: member.account_id,
        username: member.username,
        displayName: member.display_name,
        status: member.status,
        joinedAt: member.joined_at,
        score: Number(member.score),
        lines: member.lines,
        level: member.level,
        board: member.board,
        finishedAt: member.finished_at,
      })),
    };
  }

  private async requireLobby(
    client: DatabaseService | PoolClient,
    lobbyId: string,
    requireOpen = false,
  ): Promise<LobbyRow> {
    const sql = `SELECT * FROM lobbies WHERE id = $1${requireOpen ? " AND status = 'OPEN'" : ''}`;
    const result =
      client instanceof DatabaseService
        ? await client.query<LobbyRow>(sql, [lobbyId])
        : await client.query<LobbyRow>(sql, [lobbyId]);
    const row = result.rows[0];
    if (!row) throw new NotFoundException('Lobby not found');
    return row;
  }

  private async requirePublishedVersion(
    gameId: string,
    gameVersionId: string,
  ): Promise<PublishedVersionRow> {
    const result = await this.database.query<PublishedVersionRow>(
      `SELECT gv.game_id, gv.status, gv.manifest, g.published_version_id, g.status AS game_status
       FROM game_versions gv JOIN games g ON g.id = gv.game_id
       WHERE gv.id = $1 AND gv.game_id = $2 AND gv.status = 'PUBLISHED'
         AND g.status = 'PUBLISHED' AND g.published_version_id = gv.id`,
      [gameVersionId, gameId],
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

  private hashInvite(inviteCode: string): string {
    return createHash('sha256').update(inviteCode).digest('hex');
  }

  private publicLobby(lobby: LobbyRow, inviteCode: string | null = null): Record<string, unknown> {
    return {
      id: lobby.id,
      gameId: lobby.game_id,
      gameVersionId: lobby.game_version_id,
      ownerAccountId: lobby.owner_account_id,
      visibility: lobby.visibility,
      status: lobby.status,
      regionId: lobby.region_id,
      maxPlayers: lobby.max_players,
      inviteCode,
      createdAt: lobby.created_at,
    };
  }
}
