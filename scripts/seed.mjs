import { createHash } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { hash } from '@node-rs/argon2';

if (!process.env.LOCAL_DB_PATH || process.env.DATABASE_URL || process.env.MIGRATION_DATABASE_URL) {
  throw new Error('Seed is restricted to local PGlite.');
}
const db = new PGlite(process.env.LOCAL_DB_PATH);
try {
  await db.query('BEGIN');
  await db.query("INSERT INTO cohorts VALUES ('demo-a', 'Demo cohort A'), ('demo-b', 'Demo cohort B') ON CONFLICT DO NOTHING");
  const password = await hash('Fictional classroom only!');
  await db.query(
    `INSERT INTO accounts (cohort_id, index_number, display_name, role, password_hash)
     VALUES ('demo-a', 'DEMO-ADMIN', 'Demo Administrator', 'admin', $1),
            ('demo-b', 'DEMO-OTHER', 'Demo Student B', 'student', $1),
            ('demo-a', 'DEMO-PBL', 'Demo PBL Student', 'student', $1),
            ('demo-a', 'DEMO-PEER', 'Demo PBL Peer', 'student', $1),
            ('system', 'DEMO-SUPER', 'Demo Platform Administrator', 'super_admin', $1)
     ON CONFLICT (index_number) DO NOTHING`, [password]
  );
  const code = createHash('sha256').update('fictional-activation-code').digest('hex');
  await db.query(
    `INSERT INTO accounts (cohort_id, index_number, display_name, role, activation_hash, activation_expires_at)
     VALUES ('demo-a', 'DEMO-STUDENT', 'Demo Student A', 'student', $1, now() + interval '7 days')
     ON CONFLICT (index_number) DO NOTHING`, [code]
  );
  for (const [index, days] of [['SMSMS000089', 7], ['SMGEM000090', -1]]) {
    await db.query(
      `INSERT INTO accounts (cohort_id, index_number, display_name, role, activation_hash, activation_expires_at)
       VALUES ('system', $1, 'Fictional Super Administrator', 'super_admin', $2, now() + ($3 * interval '1 day'))
       ON CONFLICT (index_number) DO NOTHING`, [index, code, days]
    );
  }
  await db.query('COMMIT');
} catch (error) {
  await db.query('ROLLBACK');
  throw error;
} finally {
  await db.close();
}
