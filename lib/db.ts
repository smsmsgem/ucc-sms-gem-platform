import { PGlite } from '@electric-sql/pglite';
import { Pool } from 'pg';

const connections = globalThis as typeof globalThis & { academicDb?: Pool | PGlite };

export async function query<Row extends Record<string, unknown>>(sql: string, values: unknown[] = []): Promise<Row[]> {
  if (!connections.academicDb) {
    if (process.env.DATABASE_URL) {
      connections.academicDb = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
    } else if (process.env.LOCAL_DB_PATH && !process.env.VERCEL) {
      connections.academicDb = new PGlite(process.env.LOCAL_DB_PATH);
    } else {
      throw new Error('Configure a database connection.');
    }
  }
  const database = connections.academicDb;
  const result = database instanceof Pool
    ? await database.query<Row>(sql, values)
    : await database.query<Row>(sql, values);
  return result.rows;
}
