import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../infrastructure/database.service';
import { RedisCoordinationService } from './redis-coordination.service';

export interface RealtimeEnvelope {
  specVersion: 1;
  id: string;
  type: string;
  occurredAt: string;
  sequence: number;
  sessionId: string;
  accountId: string;
  data: unknown;
}

@Injectable()
export class RealtimeService {
  constructor(
    private readonly database: DatabaseService,
    private readonly coordination: RedisCoordinationService,
  ) {}

  async authorizeSession(sessionId: string, accountId: string): Promise<void> {
    const result = await this.database.query<{ id: string }>(
      `SELECT gs.id
       FROM game_sessions gs
       JOIN session_participants sp ON sp.session_id = gs.id
       JOIN games g ON g.id = gs.game_id
       JOIN accounts a ON a.id = gs.account_id
       WHERE gs.id = $1 AND sp.account_id = $2
          AND gs.status IN ('PENDING', 'ACTIVE') AND gs.expires_at > now()
          AND a.status = 'ACTIVE'
          AND g.status = 'PUBLISHED'`,
      [sessionId, accountId],
    );
    if (!result.rows[0]) throw new ForbiddenException('Session access denied');
  }

  async publish(
    sessionId: string,
    accountId: string,
    type: string,
    data: unknown,
  ): Promise<RealtimeEnvelope> {
    await this.authorizeSession(sessionId, accountId);
    const envelope = await this.database.transaction(async (client) => {
      const sequence = await client.query<{ realtime_sequence: string }>(
        `UPDATE game_sessions
         SET realtime_sequence = realtime_sequence + 1
         WHERE id = $1
         RETURNING realtime_sequence`,
        [sessionId],
      );
      const value = sequence.rows[0]?.realtime_sequence;
      if (value === undefined) throw new NotFoundException('Game session not found');
      const event: RealtimeEnvelope = {
        specVersion: 1,
        id: randomUUID(),
        type,
        occurredAt: new Date().toISOString(),
        sequence: Number(value),
        sessionId,
        accountId,
        data,
      };
      await client.query(
        `INSERT INTO realtime_messages
           (id, session_id, account_id, sequence, event_type, payload)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
        [event.id, sessionId, accountId, event.sequence, type, JSON.stringify(data)],
      );
      return event;
    });
    await this.coordination.publish(sessionId, envelope);
    return envelope;
  }

  async heartbeat(sessionId: string, accountId: string): Promise<void> {
    await this.database.query(
      `UPDATE session_participants
       SET last_heartbeat_at = now(),
           connected_at = COALESCE(connected_at, now())
       WHERE session_id = $1 AND account_id = $2`,
      [sessionId, accountId],
    );
  }
}
