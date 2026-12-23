import Link from 'next/link';
import { query } from '../../lib/db';
import { canAccessAdmin, requireApprovedAccount } from '../../lib/session';
import { Shell } from '../shell';

export default async function PblHome() {
  const account = await requireApprovedAccount();
  const groups = await query<{ id: string; name: string }>(
    `SELECT g.id,g.name FROM pbl_groups g JOIN pbl_members m ON m.group_id=g.id
     WHERE m.account_id=$1 AND g.cohort_id=$2 ORDER BY g.name`, [account.id,account.cohort_id]
  );
  return <Shell role={account.role} workspacePage>
    <header className="workspace-banner"><h1>PBL workspace</h1><p>Work through cases, plan group sessions, and keep meeting records together.</p></header>
    <div className="workspace-grid">
      <section className="panel"><h2>Your groups</h2>
        {!groups.length && <p className="muted">Assigned groups will appear here.</p>}
        <ul className="schedule-list">{groups.map(group => <li key={group.id}>
          <Link className="workspace-inline-link" href={`/pbl/${group.id}`}>{group.name}</Link>
        </li>)}</ul>
        {canAccessAdmin(account.role) && <Link className="workspace-inline-link" href="/admin/groups">Manage PBL groups</Link>}
      </section>
      <section className="panel"><h2>Personal PBL tools</h2>
        <Link className="workspace-inline-link" href="/workspace#pbl">Open personal PBL planner</Link><br />
        <Link className="workspace-inline-link" href="/workspace/field-guide">Read the PBL field guide</Link>
      </section>
    </div>
  </Shell>;
}
