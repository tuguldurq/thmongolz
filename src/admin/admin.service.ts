import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedPrincipal } from '../auth/auth.types';
import { AuditService } from '../common/audit/audit.service';
import { DatabaseService } from '../infrastructure/database.service';
import { ModerateResourceDto, ReviewVersionDto } from './admin.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly database: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  async pendingApprovals(): Promise<unknown[]> {
    const result = await this.database.query<{
      id: string;
      game_id: string;
      version: string;
      scan_status: string;
      scan_details: Record<string, unknown>;
      created_at: Date;
    }>(
      `SELECT gv.id, gv.game_id, gv.version, gv.scan_status, gv.scan_details,
              gv.created_at
       FROM game_versions gv
       JOIN games g ON g.id = gv.game_id
       WHERE gv.approval_status = 'PENDING'
         AND gv.status = 'VALIDATED'
         AND g.status <> 'SUSPENDED'
       ORDER BY gv.created_at ASC`,
    );
    return result.rows.map((row) => ({
      id: row.id,
      gameId: row.game_id,
      version: row.version,
      scanStatus: row.scan_status,
      scanDetails: row.scan_details,
      createdAt: row.created_at,
    }));
  }

  async reviewVersion(
    versionId: string,
    principal: AuthenticatedPrincipal,
    dto: ReviewVersionDto,
    requestId: string,
  ): Promise<unknown> {
    return this.database.transaction(async (client) => {
      const result = await client.query<{
        id: string;
        game_id: string;
        studio_id: string;
        status: string;
        scan_status: string;
      }>(
        `UPDATE game_versions gv
       SET approval_status = $2,
           approval_note = $3,
           status = CASE WHEN $2::"ApprovalStatus" = 'REJECTED'
                         THEN 'REJECTED' ELSE gv.status END
       FROM games g
       WHERE gv.id = $1 AND gv.game_id = g.id
         AND gv.status = 'VALIDATED'
         AND gv.approval_status = 'PENDING'
         AND gv.scan_status = 'CLEAN'
       RETURNING gv.id, gv.game_id, g.studio_id, gv.status, gv.scan_status`,
        [versionId, dto.decision, dto.note.trim()],
      );
      const row = result.rows[0];
      if (!row) {
        throw new ConflictException('Version cannot be reviewed in its current state');
      }
      await this.audit.record(
        {
          actorAccountId: principal.accountId,
          studioId: row.studio_id,
          action: `game.version.${dto.decision.toLowerCase()}`,
          resourceType: 'game_version',
          resourceId: versionId,
          outcome: 'SUCCEEDED',
          requestId,
          metadata: { note: dto.note.trim() },
        },
        client,
      );
      return { id: row.id, approvalStatus: dto.decision, note: dto.note.trim() };
    });
  }

  async suspendAccount(
    accountId: string,
    principal: AuthenticatedPrincipal,
    dto: ModerateResourceDto,
    requestId: string,
  ): Promise<void> {
    if (principal.accountId === accountId) {
      throw new ForbiddenException('Administrators cannot suspend their own account');
    }
    await this.database.transaction(async (client) => {
      const result = await client.query(
        `UPDATE accounts SET status = 'SUSPENDED', updated_at = now()
         WHERE id = $1 AND status = 'ACTIVE' RETURNING id`,
        [accountId],
      );
      if (!result.rows[0]) {
        throw new NotFoundException('Active account not found');
      }
      await client.query(
        'UPDATE refresh_tokens SET revoked_at = now() WHERE account_id = $1 AND revoked_at IS NULL',
        [accountId],
      );
      await this.audit.record(
        {
          actorAccountId: principal.accountId,
          action: 'account.suspended',
          resourceType: 'account',
          resourceId: accountId,
          outcome: 'SUCCEEDED',
          requestId,
          metadata: { reason: dto.reason },
        },
        client,
      );
    });
  }

  async suspendGame(
    gameId: string,
    principal: AuthenticatedPrincipal,
    dto: ModerateResourceDto,
    requestId: string,
  ): Promise<void> {
    await this.database.transaction(async (client) => {
      const result = await client.query<{ id: string; studio_id: string }>(
        `UPDATE games
         SET status = 'SUSPENDED', suspended_reason = $2, updated_at = now()
         WHERE id = $1 AND status <> 'SUSPENDED'
         RETURNING id, studio_id`,
        [gameId, dto.reason],
      );
      const row = result.rows[0];
      if (!row) {
        throw new NotFoundException('Game not found or already suspended');
      }
      await this.audit.record(
        {
          actorAccountId: principal.accountId,
          studioId: row.studio_id,
          action: 'game.suspended',
          resourceType: 'game',
          resourceId: gameId,
          outcome: 'SUCCEEDED',
          requestId,
          metadata: { reason: dto.reason },
        },
        client,
      );
    });
  }

  async financeAudit(principal: AuthenticatedPrincipal): Promise<unknown> {
    if (
      !principal.platformRoles.includes('FINANCE_ADMIN') &&
      !principal.platformRoles.includes('PLATFORM_ADMIN')
    ) {
      throw new ForbiddenException('Finance administrator role is required');
    }
    const result = await this.database.query<{
      action: string;
      resource_type: string;
      outcome: string;
      occurred_at: Date;
    }>(
      `SELECT action, resource_type, outcome, occurred_at
       FROM audit_events
       WHERE action LIKE 'payment.%' OR action LIKE 'payout.%'
       ORDER BY occurred_at DESC LIMIT 100`,
    );
    return result.rows.map((row) => ({
      action: row.action,
      resourceType: row.resource_type,
      outcome: row.outcome,
      occurredAt: row.occurred_at,
    }));
  }
}
