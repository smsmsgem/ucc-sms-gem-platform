import { serverTime } from "../../lib/mcq-server";
import Link from "next/link";
import { Shell } from "../shell";
import { query } from "../../lib/db";
import { requireApprovedAccount } from "../../lib/session";
import { StartForm, LiveStart } from "./forms";
import "./exam.css";
export default async function ExamPrep({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const a = await requireApprovedAccount();
  const { tab = "practice" } = await searchParams;
  const courses = await query<{
    id: string;
    name: string;
    module: string;
    available: number;
  }>(
    "SELECT c.id,c.name,c.module,(SELECT count(*)::integer FROM mcq_questions q WHERE q.course_id=c.id AND q.cohort_id=c.cohort_id AND q.status='published' AND q.practice_enabled) AS available FROM class_courses c WHERE c.cohort_id=$1 ORDER BY c.name",
    [a.cohort_id],
  );
  const topics = await query<{ course_id: string; topic: string }>(
    "SELECT DISTINCT course_id,topic FROM mcq_questions WHERE cohort_id=$1 AND status='published' AND practice_enabled AND topic<>'' ORDER BY topic",
    [a.cohort_id],
  );
  const live = await query<{
    id: string;
    title: string;
    duration_minutes: number;
    attempts_allowed: number;
    opens_at: Date;
    closes_at: Date;
    grading: string;
    pass_mark: number;
    module: string;
    discipline: string;
    attempts_used: number;
    resume_id: string | null;
    last_attempt_id: string | null;
    results_released: boolean;
    closed: boolean;
  }>(
    `SELECT s.id,s.title,s.duration_minutes,s.attempts_allowed,s.opens_at,s.closes_at,s.grading,s.pass_mark,
       c.module,c.name AS discipline,s.results_released,
       (s.state='closed' OR s.closes_at<=now()) AS closed,
       (SELECT t.id FROM mcq_attempts t WHERE t.assessment_id=s.id AND t.owner_id=$2 AND t.cohort_id=$1
        ORDER BY t.started_at DESC LIMIT 1) AS last_attempt_id,
       (SELECT count(*)::integer FROM mcq_attempts t WHERE t.assessment_id=s.id AND t.owner_id=$2 AND t.cohort_id=$1) AS attempts_used,
       (SELECT t.id FROM mcq_attempts t WHERE t.assessment_id=s.id AND t.owner_id=$2 AND t.cohort_id=$1
        AND t.submitted_at IS NULL AND t.deadline>now() ORDER BY t.started_at DESC LIMIT 1) AS resume_id
     FROM mcq_assessments s JOIN class_courses c ON c.id=s.course_id
     WHERE s.cohort_id=$1 AND s.state IN ('published','closed')
       AND ((s.state='published' AND s.closes_at>now()) OR EXISTS (
         SELECT 1 FROM mcq_attempts t WHERE t.assessment_id=s.id AND t.owner_id=$2 AND t.cohort_id=$1
       ))
     ORDER BY (s.state='published' AND s.closes_at>now()) DESC,s.opens_at DESC`,
    [a.cohort_id, a.id],
  );
  const history = await query<{
    id: string;
    title: string;
    mode: string;
    submitted_at: Date | null;
    started_at: Date;
  }>(
    "SELECT id,title,mode,submitted_at,started_at FROM mcq_attempts WHERE owner_id=$1 AND cohort_id=$2 ORDER BY started_at DESC LIMIT 30",
    [a.id, a.cohort_id],
  );
  return (
    <Shell role={a.role} examPage>
      <div className="exam">
        <header>
          <p className="eyebrow">Your study space</p>
          <h1>Exam Prep</h1>
        </header>
        <nav className="exam-tabs" aria-label="Exam Prep">
          <Link
            href="?tab=practice"
            aria-current={tab === "practice" ? "page" : undefined}
          >
            Practice
          </Link>
          <Link
            href="?tab=exams"
            aria-current={tab === "exams" ? "page" : undefined}
          >
            Practice Exams
          </Link>
          <Link
            href="?tab=live"
            aria-current={tab === "live" ? "page" : undefined}
          >
            Live Assessments
          </Link>
        </nav>
        {tab === "live" ? (
          <section>
            <h2>Class assessments</h2>
            {live.map((s) => (
              <article className="exam-card" key={s.id}>
                <h3>{s.title}</h3>
                <p className="exam-meta">
                  {s.module} · {s.discipline}
                </p>
                <p>
                  {s.duration_minutes} minutes · {s.attempts_used} of{" "}
                  {s.attempts_allowed} attempts used · {s.pass_mark}% pass
                </p>
                <p>
                  {s.grading === "negative"
                    ? "+1 correct, −1 wrong, 0 unanswered"
                    : "+1 correct, 0 wrong or unanswered"}
                  .{" "}
                  {s.results_released
                    ? "Results released."
                    : "Results pending release."}
                </p>
                <p>
                  Opens{" "}
                  {new Date(s.opens_at).toLocaleString("en-GB", {
                    timeZone: "Africa/Accra",
                  })}{" "}
                  · Closes{" "}
                  {new Date(s.closes_at).toLocaleString("en-GB", {
                    timeZone: "Africa/Accra",
                  })}{" "}
                  (Ghana)
                </p>
                {s.closed ? (
                  <p>Assessment closed</p>
                ) : new Date(s.opens_at).getTime() <= serverTime() ? (
                  s.resume_id ? (
                    <Link href={`/exam-prep/${s.resume_id}`}>
                      Resume assessment
                    </Link>
                  ) : s.attempts_used < s.attempts_allowed ? (
                    <LiveStart id={s.id} />
                  ) : (
                    <p>All attempts used</p>
                  )
                ) : (
                  <p>Not open yet</p>
                )}
                {s.last_attempt_id && (s.closed || !s.resume_id) && (
                  <Link href={`/exam-prep/${s.last_attempt_id}`}>
                    {s.results_released
                      ? "Review last result"
                      : "View last attempt"}
                  </Link>
                )}
              </article>
            ))}
            {!live.length && (
              <div className="exam-card">
                No live assessments are scheduled.
              </div>
            )}
          </section>
        ) : (
          <section className="exam-card">
            <h2>{tab === "exams" ? "Practice exam" : "MCQ practice"}</h2>
            <p>
              {tab === "exams"
                ? "Work against the clock. Answers and explanations appear after submission."
                : "Check each answer and read the explanation as you go."}
            </p>
            {courses.length ? (
              <StartForm
                courses={courses}
                topics={topics}
                mode={tab === "exams" ? "exam" : "practice"}
              />
            ) : (
              <p>Your class has no courses yet.</p>
            )}
          </section>
        )}
        <section className="exam-card">
          <h2>Recent sessions</h2>
          {history.map((s) => (
            <p key={s.id}>
              <Link href={"/exam-prep/" + s.id}>{s.title}</Link> ·{" "}
              {s.submitted_at ? "View result" : "Resume / view status"}
            </p>
          ))}
          {!history.length && <p>Your sessions will appear here.</p>}
        </section>
      </div>
    </Shell>
  );
}
