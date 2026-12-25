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
  const courses = await query<{ id: string; name: string; available: number }>(
    "SELECT c.id,c.name,(SELECT count(*)::integer FROM mcq_questions q WHERE q.course_id=c.id AND q.cohort_id=c.cohort_id AND q.status='published' AND q.practice_enabled) AS available FROM class_courses c WHERE c.cohort_id=$1 ORDER BY c.name",
    [a.cohort_id],
  );
  const topics = await query<{ topic: string }>(
    "SELECT DISTINCT topic FROM mcq_questions WHERE cohort_id=$1 AND status='published' AND practice_enabled AND topic<>'' ORDER BY topic",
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
  }>(
    "SELECT id,title,duration_minutes,attempts_allowed,opens_at,closes_at,grading,pass_mark FROM mcq_assessments WHERE cohort_id=$1 AND state='published' AND closes_at>now() ORDER BY opens_at",
    [a.cohort_id],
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
          <p>Build confidence one question at a time.</p>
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
                <p>
                  {s.duration_minutes} minutes · {s.attempts_allowed} attempt(s)
                  · {s.pass_mark}% pass
                </p>
                <p>
                  {s.grading === "negative"
                    ? "+1 correct, −1 wrong, 0 unanswered"
                    : "+1 correct, 0 wrong or unanswered"}
                  . Results released by your admin.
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
                {new Date(s.opens_at).getTime() <= serverTime() ? (
                  <LiveStart id={s.id} />
                ) : (
                  <p>Not open yet</p>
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
                topics={topics.map((t) => t.topic)}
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
