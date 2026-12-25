import { serverTime } from "../../../lib/mcq-server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Shell } from "../../shell";
import { requireApprovedAccount } from "../../../lib/session";
import { query, transaction } from "../../../lib/db";
import { grade, studentQuestions } from "../../../lib/mcq";
import { lockedAttempt } from "../../../lib/mcq-server";
import { Runner } from "./runner";
import "../exam.css";
export default async function AttemptPage({
  params,
}: {
  params: Promise<{ attempt: string }>;
}) {
  const a = await requireApprovedAccount();
  const { attempt: id } = await params;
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
  const feedback: Record<string, { answer: number; explanation: string }> = {};
  if (attempt.mode === "practice")
    for (const q of attempt.questions)
      if (Object.hasOwn(attempt.answers, q.id))
        feedback[q.id] = { answer: q.answer, explanation: q.explanation };
  return (
    <Shell role={a.role} examPage>
      <div className="exam">
        <Link href="/exam-prep">← Exam Prep</Link>
        <h1>{attempt.title}</h1>
        {attempt.submitted_at ? (
          <>
            <section className="exam-card">
              <h2>{canReview ? "Your result" : "Session submitted"}</h2>
              {canReview ? (
                <>
                  <p>
                    <strong>
                      {result.percentage}% · {result.score}/
                      {attempt.questions.length} points
                    </strong>
                  </p>
                  <p>
                    {result.correct} correct · {result.wrong} wrong ·{" "}
                    {result.unanswered} unanswered
                  </p>
                  <p>
                    {result.percentage >= attempt.pass_mark
                      ? "Pass mark reached"
                      : "Below pass mark"}{" "}
                    ({attempt.pass_mark}%)
                  </p>
                </>
              ) : (
                <p>
                  Your answers are saved. Your admin will release results after
                  the assessment closes.
                </p>
              )}
            </section>
            {canReview &&
              attempt.questions.map((q, i) => (
                <article className="exam-card" key={q.id}>
                  <h2>
                    {i + 1}. {q.stem}
                  </h2>
                  <p>
                    Your answer:{" "}
                    {Object.hasOwn(attempt.answers, q.id)
                      ? q.options[attempt.answers[q.id]]
                      : "Unanswered"}
                  </p>
                  <p>Correct answer: {q.options[q.answer]}</p>
                  <p className="exam-review">
                    {q.explanation || "No explanation supplied."}
                  </p>
                </article>
              ))}
          </>
        ) : (
          <Runner
            id={id}
            questions={studentQuestions(attempt.questions)}
            initialAnswers={attempt.answers}
            deadline={
              attempt.deadline ? new Date(attempt.deadline).toISOString() : null
            }
            serverNow={serverTime()}
            practice={attempt.mode === "practice"}
            initialFeedback={feedback}
            initialBookmarks={bookmarks.map((b) => b.question_id)}
          />
        )}
      </div>
    </Shell>
  );
}
