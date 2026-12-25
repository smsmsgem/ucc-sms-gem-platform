import { query } from "../../../lib/db";
import { requireRole } from "../../../lib/session";
import { questionDraft, type DraftQuestion } from "../../../lib/mcq";
import {
  ImportForm,
  QuestionForm,
  SaveImportDraftsForm,
  type Course,
} from "./forms";
import { archiveQuestion } from "./actions";
import "../../exam-prep/exam.css";
export default async function Bank({
  searchParams,
}: {
  searchParams: Promise<{ import?: string; search?: string; course?: string }>;
}) {
  const admin = await requireRole("admin");
  const scope = [admin.cohort_id, admin.role === "super_admin"];
  const param = await searchParams;
  const courses = await query<Course>(
    "SELECT id,name,module FROM class_courses WHERE cohort_id=$1 OR $2::boolean ORDER BY name",
    scope,
  );
  const search = (param.search ?? "").slice(0, 100);
  const courseFilter = (param.course ?? "").slice(0, 36);
  const questions = await query<
    DraftQuestion & {
      id: string;
      course_id: string;
      topic: string;
      source: string;
      status: string;
      practice_enabled: boolean;
    }
  >(
    `SELECT q.*,r.stem,r.options,r.answer,r.explanation FROM mcq_questions q JOIN mcq_revisions r ON r.id=q.current_revision WHERE (q.cohort_id=$1 OR $2::boolean) AND ($3='' OR r.stem ILIKE '%'||$3||'%' OR q.topic ILIKE '%'||$3||'%') AND ($4='' OR q.course_id::text=$4) ORDER BY q.created_at DESC LIMIT 200`,
    [...scope, search, courseFilter],
  );
  let imported:
    | {
        course_id: string;
        source: string;
        drafts: DraftQuestion[];
        extracted_text: string;
      }
    | undefined;
  if (param.import && /^[\da-f-]{36}$/i.test(param.import))
    [imported] = await query<{
      course_id: string;
      source: string;
      drafts: DraftQuestion[];
      extracted_text: string;
    }>(
      `SELECT i.* FROM mcq_imports i JOIN class_courses c ON c.id=i.course_id WHERE i.id=$1 AND i.owner_id=$2 AND (c.cohort_id=$3 OR $4::boolean)`,
      [param.import, admin.id, ...scope],
    );
  const stemKey = (stem: string) =>
    stem.trim().replace(/\s+/g, " ").toLowerCase();
  const batchCounts = new Map<string, number>();
  for (const draft of imported?.drafts ?? []) {
    const key = stemKey(draft.stem);
    batchCounts.set(key, (batchCounts.get(key) ?? 0) + 1);
  }
  const bankMatches = imported
    ? await query<{ key: string }>(
        `SELECT DISTINCT lower(trim(regexp_replace(r.stem, '[[:space:]]+', ' ', 'g'))) AS key
     FROM mcq_questions q JOIN mcq_revisions r ON r.id=q.current_revision
     WHERE q.course_id=$1 AND lower(trim(regexp_replace(r.stem, '[[:space:]]+', ' ', 'g')))=ANY($2::text[])`,
        [imported.course_id, [...batchCounts.keys()]],
      )
    : [];
  const existingStems = new Set(bankMatches.map((row) => row.key));
  return (
    <div className="adm-page exam">
      <header>
        <p className="adm-eyebrow">Exam Prep administration</p>
        <h1>Question Bank</h1>
        <p>
          Review each answer before publishing. Published revisions used in
          exams remain unchanged.
        </p>
      </header>
      <section className="exam-card">
        <h2>Import questions</h2>
        <ImportForm courses={courses} />
        <details>
          <summary>Text format example</summary>
          <pre>
            {
              "1. Which number is even?\nA. Three\nB. Four\nAnswer: B\nExplanation: Four is divisible by two."
            }
          </pre>
        </details>
      </section>
      {imported && (
        <section>
          <h2>Review {imported.source}</h2>
          <p>
            {imported.drafts.length} extracted ·{" "}
            {
              imported.drafts.filter(
                (draft) => !questionDraft.safeParse(draft).success,
              ).length
            }{" "}
            need correction
          </p>
          <details>
            <summary>Extracted source text</summary>
            <pre className="exam-source">{imported.extracted_text}</pre>
          </details>
          {param.import && <SaveImportDraftsForm importId={param.import} />}
          {imported.drafts.map((draft, i) => (
            <details className="exam-card" key={i}>
              <summary>
                Question {i + 1} ·{" "}
                {questionDraft.safeParse(draft).success
                  ? "Ready for review"
                  : "Needs correction"}
                {existingStems.has(stemKey(draft.stem))
                  ? " · Possible duplicate in bank"
                  : ""}
                {(batchCounts.get(stemKey(draft.stem)) ?? 0) > 1
                  ? " · Repeated in this import"
                  : ""}
              </summary>
              <QuestionForm
                courses={courses}
                course={imported.course_id}
                initial={draft}
                source={imported.source}
                importId={param.import}
                position={i}
              />
            </details>
          ))}
        </section>
      )}
      <details className="exam-card">
        <summary>Add a question</summary>
        <QuestionForm courses={courses} />
      </details>
      <h2>Saved questions ({questions.length})</h2>
      <form className="exam-form">
        <label>
          Search bank
          <input name="search" defaultValue={search} maxLength={100} />
        </label>
        <label>
          Filter course
          <select
            name="course"
            aria-label="Filter course"
            defaultValue={courseFilter}
          >
            <option value="">All courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <button>Search questions</button>
      </form>
      <p>
        Showing up to 200 matches. Narrow your search to find older questions.
      </p>
      {questions.map((q) => (
        <details className="exam-card" key={q.id}>
          <summary>
            {q.stem.slice(0, 130)} · {q.status} ·{" "}
            {q.practice_enabled ? "Practice" : "Assessment only"}
          </summary>
          <QuestionForm
            courses={courses}
            course={q.course_id}
            id={q.id}
            initial={q}
            source={q.source}
          />
          <form action={archiveQuestion}>
            <input name="id" type="hidden" value={q.id} />
            <button>Archive question</button>
          </form>
        </details>
      ))}
      {!questions.length && (
        <p>No questions yet. Import a document or add your first question.</p>
      )}
    </div>
  );
}
