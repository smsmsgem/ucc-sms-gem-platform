"use client";

import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  Grid2x2,
  Moon,
  Palette,
  Send,
  Strikethrough,
  Sun,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type {
  AttemptQuestion,
  PublicQuestion,
  SavedAnswers,
} from "../../../lib/mcq";
import {
  PALETTE_LIST,
  PALETTES,
  applyPaletteToDocument,
  readStoredPalette,
  writeStoredPalette,
  type PaletteKey,
} from "../../../lib/palettes";
import {
  answerQuestion,
  bookmarkQuestion,
  recordReviewVisit,
  sessionStatus,
  submitSession,
} from "../actions";

const PALETTE_EVENT = "mms-palette-change";

function subscribePalette(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === "mms-palette" ||
      (event.key && event.key.endsWith(":palette"))
    ) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(PALETTE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(PALETTE_EVENT, onStoreChange);
  };
}

function getServerPalette(): PaletteKey {
  return "pink";
}

function formatCountdown(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function Runner({
  id,
  title,
  mode,
  questions,
  reviewQuestions,
  initialAnswers,
  deadline,
  serverNow,
  initialFeedback,
  initialBookmarks,
}: {
  id: string;
  title: string;
  mode: "practice" | "exam" | "live" | "review";
  questions: PublicQuestion[];
  reviewQuestions?: AttemptQuestion[];
  initialAnswers: SavedAnswers;
  deadline: string | null;
  serverNow: number;
  initialFeedback: Record<string, { answer: number; explanation: string }>;
  initialBookmarks: string[];
}) {
  const router = useRouter();
  const isPractice = mode === "practice";
  const isReview = mode === "review";
  const isTimed = mode === "exam" || mode === "live";

  const paletteKey = useSyncExternalStore(
    subscribePalette,
    readStoredPalette,
    getServerPalette,
  );
  const activePalette = PALETTES[paletteKey];

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<SavedAnswers>(() =>
    isReview && questions[0] && !Object.hasOwn(initialAnswers, questions[0].id)
      ? { ...initialAnswers, [questions[0].id]: 1 }
      : initialAnswers,
  );
  const [feedback, setFeedback] = useState(initialFeedback);
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [flags, setFlags] = useState<string[]>([]);
  const [struck, setStruck] = useState<Record<string, number[]>>({});
  const [status, setStatus] = useState("All answers saved");
  const [busy, setBusy] = useState(false);
  const [navOpenMobile, setNavOpenMobile] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [explanationOpen, setExplanationOpen] = useState(true);
  const [remaining, setRemaining] = useState<number | null>(
    deadline ? Math.max(0, new Date(deadline).getTime() - serverNow) : null,
  );

  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(new Map<string, number>());
  const offset = useRef(0);
  const submitting = useRef(false);

  const q = questions[index];
  const reviewItem = isReview ? reviewQuestions?.[index] : undefined;

  function goToQuestion(nextIndex: number) {
    const clamped = Math.max(0, Math.min(questions.length - 1, nextIndex));
    setIndex(clamped);
    const target = questions[clamped];
    if (isReview && target) {
      setAnswers((prev) =>
        Object.hasOwn(prev, target.id) ? prev : { ...prev, [target.id]: 1 },
      );
      void recordReviewVisit(id, target.id);
    }
  }

  const goToRef = useRef(goToQuestion);
  useEffect(() => {
    goToRef.current = goToQuestion;
  });

  useEffect(() => {
    applyPaletteToDocument(paletteKey);
  }, [paletteKey]);

  // Persist initial review visit for Q1 once on mount
  const firstQuestionId = questions[0]?.id ?? "";
  useEffect(() => {
    if (!isReview || !firstQuestionId) return;
    void recordReviewVisit(id, firstQuestionId);
  }, [isReview, id, firstQuestionId]);

  // Keyboard navigation (Left/Right arrows when no modal is open)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (themeOpen || confirmOpen) {
        if (e.key === "Escape") {
          setThemeOpen(false);
          setConfirmOpen(false);
        }
        return;
      }
      if (e.key === "Escape" && navOpenMobile) {
        setNavOpenMobile(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        goToRef.current(index - 1);
      } else if (e.key === "ArrowRight") {
        goToRef.current(index + 1);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, themeOpen, confirmOpen, navOpenMobile]);

  function flush() {
    queue.current = queue.current.then(async () => {
      for (const [key, value] of pending.current) {
        try {
          const result = await answerQuestion(id, key, value);
          if (result.error) {
            setStatus(result.error);
            if ("submitted" in result && result.submitted) router.refresh();
            return;
          }
          if (pending.current.get(key) === value) pending.current.delete(key);
          if ("answer" in result && typeof result.answer === "number") {
            setAnswers((a) => ({ ...a, [key]: result.selected ?? value }));
            setFeedback((f) => ({
              ...f,
              [key]: {
                answer: result.answer!,
                explanation: result.explanation ?? "",
              },
            }));
          }
        } catch {
          setStatus(
            "Offline or connection interrupted. Keep this page open; answers will retry when connected.",
          );
          return;
        }
      }
      setStatus(pending.current.size ? "Saving…" : "All answers saved");
    });
    return queue.current;
  }

  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });

  useEffect(() => {
    if (isReview) return;
    const online = () => void flushRef.current();
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current.size) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("online", online);
    window.addEventListener("beforeunload", warn);
    const retry = setInterval(online, 15000);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("beforeunload", warn);
      clearInterval(retry);
    };
  }, [isReview]);

  useEffect(() => {
    if (isReview) return;
    offset.current = serverNow - Date.now();
    let alive = true;
    const timer = setInterval(() => {
      if (deadline) {
        setRemaining(
          Math.max(
            0,
            new Date(deadline).getTime() - Date.now() - offset.current,
          ),
        );
      }
    }, 1000);
    const sync = setInterval(async () => {
      try {
        const s = await sessionStatus(id);
        if (!alive || !s) return;
        offset.current = s.now - Date.now();
        if (s.submitted) router.refresh();
      } catch {
        // Retry on next poll
      }
    }, 10000);
    return () => {
      alive = false;
      clearInterval(timer);
      clearInterval(sync);
    };
  }, [deadline, id, router, serverNow, isReview]);

  useEffect(() => {
    if (!isReview && remaining === 0 && !submitting.current) {
      submitting.current = true;
      void flushRef
        .current()
        .then(() => submitSession(id))
        .catch(() => {
          submitting.current = false;
          setStatus(
            "Time ended. Reconnect to retrieve your submitted result.",
          );
        });
    }
  }, [remaining, id, isReview]);

  function choose(value: number) {
    if (
      isReview ||
      busy ||
      (isPractice && (feedback[q.id] || pending.current.has(q.id))) ||
      remaining === 0
    )
      return;
    setAnswers((a) => ({ ...a, [q.id]: value }));
    pending.current.set(q.id, value);
    setStatus("Saving…");
    void flush();
  }

  function toggleStrike(optionIndex: number) {
    if (isReview) return;
    setStruck((prev) => {
      const currentList = prev[q.id] ?? [];
      const exists = currentList.includes(optionIndex);
      return {
        ...prev,
        [q.id]: exists
          ? currentList.filter((i) => i !== optionIndex)
          : [...currentList, optionIndex],
      };
    });
  }

  async function confirmAndSubmit() {
    setConfirmOpen(false);
    setBusy(true);
    if (!isReview) {
      await flush();
      if (pending.current.size) {
        setStatus("Some answers are not saved. Reconnect before submitting.");
        setBusy(false);
        return;
      }
    }
    try {
      await submitSession(id);
    } catch {
      setStatus(
        "Submission could not be confirmed. Retry to check the saved result.",
      );
      setBusy(false);
    }
  }

  const handleChoosePalette = (key: PaletteKey) => {
    writeStoredPalette(key);
    applyPaletteToDocument(key);
    window.dispatchEvent(new Event(PALETTE_EVENT));
  };

  const answeredCount = Object.keys(answers).length;
  const progressPct = Math.round((answeredCount / Math.max(1, questions.length)) * 100);
  const currentFeedback = isReview && reviewItem
    ? { answer: reviewItem.answer, explanation: reviewItem.explanation }
    : feedback[q.id];
  const isFlagged = flags.includes(q.id);
  const isBookmarked = bookmarks.includes(q.questionId);
  const struckSet = new Set(struck[q.id] ?? []);

  const modeLabel = isReview
    ? "Review Mode"
    : mode === "live"
      ? "Live Assessment"
      : mode === "exam"
        ? "Exam Mode"
        : "Trial Mode";

  return (
    <div className="ex-runner-shell">
      {/* Slim progress ribbon */}
      <div className="ex-progress-bar-wrap" aria-label="Session progress">
        <div className="ex-progress-meta">
          <span>
            {answeredCount} / {questions.length}{" "}
            {isReview ? "viewed" : "answered"}
          </span>
          <span className="tabular">{progressPct}%</span>
        </div>
        <div
          className="ex-progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={answeredCount}
        >
          <div
            className="ex-progress-fill"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Focus Header */}
      <header className="ex-focus-header">
        <div className="ex-focus-left">
          <Link
            href="/exam-prep"
            className="ex-icon-btn"
            aria-label="Back to Exam Prep"
            title="Back to Exam Prep"
          >
            <ArrowLeft size={18} aria-hidden />
          </Link>
          <div className="ex-focus-title-wrap">
            <h1>{title}</h1>
            <p className="ex-focus-sub">
              <span>{modeLabel}</span>
              <span aria-hidden>·</span>
              <span>
                Question {index + 1} of {questions.length}
              </span>
              {!isReview && (
                <>
                  <span aria-hidden>·</span>
                  <span role="status" aria-live="polite">
                    {status}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="ex-focus-tools">
          {isTimed && remaining !== null && (
            <div
              className={`ex-timer-box${remaining < 60000 ? " is-urgent" : ""}`}
              aria-label="Time remaining"
            >
              <Clock size={15} aria-hidden />
              <span className="tabular">{formatCountdown(remaining)}</span>
            </div>
          )}

          {!isReview && (
            <button
              type="button"
              className={`ex-icon-btn${isFlagged ? " is-flagged" : ""}`}
              aria-pressed={isFlagged}
              aria-label={isFlagged ? "Unflag question" : "Flag for review"}
              title={isFlagged ? "Unflag question" : "Flag for review"}
              onClick={() =>
                setFlags((f) =>
                  f.includes(q.id)
                    ? f.filter((x) => x !== q.id)
                    : [...f, q.id],
                )
              }
            >
              <Flag size={17} aria-hidden />
            </button>
          )}

          {(isPractice || isReview) && (
            <button
              type="button"
              className={`ex-icon-btn${isBookmarked ? " is-bookmarked" : ""}`}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? "Remove bookmark" : "Bookmark"}
              title={isBookmarked ? "Remove bookmark" : "Bookmark question"}
              onClick={async () => {
                await bookmarkQuestion(id, q.questionId);
                setBookmarks((b) =>
                  b.includes(q.questionId)
                    ? b.filter((x) => x !== q.questionId)
                    : [...b, q.questionId],
                );
              }}
            >
              <Bookmark
                size={17}
                fill={isBookmarked ? "currentColor" : "none"}
                aria-hidden
              />
            </button>
          )}

          <button
            type="button"
            className="ex-icon-btn"
            onClick={() => setThemeOpen(true)}
            aria-label="Choose theme"
            title="Choose theme"
          >
            <Palette size={17} aria-hidden />
          </button>
        </div>
      </header>

      {/* Main Split Stage */}
      <div className="ex-stage">
        <main className="ex-stage-main">
          <article className="ex-question-surface">
            <div className="ex-q-kicker">
              <span>
                Question {index + 1} of {questions.length}
              </span>
              {isFlagged && (
                <span className="ex-q-flag-text">Flagged for review</span>
              )}
              {isReview && (
                <span className="ex-q-review-text">
                  <Eye size={13} aria-hidden /> Answer &amp; explanation shown
                </span>
              )}
            </div>

            <h2 className="ex-q-stem">{q.stem}</h2>

            {/* Options list */}
            {isReview ? (
              <div className="ex-options-list" role="list" aria-label="Revealed answers">
                {q.options.map((option, i) => {
                  const isCorrect = currentFeedback?.answer === i;
                  return (
                    <div
                      key={i}
                      role="listitem"
                      className={`ex-option-row is-review${isCorrect ? " is-correct" : ""}`}
                    >
                      <span className="ex-opt-letter">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="ex-opt-text">{option}</span>
                      {isCorrect && (
                        <span className="ex-opt-state is-correct">
                          <CheckCircle2 size={16} aria-hidden /> Correct answer
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <fieldset
                className="ex-options-fieldset"
                disabled={busy || remaining === 0 || !!currentFeedback}
              >
                <legend className="sr-only">Choose one answer</legend>
                <div className="ex-options-list">
                  {q.options.map((option, i) => {
                    const selected = answers[q.id] === i;
                    const isCorrectOpt = currentFeedback?.answer === i;
                    const isWrongPick =
                      !!currentFeedback && selected && !isCorrectOpt;
                    const isStruck = struckSet.has(i) && !currentFeedback;

                    return (
                      <div
                        key={i}
                        className={`ex-option-row${
                          selected ? " is-selected" : ""
                        }${isCorrectOpt ? " is-correct" : ""}${
                          isWrongPick ? " is-wrong" : ""
                        }${isStruck ? " is-struck" : ""}`}
                      >
                        <label className="ex-option-label">
                          <input
                            type="radio"
                            name={q.id}
                            checked={selected}
                            onChange={() => choose(i)}
                            className="sr-only"
                          />
                          <span className="ex-opt-letter">
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="ex-opt-text">{option}</span>
                          {isCorrectOpt && (
                            <span className="ex-opt-state is-correct">
                              <CheckCircle2 size={16} aria-hidden /> Correct
                            </span>
                          )}
                          {isWrongPick && (
                            <span className="ex-opt-state is-wrong">
                              <XCircle size={16} aria-hidden /> Incorrect
                            </span>
                          )}
                        </label>
                        {!currentFeedback && (
                          <button
                            type="button"
                            className={`ex-strike-btn${isStruck ? " is-active" : ""}`}
                            onClick={() => toggleStrike(i)}
                            aria-label={
                              isStruck
                                ? `Restore option ${String.fromCharCode(65 + i)}`
                                : `Cross out option ${String.fromCharCode(65 + i)}`
                            }
                            title={isStruck ? "Restore option" : "Cross out option"}
                          >
                            <Strikethrough size={15} aria-hidden />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {/* Explanation Card (Trial after answering, or Review immediately) */}
            {currentFeedback && (
              <section
                className={`ex-explanation-box${
                  !isReview
                    ? answers[q.id] === currentFeedback.answer
                      ? " is-correct"
                      : " is-wrong"
                    : ""
                }`}
                role="status"
              >
                <div className="ex-exp-head">
                  <div className="ex-exp-title">
                    {!isReview &&
                      (answers[q.id] === currentFeedback.answer ? (
                        <CheckCircle2 size={18} aria-hidden />
                      ) : (
                        <XCircle size={18} aria-hidden />
                      ))}
                    <strong>
                      {isReview
                        ? `Explanation · Correct answer: ${String.fromCharCode(65 + currentFeedback.answer)}`
                        : `${
                            answers[q.id] === currentFeedback.answer
                              ? "Correct"
                              : "Incorrect"
                          } · Correct answer: ${String.fromCharCode(65 + currentFeedback.answer)}`}
                    </strong>
                  </div>
                  {isReview && (
                    <button
                      type="button"
                      className="ex-exp-toggle"
                      onClick={() => setExplanationOpen((v) => !v)}
                      aria-expanded={explanationOpen}
                    >
                      {explanationOpen ? "Hide" : "Show"}
                      <ChevronDown
                        size={15}
                        className={explanationOpen ? "is-rotated" : ""}
                        aria-hidden
                      />
                    </button>
                  )}
                </div>
                {(!isReview || explanationOpen) && (
                  <p className="ex-exp-body">
                    {currentFeedback.explanation ||
                      "No explanation was supplied for this question."}
                  </p>
                )}
              </section>
            )}
          </article>
        </main>

        {/* Question Navigator Panel (desktop sidebar + mobile sheet) */}
        {navOpenMobile && (
          <div
            className="ex-nav-backdrop"
            aria-hidden="true"
            onClick={() => setNavOpenMobile(false)}
          />
        )}
        <aside
          id="questionNavigator"
          className={`ex-nav-panel${navOpenMobile ? " is-open" : ""}`}
          aria-label="Question navigator"
        >
          <div className="ex-nav-head">
            <div>
              <h2>Question Navigator</h2>
              <p className="ex-nav-sub">
                {isReview
                  ? `${answeredCount} of ${questions.length} viewed`
                  : `${questions.length - answeredCount} unanswered · ${flags.length} flagged`}
              </p>
            </div>
            <button
              type="button"
              className="ex-icon-btn ex-nav-close"
              onClick={() => setNavOpenMobile(false)}
              aria-label="Close navigator"
            >
              <X size={16} aria-hidden />
            </button>
          </div>

          <nav className="ex-nav-grid" aria-label="Questions">
            {questions.map((item, i) => {
              const isCurrent = i === index;
              const isAns = Object.hasOwn(answers, item.id);
              const isFlg = flags.includes(item.id);
              const fb = feedback[item.id];
              let stateCls = "";
              if (isCurrent) stateCls = " is-current";
              else if (fb) {
                stateCls =
                  answers[item.id] === fb.answer ? " is-correct" : " is-wrong";
              } else if (isAns) {
                stateCls = " is-answered";
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`ex-q-cell${stateCls}${isFlg ? " is-flagged" : ""}`}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={`Question ${i + 1}${isAns ? ", answered" : ""}${isFlg ? ", flagged" : ""}`}
                  onClick={() => {
                    goToQuestion(i);
                    setNavOpenMobile(false);
                  }}
                >
                  <span className="tabular">{i + 1}</span>
                  {isFlg && <span className="ex-cell-mark" aria-hidden>⚑</span>}
                </button>
              );
            })}
          </nav>

          <div className="ex-nav-foot">
            <button
              type="button"
              className="adm-btn-primary ex-full-btn"
              disabled={busy}
              onClick={() => {
                setNavOpenMobile(false);
                if (isReview) void confirmAndSubmit();
                else setConfirmOpen(true);
              }}
            >
              {isReview ? (
                <>
                  <Check size={16} aria-hidden /> Finish review
                </>
              ) : (
                <>
                  <Send size={15} aria-hidden /> Submit session
                </>
              )}
            </button>
          </div>
        </aside>
      </div>

      {/* Sticky Bottom Control Bar */}
      <footer className="ex-focus-footer">
        <button
          type="button"
          className="ex-ghost-btn"
          disabled={index === 0}
          onClick={() => goToQuestion(index - 1)}
        >
          <ChevronLeft size={16} aria-hidden />
          Previous
        </button>

        <button
          type="button"
          className="ex-nav-trigger"
          onClick={() => setNavOpenMobile((v) => !v)}
          aria-controls="questionNavigator"
          aria-expanded={navOpenMobile}
        >
          <Grid2x2 size={15} aria-hidden />
          <span className="tabular">
            Q {index + 1} / {questions.length}
          </span>
        </button>

        {index === questions.length - 1 ? (
          <button
            type="button"
            className="adm-btn-primary"
            disabled={busy}
            onClick={() => {
              if (isReview) void confirmAndSubmit();
              else setConfirmOpen(true);
            }}
          >
            {isReview ? "Finish review" : "Submit session"}
          </button>
        ) : (
          <button
            type="button"
            className="adm-btn-primary"
            onClick={() => goToQuestion(index + 1)}
          >
            Next
            <ChevronRight size={16} aria-hidden />
          </button>
        )}
      </footer>

      {/* Submit Confirmation Modal */}
      {confirmOpen && (
        <div
          className="adm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exConfirmSubmitTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setConfirmOpen(false);
          }}
        >
          <div className="ex-modal ex-confirm-modal">
            <div className="ex-modal-head">
              <div>
                <h2 id="exConfirmSubmitTitle">Submit this session?</h2>
                <p className="ex-modal-sub">
                  You cannot change your answers after submission.
                </p>
              </div>
              <button
                type="button"
                className="adm-modal-close"
                onClick={() => setConfirmOpen(false)}
                aria-label="Cancel submission"
              >
                <X size={18} aria-hidden />
              </button>
            </div>
            <div className="ex-confirm-stats">
              <div>
                <strong className="tabular">{answeredCount}</strong>
                <span>Answered</span>
              </div>
              <div>
                <strong className="tabular">
                  {questions.length - answeredCount}
                </strong>
                <span>Unanswered</span>
              </div>
              <div>
                <strong className="tabular">{flags.length}</strong>
                <span>Flagged</span>
              </div>
            </div>
            <div className="ex-modal-actions">
              <button
                type="button"
                className="ex-ghost-btn"
                onClick={() => setConfirmOpen(false)}
                disabled={busy}
              >
                Keep working
              </button>
              <button
                type="button"
                className="adm-btn-primary"
                onClick={() => void confirmAndSubmit()}
                disabled={busy}
              >
                {busy ? "Submitting…" : "Confirm submit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Theme Picker Modal */}
      {themeOpen && (
        <div
          className="adm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exRunnerThemeTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setThemeOpen(false);
          }}
        >
          <div className="adm-theme-modal">
            <header className="adm-theme-banner">
              <div>
                <h2 id="exRunnerThemeTitle">Choose a theme</h2>
                <p>
                  {activePalette.name} ·{" "}
                  {activePalette.mode === "light" ? "Light" : "Dark"}
                </p>
              </div>
              <button
                type="button"
                className="adm-modal-close on-banner"
                onClick={() => setThemeOpen(false)}
                aria-label="Close themes"
              >
                <X size={18} aria-hidden />
              </button>
            </header>
            <div className="adm-theme-body">
              {(["light", "dark"] as const).map((m) => (
                <fieldset key={m} className="adm-palette-group">
                  <legend>
                    <span className="adm-legend-ico" aria-hidden>
                      {m === "light" ? <Sun size={14} /> : <Moon size={14} />}
                    </span>
                    {m === "light" ? "Light themes" : "Dark themes"}
                  </legend>
                  <div className="adm-palette-grid">
                    {PALETTE_LIST.filter((p) => p.mode === m).map((p) => {
                      const selected = paletteKey === p.key;
                      return (
                        <button
                          key={p.key}
                          type="button"
                          className={`adm-palette-card${selected ? " is-selected" : ""}`}
                          onClick={() => handleChoosePalette(p.key)}
                          aria-pressed={selected}
                        >
                          <span
                            className="adm-palette-preview"
                            style={{ background: p.bg, borderColor: p.line }}
                            aria-hidden
                          >
                            <i className="adm-pp-pill" style={{ background: p.accent }} />
                            <i
                              className="adm-pp-wide"
                              style={{
                                background: `linear-gradient(125deg, ${p.word}, ${p.accent})`,
                              }}
                            />
                            <i
                              className="adm-pp-half"
                              style={{ background: p.surface, borderColor: p.line }}
                            />
                            <i
                              className="adm-pp-half"
                              style={{ background: p.soft, borderColor: p.line }}
                            />
                          </span>
                          <span className="adm-palette-meta">
                            <span>{p.name}</span>
                            {selected && (
                              <span className="adm-palette-check" aria-hidden>
                                <Check size={12} strokeWidth={3} />
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
              <div className="adm-theme-foot">
                <button
                  type="button"
                  className="adm-btn-primary"
                  onClick={() => setThemeOpen(false)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
