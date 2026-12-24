'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { query } from '../../lib/db';
import { requireApprovedAccount } from '../../lib/session';
import { scheduleDate } from '../../lib/schedule';
import { tools, toolUrl } from '../../lib/workspace';

const formSchema = z.object({
  tool: z.string().refine(value => tools.has(value)),
  id: z.union([z.uuid(), z.literal('')]),
  title: z.string().trim().min(1).max(160),
  date: z.union([z.iso.date(), z.literal('')]),
  details: z.string().trim().max(6000),
  value: z.string().trim().max(120),
  url: z.union([z.url({ protocol: /^https?$/ }).max(1000), z.literal('')]),
});

type EntryState = { error?: string; saved?: boolean };
type BackupState = { error?: string; added?: number };

export async function saveEntry(_: EntryState, form: FormData): Promise<EntryState> {
  const account = await requireApprovedAccount();
  const checked = formSchema.safeParse(Object.fromEntries(
    ['tool', 'id', 'title', 'date', 'details', 'value', 'url'].map(key => [key, form.get(key) ?? ''])
  ));
  if (!checked.success) return { error: 'Check the title, date, and optional web link before saving.' };
  const { tool, id, title, date, details, value, url } = checked.data;
  const definition = tools.get(tool)!;
  const fields = [account.id, tool, title, definition.date ? date || null : null,
    definition.details ? details : '', definition.value ? value : '', definition.link ? url : ''];
  if (id) {
    const updated = await query(
      `UPDATE workspace_entries SET title=$3, event_date=$4, details=$5, entry_value=$6, url=$7
       WHERE owner_id=$1 AND tool=$2 AND id=$8 RETURNING id`, [...fields, id]
    );
    if (!updated.length) return { error: 'This entry is no longer available.' };
  } else {
    await query(
      `INSERT INTO workspace_entries (owner_id, tool, title, event_date, details, entry_value, url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`, fields
    );
  }
  revalidatePath(toolUrl(tool));
  revalidatePath('/workspace/progress');
  return { saved: true };
}

export async function toggleEntry(form: FormData) {
  const account = await requireApprovedAccount();
  const id = z.uuid().safeParse(form.get('id'));
  const slug = form.get('tool');
  if (!id.success || typeof slug !== 'string' || !tools.has(slug)) return;
  await query(
    'UPDATE workspace_entries SET completed=NOT completed WHERE id=$1 AND owner_id=$2 AND tool=$3',
    [id.data, account.id, slug]
  );
  revalidatePath(toolUrl(slug));
  revalidatePath('/workspace/progress');
}

const backupEntry = z.object({
  tool: z.string().refine(value => tools.has(value)),
  title: z.string().trim().min(1).max(160),
  event_date: z.iso.date().nullable(),
  details: z.string().max(6000),
  entry_value: z.string().max(120),
  url: z.union([z.url({ protocol: /^https?$/ }).max(1000), z.literal('')]),
  completed: z.boolean(),
});
const backupSchema = z.object({
  format: z.literal('ucc-gem-workspace'),
  version: z.literal(1),
  entries: z.array(backupEntry).max(2000),
  tasks: z.array(z.object({ title: z.string().trim().min(1).max(160), completed: z.boolean() })).max(2000),
});

export async function restoreBackup(_: BackupState, form: FormData): Promise<BackupState> {
  const account = await requireApprovedAccount();
  const payload = form.get('convertedBackup');
  if (typeof payload !== 'string' || !payload || Buffer.byteLength(payload) > 750_000 || form.get('confirm') !== 'on') {
    return { error: 'Choose a confirmed backup under 750 KB.' };
  }
  let input: unknown;
  try { input = JSON.parse(payload); } catch { return { error: 'This file is not readable JSON.' }; }
  const result = backupSchema.safeParse(input);
  if (!result.success) return { error: 'This file is not a supported workspace backup.' };
  const [count] = await query<{ added: number }>(
    `WITH e AS (
       INSERT INTO workspace_entries (owner_id,tool,title,event_date,details,entry_value,url,completed)
       SELECT DISTINCT $1::uuid, x.tool,x.title,x.event_date,x.details,x.entry_value,x.url,x.completed
       FROM jsonb_to_recordset($2::jsonb) AS x(tool text,title text,event_date date,details text,entry_value text,url text,completed boolean)
       WHERE NOT EXISTS (SELECT 1 FROM workspace_entries y WHERE y.owner_id=$1
          AND (y.tool,y.title,y.event_date,y.details,y.entry_value,y.url,y.completed)
             IS NOT DISTINCT FROM (x.tool,x.title,x.event_date,x.details,x.entry_value,x.url,x.completed))
       RETURNING 1
     ), t AS (
       INSERT INTO tasks (owner_id,title,completed)
       SELECT DISTINCT $1::uuid,x.title,x.completed
       FROM jsonb_to_recordset($3::jsonb) AS x(title text,completed boolean)
       WHERE NOT EXISTS (SELECT 1 FROM tasks y WHERE y.owner_id=$1 AND y.title=x.title AND y.completed=x.completed)
       RETURNING 1
     )
     SELECT ((SELECT COUNT(*) FROM e)+(SELECT COUNT(*) FROM t))::int AS added`,
    [account.id, JSON.stringify(result.data.entries), JSON.stringify(result.data.tasks)]
  );
  revalidatePath('/workspace', 'layout');
  revalidatePath('/previous-dashboard');
  return { added: count.added };
}

export async function rescheduleReview(form: FormData) {
  const account = await requireApprovedAccount();
  const id = z.uuid().safeParse(form.get('id'));
  const interval = z.enum(['1','3','7']).safeParse(form.get('interval'));
  if (!id.success || !interval.success) return;
  await query(
    "UPDATE workspace_entries SET event_date=$3,completed=false WHERE id=$1 AND owner_id=$2 AND tool='revision'",
    [id.data,account.id,scheduleDate(Number(interval.data))]
  );
  revalidatePath('/workspace/revision');
}

export async function updateProfile(_: EntryState, form: FormData): Promise<EntryState> {
  const account = await requireApprovedAccount();
  const profile = z.object({
    name: z.string().trim().min(2).max(100),
    phone: z.string().trim().max(24).regex(/^(?:\+?[\d ()-]+)?$/),
  }).safeParse({ name:form.get('name'),phone:form.get('phone') });
  if (!profile.success) return { error:'Enter a valid name and optional phone number.' };
  const { name,phone } = profile.data;
  const length = phone.replace(/\D/g,'').length;
  if (phone && (length<7 || length>15)) return { error:'Enter a phone number with 7 to 15 digits.' };
  await query('UPDATE accounts SET display_name=$2,phone_number=$3 WHERE id=$1',[account.id,name,phone || null]);
  revalidatePath('/previous-dashboard');
  revalidatePath('/workspace/settings');
  return { saved:true };
}
