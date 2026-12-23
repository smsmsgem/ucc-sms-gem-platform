import { query } from './db';

export { classKinds } from './schedule-kinds';

export type CalendarItem = {
  id: string;
  kind: string;
  title: string;
  details: string;
  date: string;
  time: string | null;
};

export function scheduleDate(offset = 0) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Accra', dateStyle: 'short' }).format();
  const date = new Date(today + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export async function scheduleFor(account: { id: string; cohort_id: string }, start: string, end: string) {
  return query<CalendarItem>(
    `SELECT e.id, e.kind, e.title, e.details, d.day::date::text AS date,
            to_char(e.event_time, 'HH24:MI') AS time
     FROM class_schedule e
     CROSS JOIN LATERAL generate_series($3::date::timestamp, $4::date::timestamp, interval '1 day') AS d(day)
     WHERE e.archived_at IS NULL AND (e.cohort_id=$1 OR (e.cohort_id IS NULL AND e.owner_id=$2))
       AND (d.day::date=e.event_date OR
         (e.repeat_until IS NOT NULL AND d.day::date BETWEEN e.event_date AND e.repeat_until
          AND (d.day::date-e.event_date) % 7=0))
     ORDER BY d.day, e.event_time NULLS LAST, e.title`, [account.cohort_id, account.id, start, end]
  );
}

export function noticesFor(cohortId: string) {
  return query<{ id: string; title: string; details: string }>(
    `SELECT id,title,details FROM class_schedule WHERE cohort_id=$1 AND kind='announcement'
     AND archived_at IS NULL ORDER BY created_at DESC LIMIT 10`, [cohortId]
  );
}
