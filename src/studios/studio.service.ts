import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { DatabaseService } from '../infrastructure/database.service';
import { TokenService } from '../auth/token.service';
import { AcceptInvitationDto, CreateStudioDto, InviteMemberDto } from './studio.dto';
import { StudioAccessService } from './studio-access.service';

interface StudioRow {
  id: string;
  slug: string;
  name: string;
  created_at: Date;
}

interface InvitationRow {
  id: string;
  studio_id: string;
  email: string;
  role: 'ADMIN' | 'DEVELOPER' | 'VIEWER';
}

@Injectable()
export class StudioService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: StudioAccessService,
    private readonly tokens: TokenService,
  ) {}

  async create(accountId: string, dto: CreateStudioDto): Promise<unknown> {
    try {
      return await this.database.transaction(async (client) => {
        const studio = await client.query<StudioRow>(
          `INSERT INTO studios (slug, name) VALUES ($1, $2)
           RETURNING id, slug, name, created_at`,
          [dto.slug, dto.name.trim()],
        );
        const row = studio.rows[0];
        if (!row) {
          throw new Error('Studio insert did not return a row');
        }
        await client.query(
          `INSERT INTO studio_memberships (account_id, studio_id, role)
           VALUES ($1, $2, 'OWNER')`,
          [accountId, row.id],
        );
        return this.publicStudio(row);
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Studio slug is already registered');
      }
      throw error;
    }
  }

  async listForAccount(accountId: string): Promise<unknown[]> {
    const result = await this.database.query<StudioRow & { role: string }>(
      `SELECT s.id, s.slug, s.name, s.created_at, m.role
       FROM studios s
       JOIN studio_memberships m ON m.studio_id = s.id
       WHERE m.account_id = $1
       ORDER BY s.created_at DESC`,
      [accountId],
    );
    return result.rows.map((row) => ({ ...this.publicStudio(row), role: row.role }));
  }

  async invite(
    studioId: string,
    accountId: string,
    dto: InviteMemberDto,
  ): Promise<{ invitationId: string }> {
    await this.access.requireRole(studioId, accountId, 'ADMIN');
    const invitation = this.tokens.createActionToken();
    try {
      const result = await this.database.transaction(async (client) => {
        const inserted = await client.query<{ id: string }>(
          `INSERT INTO studio_invitations
             (studio_id, email, role, token_hash, expires_at, invited_by_id)
           VALUES ($1, $2, $3, $4, now() + interval '7 days', $5)
           ON CONFLICT (studio_id, email) DO UPDATE
             SET role = EXCLUDED.role, status = 'PENDING',
                 token_hash = EXCLUDED.token_hash,
                 expires_at = EXCLUDED.expires_at,
                 invited_by_id = EXCLUDED.invited_by_id,
                 responded_at = NULL, created_at = now()
           RETURNING id`,
          [studioId, dto.email, dto.role, invitation.hash, accountId],
        );
        const row = inserted.rows[0];
        if (!row) {
          throw new Error('Invitation insert did not return a row');
        }
        const account = await client.query<{ id: string }>(
          'SELECT id FROM accounts WHERE lower(email) = lower($1)',
          [dto.email],
        );
        const invitedAccountId = account.rows[0]?.id;
        if (invitedAccountId) {
          await client.query(
            `INSERT INTO notification_outbox (account_id, kind, payload)
             VALUES ($1, 'STUDIO_INVITATION', $2::jsonb)`,
            [invitedAccountId, JSON.stringify({ studioId, token: invitation.token })],
          );
        }
        return row.id;
      });
      return { invitationId: result };
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Invitation cannot be created');
      }
      throw error;
    }
  }

  async accept(accountId: string, email: string, dto: AcceptInvitationDto): Promise<void> {
    await this.database.transaction(async (client) => {
      const invitation = await client.query<InvitationRow>(
        `UPDATE studio_invitations
         SET status = 'ACCEPTED', responded_at = now()
         WHERE token_hash = $1 AND lower(email) = lower($2)
           AND status = 'PENDING' AND expires_at > now()
         RETURNING id, studio_id, email, role`,
        [this.tokens.hashToken(dto.token), email],
      );
      const row = invitation.rows[0];
      if (!row) {
        throw new BadRequestException('Invitation is invalid or expired');
      }
      await client.query(
        `INSERT INTO studio_memberships (account_id, studio_id, role)
         VALUES ($1, $2, $3)
         ON CONFLICT (account_id, studio_id) DO UPDATE SET role = EXCLUDED.role`,
        [accountId, row.studio_id, row.role],
      );
    });
  }

  async listMembers(studioId: string, accountId: string): Promise<unknown[]> {
    await this.access.requireRole(studioId, accountId, 'VIEWER');
    const result = await this.database.query<{
      account_id: string;
      username: string;
      display_name: string;
      role: string;
    }>(
      `SELECT a.id AS account_id, a.username, a.display_name, m.role
       FROM studio_memberships m
       JOIN accounts a ON a.id = m.account_id
       WHERE m.studio_id = $1
       ORDER BY m.role, a.username`,
      [studioId],
    );
    return result.rows.map((row) => ({
      accountId: row.account_id,
      username: row.username,
      displayName: row.display_name,
      role: row.role,
    }));
  }

  private publicStudio(row: StudioRow): Record<string, unknown> {
    return { id: row.id, slug: row.slug, name: row.name, createdAt: row.created_at };
  }

  private isUniqueViolation(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
  }
}
