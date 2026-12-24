'use server';

import { randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { query } from '../lib/db';
import { digest, endSession, requireApprovedAccount, requireRole, startSession, throttle, type Role } from '../lib/session';
import { autoApproveIndex, enrollmentOptions, normalizeIndex, registrationOpen } from '../lib/enrollment';

const password = z.string().min(12).max(128);
const accessError = 'Check your details and try again later.';
const dummyHash = hash('Timing-only value. No account uses this password.');
type FormState = { error?: string; code?: string };

export async function login(_: FormState, data: FormData): Promise<FormState> {
  const index = normalizeIndex(data.get('index'));
  const phrase = password.safeParse(data.get('password'));
  if (!index || !phrase.success || !await throttle('login', index)) {
    return { error: accessError };
  }
  const [account] = await query<{ id: string; role: Role; approval_status: 'approved' | 'pending'; password_hash: string }>(
    `SELECT id, role, approval_status, password_hash FROM accounts
     WHERE index_number = $1 AND NOT suspended`, [index]
  );
  const accepted = await verify(account?.password_hash ?? await dummyHash, phrase.data);
  if (!account?.password_hash || !accepted) return { error: accessError };
  await startSession(account.id, account);
  return {};
}

export async function demoLogin(data: FormData) {
  if (process.env.VERCEL || process.env.DATABASE_URL) return;
  const target = data.get('role') === 'admin' ? 'DEMO-ADMIN' : 'DEMO-PBL';
  const [account] = await query<{ id: string; role: Role; approval_status: 'approved' | 'pending' }>(
    `SELECT id, role, approval_status FROM accounts WHERE index_number = $1 AND NOT suspended`,
    [target]
  );
  if (!account) return;
  await startSession(account.id, account);
}

export async function activate(_: FormState, data: FormData): Promise<FormState> {
  const index = normalizeIndex(data.get('index'));
  const phrase = password.safeParse(data.get('password'));
  const code = z.string().trim().min(20).max(128).safeParse(data.get('code'));
  if (!index || !phrase.success || !code.success || !await throttle('activation', index)) {
    return { error: accessError };
  }
  const [candidate] = await query<{ id: string }>(
    `SELECT id FROM accounts WHERE index_number = $1 AND activation_hash = $2
       AND activation_expires_at > now() AND password_hash IS NULL AND role IN ('student', 'super_admin') AND approval_status = 'approved' AND NOT suspended`,
    [index, digest(code.data)]
  );
  if (!candidate) return { error: accessError };
  const [account] = await query<{ id: string; role: Role; approval_status: 'approved' }>(
    `UPDATE accounts SET password_hash = $1, activation_hash = NULL, activation_expires_at = NULL
     WHERE id = $2 AND activation_hash = $3 AND activation_expires_at > now()
       AND role IN ('student', 'super_admin') AND approval_status = 'approved' AND NOT suspended AND password_hash IS NULL RETURNING id, role, approval_status`,
    [await hash(phrase.data), candidate.id, digest(code.data)]
  );
  if (!account) return { error: accessError };
  await startSession(account.id, account);
  return {};
}

export async function logout() {
  await endSession();
  redirect('/login');
}

export async function addTask(_: FormState, data: FormData): Promise<FormState> {
  const account = await requireApprovedAccount();
  const title = z.string().trim().min(1).max(160).safeParse(data.get('title'));
  if (!title.success) return { error: 'Enter a task between 1 and 160 characters.' };
  await query('INSERT INTO tasks (owner_id, title) VALUES ($1, $2)', [account.id, title.data]);
  revalidatePath('/previous-dashboard');
  return {};
}

export async function updateTask(data: FormData) {
  const account = await requireApprovedAccount();
  const id = z.uuid().safeParse(data.get('id'));
  const completed = z.enum(['true', 'false']).safeParse(data.get('completed'));
  if (!id.success || !completed.success) return;
  await query('UPDATE tasks SET completed = $1 WHERE id = $2 AND owner_id = $3',
    [completed.data === 'true', id.data, account.id]);
  revalidatePath('/previous-dashboard');
}

export async function approveStudent(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireRole('admin');
  const index = normalizeIndex(data.get('index'));
  const name = z.string().trim().min(1).max(100).safeParse(data.get('name'));
  if (!index || !name.success) return { error: 'Enter a valid name and index number.' };
  const code = randomBytes(24).toString('hex');
  const [account] = await query<{ id: string }>(
    `WITH approved AS (
       INSERT INTO accounts (cohort_id, index_number, display_name, role, activation_hash, activation_expires_at)
       VALUES ($1, $2, $3, 'student', $4, now() + interval '48 hours')
       ON CONFLICT (index_number) DO NOTHING RETURNING id
     )
     INSERT INTO roster_audit (actor_id, student_id) SELECT $5, id FROM approved RETURNING id`,
    [admin.cohort_id, index, name.data, digest(code), admin.id]
  );
  if (!account) return { error: 'This index number could not be approved.' };
  revalidatePath('/admin/roster');
  return { code };
}

export async function register(_: FormState, data: FormData): Promise<FormState> {
  if (!registrationOpen()) return { error: 'Student registration is currently closed.' };
  const index = normalizeIndex(data.get('index'));
  const name = z.string().trim().min(2).max(100).safeParse(data.get('name'));
  const phone = z.string().trim().max(30).regex(/^\+?[0-9 ()-]+$/)
    .refine(value => { const digits = value.replace(/[^0-9]/g, ''); return digits.length >= 7 && digits.length <= 15; })
    .safeParse(data.get('phone'));
  const cohort = enrollmentOptions.find(([id]) => id === data.get('cohort'));
  const phrase = password.safeParse(data.get('password'));
  if (!index || !name.success || !phone.success || !cohort || !phrase.success) {
    return { error: 'Check your name, phone, index number, level or cohort, and password.' };
  }
  if (!await throttle('registration', index)) return { error: accessError };
  const status = autoApproveIndex(index) ? 'approved' : 'pending';
  const [account] = await query<{ id: string; role: 'student'; approval_status: 'approved' | 'pending' }>(
    `INSERT INTO accounts (cohort_id, index_number, display_name, role, password_hash, phone_number, approval_status)
     VALUES ($1, $2, $3, 'student', $4, $5, $6)
     ON CONFLICT (index_number) DO NOTHING RETURNING id, role, approval_status`,
    [cohort[0], index, name.data, await hash(phrase.data), phone.data, status]
  );
  if (!account) return { error: 'This registration could not be completed. If you already have an account, sign in.' };
  await startSession(account.id, account);
  return {};
}

export async function reviewRegistration(data: FormData) {
  const admin = await requireRole('admin');
  const id = z.uuid().safeParse(data.get('id'));
  if (!id.success) return;
  await query(
    `WITH approved AS (
       UPDATE accounts SET approval_status = 'approved'
       WHERE id = $1 AND role = 'student' AND approval_status = 'pending' AND NOT suspended
         AND (cohort_id = $2 OR $3::boolean)
       RETURNING id
     )
     INSERT INTO roster_audit (actor_id, student_id) SELECT $4, id FROM approved`,
    [id.data, admin.cohort_id, admin.role === 'super_admin', admin.id]
  );
  revalidatePath('/admin/roster');
}
