import { redirect } from "next/navigation";
import { query } from "../../lib/db";
import { ensureStarterExamModules } from "../../lib/exam-seed";
import type { SavedAnswers } from "../../lib/mcq";
import { requireApprovedAccount } from "../../lib/session";
import {
  ExamHub,
  type ActiveSessionItem,
  type FlaggedQuestionItem,
  type PastScoreItem,
} from "./exam-hub";
import type { ExamNotification } from "./exam-shell";
import "./exam.css";

function computeStudyStreak(dates: (Date | string)[]): number {
  if (!dates.length) return 0;
  const daySet = new Set<string>();
  for (const d of dates) {
    const dt = new Date(d);
    if (!Number.isNaN(dt.getTime())) {
      daySet.add(dt.toISOString().slice(0, 10));
    }
  }
  if (!daySet.size) return 0;

  const cursor = new Date();
  cursor.setUTCHours(0, 0, 0, 0);
  const todayKey = cursor.toISOString().slice(0, 10);

  if (!daySet.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    const yesterdayKey = cursor.toISOString().slice(0, 10);
    if (!daySet.has(yesterdayKey)) return 0;
  }

  let streak = 0;
  while (daySet.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export default async function ExamPrep({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; tab?: string }>;
}) {
  const a = await requireApprovedAccount();
  const sp = await searchParams;
  if (sp.tab === "live") redirect("/live-assessments");
  await ensureStarterExamModules(a.cohort_id, a.id);
  const initialReviewMode = sp.mode === "review" || sp.tab === "review";

  const [courses, flaggedRows, attempts, notices, upcomingDeadlines] =
    await Promise.all([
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
      query<{
        question_id: string;
        module: string;
        discipline: string;
        stem: string;
        options: string[];
        answer: number;
        explanation: string;
      }>(
        `SELECT q.id AS question_id,
           c.module,
           c.name AS discipline,
           r.stem,
           r.options,
           r.answer,
           r.explanation
         FROM mcq_bookmarks b
         JOIN mcq_questions q ON q.id = b.question_id AND q.cohort_id = $2
         JOIN mcq_revisions r ON r.id = q.current_revision
         JOIN class_courses c ON c.id = q.course_id AND c.cohort_id = q.cohort_id
         WHERE b.owner_id = $1
         ORDER BY q.created_at DESC
         LIMIT 100`,
        [a.id, a.cohort_id],
      ),
      query<{
        id: string;
        title: string;
        mode: string;
        score: number | null;
        question_count: number;
        answers: SavedAnswers | null;
        submitted_at: Date | null;
        started_at: Date;
      }>(
        `SELECT id, title, mode, score,
           jsonb_array_length(questions) AS question_count,
           answers,
           submitted_at,
           started_at
         FROM mcq_attempts
         WHERE owner_id=$1 AND cohort_id=$2 AND mode<>'live'
         ORDER BY started_at DESC
         LIMIT 200`,
        [a.id, a.cohort_id],
      ),
      query<{
        id: string;
        title: string;
        created_label: string;
      }>(
        `SELECT id, title, to_char(created_at, 'Mon DD') AS created_label
         FROM class_schedule
         WHERE cohort_id=$1 AND kind='announcement' AND archived_at IS NULL
         ORDER BY created_at DESC
         LIMIT 6`,
        [a.cohort_id],
      ),
      query<{
        id: string;
        kind: "exam" | "assignment";
        title: string;
        date_label: string;
      }>(
        `SELECT id, kind, title, to_char(event_date, 'Mon DD') AS date_label
         FROM class_schedule
         WHERE cohort_id=$1 AND kind IN ('exam', 'assignment')
           AND archived_at IS NULL AND event_date >= current_date
         ORDER BY event_date ASC
         LIMIT 6`,
        [a.cohort_id],
      ),
    ]);

  // Real statistics from DB
  const questionsAnswered = attempts.reduce((sum, item) => {
    if (item.mode === "review") return sum;
    const ansObj = item.answers ?? {};
    return sum + Object.keys(ansObj).length;
  }, 0);

  const completedAttempts = attempts.filter((h) => !!h.submitted_at);
  const gradedAttempts = completedAttempts.filter(
    (h) => h.mode !== "review" && h.score !== null && h.question_count > 0,
  );
  const totalGradedQuestions = gradedAttempts.reduce(
    (sum, s) => sum + s.question_count,
    0,
  );
  const totalGradedCorrect = gradedAttempts.reduce(
    (sum, s) => sum + Math.max(0, s.score ?? 0),
    0,
  );
  const accuracy =
    totalGradedQuestions > 0
      ? Math.round((totalGradedCorrect / totalGradedQuestions) * 100)
      : null;

  const studyStreak = computeStudyStreak(
    attempts.map((item) => item.submitted_at ?? item.started_at),
  );

  const activeRaw = attempts.find((h) => !h.submitted_at) ?? null;
  const activeSession: ActiveSessionItem | null = activeRaw
    ? {
        id: activeRaw.id,
        title: activeRaw.title,
        mode: activeRaw.mode,
        questionCount: activeRaw.question_count,
        answeredCount: Object.keys(activeRaw.answers ?? {}).length,
      }
    : null;

  const pastScores: PastScoreItem[] = completedAttempts
    .slice(0, 12)
    .map((item) => ({
      id: item.id,
      title: item.title,
      mode: item.mode,
      score: item.score,
      questionCount: item.question_count,
      dateLabel: new Date(item.submitted_at ?? item.started_at).toLocaleDateString(
        "en-GB",
        { day: "numeric", month: "short" },
      ),
    }));

  const flaggedQuestions: FlaggedQuestionItem[] = flaggedRows.map((row) => ({
    questionId: row.question_id,
    module: row.module,
    discipline: row.discipline,
    stem: row.stem,
    options: Array.isArray(row.options) ? row.options : [],
    answer: row.answer,
    explanation: row.explanation ?? "",
  }));

  const notifications: ExamNotification[] = [
    ...upcomingDeadlines.map((d) => ({
      id: `dl-${d.id}`,
      kind: d.kind,
      title: d.title,
      meta: `${d.kind === "exam" ? "Upcoming exam" : "Assignment"} · ${d.date_label}`,
      href: "/planner?page=assignments",
    })),
    ...notices.map((n) => ({
      id: `nt-${n.id}`,
      kind: "announcement" as const,
      title: n.title,
      meta: `Class notice · ${n.created_label}`,
      href: "/planner?page=dashboard",
    })),
  ];

  return (
    <ExamHub
      role={a.role}
      cohortName={a.cohort_name}
      courses={courses}
      notifications={notifications}
      stats={{
        questionsAnswered,
        accuracy,
        studyStreak,
        completedCount: completedAttempts.length,
      }}
      flaggedQuestions={flaggedQuestions}
      activeSession={activeSession}
      pastScores={pastScores}
      initialReviewMode={initialReviewMode}
    />
  );
}
