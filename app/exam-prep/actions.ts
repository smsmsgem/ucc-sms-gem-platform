"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { transaction } from "../../lib/db";
import { requireApprovedAccount } from "../../lib/session";
import {
  finishAttempt,
  lockedAttempt,
  type Attempt,
} from "../../lib/mcq-server";
import type { AttemptQuestion } from "../../lib/mcq";
const uuid = z.uuid();
export async function startSession(
  _: { error?: string },
  form: FormData,
): Promise<{ error?: string }> {
  const a = await requireApprovedAccount();
  const live = String(form.get("assessment") ?? "");
  let error = "This session is unavailable.";
  if (live && !uuid.safeParse(live).success) return { error };
  const id = await transaction(async (run) => {
    await run("SELECT id FROM accounts WHERE id=$1 FOR UPDATE", [a.id]);
    if (live) {
      const [s] = await run<{
        id: string;
        cohort_id: string;
        title: string;
        duration_minutes: number;
        attempts_allowed: number;
        pass_mark: number;
        grading: string;
        opens_at: Date;
        closes_at: Date;
        state: string;
      }>(
        "SELECT * FROM mcq_assessments WHERE id=$1 AND cohort_id=$2 FOR SHARE",
        [live, a.cohort_id],
      );
      if (
        !s ||
        s.state !== "published" ||
        new Date(s.opens_at).getTime() > Date.now() ||
        new Date(s.closes_at).getTime() <= Date.now()
      )
        return;
      const attempts = await run<Attempt>(
        "SELECT *,true AS results_released FROM mcq_attempts WHERE owner_id=$1 AND assessment_id=$2 ORDER BY attempt_number DESC FOR UPDATE",
        [a.id, live],
      );
      for (const attempt of attempts)
        if (!attempt.submitted_at) {
          if (new Date(attempt.deadline!).getTime() > Date.now())
            return attempt.id;
          await finishAttempt(run, attempt);
        }
      if (attempts.length >= s.attempts_allowed) {
        error = "You have used all allowed attempts.";
        return;
      }
      const questions = await run<AttemptQuestion>(
        `SELECT r.id,q.id AS "questionId",r.stem,r.options,r.answer,r.explanation,r.images FROM mcq_assessment_items i JOIN mcq_revisions r ON r.id=i.revision_id JOIN mcq_questions q ON q.id=r.question_id WHERE i.assessment_id=$1 ORDER BY i.position`,
        [live],
      );
      if (!questions.length) return;
      const deadline = new Date(
        Math.min(
          Date.now() + s.duration_minutes * 60000,
          new Date(s.closes_at).getTime(),
        ),
      );
      const [row] = await run<{ id: string }>(
        `INSERT INTO mcq_attempts(owner_id,cohort_id,assessment_id,attempt_number,mode,title,grading,pass_mark,questions,deadline) VALUES($1,$2,$3,$4,'live',$5,$6,$7,$8,$9) RETURNING id`,
        [
          a.id,
          a.cohort_id,
          live,
          attempts.length + 1,
          s.title,
          s.grading,
          s.pass_mark,
          JSON.stringify(questions),
          deadline,
        ],
      );
      return row.id;
    }
    const recent = await run<{ count: string }>(
      "SELECT count(*)::text AS count FROM mcq_attempts WHERE owner_id=$1 AND started_at>now()-interval '1 hour'",
      [a.id],
    );
    if (Number(recent[0]?.count) >= 60) {
      error =
        "You have started many sessions recently. Please resume a saved session or try later.";
      return;
    }
    const p = z
      .object({
        course: z.union([z.uuid(), z.literal("all")]),
        module: z.string().trim().min(1).max(200),
        mode: z.enum(["practice", "exam", "review"]),
        selectionMode: z.enum(["quantity", "range"]).default("quantity"),
        count: z.coerce.number().int().min(1).max(150).default(10),
        rangeStart: z.coerce.number().int().min(1).max(10000).optional(),
        rangeEnd: z.coerce.number().int().min(1).max(10000).optional(),
        minutes: z.coerce.number().int().min(1).max(240).default(30),
        filter: z.enum(["all", "bookmarks", "mistakes"]).default("all"),
        topic: z.string().max(120).default(""),
        lockOrder: z.enum(["true", "false"]).default("false"),
      })
      .safeParse({
        course: form.get("course"),
        module: form.get("module"),
        mode: form.get("mode"),
        selectionMode: form.get("selectionMode") || "quantity",
        count: form.get("count") || 10,
        rangeStart: form.get("rangeStart") || undefined,
        rangeEnd: form.get("rangeEnd") || undefined,
        minutes: form.get("minutes") || 30,
        filter: form.get("filter") || "all",
        topic: form.get("topic") ?? "",
        lockOrder: form.get("lockOrder") === "true" ? "true" : "false",
      });
    if (!p.success) {
      error = "Choose a valid study module, discipline, and 1–150 questions.";
      return;
    }
    const d = p.data;

    let questions: AttemptQuestion[] = [];
    if (d.selectionMode === "range") {
      const start = d.rangeStart ?? 1;
      const end = d.rangeEnd ?? start;
      if (end < start || end - start + 1 > 150) {
        error = "Choose a valid range of 1 to 150 questions (e.g. Q1–Q25).";
        return;
      }
      const rangeSize = end - start + 1;
      questions = await run<AttemptQuestion>(
        `SELECT r.id,q.id AS "questionId",r.stem,r.options,r.answer,r.explanation,r.images
         FROM mcq_questions q
         JOIN mcq_revisions r ON r.id=q.current_revision
         JOIN class_courses c ON c.id=q.course_id AND c.cohort_id=q.cohort_id
         WHERE q.cohort_id=$1
           AND ($2='all' OR q.course_id::text=$2)
           AND c.module=$7
           AND q.status='published'
           AND q.practice_enabled
           AND ($3='' OR q.topic=$3)
           AND ($4='all'
             OR ($4='bookmarks' AND EXISTS(SELECT 1 FROM mcq_bookmarks b WHERE b.question_id=q.id AND b.owner_id=$5))
             OR ($4='mistakes' AND EXISTS(SELECT 1 FROM mcq_attempts a CROSS JOIN LATERAL jsonb_array_elements(a.questions) item WHERE a.owner_id=$5 AND a.mode NOT IN ('live','review') AND a.submitted_at IS NOT NULL AND item->>'questionId'=q.id::text AND (a.answers->>(item->>'id'))::integer IS DISTINCT FROM (item->>'answer')::integer)))
         ORDER BY q.created_at ASC, q.id ASC
         OFFSET $8 LIMIT $6`,
        [a.cohort_id, d.course, d.topic, d.filter, a.id, rangeSize, d.module, start - 1],
      );
      if (!questions.length) {
        error = "No matching questions were found in that range.";
        return;
      }
    } else {
      const orderClause =
        d.lockOrder === "true"
          ? "ORDER BY q.created_at ASC, q.id ASC"
          : "ORDER BY random()";
      questions = await run<AttemptQuestion>(
        `SELECT r.id,q.id AS "questionId",r.stem,r.options,r.answer,r.explanation,r.images
         FROM mcq_questions q
         JOIN mcq_revisions r ON r.id=q.current_revision
         JOIN class_courses c ON c.id=q.course_id AND c.cohort_id=q.cohort_id
         WHERE q.cohort_id=$1
           AND ($2='all' OR q.course_id::text=$2)
           AND c.module=$7
           AND q.status='published'
           AND q.practice_enabled
           AND ($3='' OR q.topic=$3)
           AND ($4='all'
             OR ($4='bookmarks' AND EXISTS(SELECT 1 FROM mcq_bookmarks b WHERE b.question_id=q.id AND b.owner_id=$5))
             OR ($4='mistakes' AND EXISTS(SELECT 1 FROM mcq_attempts a CROSS JOIN LATERAL jsonb_array_elements(a.questions) item WHERE a.owner_id=$5 AND a.mode NOT IN ('live','review') AND a.submitted_at IS NOT NULL AND item->>'questionId'=q.id::text AND (a.answers->>(item->>'id'))::integer IS DISTINCT FROM (item->>'answer')::integer)))
         ${orderClause} LIMIT $6`,
        [a.cohort_id, d.course, d.topic, d.filter, a.id, d.count, d.module],
      );
      if (questions.length < d.count) {
        error = `Only ${questions.length} matching questions are available. Choose that number or fewer.`;
        return;
      }
    }

    let disciplineLabel = "All disciplines";
    if (d.course !== "all") {
      const [cRow] = await run<{ name: string }>(
        "SELECT name FROM class_courses WHERE id=$1 AND cohort_id=$2",
        [d.course, a.cohort_id],
      );
      if (cRow?.name) disciplineLabel = cRow.name;
    }

    const sessionTitle = `${d.module} · ${disciplineLabel}`;

    const initialAnswers = d.mode === "review" && questions[0] ? { [questions[0].id]: 1 } : {};
    const [row] = await run<{ id: string }>(
      `INSERT INTO mcq_attempts(owner_id,cohort_id,mode,title,grading,questions,answers,deadline)
       VALUES($1,$2,$3,$4,'standard',$5,$6,$7) RETURNING id`,
      [
        a.id,
        a.cohort_id,
        d.mode,
        sessionTitle,
        JSON.stringify(questions),
        JSON.stringify(initialAnswers),
        d.mode === "exam" ? new Date(Date.now() + d.minutes * 60000) : null,
      ],
    );
    return row.id;
  });
  if (id) {
    if (live) revalidatePath("/live-assessments");
    redirect("/exam-prep/" + id);
  }
  return { error };
}

export async function sessionStatus(id: string) {
  const a = await requireApprovedAccount();
  if (!uuid.safeParse(id).success) return null;
  return transaction(async (run) => {
    const row = await lockedAttempt(run, id, a.id, a.cohort_id);
    return row
      ? {
          submitted: !!row.submitted_at,
          deadline: row.deadline ? new Date(row.deadline).toISOString() : null,
          now: Date.now(),
        }
      : null;
  });
}

export async function answerQuestion(
  id: string,
  question: string,
  value: number,
) {
  const a = await requireApprovedAccount();
  if (
    !uuid.safeParse(id).success ||
    !uuid.safeParse(question).success ||
    !Number.isInteger(value)
  )
    return { error: "Invalid answer." };
  return transaction(async (run) => {
    const row = await lockedAttempt(run, id, a.id, a.cohort_id);
    if (!row || row.submitted_at)
      return { error: "This session has ended.", submitted: true };
    if (row.mode === "review") return { saved: true };
    const q = row.questions.find((q) => q.id === question);
    if (!q || value < 0 || value >= q.options.length)
      return { error: "Invalid answer." };
    if (row.mode === "practice" && Object.hasOwn(row.answers, question))
      return {
        answer: q.answer,
        explanation: q.explanation,
        selected: row.answers[question],
      };
    row.answers[question] = value;
    await run("UPDATE mcq_attempts SET answers=$2 WHERE id=$1", [
      id,
      JSON.stringify(row.answers),
    ]);
    return row.mode === "practice"
      ? { answer: q.answer, explanation: q.explanation, selected: value }
      : { saved: true, selected: value };
  });
}

export async function recordReviewVisit(id: string, question: string) {
  const a = await requireApprovedAccount();
  if (!uuid.safeParse(id).success || !uuid.safeParse(question).success) return;
  await transaction(async (run) => {
    const row = await lockedAttempt(run, id, a.id, a.cohort_id);
    if (!row || row.submitted_at || row.mode !== "review") return;
    if (!row.questions.some((q) => q.id === question)) return;
    if (Object.hasOwn(row.answers, question)) return;
    row.answers[question] = 1;
    await run("UPDATE mcq_attempts SET answers=$2 WHERE id=$1", [
      id,
      JSON.stringify(row.answers),
    ]);
  });
}

export async function submitSession(id: string): Promise<{ submitted: true } | { error: string }> {
  const a = await requireApprovedAccount();
  if (!uuid.safeParse(id).success) return { error: "Invalid session." };
  const submitted = await transaction(async (run) => {
    const row = await lockedAttempt(run, id, a.id, a.cohort_id);
    if (!row) return false;
    if (!row.submitted_at) await finishAttempt(run, row);
    return true;
  });
  if (!submitted) return { error: "This session is unavailable." };
  // Refresh the result route even though it has the same URL as the runner.
  revalidatePath("/exam-prep/" + id);
  revalidatePath("/exam-prep");
  revalidatePath("/live-assessments");
  return { submitted: true };
}

export async function bookmarkQuestion(id: string, question: string) {
  const a = await requireApprovedAccount();
  if (!uuid.safeParse(id).success) return;
  await transaction(async (run) => {
    const row = await lockedAttempt(run, id, a.id, a.cohort_id);
    const q = row?.questions.find((q) => q.questionId === question);
    if (
      !q ||
      !row ||
      (row.mode === "live" && (!row.submitted_at || !row.results_released))
    )
      return;
    const existing = await run(
      "DELETE FROM mcq_bookmarks WHERE owner_id=$1 AND question_id=$2 RETURNING question_id",
      [a.id, question],
    );
    if (!existing.length)
      await run(
        "INSERT INTO mcq_bookmarks VALUES($1,$2) ON CONFLICT DO NOTHING",
        [a.id, question],
      );
  });
}

export async function discardAttempt(id: string): Promise<{ discarded: true } | { error: string }> {
  const a = await requireApprovedAccount();
  if (!uuid.safeParse(id).success) return { error: "Invalid session." };
  const deleted = await transaction((run) => run<{ id: string }>(
    "DELETE FROM mcq_attempts WHERE id=$1 AND owner_id=$2 AND cohort_id=$3 AND submitted_at IS NULL AND mode<>'live' RETURNING id",
    [id, a.id, a.cohort_id],
  ));
  if (!deleted.length) return { error: "This session cannot be discarded." };
  revalidatePath("/exam-prep");
  return { discarded: true };
}

export async function toggleFlaggedQuestion(questionId: string) {
  const a = await requireApprovedAccount();
  if (!uuid.safeParse(questionId).success) return { flagged: false };
  return transaction(async (run) => {
    const existing = await run(
      "DELETE FROM mcq_bookmarks WHERE owner_id=$1 AND question_id=$2 RETURNING question_id",
      [a.id, questionId],
    );
    if (existing.length) return { flagged: false };
    await run(
      "INSERT INTO mcq_bookmarks VALUES($1,$2) ON CONFLICT DO NOTHING",
      [a.id, questionId],
    );
    return { flagged: true };
  });
}
