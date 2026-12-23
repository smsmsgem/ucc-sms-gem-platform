import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { query } from '../../../../lib/db';
import { diagramMarks } from '../../../../lib/diagram-marks';
import { requireApprovedAccount } from '../../../../lib/session';
import { Shell } from '../../../shell';
import DiagramEditor from './editor';

export default async function Diagram({ params }: { params: Promise<{ material:string }> }) {
  const account = await requireApprovedAccount();
  const id = z.uuid().safeParse((await params).material);
  if (!id.success) notFound();
  const [item] = await query<{ id:string; course_id:string; title:string; marks:unknown }>(
    `SELECT m.id,m.course_id,m.title,COALESCE(a.marks,'[]'::jsonb) AS marks
     FROM course_materials m JOIN class_courses c ON c.id=m.course_id JOIN course_files f ON f.material_id=m.id
     LEFT JOIN diagram_annotations a ON a.material_id=m.id AND a.account_id=$2
     WHERE m.id=$1 AND m.archived_at IS NULL AND m.kind='diagram' AND f.mime IN ('image/png','image/jpeg')
       AND ((m.personal AND m.author_id=$2) OR (NOT m.personal AND (c.cohort_id=$3 OR $4::boolean)))`,
    [id.data,account.id,account.cohort_id,account.role==='super_admin']
  );
  if (!item) notFound();
  const marks = diagramMarks.safeParse(item.marks);
  return <Shell role={account.role} workspacePage>
    <header className="tool-heading"><Link href={`/courses/${item.course_id}`}>Back to course</Link><h1>{item.title}</h1>
      <p className="muted">Draw, highlight and label a private copy of this diagram.</p></header>
    <DiagramEditor id={item.id} initial={marks.success ? marks.data : []} />
  </Shell>;
}
