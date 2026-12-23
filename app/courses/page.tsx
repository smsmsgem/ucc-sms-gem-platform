import Link from 'next/link';
import { query } from '../../lib/db';
import { canAccessAdmin, requireApprovedAccount } from '../../lib/session';
import { Shell } from '../shell';

export default async function Courses() {
  const account = await requireApprovedAccount();
  const courses = await query<{ id:string; name:string; module:string }>(
    'SELECT id,name,module FROM class_courses WHERE cohort_id=$1 ORDER BY module,name',[account.cohort_id]
  );
  return <Shell role={account.role} workspacePage>
    <header className="workspace-banner"><h1>Courses and learning</h1><p>Find class materials and keep a private library for each course.</p></header>
    <div className="workspace-grid">
      <section className="panel"><h2>Your class courses</h2>
        {!courses.length && <p className="muted">Your cohort’s courses will appear here.</p>}
        <ul className="schedule-list">{courses.map(course => <li key={course.id}>
          <Link className="workspace-inline-link" href={`/courses/${course.id}`}>{course.name}</Link><span className="muted">{course.module}</span>
        </li>)}</ul>
        {canAccessAdmin(account.role) && <Link className="workspace-inline-link" href="/admin/courses">Manage class courses</Link>}
      </section>
      <section className="panel"><h2>Personal study tools</h2><Link className="workspace-inline-link" href="/workspace#learning">Open the learning planner</Link></section>
    </div>
  </Shell>;
}
