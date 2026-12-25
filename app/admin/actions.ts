'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { query } from '../../lib/db';
import { requireRole, type Role } from '../../lib/session';

export type ActionFeedback = {
  error?: string;
  success?: string;
};

const roleSchema = z.enum(['student', 'admin', 'super_admin']);

function refreshAdmin() {
  revalidatePath('/admin', 'layout');
  for (const path of [
    '/admin',
    '/admin/users',
    '/admin/roles',
    '/admin/notifications',
    '/admin/roster',
    '/admin/schedule',
    '/dashboard',
    '/schedule',
  ]) {
    revalidatePath(path);
  }
}

export async function updateUserRole(_: ActionFeedback, formData: FormData): Promise<ActionFeedback> {
  const actor = await requireRole('admin');
  const idParsed = z.uuid().safeParse(formData.get('id'));
  const roleParsed = roleSchema.safeParse(formData.get('role'));
  if (!idParsed.success || !roleParsed.success) {
    return { error: 'Choose a valid user and role.' };
  }

  const targetId = idParsed.data;
  const nextRole: Role = roleParsed.data;

  if (targetId === actor.id) {
    return { error: 'You cannot change your own role from this screen.' };
  }

  const actorIsSuper = actor.role === 'super_admin';
  if (nextRole === 'super_admin' && !actorIsSuper) {
    return { error: 'Only a Super Admin can grant the Super Admin role.' };
  }

  const [target] = await query<{ id: string; role: Role; cohort_id: string; display_name: string }>(
    `SELECT id, role, cohort_id, display_name FROM accounts WHERE id = $1`,
    [targetId]
  );
  if (!target) {
    return { error: 'User account not found.' };
  }

  if (!actorIsSuper && target.cohort_id !== actor.cohort_id) {
    return { error: 'You can only manage roles within your assigned cohort.' };
  }
  if (!actorIsSuper && target.role === 'super_admin') {
    return { error: 'Only a Super Admin can modify another Super Admin.' };
  }
  if (target.role === nextRole) {
    return { success: `${target.display_name} already holds this role.` };
  }

  if (target.role === 'super_admin' && nextRole !== 'super_admin') {
    const [remaining] = await query<{ count: string }>(
      `SELECT count(*)::text AS count FROM accounts WHERE role = 'super_admin' AND NOT suspended AND id <> $1`,
      [targetId]
    );
    if (Number(remaining?.count ?? 0) < 1) {
      return { error: 'At least one active Super Admin must remain on the platform.' };
    }
  }

  await query(
    `UPDATE accounts SET role = $1 WHERE id = $2 AND ($3::boolean OR (cohort_id = $4 AND role <> 'super_admin'))`,
    [nextRole, targetId, actorIsSuper, actor.cohort_id]
  );
  await query(`DELETE FROM sessions WHERE account_id = $1`, [targetId]);
  await query(`INSERT INTO roster_audit (actor_id, student_id) VALUES ($1, $2)`, [actor.id, targetId]);

  refreshAdmin();
  const label = nextRole === 'super_admin' ? 'Super Admin' : nextRole === 'admin' ? 'Admin' : 'Student';
  return { success: `Updated ${target.display_name} to ${label}.` };
}

export async function toggleUserSuspended(formData: FormData) {
  const actor = await requireRole('admin');
  const idParsed = z.uuid().safeParse(formData.get('id'));
  const suspendParsed = z.enum(['true', 'false']).safeParse(formData.get('suspended'));
  if (!idParsed.success || !suspendParsed.success) return;

  const targetId = idParsed.data;
  const shouldSuspend = suspendParsed.data === 'true';
  if (targetId === actor.id) return;

  const actorIsSuper = actor.role === 'super_admin';
  const [target] = await query<{ id: string; role: Role; cohort_id: string }>(
    `SELECT id, role, cohort_id FROM accounts WHERE id = $1`,
    [targetId]
  );
  if (!target) return;
  if (!actorIsSuper && (target.cohort_id !== actor.cohort_id || target.role === 'super_admin')) return;

  if (shouldSuspend && target.role === 'super_admin') {
    const [remaining] = await query<{ count: string }>(
      `SELECT count(*)::text AS count FROM accounts WHERE role = 'super_admin' AND NOT suspended AND id <> $1`,
      [targetId]
    );
    if (Number(remaining?.count ?? 0) < 1) return;
  }

  await query(
    `UPDATE accounts SET suspended = $1
     WHERE id = $2 AND ($3::boolean OR (cohort_id = $4 AND role <> 'super_admin'))`,
    [shouldSuspend, targetId, actorIsSuper, actor.cohort_id]
  );
  if (shouldSuspend) {
    await query(`DELETE FROM sessions WHERE account_id = $1`, [targetId]);
  }
  await query(`INSERT INTO roster_audit (actor_id, student_id) VALUES ($1, $2)`, [actor.id, targetId]);

  refreshAdmin();
}

export async function approvePendingUser(formData: FormData) {
  const actor = await requireRole('admin');
  const idParsed = z.uuid().safeParse(formData.get('id'));
  if (!idParsed.success) return;

  await query(
    `WITH approved AS (
       UPDATE accounts SET approval_status = 'approved'
       WHERE id = $1 AND approval_status = 'pending' AND NOT suspended
         AND (cohort_id = $2 OR $3::boolean)
       RETURNING id
     )
     INSERT INTO roster_audit (actor_id, student_id) SELECT $4, id FROM approved`,
    [idParsed.data, actor.cohort_id, actor.role === 'super_admin', actor.id]
  );
  refreshAdmin();
}

const noticeSchema = z.object({
  title: z.string().trim().min(2, 'Enter a clear title (at least 2 characters).').max(160),
  details: z.string().trim().max(4000),
});

export async function publishAdminNotice(_: ActionFeedback, formData: FormData): Promise<ActionFeedback> {
  const actor = await requireRole('admin');
  const parsed = noticeSchema.safeParse({
    title: formData.get('title') ?? '',
    details: formData.get('details') ?? '',
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the notification title and message.' };
  }
  const cohortRaw = actor.role === 'super_admin' ? formData.get('cohort') : actor.cohort_id;
  if (typeof cohortRaw !== 'string' || !cohortRaw.trim() || cohortRaw.length > 100) {
    return { error: 'Choose a valid cohort.' };
  }

  const rows = await query<{ id: string }>(
    `INSERT INTO class_schedule (cohort_id, owner_id, kind, title, details)
     SELECT id, $2, 'announcement', $3, $4 FROM cohorts WHERE id = $1 AND id <> 'system' RETURNING id`,
    [cohortRaw, actor.id, parsed.data.title, parsed.data.details]
  );
  if (!rows.length) {
    return { error: 'Choose an available cohort.' };
  }
  refreshAdmin();
  return { success: 'Notification published to the cohort.' };
}

export async function unpublishAdminNotice(formData: FormData) {
  const actor = await requireRole('admin');
  const idParsed = z.uuid().safeParse(formData.get('id'));
  if (!idParsed.success) return;

  await query(
    `UPDATE class_schedule SET archived_at = now()
     WHERE id = $1 AND kind = 'announcement' AND archived_at IS NULL
       AND ($3 = 'super_admin' OR ($3 = 'admin' AND cohort_id = $2))`,
    [idParsed.data, actor.cohort_id, actor.role]
  );
  refreshAdmin();
}
