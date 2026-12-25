'use client';

import { Search, ShieldCheck, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Role } from '../../../lib/session';
import { approvePendingUser, toggleUserSuspended } from '../actions';

export type ManagedUser = {
  id: string;
  indexDisplay: string;
  displayName: string;
  phoneNumber: string | null;
  cohortName: string;
  role: Role;
  status: 'Active' | 'Pending review' | 'Pending activation' | 'Activation expired' | 'Suspended';
  suspended: boolean;
  isSelf: boolean;
  canManage: boolean;
};

type FilterKey = 'all' | 'active' | 'pending' | 'suspended' | 'admins';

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

export function UsersClient({
  users,
  showCohort,
}: {
  users: ManagedUser[];
  showCohort: boolean;
}) {
  const [queryText, setQueryText] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');

  const counts = useMemo(() => ({
    all: users.length,
    active: users.filter(u => u.status === 'Active').length,
    pending: users.filter(u => u.status === 'Pending review' || u.status === 'Pending activation').length,
    suspended: users.filter(u => u.suspended).length,
    admins: users.filter(u => u.role === 'admin' || u.role === 'super_admin').length,
  }), [users]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return users.filter(u => {
      if (filter === 'active' && u.status !== 'Active') return false;
      if (filter === 'pending' && u.status !== 'Pending review' && u.status !== 'Pending activation') return false;
      if (filter === 'suspended' && !u.suspended) return false;
      if (filter === 'admins' && u.role === 'student') return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.indexDisplay.toLowerCase().includes(q) ||
        u.cohortName.toLowerCase().includes(q) ||
        (u.phoneNumber && u.phoneNumber.toLowerCase().includes(q)) ||
        roleLabel(u.role).toLowerCase().includes(q)
      );
    });
  }, [users, queryText, filter]);

  const tabs: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All users', count: counts.all },
    { key: 'active', label: 'Active', count: counts.active },
    { key: 'pending', label: 'Pending', count: counts.pending },
    { key: 'admins', label: 'Admins', count: counts.admins },
    { key: 'suspended', label: 'Suspended', count: counts.suspended },
  ];

  return (
    <section className="adm-card" aria-labelledby="users-directory-heading">
      <div className="adm-card-head">
        <div className="adm-card-title-row">
          <h2 id="users-directory-heading">User directory</h2>
          <span className="adm-count-chip">{filtered.length}</span>
        </div>
        <Link href="/admin/roles" className="adm-link-btn">
          <ShieldCheck size={14} aria-hidden />
          <span>Edit roles</span>
        </Link>
      </div>

      <div className="adm-toolbar">
        <label className="adm-inline-search" htmlFor="userDirSearch">
          <Search size={16} aria-hidden />
          <input
            id="userDirSearch"
            type="search"
            value={queryText}
            onChange={e => setQueryText(e.target.value)}
            placeholder="Search by name, index number, cohort, or role…"
            autoComplete="off"
          />
          {queryText && (
            <button
              type="button"
              className="adm-inline-clear"
              onClick={() => setQueryText('')}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden />
            </button>
          )}
        </label>

        <div className="adm-filter-pills" role="tablist" aria-label="Filter users">
          {tabs.map(t => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={filter === t.key}
              className={`adm-pill${filter === t.key ? ' is-active' : ''}`}
              onClick={() => setFilter(t.key)}
            >
              <span>{t.label}</span>
              <small>{t.count}</small>
            </button>
          ))}
        </div>
      </div>

      {filtered.length ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Index</th>
                {showCohort && <th scope="col">Cohort</th>}
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col" className="adm-th-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.id}>
                  <td>
                    <div className="adm-table-user">
                      <span className="adm-avatar is-sm" aria-hidden>{initials(u.displayName)}</span>
                      <div className="adm-table-user-copy">
                        <b>{u.displayName}{u.isSelf ? ' (You)' : ''}</b>
                        {u.phoneNumber && <small>{u.phoneNumber}</small>}
                      </div>
                    </div>
                  </td>
                  <td className="tabular">{u.indexDisplay}</td>
                  {showCohort && <td className="adm-muted-cell">{u.cohortName}</td>}
                  <td>
                    <span className={`adm-role-pill is-${u.role}`}>{roleLabel(u.role)}</span>
                  </td>
                  <td>
                    <span
                      className={`adm-status-pill ${
                        u.status === 'Active'
                          ? 'is-ok'
                          : u.status === 'Pending review' || u.status === 'Pending activation'
                            ? 'is-pending'
                            : 'is-warn'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="adm-td-actions">
                    <div className="adm-action-group">
                      {u.status === 'Pending review' && u.canManage && (
                        <form action={approvePendingUser}>
                          <input type="hidden" name="id" value={u.id} />
                          <button type="submit" className="adm-mini-btn is-primary">Approve</button>
                        </form>
                      )}
                      {u.canManage && !u.isSelf ? (
                        <form action={toggleUserSuspended}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="suspended" value={u.suspended ? 'false' : 'true'} />
                          <button
                            type="submit"
                            className={`adm-mini-btn${u.suspended ? ' is-primary' : ' is-soft'}`}
                          >
                            {u.suspended ? 'Reactivate' : 'Suspend'}
                          </button>
                        </form>
                      ) : (
                        <span className="adm-lock-note">{u.isSelf ? 'Current session' : 'Protected'}</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="adm-empty">
          <p>No users match your current filter.</p>
        </div>
      )}
    </section>
  );
}
