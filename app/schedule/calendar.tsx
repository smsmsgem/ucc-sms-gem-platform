import { classKinds, scheduleDate, type CalendarItem } from '../../lib/schedule';
import { archiveScheduleItem } from './actions';

export function CalendarList({ items, allowArchive = false }: { items: CalendarItem[]; allowArchive?: boolean }) {
  if (!items.length) return <p className="muted">Nothing scheduled for these dates.</p>;
  const today = scheduleDate();
  const tomorrow = scheduleDate(1);
  return <ul className="schedule-list">{items.map(item => <li key={item.id + item.date}>
    <time dateTime={item.date}>{item.date === today ? 'Today' : item.date === tomorrow ? 'Tomorrow' : item.date}
      {item.time && ` · ${item.time}`}
    </time>
    <strong>{item.title}</strong>
    <span className="muted">{item.kind === 'personal' ? 'Private event' : classKinds.find(([key]) => key === item.kind)?.[1]}</span>
    {item.details && <p className="entry-note">{item.details}</p>}
    {allowArchive && item.kind === 'personal' && <form action={archiveScheduleItem}>
      <input type="hidden" name="id" value={item.id} />
      <button className="secondary" aria-label={`Remove ${item.title}`}>Remove</button>
    </form>}
  </li>)}</ul>;
}
