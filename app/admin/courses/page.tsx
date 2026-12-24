import Link from 'next/link';
import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/session';
import { CourseForm } from '../../courses/forms';
import { Shell } from '../../shell';
import { AdminNav } from '../admin-nav';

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

  return <Shell role={admin.role} consolePage>
    <header className="admin-header">
      <div>
        <p className="eyebrow">{admin.role === 'super_admin' ? 'Platform administration' : `${admin.cohort_name} administration`}</p>
        <h1>Class courses</h1>
        <p className="admin-subtitle">Organise modules and open any course to upload or publish study materials.</p>
      </div>
    </header>
    <AdminNav active="/admin/courses" />
    <div className="admin-stats" aria-label="Courses summary">
      <div className="admin-stat is-accent"><b>{courses.length}</b><span>Courses</span></div>
      <div className="admin-stat"><b>{moduleCount}</b><span>Modules</span></div>
      <div className="admin-stat"><b>{cohorts.length}</b><span>Cohorts</span></div>
    </div>
    <div className="workspace-grid">
      <section className="panel admin-card">
        <div className="admin-card-head">
          <h2>Courses by cohort</h2>
          <span className="admin-count">{courses.length}</span>
        </div>
        {courses.length ? <ul className="admin-row-list">{courses.map(course => <li key={course.id} className="admin-row">
          <div className="admin-row-main">
            <Link className="admin-row-title" href={`/courses/${course.id}`}>{course.name}</Link>
            <span className="admin-row-meta">{course.module} · {course.cohort}</span>
          </div>
          <Link className="admin-row-action" href={`/courses/${course.id}`}>Manage</Link>
        </li>)}</ul> : <div className="admin-empty"><p>Create a course to organize and publish materials.</p></div>}
      </section>
      <section className="panel admin-card">
        <div className="admin-card-head"><h2>New course</h2></div>
        <p className="admin-card-desc">Add a course under a cohort and module.</p>
        <CourseForm cohorts={cohorts} />
      </section>
    </div>
  </Shell>;
}
