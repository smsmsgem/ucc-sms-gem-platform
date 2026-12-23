'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { query } from '../../lib/db';
import { groupFor, memberGroupSql, stages, entryKinds } from '../../lib/pbl';
import { requireRole } from '../../lib/session';

type Result = { error?: string; saved?: boolean };
const uuid = z.uuid();
const title = z.string().trim().min(1).max(160);
const details = z.string().trim().max(6000);
const optUuid = z.union([uuid, z.literal('')]);
const optDate = z.union([z.iso.date(), z.literal('')]);

export async function createPblGroup(_: Result, form: FormData): Promise<Result> {
  const admin = await requireRole('admin');
  const name = z.string().trim().min(1).max(100).safeParse(form.get('name'));
  const cohort = admin.role === 'super_admin' ? form.get('cohort') : admin.cohort_id;
  if (!name.success || typeof cohort !== 'string' || cohort.length > 80) return { error: 'Choose a cohort and enter a group name.' };
  const inserted = await query(
    `INSERT INTO pbl_groups (cohort_id,name)
     SELECT id,$2 FROM cohorts WHERE id=$1 AND id<>'system' ON CONFLICT DO NOTHING RETURNING id`, [cohort,name.data]
  );
  if (!inserted.length) return { error: 'Choose a valid cohort and a new group name.' };
  revalidatePath('/admin/groups');
  return { saved: true };
}

export async function assignPblMember(_: Result, form: FormData): Promise<Result> {
  const admin = await requireRole('admin');
  const group = uuid.safeParse(form.get('group'));
  const student = z.string().trim().toUpperCase().transform(raw => raw.replaceAll('/', ''))
    .pipe(z.string().regex(/^[A-Z0-9-]{4,24}$/)).safeParse(form.get('student'));
  if (!group.success || !student.success) return { error: 'Choose a group and enter a student index.' };
  const rows = await query(
    `INSERT INTO pbl_members (group_id,account_id)
     SELECT g.id,a.id FROM pbl_groups g JOIN accounts a ON a.cohort_id=g.cohort_id
     WHERE g.id=$1 AND (g.cohort_id=$2 OR $3::boolean) AND a.index_number=$4 AND a.role='student'
       AND a.approval_status='approved' AND a.password_hash IS NOT NULL AND NOT a.suspended
     ON CONFLICT DO NOTHING RETURNING group_id`, [group.data,admin.cohort_id,admin.role==='super_admin',student.data]
  );
  if (!rows.length) return { error: 'The student is unavailable for this group or already assigned.' };
  revalidatePath('/admin/groups');
  revalidatePath('/pbl');
  return { saved: true };
}

export async function removePblMember(form: FormData) {
  const admin = await requireRole('admin');
  const group = uuid.safeParse(form.get('group'));
  const account = uuid.safeParse(form.get('account'));
  if (!group.success || !account.success) return;
  await query(
    `DELETE FROM pbl_members m USING pbl_groups g WHERE m.group_id=g.id AND m.group_id=$1 AND m.account_id=$2
     AND (g.cohort_id=$3 OR $4::boolean)`, [group.data,account.data,admin.cohort_id,admin.role==='super_admin']
  );
  revalidatePath('/admin/groups');
  revalidatePath('/pbl');
}

export async function openPblCase(_: Result, form: FormData): Promise<Result> {
  const account = await requireRole('student');
  const group = uuid.safeParse(form.get('group'));
  const name = title.safeParse(form.get('title'));
  const opening = details.safeParse(form.get('details'));
  if (!group.success || !name.success || !opening.success) return { error: 'Enter a valid case title and opening summary.' };
  const rows = await query(
    `INSERT INTO pbl_cases (group_id,author_id,title,opening)
     SELECT id,$2,$4,$5 FROM (${memberGroupSql}) allowed RETURNING id`,
    [group.data,account.id,account.cohort_id,name.data,opening.data]
  );
  if (!rows.length) return { error: 'This group is unavailable.' };
  revalidatePath(`/pbl/${group.data}`);
  return { saved: true };
}

export async function updatePblStage(form: FormData) {
  const account = await requireRole('student');
  const group = uuid.safeParse(form.get('group'));
  const id = uuid.safeParse(form.get('case'));
  const stage = stages.find(([key]) => key === form.get('stage'))?.[0];
  if (!group.success || !id.success || !stage) return;
  await query(
    `UPDATE pbl_cases SET stage=$5 WHERE group_id=$1 AND id=$4
     AND EXISTS (${memberGroupSql})`, [group.data,account.id,account.cohort_id,id.data,stage]
  );
  revalidatePath(`/pbl/${group.data}`);
}

export async function addPblEntry(_: Result, form: FormData): Promise<Result> {
  const account = await requireRole('student');
  const group = uuid.safeParse(form.get('group'));
  const input = z.object({ title, details, case: optUuid, date: optDate, chair: optUuid, secretary: optUuid }).safeParse(
    Object.fromEntries(['title','details','case','date','chair','secretary'].map(key => [key, form.get(key) ?? '']))
  );
  const kind = entryKinds.find(([key]) => key === form.get('kind'))?.[0];
  if (!group.success || !input.success || !kind || !await groupFor(group.data,account)) return { error: 'Check the entry details.' };
  const item = input.data;
  const caseKind = ['objective','research','minutes'].includes(kind);
  if ((caseKind && !item.case) || (!caseKind && !item.date) ||
      (kind === 'rotation' && (!item.chair || !item.secretary || item.chair === item.secretary))) {
    return { error: 'Select the required case, date, or two different rotation members.' };
  }
  const rows = await query(
    `INSERT INTO pbl_entries (group_id,author_id,case_id,kind,title,details,event_date,chair_id,secretary_id)
     SELECT id,$2,$4,$5,$6,$7,$8,$9,$10 FROM (${memberGroupSql}) allowed
     WHERE ($4::uuid IS NULL OR EXISTS (SELECT 1 FROM pbl_cases WHERE group_id=$1 AND id=$4))
       AND ($9::uuid IS NULL OR (
          EXISTS (SELECT 1 FROM pbl_members WHERE group_id=$1 AND account_id=$9)
          AND EXISTS (SELECT 1 FROM pbl_members WHERE group_id=$1 AND account_id=$10)
       )) RETURNING id`, [group.data,account.id,account.cohort_id,caseKind ? item.case : null,kind,item.title,item.details,
       caseKind ? null : item.date,kind === 'rotation' ? item.chair : null,kind === 'rotation' ? item.secretary : null]
  );
  if (!rows.length) return { error: 'The selected case or member is unavailable.' };
  revalidatePath(`/pbl/${group.data}`);
  return { saved: true };
}

export async function togglePblTask(form: FormData) {
  const account = await requireRole('student');
  const group = uuid.safeParse(form.get('group'));
  const id = uuid.safeParse(form.get('id'));
  if (!group.success || !id.success) return;
  await query(
    `UPDATE pbl_entries SET completed=NOT completed WHERE group_id=$1 AND id=$4
     AND kind IN ('objective','research') AND EXISTS (${memberGroupSql})`,
    [group.data,account.id,account.cohort_id,id.data]
  );
  revalidatePath(`/pbl/${group.data}`);
}
