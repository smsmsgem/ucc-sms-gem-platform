import { ArrowUpRight, BookOpen, CalendarDays, ChartNoAxesCombined, ClipboardList } from 'lucide-react';
import Link from 'next/link';
import { query } from '../../lib/db';
import { noticesFor, scheduleDate, scheduleFor } from '../../lib/schedule';
import { CalendarList } from '../schedule/calendar';
import { requireApprovedAccount } from '../../lib/session';
import { updateTask } from '../actions';
import { TaskForm } from '../forms';
import { Shell } from '../shell';

const shortcuts = [
  { name: 'Schedule', icon: CalendarDays, description: 'Classes and deadlines', href: '/schedule' },
  { name: 'PBL', icon: ClipboardList, description: 'Cases and meetings', href: '/workspace#pbl' },
  { name: 'Learning', icon: BookOpen, description: 'Notes and revision', href: '/workspace#learning' },
  { name: 'Progress', icon: ChartNoAxesCombined, description: 'Goals and academic logs', href: '/workspace#progress' },
];

export default async function Dashboard() {
  const account = await requireApprovedAccount();
  const today = scheduleDate();
  const [notices, upcoming, tasks] = await Promise.all([noticesFor(account.cohort_id), scheduleFor(account, today, scheduleDate(6)), query<{ id: string; title: string; completed: boolean }>(
    'SELECT id, title, completed FROM tasks WHERE owner_id = $1 ORDER BY completed, created_at DESC, id',
    [account.id]
  )]);
  return <Shell role={account.role}>
    <header className="workspace-banner">
      <p className="eyebrow">{account.cohort_name}</p><h1>Welcome, {account.display_name}</h1>
      <p>Organize your academic week and pick up where you left off.</p>
    </header>
    <section className="home-shortcuts" aria-label="Planner sections">
      {shortcuts.map(({ name, icon: Icon, description, href }) => <Link href={href} key={name} className="panel shortcut-card">
        <span className="catalog-icon"><Icon aria-hidden size={21} /></span>
        <strong>{name}</strong><span className="muted">{description}</span>
        <ArrowUpRight className="shortcut-arrow" aria-hidden size={17} />
      </Link>)}
    </section>
    <div className="workspace-grid">
      <section className="panel">
        <h2>Upcoming this week</h2>
        <CalendarList items={upcoming.slice(0, 8)} />
        <Link className="workspace-inline-link" href="/schedule">Open full schedule</Link>
      </section>
      <section className="panel">
        <h2>Class announcements</h2>
        {!notices.length && <p className="muted">No announcements for your cohort yet.</p>}
        <ul className="schedule-list">{notices.map(notice => <li key={notice.id}>
          <strong>{notice.title}</strong>{notice.details && <p className="entry-note">{notice.details}</p>}
        </li>)}</ul>
      </section>
    </div>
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
