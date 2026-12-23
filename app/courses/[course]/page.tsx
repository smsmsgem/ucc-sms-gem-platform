import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { query } from '../../../lib/db';
import { materialKinds } from '../../../lib/course-kinds';
import { canAccessAdmin, requireApprovedAccount } from '../../../lib/session';
import { Shell } from '../../shell';
import { archiveMaterial, updateReading } from '../actions';
import { MaterialForm } from '../forms';

type Material = { id:string; title:string; kind:string; details:string; external_url:string;
  folder:string; personal:boolean; progress:number; file_name:string | null; mime:string | null };

export default async function Course({ params }: { params: Promise<{ course:string }> }) {
  const account = await requireApprovedAccount();
  const id = z.uuid().safeParse((await params).course);
  if (!id.success) notFound();
  const [course] = await query<{ id:string; module:string; name:string; cohort:string }>(
    `SELECT c.id,c.module,c.name,h.name AS cohort FROM class_courses c JOIN cohorts h ON h.id=c.cohort_id
     WHERE c.id=$1 AND (c.cohort_id=$2 OR $3::boolean)`,[id.data,account.cohort_id,account.role==='super_admin']
  );
  if (!course) notFound();
  const entries = await query<Material>(
    `SELECT m.id,m.title,m.kind,m.details,m.external_url,m.folder,m.personal,m.progress,f.file_name,f.mime
     FROM course_materials m LEFT JOIN course_files f ON f.material_id=m.id
     WHERE m.course_id=$1 AND m.archived_at IS NULL AND (NOT m.personal OR m.author_id=$2)
     ORDER BY m.personal,m.folder,m.created_at DESC`,[course.id,account.id]
  );
  const publish = canAccessAdmin(account.role);
  return <Shell role={account.role} workspacePage>
    <header className="tool-heading"><Link href="/courses">Courses</Link><h1>{course.name}</h1><p className="muted">{course.module} · {course.cohort}</p></header>
    <div className="workspace-grid">
      <div className="tool-side">{[false,true].map(personal => <section key={String(personal)} className="panel">
        <h2>{personal ? 'My course library' : 'Class materials'}</h2>
        {!entries.some(item => item.personal === personal) && <p className="muted">No materials here yet.</p>}
        <ul className="planner-entries">{entries.filter(item => item.personal === personal).map(item => <li key={item.id}>
          <details><summary><strong>{item.title}</strong> · {materialKinds.find(([key]) => key===item.kind)?.[1]}{item.folder && ` · ${item.folder}`}</summary>
            {item.details && <p className="entry-note">{item.details}</p>}
            {item.external_url && <a className="workspace-inline-link" href={item.external_url} rel="noreferrer">Open web resource</a>}
            {item.kind==='diagram' && item.mime?.startsWith('image/') && <div><Link className="workspace-inline-link" href={`/courses/diagram/${item.id}`}>Annotate diagram</Link></div>}
            {item.file_name && <div><Link className="workspace-inline-link" prefetch={false} download href={`/courses/files/${item.id}`}>Download {item.file_name}</Link></div>}
            {personal && item.kind==='reading' && <form action={updateReading} className="fields">
              <input type="hidden" name="id" value={item.id} /><input type="hidden" name="course" value={course.id} />
              <label>Reading progress (%)<input type="number" name="progress" min={0} max={100} defaultValue={item.progress} required /></label>
              <button className="secondary">Save progress</button>
            </form>}
            {(personal || publish) && <form action={archiveMaterial} className="entry-toggle">
              <input type="hidden" name="id" value={item.id} /><input type="hidden" name="course" value={course.id} />
              <button className="secondary">{personal ? 'Remove from my library' : 'Unpublish'}</button>
            </form>}
          </details>
        </li>)}</ul>
      </section>)}</div>
      <section className="panel"><h2>Add course material</h2><MaterialForm course={course.id} publish={publish} /></section>
    </div>
  </Shell>;
}
