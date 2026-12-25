import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
} from "lucide-react";
import Link from "next/link";
import { query } from "../../lib/db";
import { ensureStarterExamModules } from "../../lib/exam-seed";
import { serverTime } from "../../lib/mcq-server";
import { requireApprovedAccount } from "../../lib/session";
import { ExamShell } from "./exam-shell";
import { LiveStart } from "./forms";
import { BookmarksRibbon, ModuleLibrary } from "./module-library";
import "./exam.css";

export default async function ExamPrep({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const a = await requireApprovedAccount();
  const { tab = "modules" } = await searchParams;
  await ensureStarterExamModules(a.cohort_id, a.id);

  const [courses, topics, bookmarkCountRow, live, history] = await Promise.all([
    query<{
      id: string;
      name: string;
      module: string;
      available: number;
    }>(
      `SELECT c.id, c.name, c.module,
        (SELECT count(*)::integer FROM mcq_questions q
         WHERE q.course_id=c.id AND q.cohort_id=c.cohort_id
           AND q.status='published' AND q.practice_enabled) AS available
       FROM class_courses c
       WHERE c.cohort_id=$1
       ORDER BY c.module, c.name`,
      [a.cohort_id],
    ),
    query<{ course_id: string; topic: string }>(
      `SELECT DISTINCT course_id, topic
       FROM mcq_questions
       WHERE cohort_id=$1 AND status='published' AND practice_enabled AND topic<>''
       ORDER BY topic`,
      [a.cohort_id],
    ),
    query<{ count: number }>(
      "SELECT count(*)::integer AS count FROM mcq_bookmarks WHERE owner_id=$1",
      [a.id],
    ),
    query<{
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
    ),
    query<{
      id: string;
      title: string;
      mode: string;
      score: number | null;
      question_count: number;
      submitted_at: Date | null;
      started_at: Date;
    }>(
      `SELECT id, title, mode, score,
         jsonb_array_length(questions) AS question_count,
         submitted_at, started_at
       FROM mcq_attempts
       WHERE owner_id=$1 AND cohort_id=$2
       ORDER BY started_at DESC
       LIMIT 16`,
      [a.id, a.cohort_id],
    ),
  ]);

  const moduleCount = new Set(courses.map((c) => c.module)).size;
  const totalQuestions = courses.reduce((sum, c) => sum + c.available, 0);
  const bookmarkCount = bookmarkCountRow[0]?.count ?? 0;
  const openLiveCount = live.filter((s) => !s.closed).length;
  const showLive = tab === "live";

  const activeSessions = history.filter((h) => !h.submitted_at);
  const completedSessions = history.filter((h) => !!h.submitted_at);

  return (
    <ExamShell role={a.role}>
      <div className="ex-page">
        {showLive ? (
          <section className="ex-live-section" aria-label="Live assessments">
            <div className="ex-page-bar">
              <div>
                <Link href="/exam-prep" className="ex-back-btn">
                  <ArrowLeft size={15} aria-hidden />
                  Back to Study Modules
                </Link>
                <h1 className="ex-page-title">Live Assessments</h1>
                <p className="ex-meta-line">
                  Timed class assessments published by your cohort administrators.
                </p>
              </div>
            </div>

            {live.length ? (
              <div className="ex-live-grid">
                {live.map((s) => {
                  const isOpen =
                    !s.closed &&
                    new Date(s.opens_at).getTime() <= serverTime();
                  return (
                    <article className="ex-live-card" key={s.id}>
                      <div className="ex-live-top">
                        <span className="ex-live-kicker">
                          {s.module} · {s.discipline}
                        </span>
                        <span
                          className={`ex-status-text${
                            s.closed
                              ? " is-muted"
                              : isOpen
                                ? " is-live"
                                : " is-upcoming"
                          }`}
                        >
                          {s.closed
                            ? "Closed"
                            : isOpen
                              ? "Open now"
                              : "Scheduled"}
                        </span>
                      </div>
                      <h3>{s.title}</h3>
                      <p className="ex-live-meta">
                        <span>{s.duration_minutes} min</span>
                        <span aria-hidden>·</span>
                        <span>
                          {s.attempts_used}/{s.attempts_allowed} attempts
                        </span>
                        <span aria-hidden>·</span>
                        <span>{s.pass_mark}% pass</span>
                        <span aria-hidden>·</span>
                        <span>
                          {s.grading === "negative"
                            ? "Negative marking (−1 wrong)"
                            : "Standard (+1 correct)"}
                        </span>
                      </p>
                      <p className="ex-live-window">
                        <Clock size={14} aria-hidden />
                        Opens{" "}
                        {new Date(s.opens_at).toLocaleString("en-GB", {
                          timeZone: "Africa/Accra",
                        })}{" "}
                        · Closes{" "}
                        {new Date(s.closes_at).toLocaleString("en-GB", {
                          timeZone: "Africa/Accra",
                        })}{" "}
                        (GMT)
                      </p>
                      <div className="ex-live-actions">
                        {s.closed ? (
                          <span className="ex-meta-line">Assessment closed</span>
                        ) : isOpen ? (
                          s.resume_id ? (
                            <Link
                              href={`/exam-prep/${s.resume_id}`}
                              className="adm-btn-primary"
                            >
                              Resume assessment
                            </Link>
                          ) : s.attempts_used < s.attempts_allowed ? (
                            <LiveStart id={s.id} />
                          ) : (
                            <span className="ex-meta-line">
                              All attempts used
                            </span>
                          )
                        ) : (
                          <span className="ex-meta-line">Not open yet</span>
                        )}
                        {s.last_attempt_id && (s.closed || !s.resume_id) && (
                          <Link
                            href={`/exam-prep/${s.last_attempt_id}`}
                            className="ex-ghost-btn"
                          >
                            {s.results_released
                              ? "Review last result"
                              : "View last attempt"}
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="ex-empty-card">
                <CalendarClock size={26} aria-hidden />
                <h3>No live assessments scheduled</h3>
                <p>
                  When your cohort publishes a timed assessment, it will appear
                  here.
                </p>
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Compact header — no hero card; Study Modules open immediately */}
            <header className="ex-page-bar">
              <div className="ex-page-bar-copy">
                <h1 className="ex-page-title">Study Modules</h1>
                <p className="ex-meta-line">
                  <span>
                    {moduleCount} {moduleCount === 1 ? "module" : "modules"}
                  </span>
                  <span aria-hidden>·</span>
                  <span>
                    {courses.length}{" "}
                    {courses.length === 1 ? "discipline" : "disciplines"}
                  </span>
                  <span aria-hidden>·</span>
                  <span>
                    {totalQuestions}{" "}
                    {totalQuestions === 1 ? "question" : "questions"}
                  </span>
                  <BookmarksRibbon count={bookmarkCount} />
                </p>
              </div>

              <Link href="/exam-prep?tab=live" className="ex-ghost-btn ex-live-pill-link">
                <CalendarClock size={15} aria-hidden />
                <span>Live Assessments</span>
                {openLiveCount > 0 && (
                  <span className="ex-tab-count">{openLiveCount}</span>
                )}
              </Link>
            </header>

            {activeSessions.length > 0 && (
              <section className="ex-resume-strip" aria-label="In-progress sessions">
                <div className="ex-resume-copy">
                  <strong>Continue where you left off</strong>
                  <span>
                    {activeSessions[0].title} ·{" "}
                    {activeSessions[0].mode === "exam"
                      ? "Exam Mode"
                      : activeSessions[0].mode === "review"
                        ? "Review Mode"
                        : activeSessions[0].mode === "live"
                          ? "Live Assessment"
                          : "Trial Mode"}{" "}
                    · {activeSessions[0].question_count}Q
                  </span>
                </div>
                <Link
                  href={`/exam-prep/${activeSessions[0].id}`}
                  className="adm-btn-primary"
                >
                  Resume session <ArrowRight size={15} aria-hidden />
                </Link>
              </section>
            )}

            <ModuleLibrary courses={courses} topics={topics} />
          </>
        )}

        {/* Recent Study History */}
        {history.length > 0 && (
          <section className="ex-history-card" aria-label="Recent sessions">
            <div className="ex-section-head">
              <h2>Recent sessions</h2>
              <p>
                {history.length} recent{" "}
                {history.length === 1 ? "session" : "sessions"}
              </p>
            </div>
            <div className="ex-history-list">
              {history.slice(0, 8).map((item) => {
                const modeLabel =
                  item.mode === "exam"
                    ? "Exam Mode"
                    : item.mode === "review"
                      ? "Review Mode"
                      : item.mode === "live"
                        ? "Live Assessment"
                        : "Trial Mode";
                const pct =
                  item.submitted_at &&
                  item.score !== null &&
                  item.mode !== "review" &&
                  item.question_count > 0
                    ? Math.round((item.score / item.question_count) * 100)
                    : null;
                return (
                  <Link
                    key={item.id}
                    href={`/exam-prep/${item.id}`}
                    className="ex-history-row"
                  >
                    <div className="ex-history-main">
                      <strong>{item.title}</strong>
                      <span className="ex-meta-line">
                        <span>{modeLabel}</span>
                        <span aria-hidden>·</span>
                        <span>{item.question_count}Q</span>
                        <span aria-hidden>·</span>
                        <span>
                          {new Date(item.started_at).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      </span>
                    </div>
                    <div className="ex-history-right">
                      {item.submitted_at ? (
                        <span className="ex-history-score">
                          {item.mode === "review" ? (
                            <>
                              <CheckCircle2 size={14} aria-hidden /> Reviewed
                            </>
                          ) : pct !== null ? (
                            `${pct}%`
                          ) : (
                            "Submitted"
                          )}
                        </span>
                      ) : (
                        <span className="ex-history-resume">Resume</span>
                      )}
                      <ArrowRight size={15} aria-hidden />
                    </div>
                  </Link>
                );
              })}
            </div>
            {completedSessions.length > 8 && (
              <p className="ex-history-foot">
                Showing your 8 most recent sessions.
              </p>
            )}
          </section>
        )}
      </div>
    </ExamShell>
  );
}
