import Link from 'next/link';
import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/session';
import { classKinds } from '../../../lib/schedule';
import { archiveScheduleItem } from '../../schedule/actions';
import { ScheduleForm } from '../../schedule/forms';
import { Shell } from '../../shell';

export default async function ClassPublishing() {
  const admin = await requireRole('admin');
  const scope = [admin.cohort_id, admin.role === 'super_admin'];
  const [cohorts, items] = await Promise.all([
    query<{ id: string; name: string }>("SELECT id,name FROM cohorts WHERE id<>'system' AND (id=$1 OR $2::boolean) ORDER BY name", scope),
    query<{ id: string; cohort: string; kind: string; title: string; event_date: string | null; repeat_until: string | null }>(
      `SELECT e.id,c.name AS cohort,e.kind,e.title,e.event_date::text,e.repeat_until::text FROM class_schedule e
       JOIN cohorts c ON c.id=e.cohort_id
       WHERE (e.cohort_id=$1 OR $2::boolean) AND e.archived_at IS NULL ORDER BY e.created_at DESC`, scope
    ),
  ]);
  return <Shell role={admin.role} consolePage>
    <header className="tool-heading"><Link href="/admin/roster">Admin Console</Link><h1>Class publishing</h1>
      <p className="muted">Publish notices, classes and deadlines to the selected cohort.</p></header>
    <div className="workspace-grid">
      <section className="panel"><h2>Published items</h2>
        {!items.length && <p className="muted">Nothing published yet.</p>}
        <ul className="schedule-list">{items.map(item => <li key={item.id}>
          <strong>{item.title}</strong>
          <p className="muted">{item.cohort} · {classKinds.find(([key]) => key === item.kind)?.[1]}
            {item.event_date && ` · ${item.event_date}`}{item.repeat_until && ` · Weekly until ${item.repeat_until}`}</p>
          <form action={archiveScheduleItem}>
            <input type="hidden" name="id" value={item.id} />
            <button className="secondary" aria-label={`Unpublish ${item.title}`}>Unpublish</button>
          </form>
        </li>)}</ul>
      </section>
      <section className="panel"><h2>New class item</h2><ScheduleForm cohorts={cohorts} /></section>
    </div>
  </Shell>;
}
