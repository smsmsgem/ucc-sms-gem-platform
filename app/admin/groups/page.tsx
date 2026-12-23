import Link from 'next/link';
import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/session';
import { removePblMember } from '../../pbl/actions';
import { AssignMember, NewGroup } from '../../pbl/forms';
import { Shell } from '../../shell';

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
  return <Shell role={admin.role} consolePage>
    <header className="tool-heading"><Link href="/admin/roster">Admin Console</Link><h1>PBL groups</h1></header>
    <div className="workspace-grid">
      <section className="panel"><h2>Manage groups</h2>
        {!groups.length && <p className="muted">Create your first PBL group to assign students.</p>}
        <ul className="planner-entries">{groups.map(group => <li key={group.id}>
          <details><summary><strong>{group.name}</strong> · {group.cohort}</summary>
            <ul className="schedule-list">{members.filter(member => member.group_id === group.id).map(member => <li key={member.id}>
              <span>{member.name}</span>
              <form action={removePblMember}>
                <input type="hidden" name="group" value={group.id} />
                <input type="hidden" name="account" value={member.id} />
                <button className="secondary" aria-label={`Remove ${member.name} from ${group.name}`}>Remove</button>
              </form>
            </li>)}</ul>
            <AssignMember group={group.id} />
          </details>
        </li>)}</ul>
      </section>
      <section className="panel"><h2>New PBL group</h2><NewGroup cohorts={cohorts} /></section>
    </div>
  </Shell>;
}
