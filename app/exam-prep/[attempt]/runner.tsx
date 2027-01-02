"use client";

import {
  Bookmark,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Delete,
  Flag,
  Grid2x2,
  LogOut,
  Palette,
  Send,
  Strikethrough,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type {
  AttemptQuestion,
  PublicQuestion,
  SavedAnswers,
} from "../../../lib/mcq";
import {
  applyPaletteToDocument,
  readStoredPalette,
  writeStoredPalette,
  type PaletteKey,
} from "../../../lib/palettes";
import {
  answerQuestion,
  bookmarkQuestion,
  discardAttempt,
  recordReviewVisit,
  sessionStatus,
  submitSession,
} from "../actions";
import { ThemePickerModal } from "../theme-modal";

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

function formatCalcNumber(n: number): string {
  if (!Number.isFinite(n)) return "Error";
  const rounded = Math.round(n * 1e10) / 1e10;
  const s = String(rounded);
  return s.length > 14 ? rounded.toPrecision(10) : s;
}

function applyCalcOp(a: number, b: number, op: string): number {
  if (op === "+") return a + b;
  if (op === "-") return a - b;
  if (op === "×") return a * b;
  if (op === "÷") return b === 0 ? Number.NaN : a / b;
  return b;
}

export function Runner({
  id,
  pendingStorageKey,
  mode,
  questions,
  reviewQuestions,
  practiceKey,
  initialAnswers,
  deadline,
  serverNow,
  initialFeedback,
  initialBookmarks,
}: {
  id: string;
  pendingStorageKey: string;
  mode: "practice" | "exam" | "live" | "review";
  questions: PublicQuestion[];
  reviewQuestions?: AttemptQuestion[];
  practiceKey?: Record<string, { answer: number; explanation: string }>;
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

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<SavedAnswers>(() =>
    isReview && questions[0] && !Object.hasOwn(initialAnswers, questions[0].id)
      ? { ...initialAnswers, [questions[0].id]: 1 }
      : initialAnswers,
  );
  const [feedback, setFeedback] = useState(initialFeedback);
  const [restored, setRestored] = useState(isReview);
  const [bookmarkedQIds, setBookmarkedQIds] =
    useState<string[]>(initialBookmarks);
  const [flags, setFlags] = useState<string[]>([]);
  const [struck, setStruck] = useState<Record<string, number[]>>({});
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [exitingAction, setExitingAction] = useState<
    "save" | "discard" | null
  >(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [explanationOpen, setExplanationOpen] = useState(true);
  const [remaining, setRemaining] = useState<number | null>(
    deadline ? Math.max(0, new Date(deadline).getTime() - serverNow) : null,
  );

  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(new Map<string, number>());
  const pendingStored = useRef(true);
  const hydrated = useRef(false);
  const offset = useRef(0);
  const submitting = useRef(false);

  const q = questions[index];
  const reviewItem = isReview ? reviewQuestions?.[index] : undefined;

  function goToQuestion(nextIndex: number) {
    const clamped = Math.max(0, Math.min(questions.length - 1, nextIndex));
    setIndex(clamped);
    window.scrollTo({ top: 0, behavior: "auto" });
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

  const firstQuestionId = questions[0]?.id ?? "";
  useEffect(() => {
    if (!isReview || !firstQuestionId) return;
    void recordReviewVisit(id, firstQuestionId);
  }, [isReview, id, firstQuestionId]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (themeOpen || confirmOpen || exitModalOpen || calcOpen) {
        if (e.key === "Escape") {
          setThemeOpen(false);
          setConfirmOpen(false);
          setExitModalOpen(false);
          setCalcOpen(false);
        }
        return;
      }
      if (e.key === "Escape" && navOpen) {
        setNavOpen(false);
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
  }, [index, themeOpen, confirmOpen, exitModalOpen, calcOpen, navOpen]);

  // Only the unsent edits live in tab-scoped storage. The server remains
  // authoritative; nothing here includes the answer key or explanations.
  function persistPending() {
    try {
      if (pending.current.size) {
        window.sessionStorage.setItem(pendingStorageKey, JSON.stringify([...pending.current]));
      } else {
        window.sessionStorage.removeItem(pendingStorageKey);
      }
      pendingStored.current = true;
    } catch {
      pendingStored.current = false;
    }
  }

  function clearPending() {
    pending.current.clear();
    persistPending();
  }

  function flush() {
    queue.current = queue.current.catch(() => {}).then(async () => {
      for (const [key, value] of [...pending.current]) {
        if (pending.current.get(key) !== value) continue;
        try {
          const result = await answerQuestion(id, key, value);
          if (result.error) {
            setStatus(result.error);
            if ("submitted" in result && result.submitted) {
              clearPending();
              router.refresh();
            }
            return;
          }
          const stillLatest = pending.current.get(key) === value;
          if (stillLatest) {
            pending.current.delete(key);
            persistPending();
          }
          if ("answer" in result && typeof result.answer === "number") {
            // A practice answer already saved from another tab/device wins.
            setAnswers((a) => ({ ...a, [key]: result.selected ?? value }));
            setFeedback((f) => ({ ...f, [key]: {
              answer: result.answer!, explanation: result.explanation ?? "",
            } }));
          } else if (stillLatest && "selected" in result && typeof result.selected === "number") {
            setAnswers((a) => ({ ...a, [key]: result.selected! }));
          }
        } catch {
          setStatus(pendingStored.current
            ? "Connection interrupted · answers queued on this device"
            : "Connection interrupted · keep this page open to retry");
          return;
        }
      }
      setStatus(pending.current.size ? "Saving…" : "");
    });
    return queue.current;
  }

  const flushRef = useRef(flush);
  const clearPendingRef = useRef(clearPending);
  const persistPendingRef = useRef(persistPending);
  useEffect(() => {
    flushRef.current = flush;
    clearPendingRef.current = clearPending;
    persistPendingRef.current = persistPending;
  });

  // Recover a selection made immediately before refresh or a network failure.
  // Already-persisted Trial answers are never overwritten by a stale cache.
  useEffect(() => {
    if (isReview || hydrated.current) return;
    let active = true;
    queueMicrotask(() => {
      if (!active || hydrated.current) return;
      hydrated.current = true;
      const restoredAnswers: SavedAnswers = {};
      const restoredFeedback: Record<string, { answer: number; explanation: string }> = {};
      try {
        const stored: unknown = JSON.parse(window.sessionStorage.getItem(pendingStorageKey) ?? "[]");
        if (Array.isArray(stored)) {
          for (const entry of stored) {
            if (!Array.isArray(entry) || entry.length !== 2) continue;
            const [key, value] = entry;
            const item = questions.find((question) => question.id === key);
            if (!item || !Number.isInteger(value) || value < 0 || value >= item.options.length) continue;
            if (Object.hasOwn(initialAnswers, key) && (isPractice || initialAnswers[key] === value)) continue;
            if (deadline && new Date(deadline).getTime() <= serverNow) continue;
            pending.current.set(key, value);
            restoredAnswers[key] = value;
            if (isPractice && practiceKey?.[key]) restoredFeedback[key] = practiceKey[key];
          }
        }
      } catch { /* storage may be unavailable or contain invalid data */ }
      persistPendingRef.current();
      setAnswers((prev) => ({ ...prev, ...restoredAnswers }));
      setFeedback((prev) => ({ ...prev, ...restoredFeedback }));
      setRestored(true);
      if (pending.current.size) {
        setStatus("Restoring unsaved answers…");
        void flushRef.current();
      }
    });
    return () => { active = false; };
  }, [isReview, isPractice, pendingStorageKey, questions, initialAnswers, practiceKey, deadline, serverNow]);

  useEffect(() => {
    if (isReview) return;
    const retryPending = () => { if (pending.current.size) void flushRef.current(); };
    const onVisible = () => { if (document.visibilityState === "visible") retryPending(); };
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current.size && !pendingStored.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("online", retryPending);
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", onVisible);
    const retry = setInterval(retryPending, 5000);
    return () => {
      window.removeEventListener("online", retryPending);
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", onVisible);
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
        if (s.submitted) {
          clearPendingRef.current();
          router.refresh();
        }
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
      void flushRef.current().then(async () => {
        const result = await submitSession(id);
        if ("error" in result) throw new Error(result.error);
        clearPendingRef.current();
        router.refresh();
      }).catch(() => {
        submitting.current = false;
        setStatus("Time ended. Reconnect to retrieve your submitted result.");
      });
    }
  }, [remaining, id, isReview, router]);

  function choose(value: number) {
    if (!restored || isReview || busy || submitting.current ||
      (isPractice && (feedback[q.id] || pending.current.has(q.id))) || remaining === 0) return;
    // The selection itself is the answer; persist it synchronously in the
    // reload buffer before requesting the server save.
    pending.current.set(q.id, value);
    persistPending();
    setAnswers((a) => ({ ...a, [q.id]: value }));
    if (isPractice && practiceKey?.[q.id]) {
      setFeedback((f) => ({ ...f, [q.id]: practiceKey[q.id] }));
    }
    setStatus("Saving…");
    void flush();
  }

  function toggleFlagCurrent() {
    setFlags((prev) =>
      prev.includes(q.id) ? prev.filter((x) => x !== q.id) : [...prev, q.id],
    );
  }

  async function toggleBookmarkCurrent() {
    const qId = q.questionId;
    const alreadyBookmarked = bookmarkedQIds.includes(qId);
    setBookmarkedQIds((prev) =>
      alreadyBookmarked ? prev.filter((x) => x !== qId) : [...prev, qId],
    );
    try {
      await bookmarkQuestion(id, qId);
    } catch {
      setBookmarkedQIds((prev) =>
        alreadyBookmarked ? [...prev, qId] : prev.filter((x) => x !== qId),
      );
    }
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

  async function handleSaveAndExit() {
    setExitingAction("save");
    if (!isReview) {
      await flush();
      if (pending.current.size) {
        setStatus("Some answers are still queued. Reconnect before leaving.");
        setExitingAction(null);
        setExitModalOpen(false);
        return;
      }
    }
    router.push(mode === "live" ? "/live-assessments" : "/exam-prep");
  }

  async function handleDiscardAndExit() {
    setExitingAction("discard");
    try {
      const result = await discardAttempt(id);
      if ("error" in result) throw new Error(result.error);
      clearPending();
      router.replace("/exam-prep");
    } catch {
      setStatus("Could not discard this session. Please retry.");
      setExitingAction(null);
      setExitModalOpen(false);
    }
  }

  async function confirmAndSubmit() {
    if (!restored || submitting.current) return;
    submitting.current = true;
    setConfirmOpen(false);
    setBusy(true);
    try {
      if (!isReview) {
        await flush();
        if (pending.current.size) {
          throw new Error("Some answers are still queued. Reconnect before submitting.");
        }
      }
      const result = await submitSession(id);
      if ("error" in result) throw new Error(result.error);
      clearPending();
      setStatus("Submitted · loading results…");
      router.refresh();
    } catch (error) {
      setStatus(error instanceof Error && error.message.startsWith("Some answers")
        ? error.message : "Submission could not be confirmed. Reconnect and retry.");
      submitting.current = false;
      setBusy(false);
    }
  }

  const handleChoosePalette = (key: PaletteKey) => {
    writeStoredPalette(key);
    applyPaletteToDocument(key);
    window.dispatchEvent(new Event(PALETTE_EVENT));
  };

  const answeredCount = Object.keys(answers).length;
  const progressPct = Math.round(
    (answeredCount / Math.max(1, questions.length)) * 100,
  );
  const currentFeedback =
    isReview && reviewItem
      ? { answer: reviewItem.answer, explanation: reviewItem.explanation }
      : feedback[q.id];
  const isFlagged = flags.includes(q.id);
  const isBookmarked = bookmarkedQIds.includes(q.questionId);
  const sessionFlaggedCount = flags.length;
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
      <header className="ex-focus-header" aria-label="Session controls">
        <div className="ex-focus-control-row">
        <div className="ex-focus-tools">
          <button
            type="button"
            className="ex-icon-btn"
            onClick={() => setThemeOpen(true)}
            aria-label="Choose theme"
            title="Choose theme"
          >
            <Palette size={20} strokeWidth={2} aria-hidden />
          </button>
          <button
            type="button"
            className={`ex-icon-btn${calcOpen ? " is-active" : ""}`}
            onClick={() => setCalcOpen((v) => !v)}
            aria-pressed={calcOpen}
            aria-label="Open calculator"
            title="Calculator"
          >
            <Calculator size={20} strokeWidth={2} aria-hidden />
          </button>
        </div>
        <button
          type="button"
          className="ex-icon-btn ex-close-session-btn"
          onClick={() => setExitModalOpen(true)}
          aria-label="Leave session"
          title="Close session"
          disabled={busy}
        >
          <X size={21} strokeWidth={2.1} aria-hidden />
        </button>
        </div>
      <div className="ex-progress-bar-wrap" aria-label="Session progress">
        <div className="ex-progress-meta">
          <span className="tabular">
            {answeredCount} / {questions.length} {isReview ? "viewed" : "answered"}
          </span>
          {isTimed && remaining !== null ? (
            <div className={`ex-timer-box${remaining < 60000 ? " is-urgent" : ""}`} aria-label="Time remaining">
              <Clock size={15} strokeWidth={2} aria-hidden />
              <span className="tabular">{formatCountdown(remaining)}</span>
            </div>
          ) : <span className="tabular">{progressPct}%</span>}
        </div>
        <div className="ex-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answeredCount} aria-label="Questions completed">
          <div className="ex-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="ex-save-indicator" data-save-state={!restored ? "restoring" : status === "Saving…" ? "saving" : status ? "attention" : "saved"}>
          {status && status !== "Saving…" && (
            <p className="ex-answer-save-status" role="status" aria-live="polite">{status}</p>
          )}
        </div>
      </div>
      </header>

      {/* Main Split Stage */}
      <div className={`ex-stage${navOpen ? "" : " is-nav-hidden"}`}>
        <main className="ex-stage-main">
          {/* Card 1: Question Surface (Flag & Bookmark live INSIDE the question card) */}
          <article className="ex-question-surface">
            <div className="ex-q-kicker ex-q-kicker-row">
              <div className="ex-q-kicker-left">
                <span className="tabular">Question {index + 1}</span>
              </div>

              <div className="ex-card-tools">
                <button
                  type="button"
                  className={`ex-card-flag-btn${isFlagged ? " is-flagged" : ""}`}
                  aria-pressed={isFlagged}
                  onClick={toggleFlagCurrent}
                  title={isFlagged ? "Remove flag" : "Flag for review"}
                >
                  <Flag
                    size={14}
                    fill={isFlagged ? "currentColor" : "none"}
                    aria-hidden
                  />
                  <span>{isFlagged ? "Flagged" : "Flag"}</span>
                </button>

                <button
                  type="button"
                  className={`ex-card-bookmark-btn${isBookmarked ? " is-bookmarked" : ""}`}
                  aria-pressed={isBookmarked}
                  aria-label={
                    isBookmarked ? "Remove bookmark" : "Bookmark question"
                  }
                  title={
                    isBookmarked ? "Remove bookmark" : "Bookmark question"
                  }
                  onClick={() => void toggleBookmarkCurrent()}
                >
                  <Bookmark
                    size={15}
                    fill={isBookmarked ? "currentColor" : "none"}
                    aria-hidden
                  />
                </button>
              </div>
            </div>

            <h2 className="ex-q-stem">{q.stem}</h2>
            {!!q.images?.length && <div className="ex-question-images">
              {q.images.map((src,index) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={index} src={src} alt={"Question illustration " + (index + 1)} />
              ))}
            </div>}
          </article>

          {/* Each option is an independent card, outside the question. */}
          {isReview ? (
            <div className="ex-options-list ex-answer-cards" role="list" aria-label="Revealed answers">
              {q.options.map((option, i) => {
                const isCorrect = currentFeedback?.answer === i;
                return (
                  <div key={i} role="listitem" className={`ex-option-row is-review${isCorrect ? " is-correct" : ""}`}>
                    <span className="ex-opt-letter">{String.fromCharCode(65 + i)}</span>
                    <span className="ex-opt-text">{option}</span>
                    {isCorrect && <span className="ex-opt-state is-correct"><CheckCircle2 size={16} aria-hidden /> Correct</span>}
                  </div>
                );
              })}
            </div>
          ) : (
            <fieldset className="ex-options-fieldset ex-answer-cards" disabled={!restored || busy || remaining === 0 || !!currentFeedback}>
              <legend className="sr-only">Choose one answer</legend>
              <div className="ex-options-list">
                {q.options.map((option, i) => {
                  const selected = answers[q.id] === i;
                  const isCorrectOpt = currentFeedback?.answer === i;
                  const isWrongPick = !!currentFeedback && selected && !isCorrectOpt;
                  const isStruck = struckSet.has(i) && !currentFeedback;
                  return (
                    <div key={i} className={`ex-option-row${selected ? " is-selected" : ""}${isCorrectOpt ? " is-correct" : ""}${isWrongPick ? " is-wrong" : ""}${isStruck ? " is-struck" : ""}`}>
                      <label className="ex-option-label">
                        <input type="radio" name={q.id} checked={selected} onChange={() => choose(i)} className="sr-only" />
                        <span className="ex-opt-letter">{String.fromCharCode(65 + i)}</span>
                        <span className="ex-opt-text">{option}</span>
                        {isCorrectOpt && <span className="ex-opt-state is-correct"><CheckCircle2 size={16} aria-hidden /> Correct</span>}
                        {isWrongPick && <span className="ex-opt-state is-wrong"><XCircle size={16} aria-hidden /> Incorrect</span>}
                      </label>
                      {!currentFeedback && (
                        <button type="button" className={`ex-strike-btn${isStruck ? " is-active" : ""}`} onClick={() => toggleStrike(i)}
                          aria-label={isStruck ? `Restore option ${String.fromCharCode(65 + i)}` : `Cross out option ${String.fromCharCode(65 + i)}`}
                          title={isStruck ? "Restore option" : "Cross out option"}>
                          <Strikethrough size={17} aria-hidden />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* Standalone explanation, revealed only in Trial/Review Mode. */}
          {currentFeedback && (
            <section
              className={`ex-explanation-card${
                !isReview
                  ? answers[q.id] === currentFeedback.answer
                    ? " is-correct"
                    : " is-wrong"
                  : ""
              }`}
              role="status"
              aria-label="Answer explanation"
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
                      ? "Explanation"
                      : answers[q.id] === currentFeedback.answer
                        ? "Correct"
                        : "Incorrect"}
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
        </main>

        {/* Question Navigator Panel (desktop sidebar + mobile sheet) */}
        {navOpen && (
          <div
            className="ex-nav-backdrop"
            aria-hidden="true"
            onClick={() => setNavOpen(false)}
          />
        )}
        <aside
          id="questionNavigator"
          className={`ex-nav-panel${navOpen ? " is-open" : " is-desktop-hidden"}`}
          hidden={!navOpen}
          aria-label="Question navigator"
        >
          <div className="ex-nav-head">
            <div>
              <h2>Question Navigator</h2>
              <p className="ex-nav-sub">
                {isReview
                  ? `${answeredCount} of ${questions.length} viewed`
                  : `${questions.length - answeredCount} unanswered · ${sessionFlaggedCount} flagged`}
              </p>
            </div>
            <button
              type="button"
              className="ex-icon-btn ex-nav-close"
              onClick={() => setNavOpen(false)}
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
                    setNavOpen(false);
                  }}
                >
                  <span className="tabular">{i + 1}</span>
                  {isFlg && (
                    <span className="ex-cell-mark" aria-hidden>
                      <Flag size={9} fill="currentColor" />
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="ex-nav-foot">
            <button
              type="button"
              className="adm-btn-primary ex-full-btn"
              disabled={busy || !restored}
              onClick={() => {
                setNavOpen(false);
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

      <footer className="ex-focus-footer" aria-label="Question controls">
        <div className="ex-footer-controls">
          <button type="button" className="ex-ghost-btn" disabled={index === 0 || busy} onClick={() => goToQuestion(index - 1)}>
            <ChevronLeft size={18} aria-hidden />
            Previous
          </button>
          <button type="button" className="ex-nav-trigger" onClick={() => setNavOpen((v) => !v)} aria-controls="questionNavigator" aria-expanded={navOpen} aria-label="Question navigator" disabled={busy}>
            <Grid2x2 size={17} aria-hidden />
            <span>Navigator</span>
          </button>
          {index === questions.length - 1 ? (
            <button type="button" className="adm-btn-primary" disabled={busy || !restored} aria-label={isReview ? "Finish review" : "Submit session"} onClick={() => {
              if (isReview) void confirmAndSubmit();
              else setConfirmOpen(true);
            }}>
              {isReview ? "Finish" : "Submit"}
              {!isReview && <Send size={16} aria-hidden />}
            </button>
          ) : (
            <button type="button" className="adm-btn-primary" disabled={busy} onClick={() => goToQuestion(index + 1)}>
              Next
              <ChevronRight size={18} aria-hidden />
            </button>
          )}
        </div>
      </footer>

      {/* Close (X) → Leave / Save Progress / Discard Attempt Modal */}
      {exitModalOpen && (
        <div
          className="adm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exExitSessionTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget && !exitingAction) {
              setExitModalOpen(false);
            }
          }}
        >
          <div className="ex-modal ex-exit-modal">
            <div className="ex-modal-head">
              <div>
                <p className="ex-modal-kicker">{modeLabel}</p>
                <h2 id="exExitSessionTitle">Leave this session?</h2>
                <p className="ex-modal-sub">
                  Your answers so far ({answeredCount}/{questions.length}) can be saved so you can resume. {mode === "live" && "Your assessment timer continues running."}
                </p>
              </div>
              <button
                type="button"
                className="adm-modal-close"
                onClick={() => setExitModalOpen(false)}
                disabled={!!exitingAction}
                aria-label="Stay in session"
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            <div className="ex-exit-stack">
              <button
                type="button"
                className="adm-btn-primary ex-full-btn"
                disabled={!!exitingAction}
                onClick={() => setExitModalOpen(false)}
              >
                Keep studying
              </button>

              <button
                type="button"
                className="ex-ghost-btn ex-full-btn"
                disabled={!!exitingAction}
                onClick={() => void handleSaveAndExit()}
              >
                <LogOut size={15} aria-hidden />
                {exitingAction === "save"
                  ? "Saving progress…"
                  : "Save progress & return to dashboard"}
              </button>

              {mode !== "live" && (
                <button
                  type="button"
                  className="ex-danger-btn ex-full-btn"
                  disabled={!!exitingAction}
                  onClick={() => void handleDiscardAndExit()}
                >
                  <Trash2 size={15} aria-hidden />
                  {exitingAction === "discard"
                    ? "Discarding attempt…"
                    : "Discard attempt"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Clinical Calculator Modal */}
      {calcOpen && <ClinicalCalculator onClose={() => setCalcOpen(false)} />}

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
                <strong className="tabular">{sessionFlaggedCount}</strong>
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

      {/* Home-Synced Theme Picker Modal */}
      {themeOpen && (
        <ThemePickerModal
          titleId="exRunnerThemeTitle"
          paletteKey={paletteKey}
          onChoose={handleChoosePalette}
          onClose={() => setThemeOpen(false)}
        />
      )}
    </div>
  );
}

function ClinicalCalculator({ onClose }: { onClose: () => void }) {
  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [resetNext, setResetNext] = useState(false);

  const expression =
    stored !== null && op ? `${formatCalcNumber(stored)} ${op}` : "\u00A0";

  const inputDigit = (digit: string) => {
    if (resetNext || display === "Error") {
      setDisplay(digit === "." ? "0." : digit);
      setResetNext(false);
      return;
    }
    if (digit === "." && display.includes(".")) return;
    if (display === "0" && digit !== ".") {
      setDisplay(digit);
    } else if (display.length < 15) {
      setDisplay(display + digit);
    }
  };

  const handleOp = (nextOp: string) => {
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;
    if (stored !== null && op && !resetNext) {
      const res = applyCalcOp(stored, current, op);
      setStored(Number.isFinite(res) ? res : null);
      setDisplay(formatCalcNumber(res));
    } else {
      setStored(current);
    }
    setOp(nextOp);
    setResetNext(true);
  };

  const handleEquals = () => {
    if (stored === null || !op) return;
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;
    const res = applyCalcOp(stored, current, op);
    setDisplay(formatCalcNumber(res));
    setStored(null);
    setOp(null);
    setResetNext(true);
  };

  const handleClear = () => {
    setDisplay("0");
    setStored(null);
    setOp(null);
    setResetNext(false);
  };

  const handleBackspace = () => {
    if (resetNext || display === "Error") {
      setDisplay("0");
      setResetNext(false);
      return;
    }
    setDisplay(display.length > 1 ? display.slice(0, -1) : "0");
  };

  const handleSign = () => {
    const n = parseFloat(display);
    if (!Number.isNaN(n) && n !== 0) {
      setDisplay(formatCalcNumber(-n));
    }
  };

  const handlePercent = () => {
    const n = parseFloat(display);
    if (!Number.isNaN(n)) {
      setDisplay(formatCalcNumber(n / 100));
    }
  };

  return (
    <div
      className="adm-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exCalcTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ex-modal ex-calc-modal">
        <div className="ex-modal-head">
          <div>
            <p className="ex-modal-kicker">Exam tool</p>
            <h2 id="exCalcTitle">Calculator</h2>
          </div>
          <button
            type="button"
            className="adm-modal-close"
            onClick={onClose}
            aria-label="Close calculator"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="ex-calc-screen" aria-live="polite">
          <span className="ex-calc-expr tabular">{expression}</span>
          <strong className="ex-calc-val tabular">{display}</strong>
        </div>

        <div className="ex-calc-grid">
          <button
            type="button"
            className="ex-calc-btn is-fn"
            onClick={handleClear}
          >
            C
          </button>
          <button
            type="button"
            className="ex-calc-btn is-fn"
            onClick={handleSign}
          >
            ±
          </button>
          <button
            type="button"
            className="ex-calc-btn is-fn"
            onClick={handlePercent}
          >
            %
          </button>
          <button
            type="button"
            className={`ex-calc-btn is-op${op === "÷" ? " is-active" : ""}`}
            onClick={() => handleOp("÷")}
          >
            ÷
          </button>

          {["7", "8", "9"].map((d) => (
            <button
              key={d}
              type="button"
              className="ex-calc-btn"
              onClick={() => inputDigit(d)}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            className={`ex-calc-btn is-op${op === "×" ? " is-active" : ""}`}
            onClick={() => handleOp("×")}
          >
            ×
          </button>

          {["4", "5", "6"].map((d) => (
            <button
              key={d}
              type="button"
              className="ex-calc-btn"
              onClick={() => inputDigit(d)}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            className={`ex-calc-btn is-op${op === "-" ? " is-active" : ""}`}
            onClick={() => handleOp("-")}
          >
            −
          </button>

          {["1", "2", "3"].map((d) => (
            <button
              key={d}
              type="button"
              className="ex-calc-btn"
              onClick={() => inputDigit(d)}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            className={`ex-calc-btn is-op${op === "+" ? " is-active" : ""}`}
            onClick={() => handleOp("+")}
          >
            +
          </button>

          <button
            type="button"
            className="ex-calc-btn"
            onClick={() => inputDigit("0")}
          >
            0
          </button>
          <button
            type="button"
            className="ex-calc-btn"
            onClick={() => inputDigit(".")}
          >
            .
          </button>
          <button
            type="button"
            className="ex-calc-btn is-fn"
            onClick={handleBackspace}
            aria-label="Backspace"
          >
            <Delete size={17} aria-hidden />
          </button>
          <button
            type="button"
            className="ex-calc-btn is-eq"
            onClick={handleEquals}
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
}
