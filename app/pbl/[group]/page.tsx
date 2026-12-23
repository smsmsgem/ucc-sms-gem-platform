import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { query } from '../../../lib/db';
import { entryKinds, groupFor, stages } from '../../../lib/pbl';
import { requireRole } from '../../../lib/session';
import { Shell } from '../../shell';
import { togglePblTask, updatePblStage } from '../actions';
import { NewCase, PblEntryForm } from '../forms';

type Entry = { id: string; case_id: string | null; kind: string; title: string; details: string;
  event_date: string | null; chair: string | null; secretary: string | null; completed: boolean };

export default async function GroupPage({ params }: { params: Promise<{ group: string }> }) {
  const account = await requireRole('student');
  const id = z.uuid().safeParse((await params).group);
  if (!id.success) notFound();
  const group = await groupFor(id.data, account);
  if (!group) notFound();
  const [cases, entries, members] = await Promise.all([
    query<{ id: string; title: string; opening: string; stage: string }>(
      'SELECT id,title,opening,stage FROM pbl_cases WHERE group_id=$1 ORDER BY created_at DESC', [group.id]
    ),
    query<Entry>(
      `SELECT e.id,e.case_id,e.title,e.kind,e.details,e.completed,e.event_date::text,
       c.display_name AS chair,s.display_name AS secretary FROM pbl_entries e
       LEFT JOIN accounts c ON c.id=e.chair_id LEFT JOIN accounts s ON s.id=e.secretary_id
       WHERE e.group_id=$1 ORDER BY e.event_date NULLS LAST,e.created_at`, [group.id]
    ),
    query<{ id: string; name: string }>(
      `SELECT a.id,a.display_name AS name FROM pbl_members m JOIN accounts a ON a.id=m.account_id
       WHERE group_id=$1 AND NOT suspended ORDER BY a.display_name`, [group.id]
    ),
  ]);
  const groupEvents = entries.filter(item => !item.case_id);
  return <Shell role={account.role} workspacePage>
    <header className="tool-heading"><Link href="/pbl">PBL workspace</Link><h1>{group.name}</h1>
      <p className="muted">{account.cohort_name} · {members.length} group members</p></header>
    <div className="workspace-grid">
      <div className="tool-side">
        <section className="panel"><h2>Case journal</h2>
          {!cases.length && <p className="muted">Open a case to start the group journal.</p>}
          <ul className="planner-entries">{cases.map(item => <li key={item.id}>
            <details><summary><strong>{item.title}</strong> · {stages.find(([key]) => key === item.stage)?.[1]}</summary>
              {item.opening && <p className="entry-note">{item.opening}</p>}
              <form action={updatePblStage} className="fields">
                <input type="hidden" name="group" value={group.id} /><input type="hidden" name="case" value={item.id} />
                <label>Case stage<select name="stage" defaultValue={item.stage}>
                  {stages.map(([key,label]) => <option key={key} value={key}>{label}</option>)}
                </select></label><button className="secondary">Update stage</button>
              </form>
              <EntryList entries={entries.filter(entry => entry.case_id === item.id)} group={group.id} />
            </details>
          </li>)}</ul>
        </section>
        <section className="panel"><h2>Group calendar and rotation</h2>
          {!groupEvents.length && <p className="muted">Add a meeting, study session, or role rotation.</p>}
          <EntryList entries={groupEvents} group={group.id} />
        </section>
      </div>
      <div className="tool-side">
        <section className="panel"><h2>Open a case</h2><NewCase group={group.id} /></section>
        <section className="panel"><h2>Add group entry</h2><PblEntryForm group={group.id} cases={cases.map(item => ({ id: item.id, name:item.title }))} members={members} /></section>
        <section className="panel"><h2>Group resources</h2>
          <Link className="workspace-inline-link" href="/workspace/field-guide">PBL field guide</Link><br />
          <Link className="workspace-inline-link" prefetch={false} download href={`/pbl/${group.id}/minutes`}>Export group minutes</Link>
        </section>
      </div>
    </div>
  </Shell>;
}

function EntryList({ entries, group }: { entries: Entry[]; group: string }) {
  return <ul className="schedule-list">{entries.map(item => <li key={item.id}>
    <strong>{item.title}</strong>
    <span className="muted">{entryKinds.find(([kind]) => kind === item.kind)?.[1]}{item.event_date && ` · ${item.event_date}`}</span>
    {item.chair && <span>Chair: {item.chair} · Secretary: {item.secretary}</span>}
    {item.details && <p className="entry-note">{item.details}</p>}
    {['objective','research'].includes(item.kind) && <form action={togglePblTask}>
      <input type="hidden" name="group" value={group} /><input type="hidden" name="id" value={item.id} />
      <button className="secondary">{item.completed ? 'Reopen' : 'Mark complete'}</button>
    </form>}
  </li>)}</ul>;
}
