'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { query } from '../../lib/db';
import { requireApprovedAccount, requireRole } from '../../lib/session';
import { classKinds } from '../../lib/schedule';

type State = { error?: string; saved?: boolean };
const optionalDate = z.union([z.iso.date(), z.literal('')]);
const entry = z.object({
  title: z.string().trim().min(1).max(160),
  details: z.string().trim().max(4000),
  date: optionalDate,
  time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^$/),
  repeat: optionalDate,
});

function values(form: FormData) {
  return entry.safeParse(Object.fromEntries(
    ['title', 'details', 'date', 'time', 'repeat'].map(key => [key, form.get(key) ?? ''])
  ));
}

function refresh() {
  for (const path of ['/dashboard', '/schedule', '/admin/schedule']) revalidatePath(path);
}

export async function publishClassItem(_: State, form: FormData): Promise<State> {
  const admin = await requireRole('admin');
  const input = values(form);
  const kind = classKinds.find(([key]) => key === form.get('kind'))?.[0];
  const cohort = admin.role === 'super_admin' ? form.get('cohort') : admin.cohort_id;
  if (!input.success || !kind || typeof cohort !== 'string' || cohort.length > 100) {
    return { error: 'Enter a title, category, and cohort.' };
  }
  const { title, details, date, time, repeat } = input.data;
  if (kind !== 'announcement' && !date) return { error: 'Choose a date for this item.' };
  if (repeat && (!['lecture', 'tutorial', 'practical'].includes(kind) || repeat <= date)) {
    return { error: 'Weekly sessions need a repeat-until date after the first session.' };
  }
  const rows = await query(
    `INSERT INTO class_schedule (cohort_id,owner_id,kind,title,details,event_date,event_time,repeat_until)
     SELECT id,$2,$3,$4,$5,$6,$7,$8 FROM cohorts WHERE id=$1 AND id<>'system' RETURNING id`,
    [cohort, admin.id, kind, title, details, kind === 'announcement' ? null : date,
      kind === 'announcement' ? null : time || null, repeat || null]
  );
  if (!rows.length) return { error: 'Choose an available cohort.' };
  refresh();
  return { saved: true };
}

export async function addPersonalEvent(_: State, form: FormData): Promise<State> {
  const account = await requireApprovedAccount();
  const input = values(form);
  if (!input.success || !input.data.date) return { error: 'Enter a title and a valid date.' };
  const { title, details, date, time } = input.data;
  await query(
    `INSERT INTO class_schedule (owner_id,kind,title,details,event_date,event_time)
     VALUES ($1,'personal',$2,$3,$4,$5)`, [account.id, title, details, date, time || null]
  );
  refresh();
  return { saved: true };
}

export async function archiveScheduleItem(form: FormData) {
  const account = await requireApprovedAccount();
  const id = z.uuid().safeParse(form.get('id'));
  if (!id.success) return;
  await query(
    `UPDATE class_schedule SET archived_at=now() WHERE id=$1 AND archived_at IS NULL
     AND ((cohort_id IS NULL AND owner_id=$2) OR
          (cohort_id IS NOT NULL AND ($4='super_admin' OR ($4='admin' AND cohort_id=$3))))`,
    [id.data, account.id, account.cohort_id, account.role]
  );
  refresh();
}
