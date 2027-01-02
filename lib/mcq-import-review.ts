import { type DatabaseQuery } from "./db";
import { contentKey, courseForDraft, type ImportDraft, type ImportMetadata } from "./mcq-import";
import { questionDraft } from "./mcq";

export const usableDraft = (draft: ImportDraft) =>
  questionDraft.safeParse(draft).success &&
  !draft.issues?.length && !draft.candidateImageIds?.length;

export function reviewKeys(drafts: ImportDraft[], legacyCourse: string) {
  const counts = new Map<string, number>();
  for (const draft of drafts) {
    const courseId = courseForDraft(draft, legacyCourse);
    if (!courseId) continue;
    const key = contentKey(draft, courseId);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export async function existingImportKeys(run: DatabaseQuery, cohortId: string, drafts: ImportDraft[], legacyCourse: string) {
  const courses = [...new Set(drafts.map(q => courseForDraft(q, legacyCourse)).filter((id): id is string => !!id))];
  if (!courses.length) return new Set<string>();
  const existing = await run<{ course_id: string; stem: string; options: string[] }>(
    `SELECT q.course_id,r.stem,r.options FROM mcq_questions q
       JOIN mcq_revisions r ON r.id=q.current_revision
       WHERE q.cohort_id=$1 AND q.course_id=ANY($2::uuid[])`,
    [cohortId, courses],
  );
  return new Set(existing.map(q => contentKey(q,q.course_id)));
}

export function resolvedImages(metadata: ImportMetadata | undefined, ids: string[]) {
  const byId = new Map((metadata?.images ?? []).map(image => [image.id,image.dataUri]));
  return [...new Set(ids)].map(id => byId.get(id)).filter((uri): uri is string => !!uri);
}
