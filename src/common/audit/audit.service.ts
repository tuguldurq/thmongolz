import { Injectable } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '../../infrastructure/database.service';

export interface AuditInput {
  actorAccountId: string;
  studioId?: string;
  action: string;
  resourceType: string;
  resourceId: string;
  outcome: 'SUCCEEDED' | 'FAILED' | 'DENIED';
  requestId: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(private readonly database: DatabaseService) {}

  async record(input: AuditInput, client?: PoolClient): Promise<void> {
    const sql = `INSERT INTO audit_events
         (actor_account_id, studio_id, action, resource_type, resource_id,
          outcome, request_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`;
    const values = [
      input.actorAccountId,
      input.studioId ?? null,
      input.action,
      input.resourceType,
      input.resourceId,
      input.outcome,
      input.requestId,
      JSON.stringify(input.metadata ?? {}),
    ];
    if (client) {
      await client.query(sql, values);
    } else {
      await this.database.query(sql, values);
    }
  }
}
