import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { hash } from '@node-rs/argon2';
import { Pool } from 'pg';

const connections = globalThis as typeof globalThis & {
  academicDb?: Pool | PGlite;
  academicDbReady?: Promise<Pool | PGlite>;
};

async function initializePGlite(): Promise<PGlite> {
  const configuredPath = process.env.LOCAL_DB_PATH;
  const targetPath = configuredPath || join(process.cwd(), '.local-db');
  let db: PGlite;
  try {
    db = new PGlite(targetPath);
    await db.waitReady;
  } catch {
    db = new PGlite();
    await db.waitReady;
  }

  await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY)');
  const directory = join(process.cwd(), 'db');
  const files = (await readdir(directory)).filter(name => /^\d+_.+\.sql$/.test(name)).sort();
  for (const file of files) {
    const { rows } = await db.query<{ version: string }>('SELECT version FROM schema_migrations WHERE version = $1', [file]);
    if (rows.length) continue;
    const sql = await readFile(join(directory, file), 'utf8');
    await db.query('BEGIN');
    try {
      await db.exec(sql);
      await db.query('INSERT INTO schema_migrations VALUES ($1)', [file]);
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  }

  if (process.env.SKIP_AUTO_SEED !== '1') {
    const { rows } = await db.query<{ count: string }>('SELECT count(*)::text AS count FROM accounts');
    if (rows[0]?.count === '0') {
      const password = await hash('Fictional classroom only!');
      const code = createHash('sha256').update('fictional-activation-code').digest('hex');
      await db.query('BEGIN');
      try {
        await db.query("INSERT INTO cohorts VALUES ('demo-a', 'Demo cohort A'), ('demo-b', 'Demo cohort B') ON CONFLICT DO NOTHING");
        await db.query(
          `INSERT INTO accounts (cohort_id, index_number, display_name, role, password_hash)
           VALUES ('demo-a', 'DEMO-ADMIN', 'Demo Administrator', 'admin', $1),
                  ('demo-b', 'DEMO-OTHER', 'Demo Student B', 'student', $1),
                  ('demo-a', 'DEMO-PBL', 'Demo PBL Student', 'student', $1),
                  ('demo-a', 'DEMO-PEER', 'Demo PBL Peer', 'student', $1)
           ON CONFLICT (index_number) DO NOTHING`,
          [password]
        );
        await db.query(
          `INSERT INTO accounts (cohort_id, index_number, display_name, role, activation_hash, activation_expires_at)
           VALUES ('demo-a', 'DEMO-STUDENT', 'Demo Student A', 'student', $1, now() + interval '7 days')
           ON CONFLICT (index_number) DO NOTHING`,
          [code]
        );
        await db.query('COMMIT');
      } catch (error) {
        await db.query('ROLLBACK');
        throw error;
      }
    }
  }

  return db;
}

async function getDatabase(): Promise<Pool | PGlite> {
  if (connections.academicDb) return connections.academicDb;
  if (!connections.academicDbReady) {
    connections.academicDbReady = (async () => {
      const db: Pool | PGlite = process.env.DATABASE_URL
        ? new Pool({ connectionString: process.env.DATABASE_URL, max: 4 })
        : await initializePGlite();
      connections.academicDb = db;
      return db;
    })().catch(error => {
      connections.academicDbReady = undefined;
      throw error;
    });
  }
  return connections.academicDbReady;
}

export async function query<Row extends Record<string, unknown>>(sql: string, values: unknown[] = []): Promise<Row[]> {
  const database = await getDatabase();
  const result = database instanceof Pool
    ? await database.query<Row>(sql, values)
    : await database.query<Row>(sql, values);
  return result.rows;
}

export type DatabaseQuery = <Row extends Record<string, unknown>>(sql: string, values?: unknown[]) => Promise<Row[]>;

export async function transaction<T>(work: (run: DatabaseQuery) => Promise<T>): Promise<T> {
  const database = await getDatabase();
  if (database instanceof PGlite) {
    return database.transaction(async tx => work(async <Row extends Record<string, unknown>>(sql: string, values: unknown[] = []) =>
      (await tx.query<Row>(sql, values)).rows));
  }
  const client = await database.connect();
  try {
    await client.query('BEGIN');
    const result = await work(async <Row extends Record<string, unknown>>(sql: string, values: unknown[] = []) =>
      (await client.query<Row>(sql, values)).rows);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
