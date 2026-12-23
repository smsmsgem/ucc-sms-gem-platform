'use client';

import { useActionState } from 'react';
import { recordResit, saveAttendance, saveExpense, saveResult } from './actions';

type State = { error?:string; saved?:boolean };

function Feedback({state}:{state:State}) {
  return <>{state.error && <p role="alert">{state.error}</p>}{state.saved && <p role="status">Saved.</p>}</>;
}

export function ResultForm() {
  const [state, action, pending] = useActionState(saveResult,{});
  return <form className="fields" action={action}>
    <label>Assessment<input name="title" required maxLength={160} /></label>
    <label>Result date<input name="date" type="date" required /></label>
    <div className="schedule-fields">
      <label>Score<input name="score" type="number" min="0" step="0.01" required /></label>
      <label>Maximum score<input name="maximum" type="number" min="0.01" step="0.01" required /></label>
    </div>
    <label>Planned resit (optional)<input name="resit" type="date" /></label>
    <button disabled={pending}>Save result</button><Feedback state={state} />
  </form>;
}

export function ResitForm({id,date,maximum}:{id:string;date:string | null;maximum:string}) {
  const [state, action, pending] = useActionState(recordResit,{});
  return <form className="fields" action={action}>
    <input type="hidden" name="id" value={id} />
    <label>Resit date<input name="date" type="date" required defaultValue={date ?? ''} /></label>
    <label>Resit score<input name="score" type="number" min="0" max={maximum} step="0.01" required /></label>
    <button className="secondary" disabled={pending}>Record resit outcome</button><Feedback state={state} />
  </form>;
}

export function AttendanceForm() {
  const [state, action, pending] = useActionState(saveAttendance,{});
  return <form className="fields" action={action}>
    <label>Session<input name="title" required maxLength={160} /></label>
    <label>Session date<input name="date" type="date" required /></label>
    <label>Status<select name="status"><option value="present">Present</option><option value="late">Late</option><option value="absent">Absent</option><option value="excused">Excused</option></select></label>
    <button disabled={pending}>Save attendance</button><Feedback state={state} />
  </form>;
}

export function ExpenseForm() {
  const [state, action, pending] = useActionState(saveExpense,{});
  return <form className="fields" action={action}>
    <label>Expense<input name="title" required maxLength={160} /></label>
    <label>Amount (GHS)<input name="amount" type="number" min="0.01" step="0.01" required /></label>
    <label>Payment due<input name="date" type="date" required /></label>
    <label className="backup-confirm"><input name="monthly" type="checkbox" />Repeat monthly</label>
    <button disabled={pending}>Save expense</button><Feedback state={state} />
  </form>;
}
