'use client';

import { useActionState } from 'react';
import { enrollmentOptions } from '../lib/enrollment';
import { activate, addTask, approveStudent, login, register } from './actions';

export function AccessForm({ activation = false }: { activation?: boolean }) {
  const [state, action, pending] = useActionState(activation ? activate : login, {});
  return <form action={action} className="fields">
    <label>Index number<input name="index" autoComplete="username" required maxLength={32} /></label>
    {activation && <label>Activation code<input name="code" autoComplete="one-time-code" required maxLength={128} /></label>}
    <label>Password<input name="password" type="password" autoComplete={activation ? 'new-password' : 'current-password'} required minLength={12} maxLength={128} /></label>
    {activation && <p className="muted text-sm">Use at least 12 characters.</p>}
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? 'Please wait…' : activation ? 'Activate account' : 'Sign in'}</button>
  </form>;
}

export function TaskForm() {
  const [state, action, pending] = useActionState(addTask, {});
  return <form action={action} className="fields">
    <label>New task<input name="title" required maxLength={160} placeholder="e.g. Review lecture notes" /></label>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? 'Saving…' : 'Add task'}</button>
  </form>;
}

export function RosterForm() {
  const [state, action, pending] = useActionState(approveStudent, {});
  return <form action={action} className="fields">
    <label>Student name<input name="name" required maxLength={100} /></label>
    <label>Index number<input name="index" required maxLength={32} /></label>
    {state.error && <p role="alert">{state.error}</p>}
    {state.code && <div role="status" className="notice">
      <p>Share this code privately with the verified student. It expires in 48 hours.</p>
      <code className="break-all">{state.code}</code>
    </div>}
    <button disabled={pending}>{pending ? 'Approving…' : 'Approve student'}</button>
  </form>;
}

export function RegistrationForm() {
  const [state, action, pending] = useActionState(register, {});
  return <form action={action} className="fields">
    <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
    <label>Phone number<input name="phone" type="tel" autoComplete="tel" required maxLength={30} /></label>
    <label>Index number<input name="index" autoComplete="username" required maxLength={32} placeholder="SM/GEM/26/1234" /></label>
    <label>Level or cohort<select name="cohort" required defaultValue="">
      <option value="" disabled>Choose your level or cohort</option>
      {enrollmentOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select></label>
    <label>Password<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
    <p className="muted text-sm">Use at least 12 characters.</p>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? 'Creating account…' : 'Create account'}</button>
  </form>;
}
