'use client';

import { useActionState, useState } from 'react';
import { restoreBackup } from './actions';

export default function BackupForm() {
  const [state, action, pending] = useActionState(restoreBackup, {});
  const [preview, setPreview] = useState('');
  return <form className="fields" action={action}>
    <p className="muted">Restore adds missing entries and keeps your current records. The original planner’s backup uses a different format.</p>
    <label>Choose backup file<input name="backup" type="file" accept=".json,application/json" required onChange={async event => {
      const file = event.target.files?.[0];
      setPreview('');
      if (!file || file.size > 750_000) return;
      try {
        const data = JSON.parse(await file.text());
        if (data.format === 'ucc-gem-workspace' && data.version === 1 && Array.isArray(data.entries) && Array.isArray(data.tasks)) {
          setPreview(`${data.entries.length} planner entries and ${data.tasks.length} personal tasks found.`);
        }
      } catch {
        setPreview('');
      }
    }} /></label>
    {preview && <p role="status">{preview}</p>}
    <label className="backup-confirm"><input name="confirm" type="checkbox" required />Add these records to my account</label>
    <button disabled={pending || !preview}>{pending ? 'Restoring…' : 'Restore backup'}</button>
    {state.error && <p role="alert">{state.error}</p>}
    {typeof state.added === 'number' && <p role="status">Added {state.added} {state.added === 1 ? 'record' : 'records'}.</p>}
  </form>;
}
