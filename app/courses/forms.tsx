'use client';

import { useActionState } from 'react';
import { materialKinds } from '../../lib/course-kinds';
import { createCourse, saveMaterial } from './actions';

export function CourseForm({ cohorts }: { cohorts: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createCourse, {});
  return <form action={action} className="fields">
    <label>Cohort<select name="cohort" required defaultValue={cohorts.length===1 ? cohorts[0].id : ''}>
      <option value="" disabled>Choose a cohort</option>{cohorts.map(cohort => <option key={cohort.id} value={cohort.id}>{cohort.name}</option>)}
    </select></label>
    <label>Module<input name="module" maxLength={120} required /></label>
    <label>Course name<input name="name" maxLength={120} required /></label>
    <button disabled={pending}>Create course</button>
    {state.error && <p role="alert">{state.error}</p>}{state.saved && <p role="status">Course created.</p>}
  </form>;
}

export function MaterialForm({ course, publish }: { course: string; publish: boolean }) {
  const [state, action, pending] = useActionState(saveMaterial, {});
  return <form action={action} className="fields">
    <input type="hidden" name="course" value={course} />
    {publish && <label>Visibility<select name="scope" defaultValue="personal">
      <option value="personal">Private to me</option><option value="cohort">Publish to this cohort</option>
    </select></label>}
    <label>Category<select name="kind" defaultValue="reading">
      {materialKinds.map(([kind,label]) => <option key={kind} value={kind}>{label}</option>)}
    </select></label>
    <label>Material title<input name="title" required maxLength={160} /></label>
    <label>Folder (optional)<input name="folder" maxLength={100} /></label>
    <label>Notes<textarea name="details" rows={3} maxLength={6000} /></label>
    <label>Web link (optional)<input name="url" type="url" maxLength={1000} /></label>
    <label>Attachment (optional)<input name="file" type="file" accept="application/pdf,image/png,image/jpeg" /></label>
    <p className="muted text-sm">PDF, PNG or JPEG, up to 3 MB. Upload materials you have permission to use.</p>
    <button disabled={pending}>Save material</button>
    {state.error && <p role="alert">{state.error}</p>}{state.saved && <p role="status">Material saved.</p>}
  </form>;
}
