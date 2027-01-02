import { query, transaction } from "./db";
import { finalizeExpired } from "./mcq-server";
import { grade, type AttemptQuestion, type SavedAnswers } from "./mcq";
import type { Account } from "./session";

// Retain the existing non-null date schema: a manual assessment has no
// automatic closing deadline. Only an administrator can close it.
export const MANUAL_CLOSE = "9999-12-31T23:59:59.000Z";
export function isManualAssessment(closes: Date | string) {
  return new Date(closes).getUTCFullYear() === 9999;
}

export type AssessmentStatus = "draft" | "scheduled" | "open" | "closed";

export type Assessment = {
  id: string;
  title: string;
  cohort_id: string;
  cohort_name: string;
  module: string;
  discipline: string;
  state: string;
  opens_at: Date;
  closes_at: Date;
  results_released: boolean;
  duration_minutes: number;
  grading: "standard" | "negative";
  attempts_allowed: number;
  pass_mark: number;
  question_count: number;
  created_at: Date;
};

export function assessmentStatus(a: Pick<Assessment, "state" | "opens_at" | "closes_at">, now = Date.now()): AssessmentStatus {
  if (a.state === "draft") return "draft";
  if (a.state === "closed" || new Date(a.closes_at).getTime() <= now) return "closed";
  return new Date(a.opens_at).getTime() > now ? "scheduled" : "open";
}

export function formatAssessmentTime(d: Date | string) {
  return new Date(d).toLocaleString("en-GB", {
    timeZone: "Africa/Accra", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false,
  });
}

const baseSelect = `SELECT s.*,co.name AS cohort_name,c.module,
  CASE WHEN (SELECT count(DISTINCT q.course_id) FROM mcq_assessment_items i JOIN mcq_revisions r ON r.id=i.revision_id JOIN mcq_questions q ON q.id=r.question_id WHERE i.assessment_id=s.id)>1
    THEN 'Multiple disciplines' ELSE c.name END AS discipline,
  (SELECT count(*)::integer FROM mcq_assessment_items WHERE assessment_id=s.id) AS question_count
  FROM mcq_assessments s JOIN class_courses c ON c.id=s.course_id AND c.cohort_id=s.cohort_id
  JOIN cohorts co ON co.id=s.cohort_id`;

// Super administrators may monitor published assessments across cohorts, but
// attempt creation and personal results remain scoped to their own cohort.
const visibleAssessmentScope = "(s.cohort_id=$1 OR $2::boolean) AND s.state<>'draft'";
const assessmentScope = (a: Account) => [a.cohort_id, a.role === "super_admin"];

export async function openAssessmentSummaries(a: Account) {
  // Lightweight, read-only dashboard feed. Never select question content,
  // answers, participant records or attempt snapshots.
  return query<{
    id: string; title: string; module: string; cohort_name: string;
    duration_minutes: number; question_count: number; closes_at: Date;
  }>(`SELECT s.id,s.title,c.module,co.name AS cohort_name,s.duration_minutes,
      (SELECT count(*)::integer FROM mcq_assessment_items WHERE assessment_id=s.id) AS question_count,
      s.closes_at
    FROM mcq_assessments s JOIN class_courses c ON c.id=s.course_id AND c.cohort_id=s.cohort_id
    JOIN cohorts co ON co.id=s.cohort_id
    WHERE ${visibleAssessmentScope} AND s.state='published' AND s.opens_at<=now() AND s.closes_at>now()
    ORDER BY s.closes_at ASC,s.created_at DESC,s.id`, assessmentScope(a));
}

export async function studentAssessments(a: Account) {
  await transaction((run) => finalizeExpired(run, a.cohort_id, false, a.id));
  const [assessments, attempts] = await Promise.all([
    query<Assessment>(baseSelect + " WHERE " + visibleAssessmentScope + " ORDER BY s.created_at DESC", assessmentScope(a)),
    query<{
      id: string; assessment_id: string; attempt_number: number; submitted_at: Date | null;
      score: number | null; question_count: number;
    }>(`SELECT a.id,a.assessment_id,a.attempt_number,a.submitted_at,
          CASE WHEN s.results_released THEN a.score ELSE NULL END AS score,
          jsonb_array_length(a.questions) AS question_count
        FROM mcq_attempts a JOIN mcq_assessments s ON s.id=a.assessment_id
        WHERE a.owner_id=$1 AND a.cohort_id=$2 AND s.cohort_id=$2
        ORDER BY a.attempt_number DESC`, [a.id, a.cohort_id]),
  ]);
  return assessments.map(assessment => ({ assessment, attempts: attempts.filter(t => t.assessment_id === assessment.id) }));
}

export async function adminAssessments(a: Account) {
  const scope = [a.cohort_id, a.role === "super_admin"];
  await transaction((run) => finalizeExpired(run, a.cohort_id, a.role === "super_admin"));
  const [assessments, counts] = await Promise.all([
    query<Assessment>(baseSelect + " WHERE s.cohort_id=$1 OR $2::boolean ORDER BY s.created_at DESC", scope),
    query<{ assessment_id: string; participants: number; submitted: number; total: number }>(
      `SELECT assessment_id, count(DISTINCT owner_id)::integer AS participants,
       count(submitted_at)::integer AS submitted,count(*)::integer AS total
       FROM mcq_attempts WHERE assessment_id IS NOT NULL AND (cohort_id=$1 OR $2::boolean)
       GROUP BY assessment_id`, scope),
  ]);
  return assessments.map(assessment => ({ assessment, counts: counts.find(c => c.assessment_id === assessment.id) }));
}

export type AssessmentAttemptReport = {
  name: string; index: string; ownerId: string; attempt: number;
  startedAt: Date; submittedAt: Date | null; correct: number | null; wrong: number | null;
  unanswered: number | null; score: number | null; percentage: number | null;
  questionCount: number; passed: boolean | null;
};

export async function assessmentReport(a: Account, id: string) {
  const [assessment] = await query<Assessment>(baseSelect + " WHERE s.id=$1 AND (s.cohort_id=$2 OR $3::boolean)", [id, a.cohort_id, a.role === "super_admin"]);
  if (!assessment) return null;
  await transaction(run => finalizeExpired(run, assessment.cohort_id, false));
  const rows = await query<{
    owner_id: string; display_name: string; index_number: string; attempt_number: number;
    started_at: Date; submitted_at: Date | null; questions: AttemptQuestion[]; answers: SavedAnswers;
    grading: string; pass_mark: number;
  }>(`SELECT a.owner_id,u.display_name,u.index_number,a.attempt_number,a.started_at,a.submitted_at,
       a.questions,a.answers,a.grading,a.pass_mark FROM mcq_attempts a
       JOIN accounts u ON u.id=a.owner_id WHERE a.assessment_id=$1 AND a.cohort_id=$2
       ORDER BY u.display_name,u.index_number,a.attempt_number`, [id, assessment.cohort_id]);
  const attempts: AssessmentAttemptReport[] = rows.map(row => {
    const result = row.submitted_at ? grade(row.questions, row.answers, row.grading) : null;
    return {
      name: row.display_name, index: row.index_number, ownerId: row.owner_id, attempt: row.attempt_number,
      startedAt: row.started_at, submittedAt: row.submitted_at, correct: result?.correct ?? null,
      wrong: result?.wrong ?? null, unanswered: result?.unanswered ?? null, score: result?.score ?? null,
      percentage: result?.percentage ?? null, questionCount: row.questions.length,
      passed: result ? result.percentage >= row.pass_mark : null,
    };
  });
  const best = new Map<string, AssessmentAttemptReport>();
  for (const row of attempts) {
    const prior = best.get(row.ownerId);
    if (!prior || (row.percentage !== null && (prior.percentage === null || row.percentage >= prior.percentage))) best.set(row.ownerId, row);
  }
  const participants = [...best.values()];
  const completed = participants.filter(p => p.percentage !== null);
  const scores = completed.map(p => p.percentage!).sort((a,b) => a-b);
  const passed = completed.filter(p => p.passed).length;
  const mean = scores.length ? Math.round(scores.reduce((sum,n) => sum+n,0)/scores.length*100)/100 : null;
  const middle = Math.floor(scores.length/2);
  const median = scores.length ? (scores.length % 2 ? scores[middle] : Math.round((scores[middle-1]+scores[middle])/2*100)/100) : null;
  return {
    assessment, attempts, participants,
    stats: {
      participants: participants.length, submittedParticipants: completed.length,
      submitted: attempts.filter(p=>p.submittedAt).length, passed, failed: completed.length-passed,
      mean, median, highest: scores.at(-1) ?? null, lowest: scores[0] ?? null,
      passRate: completed.length ? Math.round(passed/completed.length*10000)/100 : null,
    },
  };
}

export type AssessmentReport = NonNullable<Awaited<ReturnType<typeof assessmentReport>>>;
