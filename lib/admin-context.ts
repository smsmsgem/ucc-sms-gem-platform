import { query } from './db';
import { displayIndex } from './enrollment';
import { requireRole, type Role } from './session';

export type AdminAlert = {
  id: string;
  kind: 'pending_user' | 'notice';
  title: string;
  meta: string;
  href: string;
};

export type AdminSearchItem = {
  id: string;
  kind: 'user' | 'notice';
  title: string;
  meta: string;
  href: string;
};

export type AdminShellContext = {
  admin: {
    id: string;
    displayName: string;
    cohortId: string;
    cohortName: string;
    role: Role;
  };
  counts: {
    users: number;
    pendingUsers: number;
    admins: number;
    notices: number;
  };
  alerts: AdminAlert[];
  searchItems: AdminSearchItem[];
};

export async function loadAdminShellContext(): Promise<AdminShellContext> {
  const admin = await requireRole('admin');
  const superAdmin = admin.role === 'super_admin';
  const scope = [admin.cohort_id, superAdmin];

  const [accounts, notices] = await Promise.all([
    query<{
      id: string;
      index_number: string;
      display_name: string;
      role: Role;
      approval_status: 'approved' | 'pending';
      suspended: boolean;
      cohort_name: string;
    }>(
      `SELECT a.id, a.index_number, a.display_name, a.role, a.approval_status, a.suspended, c.name AS cohort_name
       FROM accounts a
       JOIN cohorts c ON c.id = a.cohort_id
       WHERE a.cohort_id = $1 OR $2::boolean
       ORDER BY (a.approval_status = 'pending') DESC, a.display_name ASC`,
      scope
    ),
    query<{
      id: string;
      title: string;
      cohort_name: string;
      created_at: string;
    }>(
      `SELECT e.id, e.title, c.name AS cohort_name, to_char(e.created_at, 'Mon DD') AS created_at
       FROM class_schedule e
       JOIN cohorts c ON c.id = e.cohort_id
       WHERE (e.cohort_id = $1 OR $2::boolean)
         AND e.kind = 'announcement'
         AND e.archived_at IS NULL
       ORDER BY e.created_at DESC
       LIMIT 20`,
      scope
    ),
  ]);

  const pendingAccounts = accounts.filter(a => a.approval_status === 'pending' && !a.suspended);
  const adminAccounts = accounts.filter(a => a.role === 'admin' || a.role === 'super_admin');

  const alerts: AdminAlert[] = [
    ...pendingAccounts.slice(0, 8).map(u => ({
      id: `pending-${u.id}`,
      kind: 'pending_user' as const,
      title: `${u.display_name} awaits approval`,
      meta: `${displayIndex(u.index_number)} · ${u.cohort_name}`,
      href: '/admin/users',
    })),
    ...notices.slice(0, 6).map(n => ({
      id: `notice-${n.id}`,
      kind: 'notice' as const,
      title: n.title,
      meta: `${n.cohort_name} · Published ${n.created_at}`,
      href: '/admin/notifications',
    })),
  ];

  const searchItems: AdminSearchItem[] = [
    ...accounts.slice(0, 60).map(u => ({
      id: `u-${u.id}`,
      kind: 'user' as const,
      title: u.display_name,
      meta: `${displayIndex(u.index_number)} · ${u.role === 'super_admin' ? 'Super Admin' : u.role === 'admin' ? 'Admin' : 'Student'} · ${u.cohort_name}`,
      href: '/admin/users',
    })),
    ...notices.slice(0, 15).map(n => ({
      id: `n-${n.id}`,
      kind: 'notice' as const,
      title: n.title,
      meta: `Notification · ${n.cohort_name}`,
      href: '/admin/notifications',
    })),
  ];

  return {
    admin: {
      id: admin.id,
      displayName: admin.display_name,
      cohortId: admin.cohort_id,
      cohortName: admin.cohort_name,
      role: admin.role,
    },
    counts: {
      users: accounts.length,
      pendingUsers: pendingAccounts.length,
      admins: adminAccounts.length,
      notices: notices.length,
    },
    alerts,
    searchItems,
  };
}
