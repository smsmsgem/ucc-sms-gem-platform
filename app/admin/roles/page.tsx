import { query } from '../../../lib/db';
import { displayIndex } from '../../../lib/enrollment';
import { requireRole, type Role } from '../../../lib/session';
import { RolesClient, type RoleManagedUser } from './roles-client';

export default async function AdminRolesPage() {
  const admin = await requireRole('admin');
  const superAdmin = admin.role === 'super_admin';

  const rows = await query<{
    id: string;
    index_number: string;
    display_name: string;
    cohort_id: string;
    cohort_name: string;
    role: Role;
    suspended: boolean;
  }>(
    `SELECT a.id, a.index_number, a.display_name, a.cohort_id, c.name AS cohort_name, a.role, a.suspended
     FROM accounts a
     JOIN cohorts c ON c.id = a.cohort_id
     WHERE a.cohort_id = $1 OR $2::boolean
     ORDER BY
       CASE a.role WHEN 'super_admin' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END,
       a.display_name ASC`,
    [admin.cohort_id, superAdmin]
  );

  const users: RoleManagedUser[] = rows.map(r => ({
    id: r.id,
    indexDisplay: displayIndex(r.index_number),
    displayName: r.display_name,
    cohortName: r.cohort_name,
    role: r.role,
    suspended: r.suspended,
    isSelf: r.id === admin.id,
    canEdit: superAdmin || (r.cohort_id === admin.cohort_id && r.role !== 'super_admin'),
  }));

  return (
    <div className="adm-page">
      <header className="adm-page-header">
        <div>
          <p className="adm-eyebrow">{superAdmin ? 'Platform governance' : `${admin.cohort_name} governance`}</p>
          <h1>Roles &amp; Permissions</h1>
          <p className="adm-subtitle">
            Review access levels and assign Super Admin, Admin, or Student roles. Role changes take effect on next sign-in.
          </p>
        </div>
      </header>

      <RolesClient users={users} actorIsSuperAdmin={superAdmin} showCohort={superAdmin} />
    </div>
  );
}
