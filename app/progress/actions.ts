'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { query } from '../../lib/db';
import { requireApprovedAccount } from '../../lib/session';
import { scheduleDate } from '../../lib/schedule';

type State = { error?:string; saved?:boolean };
const title = z.string().trim().min(1).max(160);
const date = z.iso.date();
const numeric = z.string().regex(/^\d{1,6}(?:\.\d{1,2})?$/).transform(Number);
const idSchema = z.uuid();

function parse(form: FormData, keys: string[]) {
  return Object.fromEntries(keys.map(key => [key, form.get(key) ?? '']));
}

export async function saveResult(_: State, form: FormData): Promise<State> {
  const account = await requireApprovedAccount();
  const checked = z.object({ title,date,score:numeric,maximum:numeric,resit:z.union([date,z.literal('')]) })
    .safeParse(parse(form,['title','date','score','maximum','resit']));
  if (!checked.success) return { error:'Enter a title, result date, score and maximum.' };
  const item = checked.data;
  if (item.maximum <= 0 || item.score > item.maximum || (item.resit && item.resit < item.date)) {
    return { error:'Check the score range and resit date.' };
  }
  await query(
    'INSERT INTO academic_results (account_id,title,score,maximum,result_date,resit_date) VALUES ($1,$2,$3,$4,$5,$6)',
    [account.id,item.title,item.score,item.maximum,item.date,item.resit || null]
  );
  revalidatePath('/progress');
  return { saved:true };
}

export async function recordResit(_: State, form: FormData): Promise<State> {
  const account = await requireApprovedAccount();
  const row = z.object({ id:idSchema,date,score:numeric }).safeParse(parse(form,['id','date','score']));
  if (!row.success) return { error:'Enter a date and valid score.' };
  const { id,date:resit,score } = row.data;
  const rows = await query(
    `UPDATE academic_results SET resit_date=$3,resit_score=$4 WHERE id=$1 AND account_id=$2
     AND result_date<=$3 AND $4<=maximum RETURNING id`,[id,account.id,resit,score]
  );
  if (!rows.length) return { error:'Check the resit date and score range.' };
  revalidatePath('/progress');
  return { saved:true };
}

export async function saveAttendance(_: State, form: FormData): Promise<State> {
  const account = await requireApprovedAccount();
  const row = z.object({ title,date,status:z.enum(['present','late','absent','excused']) })
    .safeParse(parse(form,['title','date','status']));
  if (!row.success || row.data.date > scheduleDate()) return { error:'Use a session date up to today and select an attendance status.' };
  const item = row.data;
  await query(
    `INSERT INTO attendance_records (account_id,title,session_date,status) VALUES ($1,$2,$3,$4)
     ON CONFLICT (account_id,title,session_date) DO UPDATE SET status=EXCLUDED.status`,
    [account.id,item.title,item.date,item.status]
  );
  revalidatePath('/progress');
  return { saved:true };
}

export async function saveExpense(_: State, form: FormData): Promise<State> {
  const account = await requireApprovedAccount();
  const row = z.object({ title,date,amount:numeric }).safeParse(parse(form,['title','date','amount']));
  if (!row.success || row.data.amount <= 0) return { error:'Enter a due date and an amount greater than zero.' };
  const item = row.data;
  await query('INSERT INTO academic_expenses (account_id,title,amount,due_date,monthly) VALUES ($1,$2,$3,$4,$5)',
    [account.id,item.title,item.amount,item.date,form.get('monthly')==='on']);
  revalidatePath('/progress');
  return { saved:true };
}

export async function payExpense(form: FormData) {
  const account = await requireApprovedAccount();
  const id = idSchema.safeParse(form.get('id'));
  const due = date.safeParse(form.get('due'));
  if (!id.success || !due.success) return;
  await query(
    `UPDATE academic_expenses SET paid=NOT monthly,previous_paid_on=$4,
     due_date=CASE WHEN monthly THEN (due_date + interval '1 month')::date ELSE due_date END
     WHERE id=$1 AND account_id=$2 AND due_date=$3 AND NOT paid`,[id.data,account.id,due.data,scheduleDate()]
  );
  revalidatePath('/progress');
}

export async function toggleAssignment(form: FormData) {
  const account = await requireApprovedAccount();
  const id = idSchema.safeParse(form.get('id'));
  const complete = form.get('completed');
  if (!id.success || (complete !== 'true' && complete !== 'false')) return;
  if (complete === 'true') {
    await query(
      `INSERT INTO assignment_status (item_id,account_id)
       SELECT id,$2 FROM class_schedule WHERE id=$1 AND cohort_id=$3 AND kind='assignment' AND archived_at IS NULL
       ON CONFLICT DO NOTHING`,[id.data,account.id,account.cohort_id]
    );
  } else {
    await query('DELETE FROM assignment_status WHERE item_id=$1 AND account_id=$2',[id.data,account.id]);
  }
  revalidatePath('/progress');
}
