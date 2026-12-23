'use client';

import { useActionState } from 'react';
import { updateProfile } from './actions';

export default function ProfileForm({name,phone}:{name:string;phone:string | null}) {
  const [state,action,pending] = useActionState(updateProfile,{});
  return <form className="fields" action={action}>
    <label>Display name<input name="name" autoComplete="name" defaultValue={name} required maxLength={100} /></label>
    <label>Contact phone number<input name="phone" autoComplete="tel" type="tel" defaultValue={phone ?? ''} maxLength={24} /></label>
    <button disabled={pending}>Save profile</button>
    {state.error && <p role="alert">{state.error}</p>}
    {state.saved && <p role="status">Profile saved.</p>}
  </form>;
}
