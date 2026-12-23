'use client';

import { useActionState, useState } from 'react';
import { addPersonalEvent, publishClassItem } from './actions';

import { classKinds } from '../../lib/schedule-kinds';

export function ScheduleForm({ cohorts }: { cohorts?: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(cohorts ? publishClassItem : addPersonalEvent, {});
  const [kind, setKind] = useState('announcement');
  const dated = !cohorts || kind !== 'announcement';
  return <form className="fields" action={action}>
    {cohorts && <>
      <label>Cohort<select name="cohort" required defaultValue={cohorts.length === 1 ? cohorts[0].id : ''}>
        <option value="" disabled>Choose a cohort</option>
        {cohorts.map(cohort => <option key={cohort.id} value={cohort.id}>{cohort.name}</option>)}
      </select></label>
      <label>Category<select name="kind" value={kind} onChange={event => setKind(event.target.value)}>
        {classKinds.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
    </>}
    <label>Title<input name="title" required maxLength={160} /></label>
    {dated && <div className="schedule-fields">
      <label>{kind === 'assignment' ? 'Due date' : 'Date (Ghana time)'}<input name="date" type="date" required /></label>
      <label>Time (optional)<input name="time" type="time" /></label>
    </div>}
    {cohorts && ['lecture','tutorial','practical'].includes(kind) &&
      <label>Repeat weekly until (optional)<input name="repeat" type="date" /></label>}
    <label>Details<textarea name="details" rows={3} maxLength={4000} /></label>
    <button disabled={pending}>{cohorts ? 'Publish to cohort' : 'Add private event'}</button>
    {state.error && <p role="alert">{state.error}</p>}
    {state.saved && <p role="status">{cohorts ? 'Published to the cohort.' : 'Private event added.'}</p>}
  </form>;
}
