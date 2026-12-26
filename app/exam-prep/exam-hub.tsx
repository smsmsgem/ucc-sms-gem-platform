"use client";

import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Eye,
  Flame,
  Search,
  Target,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Role } from "../../lib/session";
import { toggleFlaggedQuestion } from "./actions";
import { ExamShell, type ExamNotification } from "./exam-shell";
import {
  ModuleLibrary,
  type ExamCourse,
  type StudyMode,
} from "./module-library";

export type FlaggedQuestionItem = {
  questionId: string;
  module: string;
  discipline: string;
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type ActiveSessionItem = {
  id: string;
  title: string;
  mode: string;
  questionCount: number;
  answeredCount: number;
};

export type PastScoreItem = {
  id: string;
  title: string;
  mode: string;
  score: number | null;
  questionCount: number;
  dateLabel: string;
};

function cleanResumeTitle(raw: string): string {
  return raw.replace(/\s*\(Review\)\s*$/i, "").trim();
}

export function ExamHub({
  role,
  courses,
  notifications,
  stats,
  flaggedQuestions: initialBookmarked,
  activeSession,
  pastScores,
  initialReviewMode = false,
}: {
  role: Role;
  cohortName?: string;
  courses: ExamCourse[];
  notifications: ExamNotification[];
  stats: {
    questionsAnswered: number;
    accuracy: number | null;
    studyStreak: number;
    completedCount: number;
  };
  flaggedQuestions: FlaggedQuestionItem[];
  activeSession: ActiveSessionItem | null;
  pastScores: PastScoreItem[];
  initialReviewMode?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [headerMode, setHeaderMode] = useState<"practice" | "exam">("practice");
  const [reviewModeOn, setReviewModeOn] = useState(initialReviewMode);
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [bookmarkedList, setBookmarkedList] =
    useState<FlaggedQuestionItem[]>(initialBookmarked);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [removingId, setRemovingId] = useState<string | null>(null);

  const effectiveMode: StudyMode = reviewModeOn ? "review" : headerMode;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && bookmarkModalOpen) {
        setBookmarkModalOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [bookmarkModalOpen]);

  const handleSelectHeaderMode = (next: "practice" | "exam") => {
    setHeaderMode(next);
    setReviewModeOn(false);
  };

  const handleRemoveBookmark = async (questionId: string) => {
    setRemovingId(questionId);
    setBookmarkedList((prev) =>
      prev.filter((q) => q.questionId !== questionId),
    );
    try {
      await toggleFlaggedQuestion(questionId);
    } finally {
      setRemovingId(null);
    }
  };

  const resumeProgressPct = activeSession
    ? Math.min(
        100,
        Math.round(
          (activeSession.answeredCount /
            Math.max(1, activeSession.questionCount)) *
            100,
        ),
      )
    : 0;

  const searchInput = (
    <label className="ex-hdr-search">
      <Search size={15} aria-hidden />
      <input
        type="search"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          if (activeModule) setActiveModule(null);
        }}
        placeholder="Search modules…"
        aria-label="Search study modules"
      />
      {search && (
        <button
          type="button"
          className="ex-search-clear"
          onClick={() => setSearch("")}
          aria-label="Clear search"
        >
          <X size={13} aria-hidden />
        </button>
      )}
    </label>
  );

  const modeToggle = (
    <div
      className="ex-hdr-mode-toggle"
      role="group"
      aria-label="Active study mode"
    >
      <button
        type="button"
        aria-pressed={!reviewModeOn && headerMode === "practice"}
        className={`ex-hdr-mode-btn${!reviewModeOn && headerMode === "practice" ? " is-active" : ""}`}
        onClick={() => handleSelectHeaderMode("practice")}
      >
        <CheckCircle2 size={14} className="ex-mode-ico" aria-hidden />
        <span>Trial</span>
      </button>
      <button
        type="button"
        aria-pressed={!reviewModeOn && headerMode === "exam"}
        className={`ex-hdr-mode-btn${!reviewModeOn && headerMode === "exam" ? " is-active" : ""}`}
        onClick={() => handleSelectHeaderMode("exam")}
      >
        <Timer size={14} className="ex-mode-ico" aria-hidden />
        <span>Exam</span>
      </button>
    </div>
  );

  return (
    <ExamShell
      role={role}
      heroGradient
      notifications={notifications}
      headerControls={
        <>
          <div className="ex-hdr-search-slot">{searchInput}</div>
          {modeToggle}
        </>
      }
    >
      <div className="ex-page">
        {activeModule ? (
          <ModuleLibrary
            courses={courses}
            search={search}
            onClearSearch={() => setSearch("")}
            activeMode={effectiveMode}
            activeModule={activeModule}
            onSelectModule={setActiveModule}
          />
        ) : (
          <>
            {/* Top Band: 4 Compact Square Statistics Cards + Dedicated Review Mode Card */}
            <div className="ex-top-band">
              <section
                className="ex-kpi-grid"
                aria-label="Your study statistics"
              >
                <div className="ex-kpi-card">
                  <span className="ex-kpi-icon is-accent" aria-hidden>
                    <CheckCircle2 size={15} />
                  </span>
                  <strong className="ex-kpi-value tabular">
                    {stats.questionsAnswered}
                  </strong>
                  <span className="ex-kpi-label">Answered</span>
                </div>

                <div className="ex-kpi-card">
                  <span className="ex-kpi-icon is-ok" aria-hidden>
                    <Target size={15} />
                  </span>
                  <strong className="ex-kpi-value tabular">
                    {stats.accuracy !== null ? `${stats.accuracy}%` : "0%"}
                  </strong>
                  <span className="ex-kpi-label">Accuracy</span>
                </div>

                <div className="ex-kpi-card">
                  <span className="ex-kpi-icon is-streak" aria-hidden>
                    <Flame size={15} />
                  </span>
                  <strong className="ex-kpi-value tabular">
                    {stats.studyStreak}{" "}
                    <small>d</small>
                  </strong>
                  <span className="ex-kpi-label">Streak</span>
                </div>

                <button
                  type="button"
                  className="ex-kpi-card is-interactive"
                  onClick={() => setBookmarkModalOpen(true)}
                  aria-haspopup="dialog"
                >
                  <span className="ex-kpi-icon is-bookmark" aria-hidden>
                    <Bookmark size={15} />
                  </span>
                  <strong className="ex-kpi-value tabular">
                    {bookmarkedList.length}
                  </strong>
                  <span className="ex-kpi-label ex-kpi-action-hint">
                    Saved
                    <ChevronRight size={11} aria-hidden />
                  </span>
                </button>
              </section>

              {/* Dedicated Review Mode Card */}
              <button
                type="button"
                className={`ex-review-card${reviewModeOn ? " is-active" : ""}`}
                aria-pressed={reviewModeOn}
                onClick={() => setReviewModeOn((v) => !v)}
              >
                <span className="ex-review-card-ico" aria-hidden>
                  <Eye size={18} />
                </span>
                <span className="ex-review-card-copy">
                  <strong>Review Mode</strong>
                  <span>
                    {reviewModeOn
                      ? "Active · answers & explanations open"
                      : "Read with answers & explanations shown"}
                  </span>
                </span>
                <span
                  className={`ex-review-switch${reviewModeOn ? " is-on" : ""}`}
                  aria-hidden
                >
                  <span className="ex-review-switch-thumb" />
                </span>
              </button>
            </div>

            {/* Word-of-the-Day-Matched Gradient Continue Where You Left Off Card */}
            {activeSession && (
              <section
                className="ex-resume-card"
                aria-label="In-progress session"
              >
                <div className="ex-resume-top">
                  <div className="ex-resume-copy">
                    <span className="ex-resume-eyebrow">
                      <span className="ex-live-dot" aria-hidden />
                      Continue where you left off
                    </span>
                    <strong className="ex-resume-title">
                      {cleanResumeTitle(activeSession.title)}
                    </strong>
                  </div>

                  <Link
                    href={`/exam-prep/${activeSession.id}`}
                    className="ex-resume-pill"
                  >
                    <span>Resume</span>
                    <ArrowRight size={15} aria-hidden />
                  </Link>
                </div>

                <div className="ex-resume-progress">
                  <div
                    className="ex-resume-track"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={activeSession.questionCount}
                    aria-valuenow={activeSession.answeredCount}
                  >
                    <div
                      className="ex-resume-fill"
                      style={{ width: `${resumeProgressPct}%` }}
                    />
                  </div>
                  <span className="ex-resume-count tabular">
                    {activeSession.answeredCount}/{activeSession.questionCount}
                  </span>
                </div>
              </section>
            )}

            {/* Study Modules Folder Grid */}
            <ModuleLibrary
              courses={courses}
              search={search}
              onClearSearch={() => setSearch("")}
              activeMode={effectiveMode}
              activeModule={activeModule}
              onSelectModule={setActiveModule}
            />

            {/* Review Sessions (Rectangular Cards) */}
            <section
              className="ex-sessions-section"
              aria-label="Review sessions"
            >
              <div className="ex-sessions-head">
                <h2 className="ex-section-title">Review Sessions</h2>
                <p className="ex-sessions-sub">
                  {pastScores.length
                    ? "Open any completed session to review answers and explanations."
                    : "Completed sessions ready to review will appear here."}
                </p>
              </div>

              {pastScores.length > 0 ? (
                <div className="ex-session-rect-grid">
                  {pastScores.map((item) => {
                    const isExam = item.mode === "exam";
                    const isReview = item.mode === "review";
                    const modeLabel = isExam
                      ? "Exam Mode"
                      : isReview
                        ? "Review Mode"
                        : "Trial Mode";
                    const pct =
                      !isReview &&
                      item.score !== null &&
                      item.questionCount > 0
                        ? Math.round((item.score / item.questionCount) * 100)
                        : null;
                    const scoreClass =
                      pct === null
                        ? ""
                        : pct >= 70
                          ? " is-pass"
                          : pct >= 50
                            ? " is-mid"
                            : " is-low";

                    return (
                      <Link
                        key={item.id}
                        href={`/exam-prep/${item.id}`}
                        className="ex-session-rect-card"
                      >
                        <span
                          className={`ex-session-rect-ico${isExam ? " is-exam" : isReview ? " is-review" : ""}`}
                          aria-hidden
                        >
                          {isExam ? (
                            <Timer size={16} />
                          ) : isReview ? (
                            <Eye size={16} />
                          ) : (
                            <CheckCircle2 size={16} />
                          )}
                        </span>

                        <div className="ex-session-rect-copy">
                          <strong>{cleanResumeTitle(item.title)}</strong>
                          <span className="ex-session-rect-meta">
                            <span>{modeLabel}</span>
                            <span aria-hidden>·</span>
                            <span className="tabular">
                              {item.questionCount}Q
                            </span>
                            <span aria-hidden>·</span>
                            <span>{item.dateLabel}</span>
                          </span>
                        </div>

                        <div className="ex-session-rect-right">
                          {isReview ? (
                            <span className="ex-session-score is-review">
                              Reviewed
                            </span>
                          ) : pct !== null ? (
                            <span
                              className={`ex-session-score tabular${scoreClass}`}
                            >
                              <b>{pct}%</b>
                              <small>
                                {item.score}/{item.questionCount}
                              </small>
                            </span>
                          ) : (
                            <span className="ex-session-score">Done</span>
                          )}
                          <ArrowRight
                            size={15}
                            className="ex-session-arrow"
                            aria-hidden
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="ex-session-empty-rect">
                  <span className="ex-session-rect-ico" aria-hidden>
                    <Target size={17} />
                  </span>
                  <div className="ex-session-rect-copy">
                    <strong>No completed sessions yet</strong>
                    <span className="ex-session-rect-meta">
                      Finish a Trial or Exam block to review your answers and
                      explanations here.
                    </span>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Bookmarked Questions Modal */}
      {bookmarkModalOpen && (
        <div
          className="adm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exBookmarkedTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBookmarkModalOpen(false);
          }}
        >
          <div className="ex-modal ex-flagged-modal">
            <div className="ex-modal-head">
              <div>
                <p className="ex-modal-kicker">Saved for revision</p>
                <h2 id="exBookmarkedTitle">
                  Bookmarked Questions ({bookmarkedList.length})
                </h2>
                <p className="ex-modal-sub">
                  Questions you bookmarked during practice, exam, or review
                  sessions.
                </p>
              </div>
              <button
                type="button"
                className="adm-modal-close"
                onClick={() => setBookmarkModalOpen(false)}
                aria-label="Close bookmarked questions"
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            {bookmarkedList.length === 0 ? (
              <div className="ex-empty-card">
                <Bookmark size={24} aria-hidden />
                <h3>No bookmarked questions yet</h3>
                <p>
                  Tap the bookmark button inside any question card during a
                  session to save questions here for quick revision.
                </p>
              </div>
            ) : (
              <div className="ex-flagged-list">
                {bookmarkedList.map((item, idx) => {
                  const revealed = Boolean(revealedIds[item.questionId]);
                  return (
                    <article
                      key={item.questionId}
                      className="ex-flagged-item"
                    >
                      <div className="ex-flagged-item-head">
                        <span className="ex-flagged-meta">
                          #{idx + 1} · {item.module} · {item.discipline}
                        </span>
                        <div className="ex-flagged-item-actions">
                          <button
                            type="button"
                            className="ex-mini-action"
                            onClick={() =>
                              setRevealedIds((prev) => ({
                                ...prev,
                                [item.questionId]: !prev[item.questionId],
                              }))
                            }
                          >
                            <Eye size={13} aria-hidden />
                            {revealed ? "Hide answer" : "Show answer"}
                          </button>
                          <button
                            type="button"
                            className="ex-mini-action is-danger"
                            disabled={removingId === item.questionId}
                            onClick={() =>
                              void handleRemoveBookmark(item.questionId)
                            }
                            aria-label={`Remove question ${idx + 1} from bookmarks`}
                          >
                            <Trash2 size={13} aria-hidden />
                            Remove
                          </button>
                        </div>
                      </div>

                      <p className="ex-flagged-stem">{item.stem}</p>

                      <div className="ex-options-list is-compact">
                        {item.options.map((opt, optIdx) => {
                          const isRight = revealed && optIdx === item.answer;
                          return (
                            <div
                              key={optIdx}
                              className={`ex-option-row is-review${isRight ? " is-correct" : ""}`}
                            >
                              <span className="ex-opt-letter">
                                {String.fromCharCode(65 + optIdx)}
                              </span>
                              <span className="ex-opt-text">{opt}</span>
                              {isRight && (
                                <span className="ex-opt-state is-correct">
                                  <CheckCircle2 size={14} aria-hidden />
                                  Correct
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {revealed && (
                        <div className="ex-review-rationale">
                          <strong>Explanation</strong>
                          <p>
                            {item.explanation ||
                              "No explanation supplied for this question."}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </ExamShell>
  );
}
