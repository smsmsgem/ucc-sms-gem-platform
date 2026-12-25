import { query } from '../../../lib/db';
import { displayIndex } from '../../../lib/enrollment';
import { requireRole, type Role } from '../../../lib/session';
import { RosterForm } from '../../forms';
import { UsersClient, type ManagedUser } from './users-client';

export default async function AdminUsersPage() {
  const admin = await requireRole('admin');
  const superAdmin = admin.role === 'super_admin';

  const rows = await query<{
    id: string;
    index_number: string;
    display_name: string;
    phone_number: string | null;
    cohort_id: string;
    cohort_name: string;
    role: Role;
    suspended: boolean;
    status: ManagedUser['status'];
  }>(
    `SELECT a.id, a.index_number, a.display_name, a.phone_number, a.cohort_id,
            c.name AS cohort_name, a.role, a.suspended,
            CASE
              WHEN a.suspended THEN 'Suspended'
              WHEN a.approval_status = 'pending' THEN 'Pending review'
              WHEN a.password_hash IS NOT NULL THEN 'Active'
              WHEN a.activation_expires_at > now() THEN 'Pending activation'
              ELSE 'Activation expired'
            END AS status
     FROM accounts a
     JOIN cohorts c ON c.id = a.cohort_id
     WHERE a.cohort_id = $1 OR $2::boolean
     ORDER BY (a.approval_status = 'pending') DESC, (a.role <> 'student') DESC, a.display_name ASC`,
    [admin.cohort_id, superAdmin]
  );

  const users: ManagedUser[] = rows.map(row => ({
    id: row.id,
    indexDisplay: displayIndex(row.index_number),
    displayName: row.display_name,
    phoneNumber: row.phone_number,
    cohortName: row.cohort_name,
    role: row.role,
    status: row.status,
    suspended: row.suspended,
    isSelf: row.id === admin.id,
    canManage: superAdmin || (row.cohort_id === admin.cohort_id && row.role !== 'super_admin'),
  }));

  const activeCount = users.filter(u => u.status === 'Active').length;
  const pendingCount = users.filter(u => u.status === 'Pending review' || u.status === 'Pending activation').length;
  const suspendedCount = users.filter(u => u.suspended).length;

  return (
    <div className="adm-page">
      <header className="adm-page-header">
        <div>
          <p className="adm-eyebrow">{superAdmin ? 'Platform administration' : `${admin.cohort_name} administration`}</p>
          <h1>Users</h1>
          <p className="adm-subtitle">View all accounts, approve new registrations, and manage active access.</p>
        </div>
      </header>

      <div className="adm-kpi-strip" aria-label="Users summary">
        <div className="adm-kpi is-accent"><b>{users.length}</b><span>Total users</span></div>
        <div className="adm-kpi"><b>{activeCount}</b><span>Active</span></div>
        <div className="adm-kpi"><b>{pendingCount}</b><span>Pending</span></div>
        <div className="adm-kpi"><b>{suspendedCount}</b><span>Suspended</span></div>
      </div>

      <div className={superAdmin ? 'adm-single-col' : 'adm-two-col'}>
        <UsersClient users={users} showCohort={superAdmin} />

        {!superAdmin && (
          <section className="adm-card" aria-labelledby="invite-student-heading">
            <div className="adm-card-head">
              <h2 id="invite-student-heading">Approve a student</h2>
            </div>
            <p className="adm-card-desc">
              Pre-approve a student in {admin.cohort_name} and issue a one-time 48-hour activation code.
            </p>
            <RosterForm />
          </section>
        )}
      </div>
    </div>
  );
}
