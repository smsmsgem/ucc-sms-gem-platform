'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { query } from '../../lib/db';
import { requireApprovedAccount, requireRole } from '../../lib/session';

type Result = { error?: string; saved?: boolean };
const name = z.string().trim().min(1).max(120);
const uuid = z.uuid();

export async function createCourse(_: Result, form: FormData): Promise<Result> {
  const admin = await requireRole('admin');
  const moduleName = name.safeParse(form.get('module'));
  const course = name.safeParse(form.get('name'));
  const cohort = admin.role === 'super_admin' ? form.get('cohort') : admin.cohort_id;
  if (!moduleName.success || !course.success || typeof cohort !== 'string' || !cohort || cohort.length > 80) {
    return { error:'Enter a module and course and select a cohort.' };
  }
  const rows = await query(
    `INSERT INTO class_courses (cohort_id,module,name)
     SELECT id,$2,$3 FROM cohorts WHERE id=$1 AND id<>'system'
     ON CONFLICT DO NOTHING RETURNING id`, [cohort,moduleName.data,course.data]
  );
  if (!rows.length) return { error:'The course already exists or the cohort is unavailable.' };
  revalidatePath('/admin/courses');
  revalidatePath('/courses');
  return { saved:true };
}

const material = z.object({
  course: uuid,
  kind: z.enum(['note','objective','guide','reading','question','diagram']),
  title: z.string().trim().min(1).max(160),
  details: z.string().trim().max(6000),
  url: z.union([z.literal(''), z.url({ protocol:/^https?$/ }).max(1000)]),
  folder: z.string().trim().max(100),
});

async function attachment(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || !file.size) return null;
  if (file.size > 3_000_000) return false;
  const bytes = Buffer.from(await file.arrayBuffer());
  let mime: string;
  if (bytes.subarray(0,5).toString() === '%PDF-') mime = 'application/pdf';
  else if (bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) mime = 'image/png';
  else if (bytes.subarray(0,3).equals(Buffer.from([255,216,255]))) mime = 'image/jpeg';
  else return false;
  return { bytes, mime, name: file.name.replace(/[\r\n]/g,'').slice(0,160) || 'attachment' };
}

export async function saveMaterial(_: Result, form: FormData): Promise<Result> {
  const personal = form.get('scope') !== 'cohort';
  const account = personal ? await requireApprovedAccount() : await requireRole('admin');
  const data = material.safeParse(Object.fromEntries(
    ['course','kind','title','details','url','folder'].map(key => [key,form.get(key) ?? ''])
  ));
  if (!data.success) return { error:'Check the title, category, and optional web link.' };
  const input = data.data;
  const file = await attachment(form.get('file'));
  if (file === false) return { error:'Choose a PDF, PNG, or JPEG under 3 MB.' };
  const rows = await query(
    `WITH created AS (
       INSERT INTO course_materials (course_id,author_id,personal,kind,title,details,external_url,folder)
       SELECT id,$2,$3,$4,$5,$6,$7,$8 FROM class_courses WHERE id=$1 AND (cohort_id=$9 OR $10::boolean)
       RETURNING id
     ), stored AS (
       INSERT INTO course_files (material_id,file_name,mime,bytes)
       SELECT id,$11,$12,$13 FROM created WHERE $13::bytea IS NOT NULL
       RETURNING material_id
     )
     SELECT id FROM created`,
    [input.course,account.id,personal,input.kind,input.title,input.details,input.url,input.folder,account.cohort_id,
      account.role==='super_admin',file?.name ?? null,file?.mime ?? null,file?.bytes ?? null]
  );
  if (!rows.length) return { error:'This course is unavailable.' };
  revalidatePath(`/courses/${input.course}`);
  return { saved:true };
}

export async function updateReading(form: FormData) {
  const account = await requireApprovedAccount();
  const id = uuid.safeParse(form.get('id'));
  const course = uuid.safeParse(form.get('course'));
  const progress = z.coerce.number().int().min(0).max(100).safeParse(form.get('progress'));
  if (!id.success || !course.success || !progress.success) return;
  await query(
    `UPDATE course_materials SET progress=$4 WHERE id=$1 AND course_id=$2 AND author_id=$3
     AND personal AND kind='reading' AND archived_at IS NULL`, [id.data,course.data,account.id,progress.data]
  );
  revalidatePath(`/courses/${course.data}`);
}

export async function archiveMaterial(form: FormData) {
  const account = await requireApprovedAccount();
  const id = uuid.safeParse(form.get('id'));
  const course = uuid.safeParse(form.get('course'));
  if (!id.success || !course.success) return;
  await query(
    `UPDATE course_materials m SET archived_at=now() FROM class_courses c
     WHERE m.course_id=c.id AND m.id=$1 AND m.course_id=$2 AND m.archived_at IS NULL
       AND ((m.personal AND m.author_id=$3) OR (NOT m.personal AND
         ($5='super_admin' OR ($5='admin' AND c.cohort_id=$4))))`,
    [id.data,course.data,account.id,account.cohort_id,account.role]
  );
  revalidatePath(`/courses/${course.data}`);
}
