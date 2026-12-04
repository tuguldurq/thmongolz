import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const migrationsRoot = new URL('../prisma/migrations/', import.meta.url);
const expected = [
  'CREATE TABLE "accounts"',
  'CREATE TABLE "studios"',
  'CREATE TABLE "games"',
  'CREATE TABLE "game_versions"',
  'CREATE TABLE "server_registrations"',
  'CREATE TABLE "game_sessions"',
  'CREATE TABLE "audit_events"',
  'audit_events_append_only',
];

const migrationDirectories = (await readdir(migrationsRoot, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

if (migrationDirectories.length === 0) {
  throw new Error('No database migrations found');
}

for (const directory of migrationDirectories) {
  const sql = await readFile(join(migrationsRoot.pathname, directory, 'migration.sql'), 'utf8');
  if (directory === migrationDirectories[0]) {
    for (const marker of expected) {
      if (!sql.includes(marker)) {
        throw new Error(`Foundation migration is missing required marker: ${marker}`);
      }
    }
  }
  if (/\b(DROP|TRUNCATE)\s+(TABLE|DATABASE|SCHEMA)\b/i.test(sql)) {
    throw new Error(`Migration ${directory} contains a destructive DDL operation`);
  }
}

console.log(`Validated ${migrationDirectories.length} migration(s)`);
