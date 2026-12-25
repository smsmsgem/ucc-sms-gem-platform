import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { query } from '../../lib/db';
import { displayIndex } from '../../lib/enrollment';
import { requireRole, type Role } from '../../lib/session';
import { approvePendingUser } from './actions';

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}

function roleLabel(role: Role) {
  if (role === 'super_admin') return 'Super Admin';
  if (role === 'admin') return 'Admin';
  return 'Student';
}

export default async function AdminDashboard() {
  const admin = await requireRole('admin');
  const superAdmin = admin.role === 'super_admin';
  const scope = [admin.cohort_id, superAdmin];

  const [accounts, notices, coursesCount, groupsCount] = await Promise.all([
    query<{
      id: string;
      index_number: string;
      display_name: string;
      role: Role;
      approval_status: 'approved' | 'pending';
      suspended: boolean;
      password_hash: string | null;
      cohort_name: string;
    }>(
      `SELECT a.id, a.index_number, a.display_name, a.role, a.approval_status, a.suspended,
              a.password_hash, c.name AS cohort_name
       FROM accounts a
       JOIN cohorts c ON c.id = a.cohort_id
       WHERE a.cohort_id = $1 OR $2::boolean
       ORDER BY (a.approval_status = 'pending') DESC, (a.role <> 'student') DESC, a.display_name ASC`,
      scope
    ),
    query<{ id: string; title: string; cohort_name: string; created_at: string }>(
      `SELECT e.id, e.title, c.name AS cohort_name, to_char(e.created_at, 'Mon DD') AS created_at
       FROM class_schedule e
       JOIN cohorts c ON c.id = e.cohort_id
       WHERE (e.cohort_id = $1 OR $2::boolean)
         AND e.kind = 'announcement'
         AND e.archived_at IS NULL
       ORDER BY e.created_at DESC
       LIMIT 5`,
      scope
    ),
    query<{ count: string }>(
      `SELECT count(*)::text AS count FROM class_courses WHERE cohort_id = $1 OR $2::boolean`,
      scope
    ),
    query<{ count: string }>(
      `SELECT count(*)::text AS count FROM pbl_groups WHERE cohort_id = $1 OR $2::boolean`,
      scope
    ),
  ]);

  const totalUsers = accounts.length;
  const activeUsers = accounts.filter(a => !a.suspended && a.approval_status === 'approved' && Boolean(a.password_hash)).length;
  const pendingUsers = accounts.filter(a => !a.suspended && a.approval_status === 'pending');
  const superAdmins = accounts.filter(a => a.role === 'super_admin').length;
  const cohortAdmins = accounts.filter(a => a.role === 'admin').length;
  const students = accounts.filter(a => a.role === 'student').length;
  const firstName = admin.display_name.trim().split(/\s+/)[0] || admin.display_name;

  const pct = (n: number) => (totalUsers > 0 ? Math.round((n / totalUsers) * 100) : 0);

  return (
    <div className="adm-page">
      <section className="adm-hero">
        <div className="adm-hero-copy">
          <p className="adm-hero-eyebrow">
            {superAdmin ? 'Platform administration' : `${admin.cohort_name} administration`}
          </p>
          <h1>Welcome back, {firstName}</h1>
          <p className="adm-hero-sub">
            {pendingUsers.length
              ? `${pendingUsers.length} ${pendingUsers.length === 1 ? 'account needs' : 'accounts need'} approval · ${totalUsers} total users in scope`
              : `${totalUsers} total users · ${activeUsers} active accounts across your workspace`}
          </p>
        </div>
        <div className="adm-hero-actions">
          <Link href="/admin/users" className="adm-hero-btn is-solid">
            <Users size={16} aria-hidden />
            <span>Manage users</span>
          </Link>
          <Link href="/admin/notifications" className="adm-hero-btn is-glass">
            <Bell size={16} aria-hidden />
            <span>Send notice</span>
          </Link>
        </div>
      </section>

      <section className="adm-card" aria-labelledby="exam-admin-heading">
        <div className="adm-card-head"><h2 id="exam-admin-heading">Exam Prep</h2></div>
        <div className="adm-action-group is-left">
          <Link href="/admin/question-bank" className="adm-mini-btn is-primary">Open Question Bank</Link>
          <Link href="/admin/assessments" className="adm-mini-btn is-soft">Manage Live Assessments</Link>
        </div>
      </section>

      <div className="adm-kpi-strip" aria-label="Console overview">
        <Link href="/admin/users" className="adm-kpi is-accent">
          <b>{totalUsers}</b>
          <span>Total users</span>
        </Link>
        <Link href="/admin/users" className="adm-kpi">
          <b>{activeUsers}</b>
          <span>Active accounts</span>
        </Link>
        <Link href="/admin/users" className="adm-kpi">
          <b>{pendingUsers.length}</b>
          <span>Pending approvals</span>
        </Link>
        <Link href="/admin/roles" className="adm-kpi">
          <b>{superAdmins + cohortAdmins}</b>
          <span>Admins &amp; Super Admins</span>
        </Link>
      </div>

      <div className="adm-cmd-grid">
        <section className="adm-card" aria-labelledby="dash-users-heading">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <h2 id="dash-users-heading">
                {pendingUsers.length ? 'Pending approvals' : 'Users directory'}
              </h2>
              <span className="adm-count-chip">
                {pendingUsers.length ? pendingUsers.length : totalUsers}
              </span>
            </div>
            <Link href="/admin/users" className="adm-link-btn">View all</Link>
          </div>

          {(pendingUsers.length ? pendingUsers : accounts).slice(0, 5).length ? (
            <div className="adm-list">
              {(pendingUsers.length ? pendingUsers : accounts).slice(0, 5).map(user => {
                const isPending = user.approval_status === 'pending' && !user.suspended;
                return (
                  <div key={user.id} className="adm-user-row">
                    <span className="adm-avatar" aria-hidden>{initials(user.display_name)}</span>
                    <div className="adm-row-copy">
                      <b>{user.display_name}</b>
                      <small>{displayIndex(user.index_number)} · {user.cohort_name}</small>
                    </div>
                    <div className="adm-row-right">
                      <span className={`adm-role-pill is-${user.role}`}>{roleLabel(user.role)}</span>
                      {isPending && (
                        <form action={approvePendingUser}>
                          <input type="hidden" name="id" value={user.id} />
                          <button type="submit" className="adm-mini-btn is-primary">Approve</button>
                        </form>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="adm-empty">
              <p>No users registered yet.</p>
            </div>
          )}
        </section>

        <div className="adm-side-stack">
          <section className="adm-card" aria-labelledby="dash-roles-heading">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <h2 id="dash-roles-heading">Roles &amp; permissions</h2>
              </div>
              <Link href="/admin/roles" className="adm-link-btn">Manage</Link>
            </div>
            <div className="adm-role-bars">
              <div className="adm-role-bar-item">
                <div className="adm-role-bar-top">
                  <span>Super Admin</span>
                  <b>{superAdmins}</b>
                </div>
                <div className="adm-bar-track" aria-hidden>
                  <span className="adm-bar-fill" style={{ width: `${Math.max(superAdmins ? 8 : 0, pct(superAdmins))}%` }} />
                </div>
              </div>
              <div className="adm-role-bar-item">
                <div className="adm-role-bar-top">
                  <span>Admin</span>
                  <b>{cohortAdmins}</b>
                </div>
                <div className="adm-bar-track" aria-hidden>
                  <span className="adm-bar-fill" style={{ width: `${Math.max(cohortAdmins ? 8 : 0, pct(cohortAdmins))}%` }} />
                </div>
              </div>
              <div className="adm-role-bar-item">
                <div className="adm-role-bar-top">
                  <span>Student</span>
                  <b>{students}</b>
                </div>
                <div className="adm-bar-track" aria-hidden>
                  <span className="adm-bar-fill" style={{ width: `${Math.max(students ? 8 : 0, pct(students))}%` }} />
                </div>
              </div>
            </div>
          </section>

          <section className="adm-card" aria-labelledby="dash-notices-heading">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <h2 id="dash-notices-heading">Active notifications</h2>
                <span className="adm-count-chip">{notices.length}</span>
              </div>
              <Link href="/admin/notifications" className="adm-link-btn">Open</Link>
            </div>
            {notices.length ? (
              <div className="adm-list">
                {notices.slice(0, 3).map(item => (
                  <Link key={item.id} href="/admin/notifications" className="adm-notice-mini">
                    <b>{item.title}</b>
                    <small>{item.cohort_name} · {item.created_at}</small>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="adm-empty">
                <p>No active class notifications.</p>
                <Link href="/admin/notifications" className="adm-empty-link">Publish first notice</Link>
              </div>
            )}
          </section>
        </div>
      </div>

      <section className="adm-section-block" aria-labelledby="dash-shortcuts-heading">
        <h2 id="dash-shortcuts-heading" className="adm-section-label">Console workspace</h2>
        <div className="adm-tile-grid">
          <Link href="/admin/users" className="adm-tile">
            <span className="adm-tile-ico"><Users size={19} aria-hidden /></span>
            <span className="adm-tile-copy">
              <b>Users</b>
              <small>{totalUsers} accounts · {pendingUsers.length} pending</small>
            </span>
            <ArrowRight size={16} className="adm-tile-arrow" aria-hidden />
          </Link>
          <Link href="/admin/roles" className="adm-tile">
            <span className="adm-tile-ico"><ShieldCheck size={19} aria-hidden /></span>
            <span className="adm-tile-copy">
              <b>Roles &amp; Permissions</b>
              <small>{superAdmins} super · {cohortAdmins} admin</small>
            </span>
            <ArrowRight size={16} className="adm-tile-arrow" aria-hidden />
          </Link>
          <Link href="/admin/notifications" className="adm-tile">
            <span className="adm-tile-ico"><Bell size={19} aria-hidden /></span>
            <span className="adm-tile-copy">
              <b>Notifications</b>
              <small>{notices.length} active announcements</small>
            </span>
            <ArrowRight size={16} className="adm-tile-arrow" aria-hidden />
          </Link>
          <Link href="/admin/courses" className="adm-tile">
            <span className="adm-tile-ico"><BookOpen size={19} aria-hidden /></span>
            <span className="adm-tile-copy">
              <b>Courses &amp; PBL</b>
              <small>{coursesCount[0]?.count ?? 0} courses · {groupsCount[0]?.count ?? 0} groups</small>
            </span>
            <ArrowRight size={16} className="adm-tile-arrow" aria-hidden />
          </Link>
          <Link href="/admin/roster" className="adm-tile">
            <span className="adm-tile-ico"><UserCheck size={19} aria-hidden /></span>
            <span className="adm-tile-copy">
              <b>Student roster</b>
              <small>Verify &amp; issue codes</small>
            </span>
            <ArrowRight size={16} className="adm-tile-arrow" aria-hidden />
          </Link>
          <Link href="/admin/schedule" className="adm-tile">
            <span className="adm-tile-ico"><CalendarClock size={19} aria-hidden /></span>
            <span className="adm-tile-copy">
              <b>Class publishing</b>
              <small>Timetable &amp; deadlines</small>
            </span>
            <ArrowRight size={16} className="adm-tile-arrow" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
