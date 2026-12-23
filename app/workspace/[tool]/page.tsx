import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query } from '../../../lib/db';
import { displayIndex } from '../../../lib/enrollment';
import { requireApprovedAccount } from '../../../lib/session';
import { tools, workspaceGroups } from '../../../lib/workspace';
import { Shell } from '../../shell';
import { rescheduleReview, toggleEntry } from '../actions';
import EntryForm from '../entry-form';
import StudyTimer from '../timer';
import BackupForm from '../backup-form';
import ProfileForm from '../profile-form';

type Entry = {
  id: string;
  title: string;
  event_date: string | null;
  details: string;
  entry_value: string;
  url: string;
  completed: boolean;
};

function countdownLabel(date: string) {
  const today = new Date().toISOString().slice(0, 10);
  const days = (Date.parse(date) - Date.parse(today)) / 86400000;
  if (!days) return 'Today';
  return days < 0 ? `${-days} days ago` : `${days} days left`;
}

export default async function WorkspaceTool({ params }: { params: Promise<{ tool: string }> }) {
  const { tool: slug } = await params;
  const account = await requireApprovedAccount();
  const tool = tools.get(slug);
  if (!tool) {
    if (slug === 'settings') {
      const [profile] = await query<{ index_number: string; phone_number: string | null }>(
        'SELECT index_number, phone_number FROM accounts WHERE id=$1', [account.id]
      );
      return <Shell role={account.role} workspacePage>
        <PageHeader title="Account settings" />
        <section className="panel">
          <h2>Your profile</h2>
          <dl className="profile-list">
            <div><dt>Index number</dt><dd>{displayIndex(profile.index_number)}</dd></div>
            <div><dt>Level or cohort</dt><dd>{account.cohort_name}</dd></div>
          </dl>
          <ProfileForm name={account.display_name} phone={profile.phone_number} />
          <Link className="workspace-inline-link" href="/workspace/backup">Open backup and restore</Link>
        </section>
      </Shell>;
    }
    if (slug === 'backup') return <Shell role={account.role} workspacePage>
      <PageHeader title="Backup and restore" caption="Export your personal records or restore a supported backup from Saint Alice or the original planner." />
      <div className="workspace-grid">
        <section className="panel"><h2>Export backup</h2><p className="muted">Download your planner entries and personal tasks as JSON.</p>
          <Link prefetch={false} download className="workspace-inline-link" href="/workspace/export">Download my backup</Link>
        </section>
        <section className="panel"><h2>Restore backup</h2><BackupForm /></section>
      </div>
    </Shell>;
    if (slug === 'field-guide') return <Shell role={account.role} workspacePage>
      <PageHeader title="PBL field guide" caption="A practical sequence for working through a case together." />
      <ol className="panel guide-list">
        <li><strong>Clarify the problem.</strong> Agree on the facts, terminology, and questions raised by the case.</li>
        <li><strong>Discuss explanations.</strong> Record plausible hypotheses and what would support or challenge each.</li>
        <li><strong>Set learning objectives.</strong> Turn the gaps into specific questions and agree on who will prepare them.</li>
        <li><strong>Review findings.</strong> Bring sources to the next session and connect the evidence back to the case.</li>
        <li><strong>Capture follow-up.</strong> Record conclusions, unresolved questions, and actions in the meeting minutes.</li>
      </ol>
      <Link className="workspace-inline-link" href="/workspace/workspace">Open case workspace</Link>
    </Shell>;
    if (slug === 'progress') {
      const rows = await query<{ tool: string; total: number; complete: number }>(
        `SELECT tool, COUNT(*)::int AS total, COUNT(*) FILTER (WHERE completed)::int AS complete
         FROM workspace_entries WHERE owner_id=$1 GROUP BY tool ORDER BY tool`, [account.id]
      );
      return <Shell role={account.role} workspacePage>
        <PageHeader title="Progress overview" caption="Track progress from the entries you’ve saved in your planner." />
        <section className="panel">
          <h2>Activity by tool</h2>
          {rows.length ? <table><thead><tr><th scope="col">Tool</th><th scope="col">Entries</th><th scope="col">Completed</th></tr></thead>
            <tbody>{rows.map(row => <tr key={row.tool}><th scope="row"><Link href={`/workspace/${row.tool}`}>{tools.get(row.tool)?.title}</Link></th><td>{row.total}</td><td>{row.complete}</td></tr>)}</tbody>
          </table> : <p className="muted">Add an entry to see your activity here.</p>}
        </section>
      </Shell>;
    }
    notFound();
  }
  const group = workspaceGroups.find(item => Object.hasOwn(item.tools, slug))!;
  const entries = await query<Entry>(
    `SELECT id,title,event_date::text,details,entry_value,url,completed FROM workspace_entries
     WHERE owner_id=$1 AND tool=$2 ORDER BY completed, event_date ASC NULLS LAST, created_at DESC`, [account.id, slug]
  );
  return <Shell role={account.role} workspacePage>
    <PageHeader title={tool.title} caption={tool.caption} section={group.id} />
    <div className="workspace-grid tool-grid">
      <section className="panel">
        <h2>Your entries</h2>
        {!entries.length && <p className="muted">Add your first {tool.item.toLowerCase()} to get started.</p>}
        <ul className="planner-entries">{entries.map(entry => <li key={entry.id}>
          <details>
            <summary><strong>{entry.title}</strong>
              {entry.completed && <span className="entry-status">Completed</span>}
              {entry.event_date && <time dateTime={entry.event_date}>{slug === 'countdown' ? countdownLabel(entry.event_date) : entry.event_date}</time>}
            </summary>
            {entry.details && <p className="entry-note">{entry.details}</p>}
            {entry.entry_value && <p>{entry.entry_value}</p>}
            {entry.url && <a className="workspace-inline-link" href={entry.url} rel="noreferrer">Open saved link</a>}
            <form className="entry-toggle" action={toggleEntry}>
              <input type="hidden" name="id" value={entry.id} />
              <input type="hidden" name="tool" value={slug} />
              <button className="secondary">{entry.completed ? 'Reopen entry' : 'Mark complete'}</button>
            </form>
            {slug === 'revision' && <form className="fields" action={rescheduleReview}>
              <input type="hidden" name="id" value={entry.id} />
              <label>Next review<select name="interval" defaultValue="3">
                <option value="1">Tomorrow</option><option value="3">In 3 days</option><option value="7">In 7 days</option>
              </select></label>
              <button className="secondary">Schedule next review</button>
            </form>}
            <details className="entry-edit"><summary>Edit entry</summary><EntryForm slug={slug} entry={entry} /></details>
          </details>
        </li>)}</ul>
      </section>
      <div className="tool-side">
        <section className="panel"><h2>Add {tool.item.toLowerCase()}</h2><EntryForm slug={slug} /></section>
        {(slug === 'study-plans' || slug === 'revision') && <StudyTimer />}
      </div>
    </div>
  </Shell>;
}

function PageHeader({ title, caption, section }: { title: string; caption?: string; section?: string }) {
  return <header className="tool-heading">
    <Link href={section ? `/workspace#${section}` : '/workspace'}>Workspace</Link>
    <h1>{title}</h1>
    {caption && <p className="muted">{caption}</p>}
  </header>;
}
