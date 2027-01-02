import { notFound } from "next/navigation";
import { z } from "zod";
import { query, transaction } from "../../../lib/db";
import { grade, studentQuestions } from "../../../lib/mcq";
import { lockedAttempt, serverTime } from "../../../lib/mcq-server";
import { digest, requireApprovedAccount } from "../../../lib/session";
import { ExamShell } from "../exam-shell";
import "../exam.css";
import { ResultsReview } from "./results-review";
import { Runner } from "./runner";

export default async function AttemptPage({
  params,
}: {
  params: Promise<{ attempt: string }>;
}) {
  const a = await requireApprovedAccount();
  const { attempt: id } = await params;
  const pendingStorageKey = "mms-exam-pending:" + digest(a.id + ":" + id);
  if (!z.uuid().safeParse(id).success) notFound();
  const attempt = await transaction((run) =>
    lockedAttempt(run, id, a.id, a.cohort_id),
  );
  if (!attempt) notFound();

  const bookmarks = await query<{ question_id: string }>(
    "SELECT question_id FROM mcq_bookmarks WHERE owner_id=$1",
    [a.id],
  );
  const result = grade(attempt.questions, attempt.answers, attempt.grading);
  const canReview = !!attempt.submitted_at && attempt.results_released;

  // Already-answered feedback for Trial Mode
  const feedback: Record<string, { answer: number; explanation: string }> = {};
  // Full answer key ONLY for Trial Mode (enables 0ms instant feedback on click; NEVER sent in Exam/Live modes)
  const practiceKey:
    | Record<string, { answer: number; explanation: string }>
    | undefined = attempt.mode === "practice" ? {} : undefined;

  if (attempt.mode === "practice") {
    for (const q of attempt.questions) {
      const entry = { answer: q.answer, explanation: q.explanation };
      if (practiceKey) practiceKey[q.id] = entry;
      if (Object.hasOwn(attempt.answers, q.id)) {
        feedback[q.id] = entry;
      }
    }
  }

  if (attempt.submitted_at) {
    return (
      <ExamShell role={a.role}>
        <ResultsReview
          title={attempt.title}
          pendingStorageKey={pendingStorageKey}
          mode={attempt.mode}
          canReview={canReview}
          passMark={attempt.pass_mark}
          result={canReview ? result : null}
          questions={canReview ? attempt.questions : []}
          answers={canReview ? attempt.answers : {}}
        />
      </ExamShell>
    );
  }

  return (
    <ExamShell role={a.role} focusMode>
      <Runner
        key={id}
        id={id}
        pendingStorageKey={pendingStorageKey}
        mode={attempt.mode}
        questions={studentQuestions(attempt.questions)}
        reviewQuestions={
          attempt.mode === "review" ? attempt.questions : undefined
        }
        practiceKey={practiceKey}
        initialAnswers={attempt.answers}
        deadline={
          attempt.deadline ? new Date(attempt.deadline).toISOString() : null
        }
        serverNow={serverTime()}
        initialFeedback={feedback}
        initialBookmarks={bookmarks.map((b) => b.question_id)}
      />
    </ExamShell>
  );
}
