'use client';

import { useActionState, useState } from 'react';
import { legacyPreview } from '../../lib/legacy-backup';
import { restoreBackup } from './actions';

export default function BackupForm() {
  const [state, action, pending] = useActionState(restoreBackup, {});
  const [preview, setPreview] = useState('');
  const [payload, setPayload] = useState('');
  const [message,setMessage] = useState('');
  return <form className="fields" action={action}>
    <p className="muted">Import a Saint Alice backup or supported records from the original planner’s version 2 backup. Your current records are kept.</p>
    <label>Choose backup file<input type="file" accept=".json,application/json" required onChange={async event => {
      const file = event.target.files?.[0];
      setPreview('');
      setPayload('');
      setMessage('');
      if (!file) return;
      if (file.size > 25_000_000) { setMessage('This backup is too large to preview.');return; }
      try {
        const source = JSON.parse(await file.text());
        if (event.target.files?.[0] !== file) return;
        const legacy = legacyPreview(source);
        const data = legacy?.document ?? source;
        if (!data || data.format !== 'ucc-gem-workspace' || data.version !== 1 ||
            !Array.isArray(data.entries) || !Array.isArray(data.tasks)) {
          setMessage('Choose a Saint Alice backup or an original planner version 2 backup.');return;
        }
        const text = JSON.stringify(data);
        if (new Blob([text]).size > 750_000 || data.entries.length > 2000 || data.tasks.length > 2000) {
          setMessage('The records in this backup exceed the current import limit.');return;
        }
        setPayload(text);
        setPreview(`${data.entries.length} planner ${data.entries.length === 1 ? 'entry' : 'entries'} and ${data.tasks.length} personal ${data.tasks.length === 1 ? 'task' : 'tasks'} found.`);
        if (legacy) setMessage(`Original profile and settings are excluded. ${legacy.skipped + legacy.excluded} unsupported records and ${legacy.attachments} file ${legacy.attachments === 1 ? 'attachment' : 'attachments'} will be skipped.`);
      } catch {
        setMessage('This file is not readable JSON.');
      }
    }} /></label>
    <input name="convertedBackup" type="hidden" value={payload} />
    {preview && <p role="status">{preview}</p>}
    {message && <p className="muted">{message}</p>}
    <label className="backup-confirm"><input name="confirm" type="checkbox" required />These records belong to me. Add them to my account.</label>
    <button disabled={pending || !payload}>{pending ? 'Restoring…' : 'Restore backup'}</button>
    {state.error && <p role="alert">{state.error}</p>}
    {typeof state.added === 'number' && <p role="status">Added {state.added} {state.added === 1 ? 'record' : 'records'}.</p>}
  </form>;
}
