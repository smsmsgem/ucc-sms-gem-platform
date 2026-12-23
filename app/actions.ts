'use server';

import { randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { query } from '../lib/db';
import { digest, endSession, requireRole, startSession, throttle } from '../lib/session';

const indexNumber = z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,24}$/);
const password = z.string().min(12).max(128);
const accessError = 'Check your details and try again later.';
const dummyHash = hash('Timing-only value. No account uses this password.');
type FormState = { error?: string; code?: string };

export async function login(_: FormState, data: FormData): Promise<FormState> {
  const index = indexNumber.safeParse(data.get('index'));
  const phrase = password.safeParse(data.get('password'));
  if (!index.success || !phrase.success || !await throttle('login', index.data)) {
    return { error: accessError };
  }
  const [account] = await query<{ id: string; role: 'student' | 'admin'; password_hash: string }>(
    `SELECT id, role, password_hash FROM accounts
     WHERE index_number = $1 AND role IN ('student', 'admin') AND NOT suspended`, [index.data]
  );
  const accepted = await verify(account?.password_hash ?? await dummyHash, phrase.data);
  if (!account?.password_hash || !accepted) return { error: accessError };
  await startSession(account.id, account.role);
  return {};
}

export async function activate(_: FormState, data: FormData): Promise<FormState> {
  const index = indexNumber.safeParse(data.get('index'));
  const phrase = password.safeParse(data.get('password'));
  const code = z.string().trim().min(20).max(128).safeParse(data.get('code'));
  if (!index.success || !phrase.success || !code.success || !await throttle('activation', index.data)) {
    return { error: accessError };
  }
  const [candidate] = await query<{ id: string }>(
    `SELECT id FROM accounts WHERE index_number = $1 AND activation_hash = $2
       AND activation_expires_at > now() AND password_hash IS NULL AND role = 'student' AND NOT suspended`,
    [index.data, digest(code.data)]
  );
  if (!candidate) return { error: accessError };
  const [account] = await query<{ id: string }>(
    `UPDATE accounts SET password_hash = $1, activation_hash = NULL, activation_expires_at = NULL
     WHERE id = $2 AND activation_hash = $3 AND activation_expires_at > now()
       AND role = 'student' AND NOT suspended AND password_hash IS NULL RETURNING id`,
    [await hash(phrase.data), candidate.id, digest(code.data)]
  );
  if (!account) return { error: accessError };
  await startSession(account.id, 'student');
  return {};
}

export async function logout() {
  await endSession();
  redirect('/login');
}

export async function addTask(_: FormState, data: FormData): Promise<FormState> {
  const student = await requireRole('student');
  const title = z.string().trim().min(1).max(160).safeParse(data.get('title'));
  if (!title.success) return { error: 'Enter a task between 1 and 160 characters.' };
  await query('INSERT INTO tasks (owner_id, title) VALUES ($1, $2)', [student.id, title.data]);
  revalidatePath('/dashboard');
  return {};
}

export async function updateTask(data: FormData) {
  const student = await requireRole('student');
  const id = z.uuid().safeParse(data.get('id'));
  const completed = z.enum(['true', 'false']).safeParse(data.get('completed'));
  if (!id.success || !completed.success) return;
  await query('UPDATE tasks SET completed = $1 WHERE id = $2 AND owner_id = $3',
    [completed.data === 'true', id.data, student.id]);
  revalidatePath('/dashboard');
}

export async function approveStudent(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireRole('admin');
  const index = indexNumber.safeParse(data.get('index'));
  const name = z.string().trim().min(1).max(100).safeParse(data.get('name'));
  if (!index.success || !name.success) return { error: 'Enter a valid name and index number.' };
  const code = randomBytes(24).toString('hex');
  const [account] = await query<{ id: string }>(
    `WITH approved AS (
       INSERT INTO accounts (cohort_id, index_number, display_name, role, activation_hash, activation_expires_at)
       VALUES ($1, $2, $3, 'student', $4, now() + interval '48 hours')
       ON CONFLICT (index_number) DO NOTHING RETURNING id
     )
     INSERT INTO roster_audit (actor_id, student_id) SELECT $5, id FROM approved RETURNING id`,
    [admin.cohort_id, index.data, name.data, digest(code), admin.id]
  );
  if (!account) return { error: 'This index number could not be approved.' };
  revalidatePath('/admin/roster');
  return { code };
}
