import { Bell, UserCheck } from 'lucide-react';
import { query } from '../../../lib/db';
import { displayIndex } from '../../../lib/enrollment';
import { requireRole } from '../../../lib/session';
import { approvePendingUser, unpublishAdminNotice } from '../actions';
import { NoticeForm } from './notice-form';

export default async function AdminNotificationsPage() {
  const admin = await requireRole('admin');
  const superAdmin = admin.role === 'super_admin';
  const scope = [admin.cohort_id, superAdmin];

  const [cohorts, notices, pendingUsers] = await Promise.all([
    query<{ id: string; name: string }>(
      `SELECT id, name FROM cohorts WHERE id <> 'system' AND (id = $1 OR $2::boolean) ORDER BY name`,
      scope
    ),
    query<{
      id: string;
      title: string;
      details: string | null;
      cohort_name: string;
      created_at: string;
    }>(
      `SELECT e.id, e.title, e.details, c.name AS cohort_name, to_char(e.created_at, 'Mon DD, HH24:MI') AS created_at
       FROM class_schedule e
       JOIN cohorts c ON c.id = e.cohort_id
       WHERE (e.cohort_id = $1 OR $2::boolean)
         AND e.kind = 'announcement'
         AND e.archived_at IS NULL
       ORDER BY e.created_at DESC`,
      scope
    ),
    query<{
      id: string;
      index_number: string;
      display_name: string;
      cohort_name: string;
    }>(
      `SELECT a.id, a.index_number, a.display_name, c.name AS cohort_name
       FROM accounts a
       JOIN cohorts c ON c.id = a.cohort_id
       WHERE (a.cohort_id = $1 OR $2::boolean)
         AND a.approval_status = 'pending'
         AND NOT a.suspended
       ORDER BY a.display_name ASC`,
      scope
    ),
  ]);

  return (
    <div className="adm-page">
      <header className="adm-page-header">
        <div>
          <p className="adm-eyebrow">{superAdmin ? 'Platform communications' : `${admin.cohort_name} communications`}</p>
          <h1>Notifications</h1>
          <p className="adm-subtitle">
            Review pending registration alerts and publish announcements directly to students.
          </p>
        </div>
      </header>

      <div className="adm-kpi-strip adm-kpi-strip-3" aria-label="Notifications summary">
        <div className="adm-kpi is-accent"><b>{notices.length}</b><span>Active notices</span></div>
        <div className="adm-kpi"><b>{pendingUsers.length}</b><span>Pending approvals</span></div>
        <div className="adm-kpi"><b>{cohorts.length}</b><span>{cohorts.length === 1 ? 'Cohort' : 'Cohorts'}</span></div>
      </div>

      <div className="adm-two-col">
        <div className="adm-side-stack">
          {pendingUsers.length > 0 && (
            <section className="adm-card" aria-labelledby="notif-pending-heading">
              <div className="adm-card-head">
                <div className="adm-card-title-row">
                  <h2 id="notif-pending-heading">Pending account requests</h2>
                  <span className="adm-count-chip">{pendingUsers.length}</span>
                </div>
              </div>
              <div className="adm-list">
                {pendingUsers.map(u => (
                  <div key={u.id} className="adm-user-row">
                    <span className="adm-tile-ico" aria-hidden><UserCheck size={17} /></span>
                    <div className="adm-row-copy">
                      <b>{u.display_name}</b>
                      <small>{displayIndex(u.index_number)} · {u.cohort_name}</small>
                    </div>
                    <form action={approvePendingUser}>
                      <input type="hidden" name="id" value={u.id} />
                      <button type="submit" className="adm-mini-btn is-primary">Approve</button>
                    </form>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="adm-card" aria-labelledby="notif-active-heading">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <h2 id="notif-active-heading">Published notifications</h2>
                <span className="adm-count-chip">{notices.length}</span>
              </div>
            </div>

            {notices.length ? (
              <div className="adm-list">
                {notices.map(notice => (
                  <article key={notice.id} className="adm-notice-card">
                    <div className="adm-notice-card-head">
                      <div className="adm-notice-card-copy">
                        <b>{notice.title}</b>
                        <small>{notice.cohort_name} · {notice.created_at}</small>
                      </div>
                      <form action={unpublishAdminNotice}>
                        <input type="hidden" name="id" value={notice.id} />
                        <button
                          type="submit"
                          className="adm-mini-btn is-soft"
                          aria-label={`Unpublish ${notice.title}`}
                        >
                          Unpublish
                        </button>
                      </form>
                    </div>
                    {notice.details && <p className="adm-notice-body">{notice.details}</p>}
                  </article>
                ))}
              </div>
            ) : (
              <div className="adm-empty">
                <Bell size={22} aria-hidden className="adm-empty-ico" />
                <p>No active announcements right now. Publish one on the right to notify students.</p>
              </div>
            )}
          </section>
        </div>

        <section className="adm-card" aria-labelledby="notif-compose-heading">
          <div className="adm-card-head">
            <h2 id="notif-compose-heading">Send notification</h2>
          </div>
          <p className="adm-card-desc">
            Announcements appear immediately on the selected cohort’s shared schedule and notifications.
          </p>
          <NoticeForm cohorts={cohorts} />
        </section>
      </div>
    </div>
  );
}
