'use client';

import { useActionState, useState } from 'react';
import { entryKinds } from '../../lib/pbl-options';
import { addPblEntry, assignPblMember, createPblGroup, openPblCase } from './actions';

type Choice = { id: string; name: string };
type State = { error?: string; saved?: boolean };

function Feedback({ state }: { state: State }) {
  return <>{state.error && <p role="alert">{state.error}</p>}{state.saved && <p role="status">Saved.</p>}</>;
}

export function NewGroup({ cohorts }: { cohorts: Choice[] }) {
  const [state, action, pending] = useActionState(createPblGroup, {});
  return <form className="fields" action={action}>
    <label>Cohort<select name="cohort" required defaultValue={cohorts.length === 1 ? cohorts[0].id : ''}>
      <option value="" disabled>Choose cohort</option>
      {cohorts.map(cohort => <option key={cohort.id} value={cohort.id}>{cohort.name}</option>)}
    </select></label>
    <label>Group name<input name="name" maxLength={100} required /></label>
    <button disabled={pending}>Create group</button><Feedback state={state} />
  </form>;
}

export function AssignMember({ group }: { group: string }) {
  const [state, action, pending] = useActionState(assignPblMember, {});
  return <form className="fields" action={action}>
    <input type="hidden" name="group" value={group} />
    <label>Student index<input name="student" required maxLength={32} /></label>
    <button disabled={pending}>Assign student</button><Feedback state={state} />
  </form>;
}

export function NewCase({ group }: { group: string }) {
  const [state, action, pending] = useActionState(openPblCase, {});
  return <form className="fields" action={action}>
    <input type="hidden" name="group" value={group} />
    <label>Case title<input name="title" maxLength={160} required /></label>
    <label>Opening summary<textarea name="details" maxLength={6000} rows={3} /></label>
    <button disabled={pending}>Open case</button><Feedback state={state} />
  </form>;
}

export function PblEntryForm({ group, cases, members }: { group: string; cases: Choice[]; members: Choice[] }) {
  const [state, action, pending] = useActionState(addPblEntry, {});
  const [kind, setKind] = useState('meeting');
  const caseKind = ['objective','research','minutes'].includes(kind);
  return <form className="fields" action={action}>
    <input type="hidden" name="group" value={group} />
    <label>Entry type<select name="kind" value={kind} onChange={event => setKind(event.target.value)}>
      {entryKinds.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    <label>Entry title<input name="title" required maxLength={160} /></label>
    {caseKind ? <label>Case<select name="case" required defaultValue="">
      <option value="" disabled>Choose a case</option>
      {cases.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label> : <label>Date<input name="date" type="date" required /></label>}
    {kind === 'rotation' && ['chair','secretary'].map(role => <label key={role} className="capitalize">{role}
      <select name={role} required defaultValue=""><option value="" disabled>Choose a member</option>
        {members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}
      </select>
    </label>)}
    <label>Details<textarea name="details" rows={4} maxLength={6000} /></label>
    <button disabled={pending}>Add group entry</button><Feedback state={state} />
  </form>;
}
