import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/session';
import { classKinds } from '../../../lib/schedule';
import { archiveScheduleItem } from '../../schedule/actions';
import { ScheduleForm } from '../../schedule/forms';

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

  return (
    <div className="adm-page">
      <header className="adm-page-header">
        <div>
          <p className="adm-eyebrow">{admin.role === 'super_admin' ? 'Platform administration' : `${admin.cohort_name} administration`}</p>
          <h1>Class publishing</h1>
          <p className="adm-subtitle">Publish notices, timetable classes and deadlines to the selected cohort.</p>
        </div>
      </header>
      <div className="adm-kpi-strip" aria-label="Publishing summary">
        <div className="adm-kpi is-accent"><b>{items.length}</b><span>Published</span></div>
        <div className="adm-kpi"><b>{noticeCount}</b><span>Notices</span></div>
        <div className="adm-kpi"><b>{deadlineCount}</b><span>Deadlines</span></div>
        <div className="adm-kpi"><b>{cohorts.length}</b><span>Cohorts</span></div>
      </div>
      <div className="adm-two-col">
        <section className="adm-card">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <h2>Published items</h2>
              <span className="adm-count-chip">{items.length}</span>
            </div>
          </div>
          {items.length ? <ul className="adm-row-list">{items.map(item => {
            const kindLabel = classKinds.find(([key]) => key === item.kind)?.[1] ?? item.kind;
            const meta = [item.cohort, kindLabel, item.event_date ?? '', item.repeat_until ? `Weekly until ${item.repeat_until}` : ''].filter(Boolean).join(' · ');
            return <li key={item.id} className="adm-user-row">
              <div className="adm-row-copy">
                <b>{item.title}</b>
                <small>{meta}</small>
              </div>
              <form action={archiveScheduleItem}>
                <input type="hidden" name="id" value={item.id} />
                <button className="adm-mini-btn is-soft" aria-label={`Unpublish ${item.title}`}>Unpublish</button>
              </form>
            </li>;
          })}</ul> : <div className="adm-empty"><p>Nothing published yet.</p></div>}
        </section>
        <section className="adm-card">
          <div className="adm-card-head"><h2>New class item</h2></div>
          <p className="adm-card-desc">Items appear immediately in the selected cohort’s shared schedule.</p>
          <ScheduleForm cohorts={cohorts} />
        </section>
      </div>
    </div>
  );
}
