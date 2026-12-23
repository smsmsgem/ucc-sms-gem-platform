import { createHash, randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { query } from './db';

type Account = {
  id: string;
  display_name: string;
  cohort_id: string;
  cohort_name: string;
  role: 'student' | 'admin' | 'super_admin';
};

const cookieName = 'gem_session';
const ttl = 8 * 60 * 60;
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');

function accountHome(role: Account['role']) {
  return role === 'admin' ? '/admin/roster' : role === 'student' ? '/dashboard' : '/login';
}

export async function currentAccount() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return undefined;
  const [account] = await query<Account>(
    `SELECT a.id, a.display_name, a.role, a.cohort_id, c.name AS cohort_name
     FROM sessions s JOIN accounts a ON a.id = s.account_id
     JOIN cohorts c ON c.id = a.cohort_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND NOT a.suspended`, [digest(token)]
  );
  return account;
}

export async function requireRole(role: 'student' | 'admin') {
  const account = await currentAccount();
  if (!account) redirect('/login');
  if (account.role !== role) redirect(accountHome(account.role));
  return account;
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [digest(token)]);
  jar.delete(cookieName);
}

export async function startSession(id: string, role: 'student' | 'admin') {
  await endSession();
  const token = randomBytes(32).toString('hex');
  await query(
    "INSERT INTO sessions VALUES ($1, $2, now() + ($3 * interval '1 second'))",
    [digest(token), id, ttl]
  );
  const secure = process.env.VERCEL === '1' || (await headers()).get('x-forwarded-proto') === 'https';
  (await cookies()).set(cookieName, token, {
    httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: ttl,
  });
  redirect(accountHome(role));
}

export async function throttle(kind: 'login' | 'activation', index: string) {
  const buckets = ['global', digest(index)];
  const rows = await query<{ bucket: string; attempts: number }>(
    `INSERT INTO auth_buckets AS b (bucket, attempts, expires_at)
     SELECT $1 || ':' || key, 1, now() + interval '15 minutes' FROM unnest($2::text[]) AS key
     ON CONFLICT (bucket) DO UPDATE SET
       attempts = CASE WHEN b.expires_at <= now() THEN 1 ELSE LEAST(b.attempts + 1, 1001) END,
       expires_at = CASE WHEN b.expires_at <= now() THEN excluded.expires_at ELSE b.expires_at END
     RETURNING bucket, attempts`, [kind, buckets]
  );
  return rows.every(row => row.attempts <= (row.bucket.endsWith(':global') ? 1000 : 12));
}
