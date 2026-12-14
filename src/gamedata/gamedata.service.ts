import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { DatabaseService } from '../infrastructure/database.service';
import { LeaderboardQueryDto, SubmitGameResultDto } from './gamedata.dto';

interface GameRunRow {
  id: string;
  game_id: string;
  game_version_id: string;
  account_id: string;
  token_hash: string;
  status: string;
  started_at: Date;
  expires_at: Date;
}

const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');

export function validateGameResult(dto: SubmitGameResultDto) {
  if (dto.score > Math.max(1, dto.durationSeconds) * 25_000) {
    throw new BadRequestException('Score exceeds the allowed rate');
  }
  const metadata = dto.metadata ?? {};
  if (metadata.lines !== undefined && typeof metadata.lines !== 'number') {
    throw new BadRequestException('Game metrics are invalid');
  }
  const hasLines = typeof metadata.lines === 'number';
  const lines = typeof metadata.lines === 'number' ? metadata.lines : 0;
  const level =
    typeof metadata.level === 'number' ? metadata.level : hasLines ? Math.floor(lines / 10) + 1 : 1;
  if (
    !Number.isInteger(lines) ||
    lines < 0 ||
    lines > 10_000 ||
    !Number.isInteger(level) ||
    level !== Math.floor(lines / 10) + 1
  ) {
    throw new BadRequestException('Game metrics are invalid');
  }
  return { metadata, lines, level };
}

@Injectable()
export class GameDataService {
  constructor(private readonly database: DatabaseService) {}

  async startRun(gameId: string, accountId: string) {
    const game = await this.database.query<{ published_version_id: string | null }>(
      `SELECT published_version_id
       FROM games
       WHERE id = $1 AND status = 'PUBLISHED' AND published_version_id IS NOT NULL`,
      [gameId],
    );
    const versionId = game.rows[0]?.published_version_id;
    if (!versionId) throw new NotFoundException('Published game not found');

    const token = randomBytes(32).toString('base64url');
    const result = await this.database.transaction(async (client) => {
      await client.query(
        `UPDATE ranked_game_runs
         SET status = 'EXPIRED'
         WHERE account_id = $1 AND game_id = $2 AND status = 'ACTIVE'`,
        [accountId, gameId],
      );
      const inserted = await client.query<{ id: string; expires_at: Date }>(
        `INSERT INTO ranked_game_runs
           (game_id, game_version_id, account_id, token_hash, expires_at)
         VALUES ($1, $2, $3, $4, now() + interval '2 hours')
         RETURNING id, expires_at`,
        [gameId, versionId, accountId, tokenHash(token)],
      );
      const row = inserted.rows[0];
      if (!row) throw new Error('Ranked run insert did not return a row');
      return row;
    });

    return { runId: result.id, runToken: token, expiresAt: result.expires_at };
  }

  async submitResult(runId: string, accountId: string, dto: SubmitGameResultDto) {
    const metrics = validateGameResult(dto);
    return this.database.transaction(async (client) => {
      const found = await client.query<GameRunRow>(
        'SELECT * FROM ranked_game_runs WHERE id = $1 FOR UPDATE',
        [runId],
      );
      const run = found.rows[0];
      if (!run) throw new NotFoundException('Game run not found');
      if (run.account_id !== accountId) throw new ForbiddenException('Game run is not owned');
      if (run.status !== 'ACTIVE' || run.expires_at <= new Date()) {
        throw new ConflictException('Game run is no longer active');
      }
      if (run.token_hash !== tokenHash(dto.runToken)) {
        throw new ForbiddenException('Game run token is invalid');
      }

      const elapsed = Math.floor((Date.now() - run.started_at.getTime()) / 1000);
      if (dto.durationSeconds > elapsed + 5) {
        throw new BadRequestException('Run duration is inconsistent with server time');
      }
      const points = Math.floor(dto.score / 100);
      const result = await client.query<{ id: string; score: string; points: string }>(
        `INSERT INTO ranked_game_results
           (run_id, game_id, game_version_id, account_id, score, lines, level, points,
            duration_seconds, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
         RETURNING id, score, points`,
        [
          run.id,
          run.game_id,
          run.game_version_id,
          accountId,
          dto.score,
          metrics.lines,
          metrics.level,
          points,
          dto.durationSeconds,
          JSON.stringify(metrics.metadata),
        ],
      );
      await client.query(
        `UPDATE ranked_game_runs
         SET status = 'COMPLETED', completed_at = now()
         WHERE id = $1`,
        [run.id],
      );
      const submitted = result.rows[0];
      if (!submitted) throw new Error('Game result insert did not return a row');
      return {
        id: submitted.id,
        score: Number(submitted.score),
        points: Number(submitted.points),
      };
    });
  }

  async leaderboard(gameId: string, query: LeaderboardQueryDto) {
    const result = await this.database.query<{
      rank: string;
      account_id: string;
      username: string;
      display_name: string;
      score: string;
      points: string;
      completed_at: Date;
      metadata: Record<string, unknown>;
    }>(
      `WITH personal_best AS (
         SELECT DISTINCT ON (r.account_id)
           r.account_id, r.score, r.points, r.completed_at, r.metadata
         FROM ranked_game_results r
         WHERE r.game_id = $1
           AND ($2::boolean = false OR r.completed_at >= date_trunc('week', now()))
         ORDER BY r.account_id, r.score DESC, r.completed_at ASC
       )
       SELECT dense_rank() OVER (ORDER BY best.score DESC) AS rank,
              a.id AS account_id, a.username, a.display_name,
              best.score, best.points, best.completed_at, best.metadata
       FROM personal_best best
       JOIN accounts a ON a.id = best.account_id
       ORDER BY best.score DESC, best.completed_at ASC
       LIMIT $3`,
      [gameId, query.period === 'week', query.limit],
    );
    return {
      period: query.period === 'week' ? 'week' : 'all',
      items: result.rows.map((row) => ({
        rank: Number(row.rank),
        accountId: row.account_id,
        username: row.username,
        displayName: row.display_name,
        score: Number(row.score),
        points: Number(row.points),
        completedAt: row.completed_at,
        metadata: row.metadata,
      })),
    };
  }
}
