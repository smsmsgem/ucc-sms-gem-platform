'use client';

import { useActionState } from 'react';
import { tools } from '../../lib/workspace';
import { saveEntry } from './actions';

export default function EntryForm({ slug, entry }: {
  slug: string;
  entry?: { id: string; title: string; event_date: string | null; details: string; entry_value: string; url: string };
}) {
  const [state, action, pending] = useActionState(saveEntry, {});
  const tool = tools.get(slug)!;
  return <form action={action} className="fields">
    <input type="hidden" name="tool" value={slug} />
    <input type="hidden" name="id" value={entry?.id ?? ''} />
    <label>{tool.item} title<input name="title" required maxLength={160} defaultValue={entry?.title} /></label>
    {tool.date && <label>{tool.date}<input name="date" type="date" required={slug === 'countdown'} defaultValue={entry?.event_date ?? ''} /></label>}
    {tool.value && <label>{tool.value}<input name="value" maxLength={120} defaultValue={entry?.entry_value} /></label>}
    {tool.link && <label>{tool.link}<input name="url" type="url" maxLength={1000} defaultValue={entry?.url} /></label>}
    {tool.details && <label>{tool.details}<textarea name="details" rows={4} maxLength={6000} defaultValue={entry?.details} /></label>}
    {state.error && <p role="alert">{state.error}</p>}
    {state.saved && !pending && <p role="status">Entry saved.</p>}
    <button disabled={pending}>{pending ? 'Saving…' : entry ? 'Save changes' : `Add ${tool.item.toLowerCase()}`}</button>
  </form>;
}
