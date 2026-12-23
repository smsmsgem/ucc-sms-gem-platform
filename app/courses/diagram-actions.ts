'use server';

import { z } from 'zod';
import { query } from '../../lib/db';
import { diagramMarks } from '../../lib/diagram-marks';
import { requireApprovedAccount } from '../../lib/session';

export async function saveDiagram(materialId: string, draft: unknown) {
  const account = await requireApprovedAccount();
  const id = z.uuid().safeParse(materialId);
  const marks = diagramMarks.safeParse(draft);
  if (!id.success || !marks.success) return { error:'These annotations could not be saved.' };
  const rows = await query(
    `INSERT INTO diagram_annotations (material_id,account_id,marks)
     SELECT m.id,$2,$5 FROM course_materials m JOIN class_courses c ON c.id=m.course_id
     JOIN course_files f ON f.material_id=m.id
     WHERE m.id=$1 AND m.kind='diagram' AND m.archived_at IS NULL AND f.mime IN ('image/jpeg','image/png')
       AND ((m.personal AND m.author_id=$2) OR (NOT m.personal AND (c.cohort_id=$3 OR $4::boolean)))
     ON CONFLICT (material_id,account_id) DO UPDATE SET marks=EXCLUDED.marks RETURNING material_id`,
    [id.data,account.id,account.cohort_id,account.role==='super_admin',JSON.stringify(marks.data)]
  );
  return rows.length ? { saved:true } : { error:'This diagram is unavailable.' };
}
