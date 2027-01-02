import { query, type DatabaseQuery } from "./db";
import { grade, type AttemptQuestion, type SavedAnswers } from "./mcq";

export type Attempt = {
  id: string;
  owner_id: string;
  cohort_id: string;
  assessment_id: string | null;
  mode: "practice" | "exam" | "live" | "review";
  title: string;
  grading: string;
  pass_mark: number;
  questions: AttemptQuestion[];
  answers: SavedAnswers;
  deadline: Date | string | null;
  submitted_at: Date | string | null;
  score: number | null;
  results_released: boolean;
};

export async function finishAttempt(run: DatabaseQuery, attempt: Attempt) {
  const score = grade(
    attempt.questions,
    attempt.answers,
    attempt.grading,
  ).score;
  await run(
    "UPDATE mcq_attempts SET submitted_at=now(),score=$2 WHERE id=$1 AND submitted_at IS NULL",
    [attempt.id, score],
  );
  attempt.submitted_at = new Date();
  attempt.score = score;
}

export async function loadAttempt(id: string, owner: string) {
  const [row] = await query<Attempt>(
    `SELECT a.*,COALESCE(s.results_released,true) AS results_released FROM mcq_attempts a
     LEFT JOIN mcq_assessments s ON s.id=a.assessment_id WHERE a.id=$1 AND a.owner_id=$2`,
    [id, owner],
  );
  return row;
}

export function effectiveDeadline(
  attempt: Attempt,
  closes?: string | Date | null,
) {
  const dates = [attempt.deadline, closes]
    .filter(Boolean)
    .map((date) => new Date(date!).getTime());
  return dates.length ? Math.min(...dates) : null;
}

export async function lockedAttempt(
  run: DatabaseQuery,
  id: string,
  owner: string,
  cohort: string,
) {
  const [row] = await run<Attempt & { state: string; closes_at: Date | null }>(
    `SELECT a.*,COALESCE(s.results_released,true) AS results_released,s.state,s.closes_at FROM mcq_attempts a LEFT JOIN mcq_assessments s ON s.id=a.assessment_id WHERE a.id=$1 AND a.owner_id=$2 AND a.cohort_id=$3 FOR UPDATE OF a`,
    [id, owner, cohort],
  );
  if (
    row &&
    !row.submitted_at &&
    ((row.deadline && new Date(row.deadline).getTime() <= Date.now()) ||
      (row.assessment_id &&
        (row.state === "closed" ||
          new Date(row.closes_at!).getTime() <= Date.now())))
  )
    await finishAttempt(run, row);
  return row;
}

export function serverTime() {
  return Date.now();
}

export async function finalizeExpired(
  run: DatabaseQuery,
  cohort: string,
  all: boolean,
  owner?: string,
) {
  const expired = await run<Attempt>(
    `SELECT a.*,COALESCE(s.results_released,true) AS results_released FROM mcq_attempts a LEFT JOIN mcq_assessments s ON s.id=a.assessment_id WHERE a.submitted_at IS NULL AND (a.cohort_id=$1 OR $2::boolean) AND ($3::uuid IS NULL OR a.owner_id=$3) AND (a.deadline<=now() OR s.state='closed' OR s.closes_at<=now()) FOR UPDATE OF a`,
    [cohort, all, owner ?? null],
  );
  for (const row of expired) await finishAttempt(run, row);
}
