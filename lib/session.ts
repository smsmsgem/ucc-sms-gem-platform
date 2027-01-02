import { createHash, randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { query } from './db';

export type Role = 'student' | 'admin' | 'super_admin';

export type Account = {
  id: string;
  display_name: string;
  cohort_id: string;
  cohort_name: string;
  role: Role;
  approval_status: 'approved' | 'pending';
};

const cookieName = 'gem_session';
const ttl = 8 * 60 * 60;
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');

export function canAccessAdmin(role: Role) {
  return role === 'admin' || role === 'super_admin';
}

export function accountHome(account: Pick<Account, 'approval_status'>) {
  return account.approval_status === 'pending' ? '/pending' : '/planner';
}

export async function currentAccount() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return undefined;
  const [account] = await query<Account>(
    `SELECT a.id, a.display_name, a.role, a.approval_status, a.cohort_id, c.name AS cohort_name
     FROM sessions s JOIN accounts a ON a.id = s.account_id
     JOIN cohorts c ON c.id = a.cohort_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND NOT a.suspended`, [digest(token)]
  );
  return account;
}

export async function requireApprovedAccount() {
  const account = await currentAccount();
  if (!account) redirect('/login');
  if (account.approval_status !== 'approved') redirect(accountHome(account));
  return account;
}

export async function requireRole(role: 'student' | 'admin') {
  const account = await requireApprovedAccount();
  if (role === 'admin' ? !canAccessAdmin(account.role) : account.role !== 'student') {
    redirect(accountHome(account));
  }
  return account;
}

async function isSecureRequest() {
  if (process.env.VERCEL === '1') return true;
  const headerStore = await headers();
  const proto = headerStore.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const origin = headerStore.get('origin');
  return proto === 'https' || Boolean(origin?.startsWith('https://'));
}

function sessionCookieOptions(secure: boolean) {
  const crossSitePreview = secure && !process.env.VERCEL && !process.env.DATABASE_URL;
  return {
    httpOnly: true,
    secure,
    sameSite: (crossSitePreview ? 'none' : 'lax') as 'none' | 'lax',
    partitioned: crossSitePreview ? true : undefined,
    path: '/',
  };
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [digest(token)]);
  const secure = await isSecureRequest();
  jar.set(cookieName, '', { ...sessionCookieOptions(secure), maxAge: 0 });
}

export async function startSession(id: string, account: Pick<Account, 'role' | 'approval_status'>) {
  await endSession();
  const token = randomBytes(32).toString('hex');
  await query(
    "INSERT INTO sessions VALUES ($1, $2, now() + ($3 * interval '1 second'))",
    [digest(token), id, ttl]
  );
  const secure = await isSecureRequest();
  (await cookies()).set(cookieName, token, { ...sessionCookieOptions(secure), maxAge: ttl });
  redirect(accountHome(account));
}

export async function throttle(kind: 'login' | 'activation' | 'registration', index: string) {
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
