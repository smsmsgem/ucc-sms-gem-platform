import Link from 'next/link';
import { z } from 'zod';
import { requireApprovedAccount } from '../../lib/session';
import { scheduleFor, scheduleDate } from '../../lib/schedule';
import { Shell } from '../shell';
import { CalendarList } from './calendar';
import { ScheduleForm } from './forms';

function shift(date: string, offset: number) {
  const next = new Date(date + 'T00:00:00Z');
  next.setUTCDate(next.getUTCDate() + offset);
  return next.toISOString().slice(0, 10);
}

export default async function Schedule({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const account = await requireApprovedAccount();
  const selection = z.iso.date().safeParse((await searchParams).from);
  const start = selection.success && selection.data >= '2000-01-01' && selection.data <= '2100-12-24'
    ? selection.data : scheduleDate();
  const end = shift(start, 6);
  const items = await scheduleFor(account, start, end);
  return <Shell role={account.role} workspacePage>
    <header className="tool-heading"><h1>Schedule</h1><p className="muted">Your class schedule and private events in Ghana time.</p></header>
    <div className="workspace-grid">
      <section className="panel">
        <h2>{start} to {end}</h2>
        <nav className="schedule-weeks" aria-label="Schedule weeks">
          <Link href={`/schedule?from=${shift(start, -7)}`}>Previous week</Link>
          <Link href="/schedule">Today</Link>
          <Link href={`/schedule?from=${shift(start, 7)}`}>Next week</Link>
        </nav>
        <CalendarList items={items} allowArchive />
        <Link className="workspace-inline-link" href="/workspace#schedule">Open personal planner tools</Link>
      </section>
      <section className="panel"><h2>Add private event</h2><ScheduleForm /></section>
    </div>
  </Shell>;
}
