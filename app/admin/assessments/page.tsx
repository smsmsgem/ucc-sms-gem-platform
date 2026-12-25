import { serverTime, finalizeExpired } from "../../../lib/mcq-server";
import { query, transaction } from "../../../lib/db";
import { requireRole } from "../../../lib/session";
import { AssessmentForm } from "./form";
import { changeAssessment } from "./actions";
import "../../exam-prep/exam.css";
export default async function Assessments() {
  const a = await requireRole("admin");
  const scope = [a.cohort_id, a.role === "super_admin"];
  await transaction((run) =>
    finalizeExpired(run, a.cohort_id, a.role === "super_admin"),
  );
  const courses = await query<{ id: string; name: string; module: string }>(
    "SELECT id,name,module FROM class_courses WHERE cohort_id=$1 OR $2::boolean ORDER BY name",
    scope,
  );
  const questions = await query<{
    id: string;
    course_id: string;
    stem: string;
  }>(
    "SELECT r.id,q.course_id,r.stem FROM mcq_questions q JOIN mcq_revisions r ON r.id=q.current_revision WHERE (q.cohort_id=$1 OR $2::boolean) AND q.status='published' ORDER BY q.created_at",
    scope,
  );
  const assessments = await query<{
    id: string;
    title: string;
    state: string;
    opens_at: Date;
    closes_at: Date;
    results_released: boolean;
    duration_minutes: number;
    grading: string;
    attempts_allowed: number;
    pass_mark: number;
  }>(
    "SELECT * FROM mcq_assessments WHERE cohort_id=$1 OR $2::boolean ORDER BY created_at DESC",
    scope,
  );
  const reports = await query<{
    assessment_id: string;
    submitted: string;
    total: string;
    average: string | null;
  }>(
    `SELECT assessment_id,count(*) AS total,count(submitted_at) AS submitted,round(avg(100.0*score/jsonb_array_length(questions)),1)::text AS average FROM mcq_attempts WHERE assessment_id IS NOT NULL AND (cohort_id=$1 OR $2::boolean) GROUP BY assessment_id`,
    scope,
  );
  return (
    <div className="adm-page exam">
      <h1>Live assessments</h1>
      <a className="exam-link" href="/admin/assessments/export">
        Export aggregate report
      </a>
      <p>
        Settings and question revisions are fixed when a draft is created.
        Results stay private until you release them after closing.
      </p>
      <details className="exam-card">
        <summary>Create assessment</summary>
        <AssessmentForm courses={courses} questions={questions} />
      </details>
      {assessments.map((s) => {
        const report = reports.find((r) => r.assessment_id === s.id);
        return (
          <section className="exam-card" key={s.id}>
            <h2>{s.title}</h2>
            <p>
              {s.state} · {s.duration_minutes} minutes · {s.attempts_allowed}{" "}
              attempt(s) · {s.pass_mark}% pass · {s.grading} marking
            </p>
            <p>
              {new Date(s.opens_at).toLocaleString('en-GB',{timeZone:'Africa/Accra'})} to{" "}
              {new Date(s.closes_at).toLocaleString('en-GB',{timeZone:'Africa/Accra'})}
            </p>
            <p>
              {report?.total ?? 0} started · {report?.submitted ?? 0} submitted
              · Average {report?.average ?? "—"}%
            </p>
            <form action={changeAssessment} className="exam-actions">
              <input type="hidden" name="id" value={s.id} />
              {s.state === "draft" && (
                <button name="action" value="publish">
                  Publish assessment
                </button>
              )}
              {s.state === "published" && (
                <button name="action" value="close">
                  Close assessment
                </button>
              )}
              {(s.state === "closed" ||
                new Date(s.closes_at).getTime() <= serverTime()) &&
                !s.results_released && (
                  <button name="action" value="release">
                    Release results
                  </button>
                )}
              {s.results_released && <span>Results released</span>}
            </form>
          </section>
        );
      })}
      {!assessments.length && <p>No assessments yet.</p>}
    </div>
  );
}
