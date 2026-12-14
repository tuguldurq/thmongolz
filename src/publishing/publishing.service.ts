import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { ZodError } from 'zod';
import { AuditService } from '../common/audit/audit.service';
import { DatabaseService } from '../infrastructure/database.service';
import { StudioAccessService } from '../studios/studio-access.service';
import { PackageManifest, parsePackageManifest } from './package-manifest';
import { CategoryService } from './category.service';
import { PackageScannerService } from './package-scanner.service';
import { PackageStorageService } from './package-storage.service';
import {
  CatalogQueryDto,
  CreateGameDto,
  UpdateGameDto,
  UploadVersionFormDto,
} from './publishing.dto';

interface GameRow {
  id: string;
  studio_id: string;
  slug: string;
  title: string;
  description: string;
  status: string;
  server_mode: string;
  category: string | null;
  tags: string[];
  published_version_id: string | null;
  created_at: Date;
  updated_at: Date;
}

interface VersionRow {
  id: string;
  game_id: string;
  version: string;
  status: string;
  manifest_hash: string;
  manifest: PackageManifest;
  changelog: string | null;
  package_key: string | null;
  package_size_bytes: string | null;
  package_sha256: string | null;
  scan_status: string;
  scan_details: Record<string, unknown> | null;
  approval_status: string;
  approval_note: string | null;
  published_at: Date | null;
  created_at: Date;
}

@Injectable()
export class PublishingService {
  constructor(
    private readonly database: DatabaseService,
    private readonly studioAccess: StudioAccessService,
    private readonly storage: PackageStorageService,
    private readonly scanner: PackageScannerService,
    private readonly audit: AuditService,
    private readonly categories: CategoryService,
  ) {}

  async createGame(studioId: string, accountId: string, dto: CreateGameDto): Promise<unknown> {
    await this.studioAccess.requireRole(studioId, accountId, 'DEVELOPER');
    await this.categories.requireActive(dto.category);
    try {
      const result = await this.database.query<GameRow>(
        `INSERT INTO games
           (studio_id, slug, title, description, server_mode, category, tags)
         VALUES ($1, $2, $3, $4, $5, $6, $7::text[])
         RETURNING *`,
        [
          studioId,
          dto.slug,
          dto.title.trim(),
          dto.description.trim(),
          dto.serverMode,
          dto.category?.trim() ?? null,
          dto.tags ?? [],
        ],
      );
      const row = result.rows[0];
      if (!row) {
        throw new Error('Game insert did not return a row');
      }
      return this.publicGame(row);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Game slug is already registered in this studio');
      }
      throw error;
    }
  }

  async listStudioGames(studioId: string, accountId: string): Promise<unknown[]> {
    await this.studioAccess.requireRole(studioId, accountId, 'VIEWER');
    const result = await this.database.query<GameRow>(
      `SELECT * FROM games WHERE studio_id = $1 ORDER BY created_at DESC`,
      [studioId],
    );
    return result.rows.map((row) => this.publicGame(row));
  }

  async updateGame(
    studioId: string,
    gameId: string,
    accountId: string,
    dto: UpdateGameDto,
  ): Promise<unknown> {
    const game = await this.requireGame(gameId, studioId);
    if (dto.category !== undefined) await this.categories.requireActive(dto.category);
    await this.studioAccess.requireRole(game.studio_id, accountId, 'DEVELOPER');
    if (game.status === 'SUSPENDED' || game.status === 'ARCHIVED') {
      throw new ConflictException('Game cannot be edited in its current state');
    }
    const result = await this.database.query<GameRow>(
      `UPDATE games
       SET title = COALESCE($2, title),
           description = COALESCE($3, description),
           category = COALESCE($4, category),
           tags = COALESCE($5::text[], tags),
           updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [
        gameId,
        dto.title?.trim() ?? null,
        dto.description?.trim() ?? null,
        dto.category?.trim() ?? null,
        dto.tags ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Game not found');
    }
    return this.publicGame(row);
  }

  async uploadVersion(
    studioId: string,
    gameId: string,
    accountId: string,
    form: UploadVersionFormDto,
    file: Express.Multer.File | undefined,
  ): Promise<unknown> {
    const game = await this.requireGame(gameId, studioId);
    await this.studioAccess.requireRole(game.studio_id, accountId, 'DEVELOPER');
    if (game.status === 'SUSPENDED' || game.status === 'ARCHIVED') {
      throw new ConflictException('Game does not accept new packages');
    }
    if (!file || file.size === 0) {
      throw new BadRequestException('A package file is required');
    }
    if (!file.mimetype.includes('zip') && file.mimetype !== 'application/octet-stream') {
      throw new UnprocessableEntityException('Package must be a ZIP archive');
    }

    const manifest = this.validateManifest(form.manifest, gameId);
    const sha256 = createHash('sha256').update(file.buffer).digest('hex');
    const scan = await this.scanner.scan(file.buffer, sha256);
    const stored = await this.storage.save(gameId, file.buffer);
    try {
      const result = await this.database.query<VersionRow>(
        `INSERT INTO game_versions
           (game_id, version, manifest_hash, manifest, changelog, package_key,
            package_size_bytes, package_sha256, scan_status, scan_details, status)
         VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, $10::jsonb, $11)
         RETURNING *`,
        [
          gameId,
          manifest.version,
          createHash('sha256').update(form.manifest).digest('hex'),
          JSON.stringify(manifest),
          form.changelog?.trim() ?? null,
          stored.key,
          stored.sizeBytes,
          stored.sha256,
          scan.status,
          JSON.stringify(scan.details),
          'DRAFT',
        ],
      );
      const row = result.rows[0];
      if (!row) {
        throw new Error('Version insert did not return a row');
      }
      return this.publicVersion(row);
    } catch (error) {
      await this.storage.remove(stored.key);
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('This game version already exists');
      }
      throw error;
    }
  }

  async listVersions(studioId: string, gameId: string, accountId: string): Promise<unknown[]> {
    const game = await this.requireGame(gameId, studioId);
    await this.studioAccess.requireRole(game.studio_id, accountId, 'VIEWER');
    const result = await this.database.query<VersionRow>(
      'SELECT * FROM game_versions WHERE game_id = $1 ORDER BY created_at DESC',
      [gameId],
    );
    return result.rows.map((row) => this.publicVersion(row));
  }

  async submitVersion(
    studioId: string,
    gameId: string,
    versionId: string,
    accountId: string,
    requestId: string,
  ): Promise<unknown> {
    const game = await this.requireGame(gameId, studioId);
    await this.studioAccess.requireRole(game.studio_id, accountId, 'DEVELOPER');
    const result = await this.database.query<VersionRow>(
      `UPDATE game_versions
       SET status = 'VALIDATED', approval_status = 'PENDING',
           approval_note = NULL
       WHERE id = $1 AND game_id = $2 AND scan_status = 'CLEAN'
         AND status = 'DRAFT'
       RETURNING *`,
      [versionId, gameId],
    );
    const row = result.rows[0];
    if (!row) {
      throw new ConflictException('Version is not eligible for review');
    }
    await this.audit.record({
      actorAccountId: accountId,
      studioId: game.studio_id,
      action: 'game.version.submitted',
      resourceType: 'game_version',
      resourceId: versionId,
      outcome: 'SUCCEEDED',
      requestId,
    });
    return this.publicVersion(row);
  }

  async publishVersion(
    studioId: string,
    gameId: string,
    versionId: string,
    accountId: string,
    requestId: string,
  ): Promise<unknown> {
    const game = await this.requireGame(gameId, studioId);
    await this.studioAccess.requireRole(game.studio_id, accountId, 'ADMIN');
    const published = await this.database.transaction(async (client) => {
      const version = await client.query<VersionRow>(
        `SELECT * FROM game_versions WHERE id = $1 AND game_id = $2 FOR UPDATE`,
        [versionId, gameId],
      );
      const row = version.rows[0];
      if (
        row?.scan_status !== 'CLEAN' ||
        row.approval_status !== 'APPROVED' ||
        row.status === 'REJECTED'
      ) {
        throw new ConflictException('Version is not approved for publication');
      }
      if (game.published_version_id) {
        await client.query(
          `UPDATE game_versions SET status = 'ROLLED_BACK'
           WHERE id = $1 AND id <> $2`,
          [game.published_version_id, versionId],
        );
      }
      await client.query(
        `UPDATE game_versions
         SET status = 'PUBLISHED', published_at = COALESCE(published_at, now())
         WHERE id = $1`,
        [versionId],
      );
      await client.query(
        `UPDATE games SET status = 'PUBLISHED', published_version_id = $2,
                          updated_at = now()
         WHERE id = $1`,
        [gameId, versionId],
      );
      await this.audit.record(
        {
          actorAccountId: accountId,
          studioId: game.studio_id,
          action: 'game.version.published',
          resourceType: 'game_version',
          resourceId: versionId,
          outcome: 'SUCCEEDED',
          requestId,
        },
        client,
      );
      return this.publicVersion({ ...row, status: 'PUBLISHED', published_at: new Date() });
    });
    return published;
  }

  async catalog(query: CatalogQueryDto): Promise<{ items: unknown[] }> {
    const limit = Math.min(Math.max(query.limit, 1), 100);
    const term = query.q ? `%${query.q.replaceAll('%', '\\%').replaceAll('_', '\\_')}%` : null;
    const result = await this.database.query<
      GameRow & { version: string | null; manifest: PackageManifest | null }
    >(
      `SELECT g.*, gv.version, gv.manifest
       FROM games g
       LEFT JOIN game_versions gv ON gv.id = g.published_version_id
       WHERE g.status = 'PUBLISHED'
         AND ($1::text IS NULL OR
              g.title ILIKE $1 ESCAPE '\\' OR
              g.description ILIKE $1 ESCAPE '\\' OR
              g.slug ILIKE $1 ESCAPE '\\' OR
              EXISTS (SELECT 1 FROM unnest(g.tags) tag WHERE tag ILIKE $1 ESCAPE '\\'))
         AND ($2::text IS NULL OR g.category = $2)
       ORDER BY g.updated_at DESC, g.id DESC
       LIMIT $3`,
      [term, query.category ?? null, limit],
    );
    return {
      items: result.rows.map((row) => ({
        ...this.publicCatalogGame(row),
        publishedVersion: row.version
          ? {
              id: row.published_version_id,
              version: row.version,
              platforms: row.manifest?.platforms ?? [],
            }
          : null,
      })),
    };
  }

  async catalogGame(gameId: string): Promise<unknown> {
    const result = await this.database.query<
      GameRow & { version: string | null; manifest: PackageManifest | null }
    >(
      `SELECT g.*, gv.version, gv.manifest
       FROM games g
       LEFT JOIN game_versions gv ON gv.id = g.published_version_id
       WHERE g.id = $1 AND g.status = 'PUBLISHED'`,
      [gameId],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Published game not found');
    }
    return {
      ...this.publicCatalogGame(row),
      publishedVersion: row.version
        ? {
            id: row.published_version_id,
            version: row.version,
            platforms: row.manifest?.platforms ?? [],
          }
        : null,
    };
  }

  private validateManifest(raw: string, gameId: string): PackageManifest {
    try {
      const manifest = parsePackageManifest(raw);
      if (manifest.gameId !== gameId) {
        throw new BadRequestException('Manifest gameId does not match the target game');
      }
      if (manifest.multiplayer.maxPlayers < manifest.multiplayer.minPlayers) {
        throw new BadRequestException('multiplayer maxPlayers must be at least minPlayers');
      }
      return manifest;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      if (error instanceof SyntaxError || error instanceof ZodError) {
        throw new UnprocessableEntityException('Game package manifest is invalid');
      }
      throw error;
    }
  }

  private async requireGame(gameId: string, studioId?: string): Promise<GameRow> {
    const result = studioId
      ? await this.database.query<GameRow>('SELECT * FROM games WHERE id = $1 AND studio_id = $2', [
          gameId,
          studioId,
        ])
      : await this.database.query<GameRow>('SELECT * FROM games WHERE id = $1', [gameId]);
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Game not found');
    }
    return row;
  }

  private publicGame(row: GameRow): Record<string, unknown> {
    return {
      id: row.id,
      studioId: row.studio_id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      status: row.status,
      serverMode: row.server_mode,
      category: row.category,
      tags: row.tags,
      publishedVersionId: row.published_version_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private publicCatalogGame(row: GameRow): Record<string, unknown> {
    const game = this.publicGame(row);
    return {
      id: game.id,
      slug: game.slug,
      title: game.title,
      description: game.description,
      serverMode: game.serverMode,
      category: game.category,
      tags: game.tags,
      updatedAt: game.updatedAt,
    };
  }

  private publicVersion(row: VersionRow): Record<string, unknown> {
    return {
      id: row.id,
      gameId: row.game_id,
      version: row.version,
      status: row.status,
      changelog: row.changelog,
      package: row.package_key
        ? {
            sizeBytes: Number(row.package_size_bytes),
            sha256: row.package_sha256,
          }
        : null,
      scanStatus: row.scan_status,
      scanDetails: row.scan_details,
      approvalStatus: row.approval_status,
      approvalNote: row.approval_note,
      publishedAt: row.published_at,
      createdAt: row.created_at,
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
  }
}
