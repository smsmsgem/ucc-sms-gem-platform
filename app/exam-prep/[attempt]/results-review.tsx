"use client";

import {
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  RotateCcw,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { AttemptQuestion, SavedAnswers } from "../../../lib/mcq";

type FilterKind = "all" | "wrong" | "correct" | "unanswered";

export function ResultsReview({
  title,
  pendingStorageKey,
  mode,
  canReview,
  passMark,
  result,
  questions,
  answers,
}: {
  title: string;
  pendingStorageKey: string;
  mode: "practice" | "exam" | "live" | "review";
  canReview: boolean;
  passMark: number;
  result: {
    correct: number;
    wrong: number;
    unanswered: number;
    score: number;
    percentage: number;
  } | null;
  questions: AttemptQuestion[];
  answers: SavedAnswers;
}) {
  const [filter, setFilter] = useState<FilterKind>("all");
  useEffect(() => {
    try { window.sessionStorage.removeItem(pendingStorageKey); } catch { /* storage unavailable */ }
  }, [pendingStorageKey]);
  const isReviewMode = mode === "review";

  const filteredQuestions = questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => {
      if (isReviewMode || filter === "all") return true;
      const hasAns = Object.hasOwn(answers, q.id);
      const isCorrect = hasAns && answers[q.id] === q.answer;
      if (filter === "correct") return isCorrect;
      if (filter === "wrong") return hasAns && !isCorrect;
      return !hasAns;
    });

  const modeLabel = isReviewMode
    ? "Review Mode"
    : mode === "live"
      ? "Live Assessment"
      : mode === "exam"
        ? "Exam Mode"
        : "Trial Mode";

  return (
    <div className="ex-results-page">
      <div className="ex-results-nav">
        <Link href={mode === "live" ? "/live-assessments" : "/exam-prep"} className="ex-back-btn">
          <ArrowLeft size={16} aria-hidden />
          {mode === "live" ? "Back to Live Assessments" : "Back to Study Modules"}
        </Link>
      </div>

      <section className="ex-results-hero">
        <div className="ex-results-hero-copy">
          <p className="ex-hero-kicker">{modeLabel}</p>
          <h1>
            {isReviewMode
              ? "Review complete"
              : canReview
                ? "Your result"
                : "Session submitted"}
          </h1>
          <p className="ex-modal-sub">
            {title.replace(/\s*\((?:Review|Reviewed|Trial|Exam)\)\s*$/i, "").trim()}
          </p>
        </div>

        {canReview && result && !isReviewMode && (
          <div className="ex-results-score-block">
            <strong className="tabular">{result.percentage}%</strong>
            <span>
              {result.score}/{questions.length} points ·{" "}
              {result.percentage >= passMark
                ? `Pass mark reached (${passMark}%)`
                : `Below pass mark (${passMark}%)`}
            </span>
          </div>
        )}
      </section>

      {!canReview && result && !isReviewMode && (
        <section className="ex-empty-card">
          <h2>Answers saved</h2>
          <p>
            Your submission has been recorded. Your administrator will release
            scores and answer explanations after the assessment window closes.
          </p>
          <Link href={mode === "live" ? "/live-assessments" : "/exam-prep"} className="adm-btn-primary">
            {mode === "live" ? "Return to Live Assessments" : "Return to Exam Prep"}
          </Link>
        </section>
      )}

      {canReview && result && !isReviewMode && (
        <>
          <div className="ex-results-stats">
            <div className="ex-stat-tile is-correct">
              <CheckCircle2 size={18} aria-hidden />
              <strong className="tabular">{result.correct}</strong>
              <span>Correct</span>
            </div>
            <div className="ex-stat-tile is-wrong">
              <XCircle size={18} aria-hidden />
              <strong className="tabular">{result.wrong}</strong>
              <span>Incorrect</span>
            </div>
            <div className="ex-stat-tile is-muted">
              <EyeOff size={18} aria-hidden />
              <strong className="tabular">{result.unanswered}</strong>
              <span>Unanswered</span>
            </div>
          </div>

          <div className="ex-results-actions">
            <Link href={mode === "live" ? "/live-assessments" : "/exam-prep"} className="adm-btn-primary">
              <RotateCcw size={15} aria-hidden />
              {mode === "live" ? "Live Assessments" : "Start another session"}
            </Link>
            {mode !== "live" && <Link href="/exam-prep?mode=review" className="ex-ghost-btn">
              Open Review Mode
            </Link>}
          </div>
        </>
      )}

      {canReview && result && (
        <section className="ex-review-section" aria-label="Answer review">
          <div className="ex-review-bar">
            <h2>
              {isReviewMode
                ? `Reviewed questions (${questions.length})`
                : `Answer review (${filteredQuestions.length})`}
            </h2>
            {!isReviewMode && (
              <div className="ex-seg" role="tablist" aria-label="Filter reviewed questions">
                {(
                  [
                    ["all", `All (${questions.length})`],
                    ["wrong", `Incorrect (${result.wrong})`],
                    ["correct", `Correct (${result.correct})`],
                    ["unanswered", `Unanswered (${result.unanswered})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={filter === key}
                    className={`ex-seg-btn${filter === key ? " is-active" : ""}`}
                    onClick={() => setFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="ex-review-list">
            {filteredQuestions.map(({ q, idx }) => {
              const hasAns = Object.hasOwn(answers, q.id);
              const picked = hasAns ? answers[q.id] : -1;
              const isCorrect = hasAns && picked === q.answer;
              return (
                <article className="ex-review-card" key={q.id}>
                  <div className="ex-review-card-head">
                    <span className="ex-q-kicker">Question {idx + 1}</span>
                    {!isReviewMode && (
                      <span
                        className={`ex-opt-state${
                          isCorrect
                            ? " is-correct"
                            : hasAns
                              ? " is-wrong"
                              : " is-muted"
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 size={15} aria-hidden /> Correct
                          </>
                        ) : hasAns ? (
                          <>
                            <XCircle size={15} aria-hidden /> Incorrect
                          </>
                        ) : (
                          "Unanswered"
                        )}
                      </span>
                    )}
                  </div>

                  <h3>{q.stem}</h3>
            {!!q.images?.length && <div className="ex-question-images">
              {q.images.map((src,index) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={index} src={src} alt={"Question illustration " + (index + 1)} />
              ))}
            </div>}

                  <div className="ex-options-list is-compact">
                    {q.options.map((opt, optIdx) => {
                      const isRightOpt = optIdx === q.answer;
                      const isPickedWrong =
                        !isReviewMode && picked === optIdx && !isRightOpt;
                      return (
                        <div
                          key={optIdx}
                          className={`ex-option-row is-review${
                            isRightOpt ? " is-correct" : ""
                          }${isPickedWrong ? " is-wrong" : ""}`}
                        >
                          <span className="ex-opt-letter">
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span className="ex-opt-text">{opt}</span>
                          {isRightOpt && (
                            <span className="ex-opt-state is-correct">
                              <CheckCircle2 size={15} aria-hidden /> Correct
                            </span>
                          )}
                          {isPickedWrong && (
                            <span className="ex-opt-state is-wrong">
                              <XCircle size={15} aria-hidden /> Your answer
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="ex-review-rationale">
                    <strong>Explanation</strong>
                    <p>{q.explanation || "No explanation supplied."}</p>
                  </div>
                </article>
              );
            })}

            {!filteredQuestions.length && (
              <div className="ex-empty-card">
                <p>No questions match this filter.</p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
