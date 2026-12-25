import Link from 'next/link';
import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/session';
import { CourseForm } from '../../courses/forms';

export default async function CourseAdministration() {
  const admin = await requireRole('admin');
  const scope = [admin.cohort_id, admin.role === 'super_admin'];
  const [cohorts, courses] = await Promise.all([
    query<{ id: string; name: string }>("SELECT id,name FROM cohorts WHERE id<>'system' AND (id=$1 OR $2::boolean) ORDER BY name", scope),
    query<{ id: string; name: string; module: string; cohort: string }>(
      `SELECT c.id,c.name,c.module,h.name AS cohort FROM class_courses c JOIN cohorts h ON h.id=c.cohort_id
       WHERE c.cohort_id=$1 OR $2::boolean ORDER BY h.name,c.module,c.name`, scope
    ),
  ]);
  const moduleCount = new Set(courses.map(c => c.module)).size;

  return (
    <div className="adm-page">
      <header className="adm-page-header">
        <div>
          <p className="adm-eyebrow">{admin.role === 'super_admin' ? 'Platform administration' : `${admin.cohort_name} administration`}</p>
          <h1>Class courses</h1>
          <p className="adm-subtitle">Organise modules and open any course to upload or publish study materials.</p>
        </div>
      </header>
      <div className="adm-kpi-strip adm-kpi-strip-3" aria-label="Courses summary">
        <div className="adm-kpi is-accent"><b>{courses.length}</b><span>Courses</span></div>
        <div className="adm-kpi"><b>{moduleCount}</b><span>Modules</span></div>
        <div className="adm-kpi"><b>{cohorts.length}</b><span>Cohorts</span></div>
      </div>
      <div className="adm-two-col">
        <section className="adm-card">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <h2>Courses by cohort</h2>
              <span className="adm-count-chip">{courses.length}</span>
            </div>
          </div>
          {courses.length ? <ul className="adm-row-list">{courses.map(course => <li key={course.id} className="adm-user-row">
            <div className="adm-row-copy">
              <Link className="adm-row-link" href={`/courses/${course.id}`}>{course.name}</Link>
              <small>{course.module} · {course.cohort}</small>
            </div>
            <Link className="adm-mini-btn is-soft" href={`/courses/${course.id}`}>Manage</Link>
          </li>)}</ul> : <div className="adm-empty"><p>Create a course to organize and publish materials.</p></div>}
        </section>
        <section className="adm-card">
          <div className="adm-card-head"><h2>New course</h2></div>
          <p className="adm-card-desc">Add a course under a cohort and module.</p>
          <CourseForm cohorts={cohorts} />
        </section>
      </div>
    </div>
  );
}
