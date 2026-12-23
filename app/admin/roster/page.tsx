import Link from 'next/link';
import { query } from '../../../lib/db';
import { displayIndex } from '../../../lib/enrollment';
import { requireRole } from '../../../lib/session';
import { reviewRegistration } from '../../actions';
import { RosterForm } from '../../forms';
import { Shell } from '../../shell';

export default async function Roster() {
  const admin = await requireRole('admin');
  const superAdmin = admin.role === 'super_admin';
  const rows = await query<{ id: string; index_number: string; display_name: string; cohort_name: string; status: string }>(
    `SELECT a.id, a.index_number, a.display_name, c.name AS cohort_name,
            CASE WHEN a.suspended THEN 'Suspended' WHEN a.approval_status = 'pending' THEN 'Pending review'
                 WHEN a.password_hash IS NOT NULL THEN 'Active'
                 WHEN a.activation_expires_at > now() THEN 'Pending activation' ELSE 'Activation expired' END AS status
     FROM accounts a JOIN cohorts c ON c.id = a.cohort_id
     WHERE (a.cohort_id = $1 OR $2::boolean) AND a.role = 'student'
     ORDER BY (a.approval_status = 'pending') DESC, a.index_number`, [admin.cohort_id, superAdmin]
  );
  return <Shell role={admin.role} consolePage>
    <header><p className="eyebrow">{superAdmin ? 'Platform administration' : `${admin.cohort_name} administration`}</p><h1>Student roster</h1><Link className="workspace-inline-link" href="/admin/schedule">Class publishing</Link><Link className="workspace-inline-link ml-4" href="/admin/groups">PBL groups</Link><Link className="workspace-inline-link ml-4" href="/admin/courses">Class courses</Link></header>
    <div className={superAdmin ? 'mt-6' : 'workspace-grid'}>
      <section className="panel" aria-labelledby="roster">
        <h2 id="roster">Student registrations</h2>
        {rows.length ? <div className="table-wrap"><table>
          <thead><tr><th scope="col">Index</th><th scope="col">Student</th>{superAdmin && <th scope="col">Cohort</th>}<th scope="col">Status</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}>
            <th scope="row">{displayIndex(row.index_number)}</th><td>{row.display_name}</td>
            {superAdmin && <td>{row.cohort_name}</td>}
            <td>{row.status}{row.status === 'Pending review' && <form action={reviewRegistration}>
              <input type="hidden" name="id" value={row.id} />
              <button className="secondary" aria-label={`Approve ${row.display_name}`}>Approve</button>
            </form>}</td>
          </tr>)}</tbody>
        </table></div> : <p className="muted">No student registrations yet.</p>}
      </section>
      {!superAdmin && <section className="panel" aria-labelledby="approve"><h2 id="approve">Approve a student</h2><RosterForm /></section>}
    </div>
  </Shell>;
}
