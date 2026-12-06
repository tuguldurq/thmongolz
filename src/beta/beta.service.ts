import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '../config/env';
import { DatabaseService } from '../infrastructure/database.service';
import { BetaApplicationDto, BetaFeedbackDto, ReviewApplicationDto } from './beta.dto';
import { LaunchGate } from './beta.types';

@Injectable()
export class BetaService {
  constructor(
    private readonly database: DatabaseService,
    private readonly config: ConfigService<Environment, true>,
  ) {}

  async apply(dto: BetaApplicationDto): Promise<unknown> {
    const enabled = this.config.get('BETA_WAITLIST_ENABLED', { infer: true }) === 'true';
    if (!enabled) throw new ConflictException('Beta applications are not currently open');
    if (!dto.acceptTerms || !dto.acceptPrivacy || !dto.adultConfirmed) {
      throw new BadRequestException('Terms, privacy, and adult confirmation are required');
    }
    if (dto.regionId) {
      const regions = this.config.get('TECHNICAL_BETA_REGIONS', { infer: true });
      if (!regions.includes(dto.regionId)) {
        throw new BadRequestException('Requested region is not enabled for technical beta');
      }
    }
    const result = await this.database
      .query<{ id: string; status: string; created_at: Date }>(
        `INSERT INTO beta_applications
         (applicant_type, email, display_name, studio_name, game_summary, engine,
          region_id, terms_accepted_at, privacy_accepted_at, adult_confirmed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now(), now(), now())
       RETURNING id, status, created_at`,
        [
          dto.applicantType,
          dto.email,
          dto.displayName.trim(),
          dto.studioName?.trim() ?? null,
          dto.gameSummary?.trim() ?? null,
          dto.engine?.trim() ?? null,
          dto.regionId ?? null,
        ],
      )
      .catch((error: unknown) => {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === '23505'
        ) {
          throw new ConflictException('An application already exists for this email and role');
        }
        throw error;
      });
    const row = result.rows[0];
    if (!row) throw new Error('Beta application insert did not return a row');
    return { id: row.id, status: row.status, createdAt: row.created_at };
  }

  async review(
    applicationId: string,
    accountId: string,
    dto: ReviewApplicationDto,
  ): Promise<unknown> {
    const result = await this.database.query(
      `UPDATE beta_applications
       SET status = $2, reviewed_by_account_id = $3,
           review_note = $4, updated_at = now()
       WHERE id = $1
       RETURNING id, status, review_note, updated_at`,
      [applicationId, dto.status, accountId, dto.note?.trim() ?? null],
    );
    const row = result.rows[0];
    if (!row) throw new NotFoundException('Beta application not found');
    return row;
  }

  async applications(status?: string): Promise<unknown[]> {
    const result = await this.database.query<{
      id: string;
      applicant_type: string;
      email: string;
      display_name: string;
      studio_name: string | null;
      game_summary: string | null;
      engine: string | null;
      region_id: string | null;
      status: string;
      created_at: Date;
    }>(
      `SELECT id, applicant_type, email, display_name, studio_name,
              game_summary, engine, region_id, status, created_at
       FROM beta_applications
       WHERE ($1::text IS NULL OR status::text = $1)
       ORDER BY created_at ASC LIMIT 100`,
      [status ?? null],
    );
    return result.rows.map((row) => ({
      id: row.id,
      applicantType: row.applicant_type,
      email: row.email,
      displayName: row.display_name,
      studioName: row.studio_name,
      gameSummary: row.game_summary,
      engine: row.engine,
      regionId: row.region_id,
      status: row.status,
      createdAt: row.created_at,
    }));
  }

  async feedback(accountId: string, dto: BetaFeedbackDto): Promise<unknown> {
    const result = await this.database.query<{ id: string; created_at: Date }>(
      `INSERT INTO beta_feedback
         (account_id, category, rating, game_id, build_tag, summary, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, created_at`,
      [
        accountId,
        dto.category,
        dto.rating ?? null,
        dto.gameId ?? null,
        this.config.get('BETA_MINIMUM_BUILD_TAG', { infer: true }),
        dto.summary.trim(),
        dto.details?.trim() ?? null,
      ],
    );
    return result.rows[0] ?? null;
  }

  readiness(): {
    mode: string;
    regions: string[];
    ready: boolean;
    blocking: LaunchGate[];
    gates: LaunchGate[];
  } {
    const gates: LaunchGate[] = [
      {
        key: 'monetization',
        title: 'Monetization and billing launch',
        status: 'DEFERRED',
        blocking: true,
        evidence: 'PLAN.md Phase 6 is intentionally deferred',
      },
      {
        key: 'load-certification',
        title: '500 CCU and production load certification',
        status: 'DEFERRED',
        blocking: true,
        evidence: 'PLAN.md Phase 7 load testing is intentionally deferred',
      },
      {
        key: 'regional-compliance',
        title: 'Launch-region legal/privacy approval',
        status: 'BLOCKED',
        blocking: true,
        evidence: 'docs/compliance-retention.md requires signed regional review',
      },
      {
        key: 'managed-orchestrator-isolation',
        title: 'Managed runtime isolation and recovery certification',
        status: 'BLOCKED',
        blocking: true,
        evidence: 'docs/game-server-isolation.md requires production cluster admission tests',
      },
      {
        key: 'ci-security',
        title: 'API/web tests, builds, dependency and container scans',
        status: 'PASS',
        blocking: true,
        evidence: '.github/workflows/ci.yml',
      },
      {
        key: 'beta-onboarding',
        title: 'Beta application and feedback workflow',
        status: 'PASS',
        blocking: false,
        evidence: 'beta applications and feedback tables/API',
      },
      {
        key: 'self-hosted-onboarding',
        title: 'External/self-hosted server registration and introspection',
        status: 'PASS',
        blocking: true,
        evidence: 'Phase 3 verified external-server workflow',
      },
    ];
    const blocking = gates.filter((gate) => gate.blocking && gate.status !== 'PASS');
    return {
      mode: this.config.get('LAUNCH_MODE', { infer: true }),
      regions: this.config.get('TECHNICAL_BETA_REGIONS', { infer: true }),
      ready: blocking.length === 0,
      blocking,
      gates,
    };
  }
}
