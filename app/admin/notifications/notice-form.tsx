'use client';

import { Check, Send } from 'lucide-react';
import { useActionState } from 'react';
import { publishAdminNotice, type ActionFeedback } from '../actions';

export function NoticeForm({
  cohorts,
}: {
  cohorts: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<ActionFeedback, FormData>(publishAdminNotice, {});

  return (
    <form action={action} className="adm-form">
      {cohorts.length > 1 ? (
        <label className="adm-field">
          <span>Target cohort</span>
          <select name="cohort" required defaultValue={cohorts[0]?.id ?? ''}>
            {cohorts.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
      ) : (
        <input type="hidden" name="cohort" value={cohorts[0]?.id ?? ''} />
      )}

      <label className="adm-field">
        <span>Headline</span>
        <input
          name="title"
          required
          minLength={2}
          maxLength={160}
          placeholder="e.g. Updated anatomy tutorial venue"
        />
      </label>

      <label className="adm-field">
        <span>Message</span>
        <textarea
          name="details"
          rows={4}
          maxLength={4000}
          placeholder="Write the announcement details students should see…"
        />
      </label>

      {state.error && <p role="alert" className="adm-field-msg is-error">{state.error}</p>}
      {state.success && (
        <p role="status" className="adm-field-msg is-ok">
          <Check size={14} aria-hidden />
          <span>{state.success}</span>
        </p>
      )}

      <button type="submit" className="adm-btn-primary adm-full-btn" disabled={pending}>
        <Send size={15} aria-hidden />
        <span>{pending ? 'Publishing…' : 'Publish notification'}</span>
      </button>
    </form>
  );
}
