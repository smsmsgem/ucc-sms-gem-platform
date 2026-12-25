import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/session';
import { removePblMember } from '../../pbl/actions';
import { AssignMember, NewGroup } from '../../pbl/forms';

export default async function GroupAdministration() {
  const admin = await requireRole('admin');
  const scope = [admin.cohort_id, admin.role === 'super_admin'];
  const [cohorts, groups, members] = await Promise.all([
    query<{ id: string; name: string }>("SELECT id,name FROM cohorts WHERE id<>'system' AND (id=$1 OR $2::boolean) ORDER BY name", scope),
    query<{ id: string; name: string; cohort: string }>(
      'SELECT g.id,g.name,c.name AS cohort FROM pbl_groups g JOIN cohorts c ON c.id=g.cohort_id WHERE (g.cohort_id=$1 OR $2::boolean) ORDER BY c.name,g.name', scope
    ),
    query<{ group_id: string; id: string; name: string }>(
      `SELECT g.id AS group_id,a.id,a.display_name AS name FROM pbl_groups g
       JOIN pbl_members m ON m.group_id=g.id JOIN accounts a ON a.id=m.account_id
       WHERE (g.cohort_id=$1 OR $2::boolean) ORDER BY a.display_name`, scope
    ),
  ]);

  return (
    <div className="adm-page">
      <header className="adm-page-header">
        <div>
          <p className="adm-eyebrow">{admin.role === 'super_admin' ? 'Platform administration' : `${admin.cohort_name} administration`}</p>
          <h1>PBL groups</h1>
          <p className="adm-subtitle">Create tutorial groups and assign students by index number.</p>
        </div>
      </header>
      <div className="adm-kpi-strip adm-kpi-strip-3" aria-label="PBL groups summary">
        <div className="adm-kpi is-accent"><b>{groups.length}</b><span>Groups</span></div>
        <div className="adm-kpi"><b>{members.length}</b><span>Assigned students</span></div>
        <div className="adm-kpi"><b>{cohorts.length}</b><span>Cohorts</span></div>
      </div>
      <div className="adm-two-col">
        <section className="adm-card">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <h2>Manage groups</h2>
              <span className="adm-count-chip">{groups.length}</span>
            </div>
          </div>
          {groups.length ? <ul className="adm-disclosure-list">{groups.map(group => {
            const groupMembers = members.filter(member => member.group_id === group.id);
            return <li key={group.id}>
              <details className="adm-disclosure">
                <summary>
                  <span className="adm-disclosure-title">
                    <strong>{group.name}</strong>
                    <small>{group.cohort} · {groupMembers.length} {groupMembers.length === 1 ? 'member' : 'members'}</small>
                  </span>
                  <span className="adm-disclosure-hint">Manage</span>
                </summary>
                <div className="adm-disclosure-body">
                  {groupMembers.length ? <ul className="adm-member-list">{groupMembers.map(member => <li key={member.id}>
                    <span>{member.name}</span>
                    <form action={removePblMember}>
                      <input type="hidden" name="group" value={group.id} />
                      <input type="hidden" name="account" value={member.id} />
                      <button className="adm-mini-btn is-soft" aria-label={`Remove ${member.name} from ${group.name}`}>Remove</button>
                    </form>
                  </li>)}</ul> : <p className="adm-muted-note">No members assigned yet.</p>}
                  <div className="adm-divider" />
                  <AssignMember group={group.id} />
                </div>
              </details>
            </li>;
          })}</ul> : <div className="adm-empty"><p>Create your first PBL group to assign students.</p></div>}
        </section>
        <section className="adm-card">
          <div className="adm-card-head"><h2>New PBL group</h2></div>
          <p className="adm-card-desc">Add a tutorial group to an eligible cohort.</p>
          <NewGroup cohorts={cohorts} />
        </section>
      </div>
    </div>
  );
}
