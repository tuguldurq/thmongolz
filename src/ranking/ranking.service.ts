import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { DatabaseService } from '../infrastructure/database.service';
import { SubmitRankedResultDto } from './ranking.dto';

interface RunRow {
  id: string;
  game_id: string;
  game_version_id: string;
  account_id: string;
  token_hash: string;
  status: string;
  started_at: Date;
  expires_at: Date;
}

function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class RankingService {
  constructor(private readonly database: DatabaseService) {}

  async startRun(gameId: string, accountId: string) {
    const token = randomBytes(32).toString('base64url');
    const game = await this.database.query<{ published_version_id: string | null }>(
      `SELECT published_version_id
       FROM games
       WHERE id = $1 AND status = 'PUBLISHED' AND published_version_id IS NOT NULL`,
      [gameId],
    );
    if (!game.rows[0]?.published_version_id) {
      throw new NotFoundException('Published game not found');
    }
    const publishedVersionId = game.rows[0].published_version_id;

    const run = await this.database.transaction(async (client) => {
      await client.query(
        `UPDATE ranked_game_runs
         SET status = 'EXPIRED'
         WHERE account_id = $1 AND game_id = $2 AND status = 'ACTIVE'`,
        [accountId, gameId],
      );
      const result = await client.query<{ id: string; expires_at: Date }>(
        `INSERT INTO ranked_game_runs
           (game_id, game_version_id, account_id, token_hash, expires_at)
         VALUES ($1, $2, $3, $4, now() + interval '2 hours')
         RETURNING id, expires_at`,
        [gameId, publishedVersionId, accountId, tokenHash(token)],
      );
      const created = result.rows[0];
      if (!created) throw new Error('Ranked run insert did not return a row');
      return created;
    });

    return {
      runId: run.id,
      runToken: token,
      expiresAt: run.expires_at,
    };
  }

  async submitResult(runId: string, accountId: string, dto: SubmitRankedResultDto) {
    if (dto.lines === 0 && dto.score !== 0) {
      throw new BadRequestException('Score is inconsistent with cleared lines');
    }
    if (dto.level !== Math.floor(dto.lines / 10) + 1) {
      throw new BadRequestException('Level is inconsistent with cleared lines');
    }
    if (dto.score > dto.lines * 800 * dto.level) {
      throw new BadRequestException('Score exceeds the maximum possible result');
    }

    return this.database.transaction(async (client) => {
      const found = await client.query<RunRow>(
        `SELECT * FROM ranked_game_runs WHERE id = $1 FOR UPDATE`,
        [runId],
      );
      const run = found.rows[0];
      if (!run) throw new NotFoundException('Ranked run not found');
      if (run.account_id !== accountId) throw new ForbiddenException('Ranked run is not owned');
      if (run.status !== 'ACTIVE' || run.expires_at <= new Date()) {
        throw new ConflictException('Ranked run is no longer active');
      }
      if (run.token_hash !== tokenHash(dto.runToken)) {
        throw new ForbiddenException('Ranked run token is invalid');
      }

      const elapsed = Math.floor((Date.now() - run.started_at.getTime()) / 1000);
      if (dto.durationSeconds > elapsed + 5 || dto.durationSeconds > 7_200) {
        throw new BadRequestException('Run duration is inconsistent with server time');
      }

      const result = await client.query<{
        id: string;
        score: string;
        lines: number;
        level: number;
        points: string;
      }>(
        `INSERT INTO ranked_game_results
           (run_id, game_id, account_id, score, lines, level, points, duration_seconds)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, score, lines, level, points`,
        [
          run.id,
          run.game_id,
          accountId,
          dto.score,
          dto.lines,
          dto.level,
          Math.floor(dto.score / 100),
          dto.durationSeconds,
        ],
      );
      await client.query(
        `UPDATE ranked_game_runs
         SET status = 'COMPLETED', completed_at = now()
         WHERE id = $1`,
        [run.id],
      );

      const submitted = result.rows[0];
      if (!submitted) throw new Error('Ranked result insert did not return a row');
      return {
        ...submitted,
        score: Number(submitted.score),
        points: Number(submitted.points),
      };
    });
  }

  async leaderboard(gameId: string, period: string | undefined) {
    if (period !== undefined && period !== 'all' && period !== 'week') {
      throw new BadRequestException('Leaderboard period must be all or week');
    }
    const weekly = period === 'week';
    const result = await this.database.query<{
      rank: string;
      account_id: string;
      username: string;
      display_name: string;
      score: string;
      points: string;
      lines: number;
      level: number;
      completed_at: Date;
    }>(
      `WITH personal_best AS (
         SELECT DISTINCT ON (r.account_id)
           r.account_id, r.score, r.points, r.lines, r.level, r.completed_at
         FROM ranked_game_results r
         WHERE r.game_id = $1
           AND ($2::boolean = false OR r.completed_at >= date_trunc('week', now()))
         ORDER BY r.account_id, r.score DESC, r.completed_at ASC
       )
       SELECT dense_rank() OVER (ORDER BY best.score DESC) AS rank,
              a.id AS account_id, a.username, a.display_name,
              best.score, best.points, best.lines, best.level, best.completed_at
       FROM personal_best best
       JOIN accounts a ON a.id = best.account_id
       ORDER BY best.score DESC, best.completed_at ASC
       LIMIT 50`,
      [gameId, weekly],
    );

    return {
      period: weekly ? 'week' : 'all',
      items: result.rows.map((row) => ({
        rank: Number(row.rank),
        accountId: row.account_id,
        username: row.username,
        displayName: row.display_name,
        score: Number(row.score),
        points: Number(row.points),
        lines: row.lines,
        level: row.level,
        completedAt: row.completed_at,
      })),
    };
  }
}
