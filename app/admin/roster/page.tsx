import { query } from '../../../lib/db';
import { displayIndex } from '../../../lib/enrollment';
import { requireRole } from '../../../lib/session';
import { reviewRegistration } from '../../actions';
import { RosterForm } from '../../forms';
import { Shell } from '../../shell';
import { AdminNav } from '../admin-nav';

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

  const activeCount = rows.filter(r => r.status === 'Active').length;
  const pendingCount = rows.filter(r => r.status === 'Pending review' || r.status === 'Pending activation').length;
  const attentionCount = rows.filter(r => r.status === 'Suspended' || r.status === 'Activation expired').length;

  return <Shell role={admin.role} consolePage>
    <header className="admin-header">
      <div>
        <p className="eyebrow">{superAdmin ? 'Platform administration' : `${admin.cohort_name} administration`}</p>
        <h1>Student roster</h1>
        <p className="admin-subtitle">Review registrations, verify index numbers and manage cohort access.</p>
      </div>
    </header>
    <AdminNav active="/admin/roster" />
    <div className="admin-stats" aria-label="Roster summary">
      <div className="admin-stat"><b>{rows.length}</b><span>Total students</span></div>
      <div className="admin-stat is-accent"><b>{pendingCount}</b><span>Pending</span></div>
      <div className="admin-stat"><b>{activeCount}</b><span>Active</span></div>
      <div className="admin-stat"><b>{attentionCount}</b><span>Needs attention</span></div>
    </div>
    <div className={superAdmin ? 'admin-single' : 'workspace-grid'}>
      <section className="panel admin-card" aria-labelledby="roster">
        <div className="admin-card-head">
          <h2 id="roster">Student registrations</h2>
          <span className="admin-count">{rows.length}</span>
        </div>
        {rows.length ? <div className="table-wrap admin-table-wrap"><table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Index</th>
              <th scope="col">Student</th>
              {superAdmin && <th scope="col">Cohort</th>}
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>{rows.map(row => <tr key={row.id}>
            <th scope="row" className="tabular">{displayIndex(row.index_number)}</th>
            <td>{row.display_name}</td>
            {superAdmin && <td className="muted">{row.cohort_name}</td>}
            <td className="admin-status-cell">
              <span className={`admin-status ${row.status === 'Active' ? 'is-ok' : row.status === 'Pending review' || row.status === 'Pending activation' ? 'is-pending' : 'is-warn'}`}>
                {row.status}
              </span>
              {row.status === 'Pending review' && <form action={reviewRegistration}>
                <input type="hidden" name="id" value={row.id} />
                <button className="secondary admin-inline-btn" aria-label={`Approve ${row.display_name}`}>Approve</button>
              </form>}
            </td>
          </tr>)}</tbody>
        </table></div> : <div className="admin-empty"><p>No student registrations yet.</p></div>}
      </section>
      {!superAdmin && <section className="panel admin-card" aria-labelledby="approve">
        <div className="admin-card-head">
          <h2 id="approve">Approve a student</h2>
        </div>
        <p className="admin-card-desc">Issue a one-time activation code valid for 48 hours.</p>
        <RosterForm />
      </section>}
    </div>
  </Shell>;
}
