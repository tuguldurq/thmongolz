import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../infrastructure/database.service';
import { CategoryDto } from './category.dto';

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class CategoryService {
  constructor(private readonly database: DatabaseService) {}

  async list(includeInactive = false) {
    const result = await this.database.query<CategoryRow>(
      `SELECT * FROM game_categories
       WHERE $1::boolean OR active = true
       ORDER BY name`,
      [includeInactive],
    );
    return result.rows.map((row) => this.publicCategory(row));
  }

  async create(dto: CategoryDto) {
    try {
      const result = await this.database.query<CategoryRow>(
        `INSERT INTO game_categories (name, slug, active)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [dto.name.trim(), dto.slug.trim(), dto.active],
      );
      const row = result.rows[0];
      if (!row) throw new Error('Category insert did not return a row');
      return this.publicCategory(row);
    } catch (error) {
      this.rethrowUnique(error);
    }
  }

  async update(categoryId: string, dto: CategoryDto) {
    try {
      return await this.database.transaction(async (client) => {
        const existing = await client.query<CategoryRow>(
          'SELECT * FROM game_categories WHERE id = $1 FOR UPDATE',
          [categoryId],
        );
        const previous = existing.rows[0];
        if (!previous) throw new NotFoundException('Game category not found');
        const updated = await client.query<CategoryRow>(
          `UPDATE game_categories
           SET name = $2, slug = $3, active = $4, updated_at = now()
           WHERE id = $1
           RETURNING *`,
          [categoryId, dto.name.trim(), dto.slug.trim(), dto.active],
        );
        if (previous.name !== dto.name.trim()) {
          await client.query('UPDATE games SET category = $2 WHERE category = $1', [
            previous.name,
            dto.name.trim(),
          ]);
        }
        const row = updated.rows[0];
        if (!row) throw new Error('Category update did not return a row');
        return this.publicCategory(row);
      });
    } catch (error) {
      this.rethrowUnique(error);
    }
  }

  async requireActive(name: string | undefined): Promise<void> {
    if (!name) return;
    const result = await this.database.query(
      'SELECT id FROM game_categories WHERE name = $1 AND active = true',
      [name.trim()],
    );
    if (!result.rows[0]) throw new ConflictException('Game category is unavailable');
  }

  private publicCategory(row: CategoryRow) {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      active: row.active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private rethrowUnique(error: unknown): never {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      throw new ConflictException('Category name or slug already exists');
    }
    throw error;
  }
}
