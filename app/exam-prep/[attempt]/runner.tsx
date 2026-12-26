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
  Eye,
  Flag,
  Grid2x2,
  Lock,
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

const CONFIRM_EVENT = "mms-exam-confirm-change";

function subscribeConfirm(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(CONFIRM_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(CONFIRM_EVENT, cb);
  };
}

function readStoredConfirm(attemptId: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(`mms-exam-confirm:${attemptId}`);
    if (raw === "1") return true;
    if (raw === "0") return false;
  } catch {
    // ignore storage errors
  }
  return fallback;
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
  title,
  mode,
  questions,
  reviewQuestions,
  practiceKey,
  initialAnswers,
  deadline,
  serverNow,
  initialFeedback,
  initialBookmarks,
  initialConfirmEachAnswer = false,
}: {
  id: string;
  title: string;
  mode: "practice" | "exam" | "live" | "review";
  questions: PublicQuestion[];
  reviewQuestions?: AttemptQuestion[];
  practiceKey?: Record<string, { answer: number; explanation: string }>;
  initialAnswers: SavedAnswers;
  deadline: string | null;
  serverNow: number;
  initialFeedback: Record<string, { answer: number; explanation: string }>;
  initialBookmarks: string[];
  initialConfirmEachAnswer?: boolean;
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
  const confirmEachAnswer = useSyncExternalStore(
    subscribeConfirm,
    () => (isReview ? false : readStoredConfirm(id, initialConfirmEachAnswer)),
    () => (isReview ? false : initialConfirmEachAnswer),
  );
  const [drafts, setDrafts] = useState<Record<string, number>>({});
  const [lockedIds, setLockedIds] = useState<string[]>(() =>
    initialConfirmEachAnswer && !isReview ? Object.keys(initialAnswers) : [],
  );
  const [bookmarkedQIds, setBookmarkedQIds] =
    useState<string[]>(initialBookmarks);
  const [flags, setFlags] = useState<string[]>([]);
  const [struck, setStruck] = useState<Record<string, number[]>>({});
  const [status, setStatus] = useState("All answers saved");
  const [busy, setBusy] = useState(false);
  const [navOpenMobile, setNavOpenMobile] = useState(false);
  const [navVisibleDesktop, setNavVisibleDesktop] = useState(true);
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

  // Persist initial Confirm-each-answer query param for resumed sessions
  useEffect(() => {
    if (isReview || !initialConfirmEachAnswer) return;
    try {
      const key = `mms-exam-confirm:${id}`;
      if (window.localStorage.getItem(key) === null) {
        window.localStorage.setItem(key, "1");
        window.dispatchEvent(new Event(CONFIRM_EVENT));
      }
    } catch {
      // Ignore storage errors
    }
  }, [id, initialConfirmEachAnswer, isReview]);

  const toggleConfirmEachAnswer = () => {
    const next = !confirmEachAnswer;
    try {
      window.localStorage.setItem(`mms-exam-confirm:${id}`, next ? "1" : "0");
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(CONFIRM_EVENT));
    if (!next) {
      setDrafts({});
    }
  };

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
  }, [index, themeOpen, confirmOpen, exitModalOpen, calcOpen, navOpenMobile]);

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

  function commitAnswer(value: number) {
    if (
      isReview ||
      busy ||
      (isPractice && (feedback[q.id] || pending.current.has(q.id))) ||
      remaining === 0
    )
      return;

    // 1) Immediately mark chosen option
    setAnswers((a) => ({ ...a, [q.id]: value }));
    setDrafts((prev) => {
      if (!Object.hasOwn(prev, q.id)) return prev;
      const next = { ...prev };
      delete next[q.id];
      return next;
    });
    if (confirmEachAnswer) {
      setLockedIds((prev) => (prev.includes(q.id) ? prev : [...prev, q.id]));
    }

    // 2) 0ms instant feedback in Trial Mode (zero server wait!)
    if (isPractice && practiceKey && practiceKey[q.id]) {
      setFeedback((f) => ({ ...f, [q.id]: practiceKey[q.id] }));
    }

    // 3) Persist asynchronously to DB
    pending.current.set(q.id, value);
    setStatus("Saving…");
    void flush();
  }

  function choose(value: number) {
    const locked =
      confirmEachAnswer &&
      (lockedIds.includes(q.id) || Object.hasOwn(initialAnswers, q.id));
    if (
      isReview ||
      busy ||
      remaining === 0 ||
      (isPractice && (feedback[q.id] || pending.current.has(q.id))) ||
      locked
    ) {
      return;
    }

    if (confirmEachAnswer) {
      setDrafts((prev) => ({ ...prev, [q.id]: value }));
      return;
    }

    commitAnswer(value);
  }

  function handleConfirmCurrentAnswer() {
    const staged = drafts[q.id];
    if (typeof staged !== "number") return;
    commitAnswer(staged);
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

  function handleToggleNavigator() {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 960px)").matches
    ) {
      setNavVisibleDesktop((v) => !v);
    } else {
      setNavOpenMobile((v) => !v);
    }
  }

  async function handleSaveAndExit() {
    setExitingAction("save");
    if (!isReview) {
      await flush();
    }
    router.push("/exam-prep");
  }

  async function handleDiscardAndExit() {
    setExitingAction("discard");
    try {
      await discardAttempt(id);
    } catch {
      setExitingAction(null);
      setExitModalOpen(false);
    }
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

      {/* Focus Header: Theme Picker, Calculator, Question Navigator, Close (X) */}
      <header className="ex-focus-header">
        <div className="ex-focus-left">
          <div className="ex-focus-title-wrap">
            <h1>{title}</h1>
            <p className="ex-focus-sub">
              <span className="ex-mode-dot-label">{modeLabel}</span>
              <span aria-hidden>·</span>
              <span className="tabular">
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

          <button
            type="button"
            className="ex-icon-btn"
            onClick={() => setThemeOpen(true)}
            aria-label="Choose theme"
            title="Choose theme"
          >
            <Palette size={17} aria-hidden />
          </button>

          <button
            type="button"
            className={`ex-icon-btn${calcOpen ? " is-active" : ""}`}
            onClick={() => setCalcOpen((v) => !v)}
            aria-pressed={calcOpen}
            aria-label="Open calculator"
            title="Calculator"
          >
            <Calculator size={17} aria-hidden />
          </button>

          <button
            type="button"
            className={`ex-icon-btn${navOpenMobile || navVisibleDesktop ? " is-active" : ""}`}
            onClick={handleToggleNavigator}
            aria-controls="questionNavigator"
            aria-label="Toggle question navigator"
            title="Question navigator"
          >
            <Grid2x2 size={17} aria-hidden />
          </button>

          <button
            type="button"
            className="ex-icon-btn ex-close-session-btn"
            onClick={() => setExitModalOpen(true)}
            aria-label="Leave session"
            title="Close session"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
      </header>

      {/* Main Split Stage */}
      <div
        className={`ex-stage${!navVisibleDesktop ? " is-nav-hidden" : ""}`}
      >
        <main className="ex-stage-main">
          {/* Card 1: Question Surface (Flag button lives INSIDE the question card) */}
          <article className="ex-question-surface">
            <div className="ex-q-kicker ex-q-kicker-row">
              <div className="ex-q-kicker-left">
                <span className="tabular">
                  Question {index + 1} of {questions.length}
                </span>
                {isReview && (
                  <span className="ex-q-review-text">
                    <Eye size={13} aria-hidden /> Answer &amp; explanation shown
                  </span>
                )}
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

            {/* Options list */}
            {isReview ? (
              <div
                className="ex-options-list"
                role="list"
                aria-label="Revealed answers"
              >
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
              <>
                <fieldset
                  className="ex-options-fieldset"
                  disabled={
                    busy ||
                    remaining === 0 ||
                    !!currentFeedback ||
                    (confirmEachAnswer &&
                      (lockedIds.includes(q.id) ||
                        Object.hasOwn(initialAnswers, q.id)))
                  }
                >
                  <legend className="sr-only">Choose one answer</legend>
                  <div className="ex-options-list">
                    {q.options.map((option, i) => {
                      const isLockedQuestion =
                        !!currentFeedback ||
                        (confirmEachAnswer &&
                          (lockedIds.includes(q.id) ||
                            Object.hasOwn(initialAnswers, q.id)));
                      const hasDraft =
                        confirmEachAnswer &&
                        !isLockedQuestion &&
                        Object.hasOwn(drafts, q.id);
                      const isDraftPick = hasDraft && drafts[q.id] === i;
                      const selected = hasDraft
                        ? isDraftPick
                        : answers[q.id] === i;
                      const isCorrectOpt = currentFeedback?.answer === i;
                      const isWrongPick =
                        !!currentFeedback && selected && !isCorrectOpt;
                      const isStruck = struckSet.has(i) && !isLockedQuestion;

                      return (
                        <div
                          key={i}
                          className={`ex-option-row${
                            selected ? " is-selected" : ""
                          }${isDraftPick ? " is-draft" : ""}${
                            isCorrectOpt ? " is-correct" : ""
                          }${isWrongPick ? " is-wrong" : ""}${
                            isStruck ? " is-struck" : ""
                          }`}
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
                            {isDraftPick && (
                              <span className="ex-opt-state is-draft">
                                Selected
                              </span>
                            )}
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
                          {!isLockedQuestion && (
                            <button
                              type="button"
                              className={`ex-strike-btn${isStruck ? " is-active" : ""}`}
                              onClick={() => toggleStrike(i)}
                              aria-label={
                                isStruck
                                  ? `Restore option ${String.fromCharCode(65 + i)}`
                                  : `Cross out option ${String.fromCharCode(65 + i)}`
                              }
                              title={
                                isStruck ? "Restore option" : "Cross out option"
                              }
                            >
                              <Strikethrough size={15} aria-hidden />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Inline Confirm Each Answer Bar inside the Question Card */}
                <div className="ex-q-confirm-bar">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={confirmEachAnswer}
                    className={`ex-q-confirm-toggle${confirmEachAnswer ? " is-on" : ""}`}
                    onClick={toggleConfirmEachAnswer}
                  >
                    <span
                      className={`ex-lock-switch is-sm${confirmEachAnswer ? " is-on" : ""}`}
                      aria-hidden
                    >
                      <span className="ex-lock-thumb" />
                    </span>
                    <span className="ex-q-confirm-toggle-label">
                      Confirm each answer
                    </span>
                  </button>

                  {confirmEachAnswer &&
                    (!!currentFeedback ||
                    lockedIds.includes(q.id) ||
                    Object.hasOwn(initialAnswers, q.id) ? (
                      <span className="ex-q-locked-badge">
                        <Lock size={13} aria-hidden />
                        Answer locked
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="ex-q-confirm-btn"
                        disabled={
                          busy ||
                          remaining === 0 ||
                          !Object.hasOwn(drafts, q.id)
                        }
                        onClick={handleConfirmCurrentAnswer}
                      >
                        <Lock size={14} aria-hidden />
                        <span>Confirm answer</span>
                      </button>
                    ))}
                </div>
              </>
            )}
          </article>

          {/* Card 2: Separate Explanation Card BELOW the Question Card */}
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
          className={`ex-nav-panel${navOpenMobile ? " is-open" : ""}${!navVisibleDesktop ? " is-desktop-hidden" : ""}`}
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
                  {isFlg && (
                    <span className="ex-cell-mark" aria-hidden>
                      ⚑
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
                  Your answers so far ({answeredCount}/{questions.length}) can
                  be saved so you can continue where you left off.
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
