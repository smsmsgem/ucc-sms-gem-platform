import { query } from '../../lib/db';
import { requireApprovedAccount } from '../../lib/session';
import { updateTask } from '../actions';
import { TaskForm } from '../forms';
import { Shell } from '../shell';

export default async function Dashboard() {
  const account = await requireApprovedAccount();
  const tasks = await query<{ id: string; title: string; completed: boolean }>(
    'SELECT id, title, completed FROM tasks WHERE owner_id = $1 ORDER BY completed, created_at DESC, id',
    [account.id]
  );
  return <Shell role={account.role}>
    <header><p className="eyebrow">{account.cohort_name}</p><h1>Welcome, {account.display_name}</h1></header>
    <div className="workspace-grid">
      <section className="panel" aria-labelledby="tasks">
        <h2 id="tasks">Personal tasks</h2>
        {!tasks.length && <p className="muted">Your tasks will appear here after you add them.</p>}
        <ul className="task-list">
          {tasks.map(task => <li key={task.id}>
            <span className={task.completed ? 'completed' : ''}>{task.title}</span>
            <form action={updateTask}>
              <input type="hidden" name="id" value={task.id} />
              <input type="hidden" name="completed" value={String(!task.completed)} />
              <button className="secondary" aria-label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}`}>{task.completed ? 'Reopen' : 'Complete'}</button>
            </form>
          </li>)}
        </ul>
      </section>
      <section className="panel" aria-labelledby="plan"><h2 id="plan">Plan your work</h2><TaskForm /></section>
    </div>
  </Shell>;
}
