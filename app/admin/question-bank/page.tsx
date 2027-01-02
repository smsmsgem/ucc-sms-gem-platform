import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import Link from "next/link";
import { query } from "../../../lib/db";
import { ensureStarterExamModules } from "../../../lib/exam-seed";
import { contentKey, courseForDraft, type ImportDraft, type ImportMetadata } from "../../../lib/mcq-import";
import { existingImportKeys, reviewKeys, usableDraft } from "../../../lib/mcq-import-review";
import { requireRole } from "../../../lib/session";
import { BankWorkspace } from "./bank-workspace";
import { bankFilters, loadMcqBank } from "../../../lib/mcq-bank";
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
  searchParams: Promise<{ import?: string; search?: string; course?: string; assessment?: string; importer?: string }>;
}) {
  const admin = await requireRole("admin");
  await ensureStarterExamModules(admin.cohort_id, admin.id);
  const scope = [admin.cohort_id, admin.role === "super_admin"];
  const param = await searchParams;
  const search = (param.search ?? "").slice(0, 100);
  const courseFilter = (param.course ?? "").slice(0, 36);

  const filters = bankFilters(new URLSearchParams({ search, course: courseFilter }));
  const [courses, initial] = await Promise.all([
    query<Course>("SELECT id,name,module,cohort_id FROM class_courses WHERE cohort_id=$1 OR $2::boolean ORDER BY module,name", scope),
    loadMcqBank(admin, filters),
  ]);
  const importerOpen = param.importer === "1" || param.assessment === "1" || !!param.import;

  let imported:
    | {
        course_id: string;
        source: string;
        drafts: ImportDraft[];
        extracted_text: string;
        cohort_id: string;
        metadata: ImportMetadata;
      }
    | undefined;
  if (param.import && /^[\da-f-]{36}$/i.test(param.import)) {
    [imported] = await query<{
      course_id: string;
      source: string;
      drafts: ImportDraft[];
      extracted_text: string;
      cohort_id: string;
      metadata: ImportMetadata;
    }>(
      `SELECT i.*,c.cohort_id FROM mcq_imports i JOIN class_courses c ON c.id=i.course_id
       WHERE i.id=$1 AND i.owner_id=$2 AND (c.cohort_id=$3 OR $4::boolean)`,
      [param.import, admin.id, ...scope],
    );
  }

  const batchCounts = imported ? reviewKeys(imported.drafts, imported.course_id) : new Map<string,number>();
  const existingKeys = imported ? await existingImportKeys(query, imported.cohort_id, imported.drafts, imported.course_id) : new Set<string>();
  const importedCourses = courses.filter(c => c.cohort_id === imported?.cohort_id);
  const ready = (draft: ImportDraft) => {
    const id = courseForDraft(draft, imported!.course_id);
    return !!id && importedCourses.some(c => c.id === id) && usableDraft(draft);
  };
  const readyCount = imported ? imported.drafts.filter(draft => {
    const id = courseForDraft(draft, imported!.course_id);
    if (!id || !ready(draft)) return false;
    const key = contentKey(draft,id);
    return batchCounts.get(key) === 1 && !existingKeys.has(key);
  }).length : 0;
  const needCorrectionCount = imported ? imported.drafts.filter(draft => !ready(draft)).length : 0;
  const history = importerOpen ? await query<{ id: string; source: string; item_count: number; saved_count: number; assessment_only: boolean }>(
    `SELECT i.id,i.source,jsonb_array_length(i.drafts)::int AS item_count,
       (SELECT count(*)::int FROM mcq_questions q WHERE q.import_id=i.id) AS saved_count,
       COALESCE((i.metadata->>'assessmentOnly')::boolean,false) AS assessment_only
       FROM mcq_imports i JOIN class_courses c ON c.id=i.course_id
       WHERE i.owner_id=$1 AND (c.cohort_id=$2 OR $3::boolean) ORDER BY i.created_at DESC LIMIT 12`, [admin.id,...scope]) : [];
  const assessmentOnly = param.assessment === "1" || imported?.metadata?.assessmentOnly === true;

  return (
    <div className="adm-page qb-page">
      {/* Universal Importer */}
      {importerOpen && !imported && <section id="importer" className="qb-panel">
        <div className="qb-panel-head">
          <div>
            <h2>Universal Importer</h2>
            <p className="qb-muted-note">
              Import tagged questions from Word, PDF, text, Markdown or JSON. Review and save them to the correct module and discipline.
            </p>
          </div>
          <Link href="/admin/question-bank" className="ex-ghost-btn"><X size={16}/> Close</Link>
        </div>

        <ImportForm courses={courses} assessmentOnly={param.assessment === "1"} />

        <details className="qb-disclosure">
          <summary>Supported text format example</summary>
          <pre className="qb-code-sample">
            {
              "MODULE: Musculoskeletal\nDISCIPLINE: Anatomy\n\n1. Question text\nA. First choice\nB. Second choice\nAnswer: B\nExplanation: Source rationale."
            }
          </pre>
        </details>
        {!!history.length && <details className="qb-disclosure">
          <summary>Recent imports — reopen a saved review</summary>
          <div className="qb-import-history">
            {history.map(item => <Link className="ex-ghost-btn" key={item.id} href={"/admin/question-bank?import="+item.id+(item.assessment_only ? "&assessment=1":"")}>
              {item.source} · {item.saved_count}/{item.item_count} saved
            </Link>)}
          </div>
        </details>}
      </section>}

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
              assessmentOnly={assessmentOnly}
            />
          )}

          {imported.metadata?.warnings?.map((warning,index) => <p className="qb-muted-note" key={index}>{warning}</p>)}
          <details className="qb-disclosure">
            <summary>Extracted source text</summary>
            <pre className="qb-code-sample qb-source-pre">
              {imported.extracted_text}
            </pre>
          </details>

          <div className="qb-review-items">
            {imported.drafts.map((draft, i) => {
              const mappedCourse = courseForDraft(draft, imported.course_id);
              const valid = ready(draft);
              const key = mappedCourse ? contentKey(draft,mappedCourse) : "";
              const isBankDup = existingKeys.has(key);
              const isBatchDup = (batchCounts.get(key) ?? 0) > 1;
              const ids = new Set([...(draft.imageIds ?? []), ...(draft.candidateImageIds ?? [])]);
              const sourceImages = (imported.metadata?.images ?? []).filter(image => ids.has(image.id));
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
                        Question {draft.sourceNumber ?? i + 1} ·{" "}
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
                    {(draft.module || draft.discipline) && <p className="qb-muted-note">Source category: {draft.module || "No module"} / {draft.discipline || "No discipline"}</p>}
                    {!mappedCourse && <p className="ex-alert">Choose an existing module and discipline for this question.</p>}
                    {draft.issues?.map((issue,index) => <p className="qb-muted-note" key={index}>{issue}</p>)}
                    <QuestionForm
                      courses={importedCourses}
                      course={mappedCourse ?? undefined}
                      initial={{ ...draft, practice_enabled: !assessmentOnly }}
                      sourceImages={sourceImages}
                      selectedImageIds={draft.imageIds}
                      requireImageReview={!!draft.candidateImageIds?.length}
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

      <BankWorkspace initial={initial} initialFilters={filters} preferenceKey={"gem-mcq-bank-"+admin.id} assessmentOnly={param.assessment === "1"} />
    </div>
  );
}
