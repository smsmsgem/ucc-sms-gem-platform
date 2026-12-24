import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/session';
import { classKinds } from '../../../lib/schedule';
import { archiveScheduleItem } from '../../schedule/actions';
import { ScheduleForm } from '../../schedule/forms';
import { Shell } from '../../shell';
import { AdminNav } from '../admin-nav';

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
  const noticeCount = items.filter(i => i.kind === 'announcement').length;
  const deadlineCount = items.filter(i => i.kind === 'assignment').length;

  return <Shell role={admin.role} consolePage>
    <header className="admin-header">
      <div>
        <p className="eyebrow">{admin.role === 'super_admin' ? 'Platform administration' : `${admin.cohort_name} administration`}</p>
        <h1>Class publishing</h1>
        <p className="admin-subtitle">Publish notices, timetable classes and deadlines to the selected cohort.</p>
      </div>
    </header>
    <AdminNav active="/admin/schedule" />
    <div className="admin-stats" aria-label="Publishing summary">
      <div className="admin-stat is-accent"><b>{items.length}</b><span>Published</span></div>
      <div className="admin-stat"><b>{noticeCount}</b><span>Notices</span></div>
      <div className="admin-stat"><b>{deadlineCount}</b><span>Deadlines</span></div>
      <div className="admin-stat"><b>{cohorts.length}</b><span>Cohorts</span></div>
    </div>
    <div className="workspace-grid">
      <section className="panel admin-card">
        <div className="admin-card-head">
          <h2>Published items</h2>
          <span className="admin-count">{items.length}</span>
        </div>
        {items.length ? <ul className="admin-row-list">{items.map(item => {
          const kindLabel = classKinds.find(([key]) => key === item.kind)?.[1] ?? item.kind;
          const meta = [item.cohort, kindLabel, item.event_date ?? '', item.repeat_until ? `Weekly until ${item.repeat_until}` : ''].filter(Boolean).join(' · ');
          return <li key={item.id} className="admin-row">
            <div className="admin-row-main">
              <strong className="admin-row-title">{item.title}</strong>
              <span className="admin-row-meta">{meta}</span>
            </div>
            <form action={archiveScheduleItem}>
              <input type="hidden" name="id" value={item.id} />
              <button className="secondary admin-inline-btn" aria-label={`Unpublish ${item.title}`}>Unpublish</button>
            </form>
          </li>;
        })}</ul> : <div className="admin-empty"><p>Nothing published yet.</p></div>}
      </section>
      <section className="panel admin-card">
        <div className="admin-card-head"><h2>New class item</h2></div>
        <p className="admin-card-desc">Items appear immediately in the selected cohort’s shared schedule.</p>
        <ScheduleForm cohorts={cohorts} />
      </section>
    </div>
  </Shell>;
}
