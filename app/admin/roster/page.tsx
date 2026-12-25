import { query } from '../../../lib/db';
import { displayIndex } from '../../../lib/enrollment';
import { requireRole } from '../../../lib/session';
import { reviewRegistration } from '../../actions';
import { RosterForm } from '../../forms';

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

  return (
    <div className="adm-page">
      <header className="adm-page-header">
        <div>
          <p className="adm-eyebrow">{superAdmin ? 'Platform administration' : `${admin.cohort_name} administration`}</p>
          <h1>Student roster</h1>
          <p className="adm-subtitle">Review registrations, verify index numbers and manage cohort access.</p>
        </div>
      </header>
      <div className="adm-kpi-strip" aria-label="Roster summary">
        <div className="adm-kpi"><b>{rows.length}</b><span>Total students</span></div>
        <div className="adm-kpi is-accent"><b>{pendingCount}</b><span>Pending</span></div>
        <div className="adm-kpi"><b>{activeCount}</b><span>Active</span></div>
        <div className="adm-kpi"><b>{attentionCount}</b><span>Needs attention</span></div>
      </div>
      <div className={superAdmin ? 'adm-single-col' : 'adm-two-col'}>
        <section className="adm-card" aria-labelledby="roster">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <h2 id="roster">Student registrations</h2>
              <span className="adm-count-chip">{rows.length}</span>
            </div>
          </div>
          {rows.length ? <div className="adm-table-wrap"><table className="adm-table">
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
              {superAdmin && <td className="adm-muted-cell">{row.cohort_name}</td>}
              <td>
                <div className="adm-action-group is-left">
                  <span className={`adm-status-pill ${row.status === 'Active' ? 'is-ok' : row.status === 'Pending review' || row.status === 'Pending activation' ? 'is-pending' : 'is-warn'}`}>
                    {row.status}
                  </span>
                  {row.status === 'Pending review' && <form action={reviewRegistration}>
                    <input type="hidden" name="id" value={row.id} />
                    <button className="adm-mini-btn is-primary" aria-label={`Approve ${row.display_name}`}>Approve</button>
                  </form>}
                </div>
              </td>
            </tr>)}</tbody>
          </table></div> : <div className="adm-empty"><p>No student registrations yet.</p></div>}
        </section>
        {!superAdmin && <section className="adm-card" aria-labelledby="approve">
          <div className="adm-card-head">
            <h2 id="approve">Approve a student</h2>
          </div>
          <p className="adm-card-desc">Issue a one-time activation code valid for 48 hours.</p>
          <RosterForm />
        </section>}
      </div>
    </div>
  );
}
