import Link from 'next/link';
import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/session';
import { CourseForm } from '../../courses/forms';
import { Shell } from '../../shell';

export default async function CourseAdministration() {
  const admin = await requireRole('admin');
  const scope = [admin.cohort_id,admin.role==='super_admin'];
  const [cohorts,courses] = await Promise.all([
    query<{ id:string; name:string }>("SELECT id,name FROM cohorts WHERE id<>'system' AND (id=$1 OR $2::boolean) ORDER BY name", scope),
    query<{ id:string; name:string; module:string; cohort:string }>(
      `SELECT c.id,c.name,c.module,h.name AS cohort FROM class_courses c JOIN cohorts h ON h.id=c.cohort_id
       WHERE c.cohort_id=$1 OR $2::boolean ORDER BY h.name,c.module,c.name`,scope
    ),
  ]);
  return <Shell role={admin.role} consolePage>
    <header className="tool-heading"><Link href="/admin/roster">Admin Console</Link><h1>Class courses</h1></header>
    <div className="workspace-grid">
      <section className="panel"><h2>Courses by cohort</h2>
        {!courses.length && <p className="muted">Create a course to organize and publish materials.</p>}
        <ul className="schedule-list">{courses.map(course => <li key={course.id}>
          <Link className="workspace-inline-link" href={`/courses/${course.id}`}>{course.name}</Link>
          <span className="muted">{course.module} · {course.cohort}</span>
        </li>)}</ul>
      </section>
      <section className="panel"><h2>New course</h2><CourseForm cohorts={cohorts} /></section>
    </div>
  </Shell>;
}
