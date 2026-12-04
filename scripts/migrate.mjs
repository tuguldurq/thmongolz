import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import pg from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required for database migrations');
}

const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

try {
  await client.query(`
    CREATE TABLE IF NOT EXISTS platform_migrations (
      id text PRIMARY KEY,
      checksum text NOT NULL,
      executed_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  const migrationsRoot = new URL('../prisma/migrations/', import.meta.url);
  const directories = (await readdir(migrationsRoot, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  for (const id of directories) {
    const sql = await readFile(join(migrationsRoot.pathname, id, 'migration.sql'), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const previous = await client.query('SELECT checksum FROM platform_migrations WHERE id = $1', [
      id,
    ]);
    if (previous.rows[0]) {
      if (previous.rows[0].checksum !== checksum) {
        throw new Error(`Applied migration checksum changed: ${id}`);
      }
      continue;
    }

    await client.query('BEGIN');
    try {
      await client.query('LOCK TABLE platform_migrations IN EXCLUSIVE MODE');
      await client.query(sql);
      await client.query('INSERT INTO platform_migrations (id, checksum) VALUES ($1, $2)', [
        id,
        checksum,
      ]);
      await client.query('COMMIT');
      console.log(`Applied migration ${id}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  }
} finally {
  await client.end();
}
