import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  FileEdit,
  Layers,
  Plus,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { query } from "../../../lib/db";
import { ensureStarterExamModules } from "../../../lib/exam-seed";
import { questionDraft, type DraftQuestion } from "../../../lib/mcq";
import { requireRole } from "../../../lib/session";
import { BankWorkspace, type BankQuestion } from "./bank-workspace";
import {
  ImportForm,
  QuestionForm,
  SaveImportDraftsForm,
  type Course,
} from "./forms";
import "../../exam-prep/exam.css";

export default async function Bank({
  searchParams,
}: {
  searchParams: Promise<{ import?: string; search?: string; course?: string; assessment?: string }>;
}) {
  const admin = await requireRole("admin");
  await ensureStarterExamModules(admin.cohort_id, admin.id);
  const scope = [admin.cohort_id, admin.role === "super_admin"];
  const param = await searchParams;
  const search = (param.search ?? "").slice(0, 100);
  const courseFilter = (param.course ?? "").slice(0, 36);

  const [courses, kpiRows, questions] = await Promise.all([
    query<Course>(
      "SELECT id,name,module FROM class_courses WHERE cohort_id=$1 OR $2::boolean ORDER BY module, name",
      scope,
    ),
    query<{
      total: number;
      published: number;
      draft: number;
      archived: number;
    }>(
      `SELECT
         count(*)::integer AS total,
         count(*) FILTER (WHERE status='published')::integer AS published,
         count(*) FILTER (WHERE status='draft')::integer AS draft,
         count(*) FILTER (WHERE status='archived')::integer AS archived
       FROM mcq_questions
       WHERE cohort_id=$1 OR $2::boolean`,
      scope,
    ),
    query<BankQuestion>(
      `SELECT q.id, q.course_id, q.topic, q.source, q.status, q.practice_enabled,
         c.name AS course_name, c.module AS module_name,
         r.stem, r.options, r.answer, r.explanation
       FROM mcq_questions q
       JOIN mcq_revisions r ON r.id=q.current_revision
       JOIN class_courses c ON c.id=q.course_id
       WHERE (q.cohort_id=$1 OR $2::boolean)
         AND ($3='' OR r.stem ILIKE '%'||$3||'%' OR q.topic ILIKE '%'||$3||'%')
         AND ($4='' OR q.course_id::text=$4)
       ORDER BY q.created_at DESC
       LIMIT 200`,
      [...scope, search, courseFilter],
    ),
  ]);

  const kpi = kpiRows[0] ?? { total: 0, published: 0, draft: 0, archived: 0 };
  const moduleCount = new Set(courses.map((c) => c.module)).size;

  let imported:
    | {
        course_id: string;
        source: string;
        drafts: DraftQuestion[];
        extracted_text: string;
      }
    | undefined;
  if (param.import && /^[\da-f-]{36}$/i.test(param.import)) {
    [imported] = await query<{
      course_id: string;
      source: string;
      drafts: DraftQuestion[];
      extracted_text: string;
    }>(
      `SELECT i.* FROM mcq_imports i JOIN class_courses c ON c.id=i.course_id
       WHERE i.id=$1 AND i.owner_id=$2 AND (c.cohort_id=$3 OR $4::boolean)`,
      [param.import, admin.id, ...scope],
    );
  }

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

  const readyCount = imported
    ? imported.drafts.filter((draft) => {
        const key = stemKey(draft.stem);
        return (
          questionDraft.safeParse(draft).success &&
          (batchCounts.get(key) ?? 0) === 1 &&
          !existingStems.has(key)
        );
      }).length
    : 0;
  const needCorrectionCount = imported
    ? imported.drafts.filter((draft) => !questionDraft.safeParse(draft).success)
        .length
    : 0;

  return (
    <div className="adm-page qb-page">
      <header className="qb-header">
        <div>
          <p className="adm-eyebrow">Exam Prep administration</p>
          <h1>Question Bank</h1>
          <p className="qb-header-sub">
            Import, review, and publish multiple-choice questions for Study
            Modules and Live Assessments. Published revisions used in past
            attempts stay locked for integrity.
          </p>
        </div>

        <div className="qb-header-actions">
          <a href="#importer" className="adm-btn-primary">
            <Upload size={15} aria-hidden />
            Universal Importer
          </a>
          <a href="#add-question" className="ex-ghost-btn">
            <Plus size={15} aria-hidden />
            Add Question
          </a>
          <Link href="/admin/assessments" className="ex-ghost-btn">
            <CalendarClock size={15} aria-hidden />
            Live Assessments
          </Link>
        </div>
      </header>

      {/* KPI Strip */}
      <section className="qb-kpi-grid" aria-label="Question bank overview">
        <div className="qb-kpi-card">
          <span className="qb-kpi-ico" aria-hidden>
            <BookOpen size={18} />
          </span>
          <div>
            <strong className="tabular">{kpi.total}</strong>
            <span>Total questions</span>
          </div>
        </div>
        <div className="qb-kpi-card">
          <span className="qb-kpi-ico is-ok" aria-hidden>
            <CheckCircle2 size={18} />
          </span>
          <div>
            <strong className="tabular">{kpi.published}</strong>
            <span>Published</span>
          </div>
        </div>
        <div className="qb-kpi-card">
          <span className="qb-kpi-ico is-warn" aria-hidden>
            <FileEdit size={18} />
          </span>
          <div>
            <strong className="tabular">{kpi.draft}</strong>
            <span>Drafts</span>
          </div>
        </div>
        <div className="qb-kpi-card">
          <span className="qb-kpi-ico" aria-hidden>
            <Layers size={18} />
          </span>
          <div>
            <strong className="tabular">
              {moduleCount} / {courses.length}
            </strong>
            <span>Modules / Disciplines</span>
          </div>
        </div>
      </section>

      {/* Universal Importer */}
      <section id="importer" className="qb-panel">
        <div className="qb-panel-head">
          <div>
            <h2>Universal Importer</h2>
            <p className="qb-muted-note">
              Upload a Word document, PDF, or text file—or paste formatted
              questions directly—to preview and verify before saving.
            </p>
          </div>
        </div>

        <ImportForm courses={courses} assessmentOnly={param.assessment === "1"} />

        <details className="qb-disclosure">
          <summary>Supported text format example</summary>
          <pre className="qb-code-sample">
            {
              "1. Which number is even?\nA. Three\nB. Four\nAnswer: B\nExplanation: Four is divisible by two."
            }
          </pre>
        </details>
      </section>

      {/* Active Import Review Stage */}
      {imported && (
        <section className="qb-panel is-review-stage" aria-label="Import review">
          <div className="qb-review-head">
            <div>
              <p className="adm-eyebrow">Import review stage</p>
              <h2>Review {imported.source}</h2>
              <p className="qb-muted-note">
                {imported.drafts.length} extracted · {readyCount} ready to save ·{" "}
                {needCorrectionCount} need correction
              </p>
            </div>
            <Link href="/admin/question-bank" className="ex-ghost-btn">
              Close preview
            </Link>
          </div>

          {param.import && (
            <SaveImportDraftsForm
              importId={param.import}
              readyCount={readyCount}
              assessmentOnly={param.assessment === "1"}
            />
          )}

          <details className="qb-disclosure">
            <summary>Extracted source text</summary>
            <pre className="qb-code-sample qb-source-pre">
              {imported.extracted_text}
            </pre>
          </details>

          <div className="qb-review-items">
            {imported.drafts.map((draft, i) => {
              const valid = questionDraft.safeParse(draft).success;
              const isBankDup = existingStems.has(stemKey(draft.stem));
              const isBatchDup = (batchCounts.get(stemKey(draft.stem)) ?? 0) > 1;
              return (
                <details
                  className={`qb-review-item${valid ? " is-valid" : " is-needs-fix"}`}
                  key={i}
                  open={!valid}
                >
                  <summary>
                    <span className="qb-review-sum-left">
                      {valid ? (
                        <CheckCircle2 size={16} className="qb-ico-ok" aria-hidden />
                      ) : (
                        <AlertTriangle
                          size={16}
                          className="qb-ico-warn"
                          aria-hidden
                        />
                      )}
                      <span>
                        Question {i + 1} ·{" "}
                        {valid ? "Ready for review" : "Needs correction"}
                        {isBankDup ? " · Possible duplicate in bank" : ""}
                        {isBatchDup ? " · Repeated in this import" : ""}
                      </span>
                    </span>
                    <span className="qb-review-preview">
                      {draft.stem.slice(0, 90)}
                      {draft.stem.length > 90 ? "…" : ""}
                    </span>
                  </summary>
                  <div className="qb-review-body">
                    <QuestionForm
                      courses={courses}
                      course={imported.course_id}
                      initial={{ ...draft, practice_enabled: param.assessment !== "1" }}
                      source={imported.source}
                      importId={param.import}
                      position={i}
                    />
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      )}

      {/* Manual Single-Question Authoring */}
      <details id="add-question" className="qb-panel qb-add-details">
        <summary className="qb-add-summary">
          <span className="qb-add-title">
            <Plus size={17} aria-hidden />
            Add a question
          </span>
          <span className="qb-muted-note">
            Author a single MCQ directly into a course
          </span>
        </summary>
        <div className="qb-add-body">
          <QuestionForm courses={courses} initial={{ practice_enabled: param.assessment !== "1" }} />
        </div>
      </details>

      {/* Modern Saved Questions Bank Workspace */}
      <BankWorkspace
        questions={questions}
        courses={courses}
        initialSearch={search}
        initialCourse={courseFilter}
      />

      {questions.length >= 200 && (
        <p className="qb-muted-note qb-limit-note">
          Showing the latest 200 matches. Use Search questions to narrow older
          items.
        </p>
      )}
    </div>
  );
}
