import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/session';
import { RosterForm } from '../../forms';
import { Shell } from '../../shell';

export default async function Roster() {
  const admin = await requireRole('admin');
  const rows = await query<{ index_number: string; display_name: string; status: string }>(
    `SELECT index_number, display_name,
            CASE WHEN suspended THEN 'Suspended' WHEN password_hash IS NOT NULL THEN 'Active'
                 WHEN activation_expires_at > now() THEN 'Pending activation' ELSE 'Activation expired' END AS status
     FROM accounts WHERE cohort_id = $1 AND role = 'student' ORDER BY index_number`, [admin.cohort_id]
  );
  return <Shell admin>
    <header><p className="eyebrow">{admin.cohort_name} administration</p><h1>Student roster</h1></header>
    <div className="workspace-grid">
      <section className="panel" aria-labelledby="roster">
        <h2 id="roster">Approved students</h2>
        {rows.length ? <div className="table-wrap"><table>
          <thead><tr><th scope="col">Index</th><th scope="col">Student</th><th scope="col">Status</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.index_number}><th scope="row">{row.index_number}</th><td>{row.display_name}</td><td>{row.status}</td></tr>)}</tbody>
        </table></div> : <p className="muted">This cohort has no approved students.</p>}
      </section>
      <section className="panel" aria-labelledby="approve"><h2 id="approve">Approve a student</h2><RosterForm /></section>
    </div>
  </Shell>;
}
