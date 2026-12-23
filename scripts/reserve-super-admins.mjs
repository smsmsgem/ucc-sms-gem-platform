import { createHash, randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import pg from 'pg';

const [input, output] = process.argv.slice(2);
const url = process.env.MIGRATION_DATABASE_URL;
if (!input || !output || !url || !['development', 'production'].includes(process.env.MIGRATION_TARGET)) {
  throw new Error('Pass private input and output paths and configure an explicit migration target.');
}

const requested = JSON.parse(await readFile(input, 'utf8'));
if (!Array.isArray(requested) || requested.length !== 2 || requested.some(entry =>
  typeof entry?.name !== 'string' || !entry.name.trim() || entry.name.trim().length > 100 ||
  typeof entry.index !== 'string' || !/^SM\/(GEM|SMS)\/\d{2}\/\d{4}$/.test(entry.index.toUpperCase())
)) throw new Error('Provide exactly two invitation entries with a name and a valid index.');

const invitations = requested.map(entry => ({
  name: entry.name.trim(),
  index: entry.index.toUpperCase().replaceAll('/', ''),
  code: randomBytes(32).toString('hex'),
}));
if (new Set(invitations.map(entry => entry.index)).size !== 2) throw new Error('The two index numbers must differ.');

const db = new pg.Client({ connectionString: url });
await db.connect();
try {
  await db.query('BEGIN');
  await db.query('SELECT pg_advisory_xact_lock(27180401)');
  const existing = await db.query("SELECT index_number FROM accounts WHERE role = 'super_admin'");
  if (existing.rows.some(row => !invitations.some(entry => entry.index === row.index_number))) {
    throw new Error('Existing privileged accounts require manual review.');
  }
  const pending = [];
  for (const { name, index, code } of invitations) {
    const result = await db.query(
      `INSERT INTO accounts (cohort_id, index_number, display_name, role, activation_hash, activation_expires_at)
       VALUES ('system', $1, $2, 'super_admin', $3, now() + interval '48 hours')
       ON CONFLICT (index_number) DO UPDATE SET activation_hash = excluded.activation_hash,
         activation_expires_at = excluded.activation_expires_at
       WHERE accounts.role = 'super_admin' AND accounts.password_hash IS NULL AND NOT accounts.suspended
       RETURNING id`, [index, name, createHash('sha256').update(code).digest('hex')]
    );
    if (result.rowCount) {
      pending.push({ index, code });
      continue;
    }
    const claimed = await db.query(
      "SELECT id FROM accounts WHERE index_number = $1 AND role = 'super_admin' AND password_hash IS NOT NULL",
      [index]
    );
    if (!claimed.rowCount) throw new Error('An index is already associated with an incompatible account.');
  }
  if (pending.length) await writeFile(output, JSON.stringify(pending), { mode: 0o600, flag: 'wx' });
  await db.query('COMMIT');
  console.log(`Pending invitations written: ${pending.length}`);
} catch {
  await db.query('ROLLBACK');
  throw new Error('Could not reserve accounts. Verify the database state before sharing any invitation.');
} finally {
  await db.end();
}
