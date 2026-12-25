'use client';

import { Check, Search, Shield, ShieldAlert, User, X } from 'lucide-react';
import { useActionState, useMemo, useState } from 'react';
import type { Role } from '../../../lib/session';
import { updateUserRole, type ActionFeedback } from '../actions';

export type RoleManagedUser = {
  id: string;
  indexDisplay: string;
  displayName: string;
  cohortName: string;
  role: Role;
  suspended: boolean;
  isSelf: boolean;
  canEdit: boolean;
};

type RoleFilter = 'all' | Role;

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

function RoleRowEditor({
  user,
  actorIsSuperAdmin,
}: {
  user: RoleManagedUser;
  actorIsSuperAdmin: boolean;
}) {
  const [selectedRole, setSelectedRole] = useState<Role>(user.role);
  const [state, action, pending] = useActionState<ActionFeedback, FormData>(updateUserRole, {});

  if (user.isSelf) {
    return (
      <div className="adm-role-editor">
        <span className={`adm-role-pill is-${user.role}`}>{roleLabel(user.role)}</span>
        <span className="adm-lock-note">Your account</span>
      </div>
    );
  }

  if (!user.canEdit) {
    return (
      <div className="adm-role-editor">
        <span className={`adm-role-pill is-${user.role}`}>{roleLabel(user.role)}</span>
        <span className="adm-lock-note">Super Admin required</span>
      </div>
    );
  }

  const unchanged = selectedRole === user.role;

  return (
    <form action={action} className="adm-role-form">
      <input type="hidden" name="id" value={user.id} />
      <div className="adm-role-controls">
        <select
          name="role"
          value={selectedRole}
          onChange={e => setSelectedRole(e.target.value as Role)}
          aria-label={`Role for ${user.displayName}`}
          className="adm-role-select"
        >
          <option value="student">Student</option>
          <option value="admin">Admin</option>
          {actorIsSuperAdmin && <option value="super_admin">Super Admin</option>}
        </select>
        <button
          type="submit"
          className="adm-mini-btn is-primary"
          disabled={pending || unchanged}
        >
          {pending ? 'Saving…' : 'Update'}
        </button>
      </div>
      {state.error && <p role="alert" className="adm-field-msg is-error">{state.error}</p>}
      {state.success && (
        <p role="status" className="adm-field-msg is-ok">
          <Check size={13} aria-hidden />
          <span>{state.success}</span>
        </p>
      )}
    </form>
  );
}

export function RolesClient({
  users,
  actorIsSuperAdmin,
  showCohort,
}: {
  users: RoleManagedUser[];
  actorIsSuperAdmin: boolean;
  showCohort: boolean;
}) {
  const [queryText, setQueryText] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');

  const counts = useMemo(() => ({
    all: users.length,
    super_admin: users.filter(u => u.role === 'super_admin').length,
    admin: users.filter(u => u.role === 'admin').length,
    student: users.filter(u => u.role === 'student').length,
  }), [users]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return users.filter(u => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.indexDisplay.toLowerCase().includes(q) ||
        u.cohortName.toLowerCase().includes(q) ||
        roleLabel(u.role).toLowerCase().includes(q)
      );
    });
  }, [users, queryText, roleFilter]);

  const roleCards = [
    {
      key: 'super_admin' as const,
      title: 'Super Admin',
      count: counts.super_admin,
      icon: ShieldAlert,
      desc: 'Full platform governance across all cohorts.',
      perms: ['Assign Super Admin & Admin roles', 'Manage all cohorts & rosters', 'Publish platform notices & courses'],
    },
    {
      key: 'admin' as const,
      title: 'Admin',
      count: counts.admin,
      icon: Shield,
      desc: 'Scoped management for assigned cohort operations.',
      perms: ['Approve & manage cohort users', 'Assign cohort Admin & Student roles', 'Publish notices, PBL groups & courses'],
    },
    {
      key: 'student' as const,
      title: 'Student',
      count: counts.student,
      icon: User,
      desc: 'Personal academic workspace and PBL participation.',
      perms: ['Timetable, Study Studio & progress', 'Private notes, goals & backups', 'Assigned PBL group workspace'],
    },
  ];

  return (
    <>
      <div className="adm-role-cards" aria-label="Role definitions and permissions">
        {roleCards.map(card => {
          const Icon = card.icon;
          const active = roleFilter === card.key;
          return (
            <article key={card.key} className={`adm-role-card${active ? ' is-selected' : ''}`}>
              <div className="adm-role-card-head">
                <span className="adm-tile-ico" aria-hidden><Icon size={18} /></span>
                <span className="adm-role-count-num">{card.count}</span>
              </div>
              <h3>{card.title}</h3>
              <p>{card.desc}</p>
              <ul className="adm-perm-list">
                {card.perms.map(perm => (
                  <li key={perm}><Check size={13} aria-hidden /><span>{perm}</span></li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>

      <section className="adm-card" aria-labelledby="assign-roles-heading">
        <div className="adm-card-head">
          <div className="adm-card-title-row">
            <h2 id="assign-roles-heading">Assign user roles</h2>
            <span className="adm-count-chip">{filtered.length}</span>
          </div>
          {!actorIsSuperAdmin && (
            <span className="adm-scope-note">Cohort scope · Super Admin assignment restricted</span>
          )}
        </div>

        <div className="adm-toolbar">
          <label className="adm-inline-search" htmlFor="roleDirSearch">
            <Search size={16} aria-hidden />
            <input
              id="roleDirSearch"
              type="search"
              value={queryText}
              onChange={e => setQueryText(e.target.value)}
              placeholder="Find a user by name or index number…"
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

          <div className="adm-filter-pills" role="tablist" aria-label="Filter by role">
            {([
              ['all', 'All', counts.all],
              ['super_admin', 'Super Admin', counts.super_admin],
              ['admin', 'Admin', counts.admin],
              ['student', 'Student', counts.student],
            ] as const).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={roleFilter === key}
                className={`adm-pill${roleFilter === key ? ' is-active' : ''}`}
                onClick={() => setRoleFilter(key)}
              >
                <span>{label}</span>
                <small>{count}</small>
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
                  <th scope="col">Current role</th>
                  <th scope="col" className="adm-th-right">Assign role</th>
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
                          {u.suspended && <small className="adm-warn-text">Suspended</small>}
                        </div>
                      </div>
                    </td>
                    <td className="tabular">{u.indexDisplay}</td>
                    {showCohort && <td className="adm-muted-cell">{u.cohortName}</td>}
                    <td>
                      <span className={`adm-role-pill is-${u.role}`}>{roleLabel(u.role)}</span>
                    </td>
                    <td className="adm-td-actions">
                      <RoleRowEditor user={u} actorIsSuperAdmin={actorIsSuperAdmin} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="adm-empty">
            <p>No users match this role filter.</p>
          </div>
        )}
      </section>
    </>
  );
}
