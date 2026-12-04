import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { QueryResult } from 'pg';
import { Environment } from '../config/env';
import { AuditService } from '../common/audit/audit.service';
import { DatabaseService } from '../infrastructure/database.service';
import { AuthenticatedPrincipal, PlatformRole } from './auth.types';
import {
  LoginDto,
  RegisterDto,
  RequestPasswordResetDto,
  ResetPasswordDto,
  UpdateProfileDto,
  VerifyEmailDto,
} from './auth.dto';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';

interface AccountRow {
  id: string;
  email: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  password_hash: string | null;
  status: string;
  email_verified_at: Date | null;
  created_at: Date;
}

interface RefreshRow {
  id: string;
  account_id: string;
  family_id: string;
  expires_at: Date;
  revoked_at: Date | null;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

@Injectable()
export class IdentityService {
  constructor(
    private readonly database: DatabaseService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
    private readonly config: ConfigService<Environment, true>,
    private readonly audit: AuditService,
  ) {}

  async register(dto: RegisterDto): Promise<{ account: unknown; tokens: SessionTokens }> {
    const passwordHash = await this.passwords.hash(dto.password);
    const verification = this.tokens.createActionToken();

    try {
      return await this.database.transaction(async (client) => {
        const account = await client.query<AccountRow>(
          `INSERT INTO accounts (email, password_hash, username, display_name)
           VALUES ($1, $2, $3, $4)
           RETURNING id, email, username, display_name, avatar_url, password_hash, status,
                     email_verified_at, created_at`,
          [dto.email, passwordHash, dto.username, dto.displayName],
        );
        const row = account.rows[0];
        if (!row) {
          throw new Error('Account insert did not return a row');
        }
        await client.query(
          `INSERT INTO account_action_tokens
             (account_id, purpose, token_hash, expires_at)
           VALUES ($1, 'EMAIL_VERIFICATION', $2, now() + interval '24 hours')`,
          [row.id, verification.hash],
        );
        await client.query(
          `INSERT INTO notification_outbox (account_id, kind, payload)
           VALUES ($1, 'EMAIL_VERIFICATION', $2::jsonb)`,
          [row.id, JSON.stringify({ token: verification.token, email: row.email })],
        );
        const session = await this.issueTokens(
          (text, values) => client.query<{ id: string }>(text, values),
          {
            accountId: row.id,
            email: row.email,
            username: row.username,
            platformRoles: [],
          },
        );
        return { account: this.publicAccount(row), tokens: session.tokens };
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Email or username is already registered');
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<SessionTokens> {
    const result = await this.database.query<AccountRow>(
      `SELECT id, email, username, display_name, avatar_url, password_hash, status,
              email_verified_at, created_at
       FROM accounts WHERE lower(email) = lower($1)`,
      [dto.email],
    );
    const account = result.rows[0];
    const valid =
      account?.password_hash !== null &&
      account?.password_hash !== undefined &&
      (await this.passwords.verify(account.password_hash, dto.password));
    if (!account || !valid || account.status !== 'ACTIVE') {
      throw new UnauthorizedException('Invalid credentials');
    }
    const roles = await this.rolesForAccount(account.id);
    const session = await this.issueTokens(
      (text, values) => this.database.query<{ id: string }>(text, values),
      {
        accountId: account.id,
        email: account.email,
        username: account.username,
        platformRoles: roles,
      },
    );
    return session.tokens;
  }

  async refresh(refreshToken: string): Promise<SessionTokens> {
    const hash = this.tokens.hashToken(refreshToken);
    return this.database.transaction(async (client) => {
      const stored = await client.query<RefreshRow>(
        `SELECT id, account_id, family_id, expires_at, revoked_at
         FROM refresh_tokens WHERE token_hash = $1 FOR UPDATE`,
        [hash],
      );
      const row = stored.rows[0];
      if (!row || row.expires_at <= new Date() || row.revoked_at) {
        if (row?.family_id) {
          await client.query(
            `UPDATE refresh_tokens SET revoked_at = now()
             WHERE family_id = $1 AND revoked_at IS NULL`,
            [row.family_id],
          );
        }
        throw new UnauthorizedException('Refresh token is invalid or expired');
      }
      const account = await client.query<AccountRow>(
        `SELECT id, email, username, display_name, avatar_url, password_hash, status,
                email_verified_at, created_at
         FROM accounts WHERE id = $1 AND status = 'ACTIVE'`,
        [row.account_id],
      );
      const current = account.rows[0];
      if (!current) {
        throw new UnauthorizedException('Account is not active');
      }
      const rolesResult = await client.query<{ role: PlatformRole }>(
        'SELECT role FROM account_platform_roles WHERE account_id = $1',
        [current.id],
      );
      const tokens = await this.issueTokens(
        (text, values) => client.query<{ id: string }>(text, values),
        {
          accountId: current.id,
          email: current.email,
          username: current.username,
          platformRoles: rolesResult.rows.map(({ role }) => role),
        },
        row.family_id,
      );
      await client.query(
        `UPDATE refresh_tokens
         SET revoked_at = now(), replaced_by_id = $2
         WHERE id = $1`,
        [row.id, tokens.refreshRecordId],
      );
      return tokens.tokens;
    });
  }

  async logout(refreshToken: string): Promise<void> {
    await this.database.query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL',
      [this.tokens.hashToken(refreshToken)],
    );
  }

  async profile(accountId: string): Promise<unknown> {
    const result = await this.database.query<AccountRow>(
      `SELECT id, email, username, display_name, avatar_url, password_hash, status,
              email_verified_at, created_at
       FROM accounts WHERE id = $1 AND status = 'ACTIVE'`,
      [accountId],
    );
    const row = result.rows[0];
    if (!row) {
      throw new UnauthorizedException('Account is not active');
    }
    return this.publicAccount(row);
  }

  async updateProfile(accountId: string, dto: UpdateProfileDto): Promise<unknown> {
    if (!dto.displayName && !dto.username && !dto.avatarUrl) {
      throw new BadRequestException('At least one profile field is required');
    }

    try {
      const result = await this.database.query<AccountRow>(
        `UPDATE accounts
         SET display_name = COALESCE($2, display_name),
              username = COALESCE($3, username),
              avatar_url = COALESCE($4, avatar_url),
             updated_at = now()
         WHERE id = $1 AND status = 'ACTIVE'
         RETURNING id, email, username, display_name, password_hash, status,
                    avatar_url, email_verified_at, created_at`,
        [accountId, dto.displayName ?? null, dto.username ?? null, dto.avatarUrl ?? null],
      );
      const row = result.rows[0];
      if (!row) {
        throw new UnauthorizedException('Account is not active');
      }
      return this.publicAccount(row);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Username is already registered');
      }
      throw error;
    }
  }

  async deleteAccount(accountId: string, requestId: string): Promise<void> {
    await this.database.transaction(async (client) => {
      const result = await client.query(
        `UPDATE accounts
         SET status = 'DELETED', updated_at = now()
         WHERE id = $1 AND status = 'ACTIVE'
         RETURNING id`,
        [accountId],
      );
      if (!result.rows[0]) {
        throw new UnauthorizedException('Account is not active');
      }
      await client.query(
        `UPDATE refresh_tokens SET revoked_at = now()
         WHERE account_id = $1 AND revoked_at IS NULL`,
        [accountId],
      );
      await this.audit.record(
        {
          actorAccountId: accountId,
          action: 'account.deleted',
          resourceType: 'account',
          resourceId: accountId,
          outcome: 'SUCCEEDED',
          requestId,
        },
        client,
      );
    });
  }

  async requestPasswordReset(dto: RequestPasswordResetDto): Promise<void> {
    const action = this.tokens.createActionToken();
    await this.database.transaction(async (client) => {
      const account = await client.query<{ id: string }>(
        `SELECT id FROM accounts WHERE lower(email) = lower($1) AND status = 'ACTIVE'`,
        [dto.email],
      );
      const row = account.rows[0];
      if (!row) {
        return;
      }
      await client.query(
        `INSERT INTO account_action_tokens (account_id, purpose, token_hash, expires_at)
         VALUES ($1, 'PASSWORD_RESET', $2, now() + interval '30 minutes')`,
        [row.id, action.hash],
      );
      await client.query(
        `INSERT INTO notification_outbox (account_id, kind, payload)
         VALUES ($1, 'PASSWORD_RESET', $2::jsonb)`,
        [row.id, JSON.stringify({ token: action.token })],
      );
    });
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const passwordHash = await this.passwords.hash(dto.password);
    await this.database.transaction(async (client) => {
      const action = await client.query<{ id: string; account_id: string }>(
        `UPDATE account_action_tokens
         SET consumed_at = now()
         WHERE token_hash = $1 AND purpose = 'PASSWORD_RESET'
           AND consumed_at IS NULL AND expires_at > now()
         RETURNING id, account_id`,
        [this.tokens.hashToken(dto.token)],
      );
      const row = action.rows[0];
      if (!row) {
        throw new BadRequestException('Password reset token is invalid or expired');
      }
      await client.query(
        `UPDATE accounts SET password_hash = $2, updated_at = now()
         WHERE id = $1 AND status = 'ACTIVE'`,
        [row.account_id, passwordHash],
      );
      await client.query('UPDATE refresh_tokens SET revoked_at = now() WHERE account_id = $1', [
        row.account_id,
      ]);
    });
  }

  async verifyEmail(dto: VerifyEmailDto): Promise<void> {
    await this.database.transaction(async (client) => {
      const action = await client.query<{ account_id: string }>(
        `UPDATE account_action_tokens
         SET consumed_at = now()
         WHERE token_hash = $1 AND purpose = 'EMAIL_VERIFICATION'
           AND consumed_at IS NULL AND expires_at > now()
         RETURNING account_id`,
        [this.tokens.hashToken(dto.token)],
      );
      const row = action.rows[0];
      if (!row) {
        throw new BadRequestException('Email verification token is invalid or expired');
      }
      await client.query(
        `UPDATE accounts SET email_verified_at = COALESCE(email_verified_at, now())
         WHERE id = $1 AND status = 'ACTIVE'`,
        [row.account_id],
      );
    });
  }

  private async rolesForAccount(accountId: string): Promise<PlatformRole[]> {
    const result = await this.database.query<{ role: PlatformRole }>(
      'SELECT role FROM account_platform_roles WHERE account_id = $1',
      [accountId],
    );
    return result.rows.map(({ role }) => role);
  }

  private async issueTokens(
    query: (text: string, values: unknown[]) => Promise<QueryResult<{ id: string }>>,
    principal: AuthenticatedPrincipal,
    familyId: string = randomUUID(),
  ): Promise<{ tokens: SessionTokens; refreshRecordId: string }> {
    const refresh = this.tokens.createRefreshToken();
    const accessToken = await this.tokens.createAccessToken(principal);
    const expiresIn = this.config.get('ACCESS_TOKEN_TTL_SECONDS', { infer: true });
    const refreshTtl = this.config.get('REFRESH_TOKEN_TTL_SECONDS', { infer: true });
    const inserted = await query(
      `INSERT INTO refresh_tokens
         (account_id, token_hash, family_id, expires_at)
       VALUES ($1, $2, $3, now() + $4 * interval '1 second')
       RETURNING id`,
      [principal.accountId, refresh.hash, familyId, refreshTtl],
    );
    const refreshRecordId = inserted.rows[0]?.id;
    if (!refreshRecordId) {
      throw new Error('Refresh token insert did not return a row');
    }
    return {
      tokens: {
        accessToken,
        refreshToken: refresh.token,
        expiresIn,
        tokenType: 'Bearer',
      },
      refreshRecordId,
    };
  }

  private publicAccount(row: AccountRow): Record<string, unknown> {
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      emailVerified: row.email_verified_at !== null,
      createdAt: row.created_at,
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
  }
}
