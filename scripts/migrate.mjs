import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

const url = process.env.MIGRATION_DATABASE_URL;
if (url && !['development', 'production'].includes(process.env.MIGRATION_TARGET)) {
  throw new Error('Remote migrations require MIGRATION_TARGET=development or production.');
}
if (!url && (!process.env.LOCAL_DB_PATH || process.env.DATABASE_URL)) {
  throw new Error('Configure an isolated local or migration-only connection.');
}
const db = url ? new pg.Client({ connectionString: url }) : new PGlite(process.env.LOCAL_DB_PATH);
if (url) await db.connect();
try {
  await db.query('BEGIN');
  if (url) await db.query('SELECT pg_advisory_xact_lock(27180401)');
  await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY)');
  const directory = new URL('../db/', import.meta.url);
  for (const file of (await readdir(directory)).filter(name => /^\d+_.+\.sql$/.test(name)).sort()) {
    const { rows } = await db.query('SELECT version FROM schema_migrations WHERE version = $1', [file]);
    if (rows.length) continue;
    const sql = await readFile(new URL(file, directory), 'utf8');
    if (url) await db.query(sql);
    else await db.exec(sql);
    await db.query('INSERT INTO schema_migrations VALUES ($1)', [file]);
    console.log('Applied', file);
  }
  await db.query('COMMIT');
} catch (error) {
  await db.query('ROLLBACK');
  throw error;
} finally {
  if (url) await db.end();
  else await db.close();
}
