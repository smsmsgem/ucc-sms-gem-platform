"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Hash,
  Layers,
  Search,
  Shuffle,
  Star,
  Timer,
  X,
} from "lucide-react";
import { useActionState, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { startSession } from "./actions";

export type ExamCourse = {
  id: string;
  name: string;
  module: string;
  available: number;
};

export type ExamTopic = {
  course_id: string;
  topic: string;
};

type StudyMode = "practice" | "exam" | "review";
type LibraryView = "module" | "discipline";
type SortKey = "starred" | "az" | "most";

const FAV_KEY = "mms-exam-fav-modules";
const FAV_EVENT = "mms-exam-fav-change";
const PRESET_COUNTS = [5, 10, 20, 30, 50, 100] as const;

function subscribeFavorites(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === FAV_KEY) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(FAV_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(FAV_EVENT, onStoreChange);
  };
}

function readFavoritesRaw(): string {
  if (typeof window === "undefined") return "[]";
  try {
    return window.localStorage.getItem(FAV_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerFavoritesRaw(): string {
  return "[]";
}

const MODULE_ACCENTS = [
  "#c83e7b",
  "#2563eb",
  "#0f766e",
  "#7c3aed",
  "#b45309",
  "#0369a1",
  "#be123c",
  "#15803d",
];

function accentFor(label: string) {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  }
  return MODULE_ACCENTS[hash % MODULE_ACCENTS.length];
}

export function ModuleLibrary({
  courses,
  topics,
  presetMode,
}: {
  courses: ExamCourse[];
  topics: ExamTopic[];
  presetMode?: StudyMode | null;
}) {
  const [view, setView] = useState<LibraryView>("module");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("starred");
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const favoritesRaw = useSyncExternalStore(
    subscribeFavorites,
    readFavoritesRaw,
    getServerFavoritesRaw,
  );
  const favorites = useMemo(() => {
    try {
      const parsed = JSON.parse(favoritesRaw);
      return Array.isArray(parsed)
        ? parsed.filter((v): v is string => typeof v === "string")
        : [];
    } catch {
      return [];
    }
  }, [favoritesRaw]);

  // Selection flow: Pick module -> pick discipline -> pick mode -> configure quantity/range -> start
  const [selection, setSelection] = useState<{
    module: string;
    courseId: string;
    disciplineLabel: string;
    available: number;
  } | null>(null);
  const [chosenMode, setChosenMode] = useState<StudyMode | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (chosenMode) setChosenMode(null);
        else if (selection) setSelection(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [chosenMode, selection]);

  const toggleFavorite = (moduleName: string) => {
    const next = favorites.includes(moduleName)
      ? favorites.filter((m) => m !== moduleName)
      : [...favorites, moduleName];
    try {
      window.localStorage.setItem(FAV_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(FAV_EVENT));
    } catch {
      // Ignore storage limits
    }
  };

  const modules = useMemo(() => {
    const map = new Map<
      string,
      { name: string; disciplines: ExamCourse[]; total: number }
    >();
    for (const c of courses) {
      const existing = map.get(c.module);
      if (existing) {
        existing.disciplines.push(c);
        existing.total += c.available;
      } else {
        map.set(c.module, {
          name: c.module,
          disciplines: [c],
          total: c.available,
        });
      }
    }
    return [...map.values()];
  }, [courses]);

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? modules.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.disciplines.some((d) => d.name.toLowerCase().includes(q)),
        )
      : [...modules];

    return list.sort((a, b) => {
      if (sort === "starred") {
        const fa = favorites.includes(a.name) ? 0 : 1;
        const fb = favorites.includes(b.name) ? 0 : 1;
        if (fa !== fb) return fa - fb;
        return a.name.localeCompare(b.name);
      }
      if (sort === "most") {
        if (b.total !== a.total) return b.total - a.total;
        return a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });
  }, [modules, search, sort, favorites]);

  const filteredDisciplines = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? courses.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.module.toLowerCase().includes(q),
        )
      : [...courses];
    return list.sort((a, b) => {
      if (sort === "most") {
        if (b.available !== a.available) return b.available - a.available;
      }
      return a.name.localeCompare(b.name);
    });
  }, [courses, search, sort]);

  const openDisciplinePicker = (
    moduleName: string,
    courseId: string,
    disciplineLabel: string,
    available: number,
  ) => {
    setSelection({ module: moduleName, courseId, disciplineLabel, available });
    setChosenMode(presetMode ?? null);
  };

  const activeModuleObj = activeModule
    ? modules.find((m) => m.name === activeModule) ?? null
    : null;

  const selectionTopics = useMemo(() => {
    if (!selection) return [];
    const allowedIds =
      selection.courseId === "all"
        ? new Set(
            courses
              .filter((c) => c.module === selection.module)
              .map((c) => c.id),
          )
        : new Set([selection.courseId]);
    return [
      ...new Set(
        topics.filter((t) => allowedIds.has(t.course_id)).map((t) => t.topic),
      ),
    ].sort();
  }, [selection, courses, topics]);

  if (!courses.length) {
    return (
      <div className="ex-empty-card">
        <Layers size={28} aria-hidden />
        <h2>No study modules yet</h2>
        <p>
          Once your cohort courses and practice questions are published in the
          Question Bank, your study modules will appear right here.
        </p>
      </div>
    );
  }

  return (
    <section className="ex-library" aria-label="Study Modules">
      {activeModuleObj ? (
        <div className="ex-drilldown">
          <div className="ex-drill-head">
            <button
              type="button"
              className="ex-back-btn"
              onClick={() => setActiveModule(null)}
            >
              <ArrowLeft size={16} aria-hidden />
              All study modules
            </button>
            <div className="ex-drill-copy">
              <h2>{activeModuleObj.name}</h2>
              <p className="ex-meta-line">
                <span>
                  {activeModuleObj.total}{" "}
                  {activeModuleObj.total === 1 ? "question" : "questions"}
                </span>
                <span aria-hidden>·</span>
                <span>
                  {activeModuleObj.disciplines.length}{" "}
                  {activeModuleObj.disciplines.length === 1
                    ? "discipline"
                    : "disciplines"}
                </span>
              </p>
            </div>
          </div>

          <div className="ex-card-grid">
            <button
              type="button"
              className="ex-study-card is-featured"
              onClick={() =>
                openDisciplinePicker(
                  activeModuleObj.name,
                  "all",
                  "All Disciplines",
                  activeModuleObj.total,
                )
              }
            >
              <div className="ex-card-top">
                <span className="ex-card-icon is-accent" aria-hidden>
                  <Layers size={20} />
                </span>
                <ArrowRight size={17} className="ex-card-arrow" aria-hidden />
              </div>
              <h3>All Disciplines</h3>
              <p className="ex-card-meta">
                <span>
                  {activeModuleObj.total}{" "}
                  {activeModuleObj.total === 1 ? "question" : "questions"}
                </span>
                <span aria-hidden>·</span>
                <span>Combined module pool</span>
              </p>
            </button>

            {activeModuleObj.disciplines.map((disc) => {
              const barColor = accentFor(disc.name);
              return (
                <button
                  key={disc.id}
                  type="button"
                  className="ex-study-card"
                  onClick={() =>
                    openDisciplinePicker(
                      activeModuleObj.name,
                      disc.id,
                      disc.name,
                      disc.available,
                    )
                  }
                >
                  <span
                    className="ex-card-strip"
                    style={{ background: barColor }}
                    aria-hidden
                  />
                  <div className="ex-card-top">
                    <span
                      className="ex-card-icon"
                      style={{ color: barColor }}
                      aria-hidden
                    >
                      <GraduationCap size={20} />
                    </span>
                    <ArrowRight
                      size={17}
                      className="ex-card-arrow"
                      aria-hidden
                    />
                  </div>
                  <h3>{disc.name}</h3>
                  <p className="ex-card-meta">
                    <span>
                      {disc.available}{" "}
                      {disc.available === 1 ? "question" : "questions"}
                    </span>
                    {disc.available === 0 && (
                      <>
                        <span aria-hidden>·</span>
                        <span>No published MCQs yet</span>
                      </>
                    )}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <div className="ex-lib-toolbar">
            <div className="ex-seg" role="tablist" aria-label="Library view">
              <button
                type="button"
                role="tab"
                aria-selected={view === "module"}
                className={`ex-seg-btn${view === "module" ? " is-active" : ""}`}
                onClick={() => setView("module")}
              >
                <Layers size={15} aria-hidden />
                By Module
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === "discipline"}
                className={`ex-seg-btn${view === "discipline" ? " is-active" : ""}`}
                onClick={() => setView("discipline")}
              >
                <GraduationCap size={15} aria-hidden />
                By Discipline
              </button>
            </div>

            <div className="ex-lib-controls">
              <label className="ex-search-box">
                <Search size={15} aria-hidden />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    view === "module"
                      ? "Search study modules…"
                      : "Search disciplines…"
                  }
                  aria-label={
                    view === "module"
                      ? "Search study modules"
                      : "Search disciplines"
                  }
                />
              </label>

              <select
                className="ex-sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Sort study library"
              >
                {view === "module" && (
                  <option value="starred">Starred first</option>
                )}
                <option value="az">A to Z</option>
                <option value="most">Most questions</option>
              </select>
            </div>
          </div>

          {view === "module" ? (
            filteredModules.length ? (
              <div className="ex-card-grid">
                {filteredModules.map((mod) => {
                  const starred = favorites.includes(mod.name);
                  const barColor = accentFor(mod.name);
                  return (
                    <div key={mod.name} className="ex-study-card-wrap">
                      <button
                        type="button"
                        className="ex-study-card"
                        onClick={() => setActiveModule(mod.name)}
                      >
                        <span
                          className="ex-card-strip"
                          style={{ background: barColor }}
                          aria-hidden
                        />
                        <div className="ex-card-top">
                          <span
                            className="ex-card-icon"
                            style={{ color: barColor }}
                            aria-hidden
                          >
                            <Layers size={20} />
                          </span>
                          <ArrowRight
                            size={17}
                            className="ex-card-arrow"
                            aria-hidden
                          />
                        </div>
                        <h3>{mod.name}</h3>
                        <p className="ex-card-meta">
                          <span>
                            {mod.total}{" "}
                            {mod.total === 1 ? "question" : "questions"}
                          </span>
                          <span aria-hidden>·</span>
                          <span>
                            {mod.disciplines.length}{" "}
                            {mod.disciplines.length === 1
                              ? "discipline"
                              : "disciplines"}
                          </span>
                        </p>
                      </button>
                      <button
                        type="button"
                        className={`ex-star-btn${starred ? " is-starred" : ""}`}
                        onClick={() => toggleFavorite(mod.name)}
                        aria-label={
                          starred
                            ? `Remove ${mod.name} from starred`
                            : `Star ${mod.name}`
                        }
                        aria-pressed={starred}
                      >
                        <Star
                          size={16}
                          fill={starred ? "currentColor" : "none"}
                          aria-hidden
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="ex-empty-card">
                <Search size={24} aria-hidden />
                <p>No study modules match &ldquo;{search}&rdquo;.</p>
                <button
                  type="button"
                  className="ex-ghost-btn"
                  onClick={() => setSearch("")}
                >
                  Clear search
                </button>
              </div>
            )
          ) : filteredDisciplines.length ? (
            <div className="ex-card-grid">
              {filteredDisciplines.map((disc) => {
                const barColor = accentFor(disc.module);
                return (
                  <button
                    key={disc.id}
                    type="button"
                    className="ex-study-card"
                    onClick={() =>
                      openDisciplinePicker(
                        disc.module,
                        disc.id,
                        disc.name,
                        disc.available,
                      )
                    }
                  >
                    <span
                      className="ex-card-strip"
                      style={{ background: barColor }}
                      aria-hidden
                    />
                    <div className="ex-card-top">
                      <span
                        className="ex-card-icon"
                        style={{ color: barColor }}
                        aria-hidden
                      >
                        <GraduationCap size={20} />
                      </span>
                      <ArrowRight
                        size={17}
                        className="ex-card-arrow"
                        aria-hidden
                      />
                    </div>
                    <h3>{disc.name}</h3>
                    <p className="ex-card-sub">{disc.module}</p>
                    <p className="ex-card-meta">
                      <span>
                        {disc.available}{" "}
                        {disc.available === 1 ? "question" : "questions"}
                      </span>
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="ex-empty-card">
              <Search size={24} aria-hidden />
              <p>No disciplines match &ldquo;{search}&rdquo;.</p>
              <button
                type="button"
                className="ex-ghost-btn"
                onClick={() => setSearch("")}
              >
                Clear search
              </button>
            </div>
          )}
        </>
      )}

      {/* Step 2: Mode Selection Modal (Trial / Exam / Review) */}
      {selection && !chosenMode && (
        <div
          className="adm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exModeModalTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelection(null);
          }}
        >
          <div className="ex-modal ex-mode-modal">
            <div className="ex-modal-head">
              <div>
                <p className="ex-modal-kicker">
                  {selection.module} · {selection.disciplineLabel}
                </p>
                <h2 id="exModeModalTitle">Choose study mode</h2>
                <p className="ex-modal-sub">
                  {selection.available}{" "}
                  {selection.available === 1
                    ? "published question"
                    : "published questions"}{" "}
                  available
                </p>
              </div>
              <button
                type="button"
                className="adm-modal-close"
                onClick={() => setSelection(null)}
                aria-label="Close mode selection"
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            {selection.available === 0 ? (
              <div className="ex-empty-inline">
                <p>
                  This selection has no published practice questions yet. Choose
                  another discipline or ask your course admin to publish
                  questions in the Question Bank.
                </p>
                <button
                  type="button"
                  className="ex-ghost-btn"
                  onClick={() => setSelection(null)}
                >
                  Back to library
                </button>
              </div>
            ) : (
              <div className="ex-mode-grid">
                <button
                  type="button"
                  className="ex-mode-card"
                  onClick={() => setChosenMode("practice")}
                >
                  <div className="ex-mode-card-top">
                    <span className="ex-mode-ico is-trial" aria-hidden>
                      <CheckCircle2 size={20} />
                    </span>
                    <span className="ex-mode-kicker">Untimed</span>
                  </div>
                  <h3>Trial Mode</h3>
                  <p>
                    Instant feedback as you go. Options highlight correct or
                    wrong on click and the explanation opens immediately.
                  </p>
                  <span className="ex-mode-cta">
                    Select Trial Mode <ArrowRight size={15} aria-hidden />
                  </span>
                </button>

                <button
                  type="button"
                  className="ex-mode-card"
                  onClick={() => setChosenMode("exam")}
                >
                  <div className="ex-mode-card-top">
                    <span className="ex-mode-ico is-exam" aria-hidden>
                      <Timer size={20} />
                    </span>
                    <span className="ex-mode-kicker">Timed</span>
                  </div>
                  <h3>Exam Mode</h3>
                  <p>
                    Simulates a real exam block. A countdown runs and correct
                    answers and explanations remain hidden until you submit.
                  </p>
                  <span className="ex-mode-cta">
                    Select Exam Mode <ArrowRight size={15} aria-hidden />
                  </span>
                </button>

                <button
                  type="button"
                  className="ex-mode-card"
                  onClick={() => setChosenMode("review")}
                >
                  <div className="ex-mode-card-top">
                    <span className="ex-mode-ico is-review" aria-hidden>
                      <Eye size={20} />
                    </span>
                    <span className="ex-mode-kicker">Open answers</span>
                  </div>
                  <h3>Review Mode</h3>
                  <p>
                    Read through questions with the correct answer and full
                    explanation already revealed—ideal for high-yield revision.
                  </p>
                  <span className="ex-mode-cta">
                    Select Review Mode <ArrowRight size={15} aria-hidden />
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 3: Session Configuration Modal (Quantity / Range / Topic / Timer) */}
      {selection && chosenMode && (
        <SessionSetupModal
          selection={selection}
          mode={chosenMode}
          topics={selectionTopics}
          allowModeSwitch={!presetMode}
          onBackMode={() => setChosenMode(null)}
          onClose={() => {
            setChosenMode(null);
            setSelection(null);
          }}
        />
      )}
    </section>
  );
}

function SessionSetupModal({
  selection,
  mode,
  topics,
  allowModeSwitch,
  onBackMode,
  onClose,
}: {
  selection: {
    module: string;
    courseId: string;
    disciplineLabel: string;
    available: number;
  };
  mode: StudyMode;
  topics: string[];
  allowModeSwitch: boolean;
  onBackMode: () => void;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(startSession, {});
  const maxSelectable = Math.min(100, Math.max(1, selection.available));
  const [selectionMode, setSelectionMode] = useState<"quantity" | "range">(
    "quantity",
  );
  const [count, setCount] = useState<number>(
    Math.min(10, maxSelectable),
  );
  const [rangeStart, setRangeStart] = useState<string>("1");
  const [rangeEnd, setRangeEnd] = useState<string>(
    String(Math.min(20, maxSelectable)),
  );
  const [topic, setTopic] = useState("");
  const [filter, setFilter] = useState<"all" | "bookmarks" | "mistakes">("all");
  const [minutes, setMinutes] = useState<number>(
    Math.max(5, Math.min(180, Math.ceil(Math.min(10, maxSelectable) * 1.5))),
  );

  const modeLabel =
    mode === "exam"
      ? "Exam Mode"
      : mode === "review"
        ? "Review Mode"
        : "Trial Mode";

  const parsedStart = parseInt(rangeStart, 10);
  const parsedEnd = parseInt(rangeEnd, 10);
  const rangeValid =
    !Number.isNaN(parsedStart) &&
    !Number.isNaN(parsedEnd) &&
    parsedStart >= 1 &&
    parsedEnd <= selection.available &&
    parsedEnd >= parsedStart &&
    parsedEnd - parsedStart + 1 <= 100;
  const rangeCount = rangeValid ? parsedEnd - parsedStart + 1 : 0;

  const effectiveCount = selectionMode === "range" ? rangeCount : count;
  const canStart =
    selection.available > 0 &&
    !pending &&
    (selectionMode === "quantity"
      ? count >= 1 && count <= maxSelectable
      : rangeValid);

  const applyQuantity = (nextQty: number) => {
    const clamped = Math.max(1, Math.min(maxSelectable, nextQty));
    setCount(clamped);
    if (mode === "exam") {
      setMinutes(Math.max(5, Math.min(180, Math.ceil(clamped * 1.5))));
    }
  };

  return (
    <div
      className="adm-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exSetupTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending) onClose();
      }}
    >
      <div className="ex-modal ex-setup-modal">
        <div className="ex-modal-head">
          <div>
            <div className="ex-setup-crumb">
              {allowModeSwitch && (
                <button
                  type="button"
                  className="ex-link-back"
                  onClick={onBackMode}
                >
                  <ArrowLeft size={14} aria-hidden /> Change mode
                </button>
              )}
              <span>
                {modeLabel} · {selection.available} available
              </span>
            </div>
            <h2 id="exSetupTitle">{selection.disciplineLabel}</h2>
            <p className="ex-modal-sub">{selection.module}</p>
          </div>
          <button
            type="button"
            className="adm-modal-close"
            onClick={onClose}
            aria-label="Close session setup"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <form action={action} className="ex-setup-form">
          <input type="hidden" name="mode" value={mode} />
          <input type="hidden" name="module" value={selection.module} />
          <input type="hidden" name="course" value={selection.courseId} />
          <input type="hidden" name="selectionMode" value={selectionMode} />

          <div className="ex-seg is-full" role="tablist" aria-label="Selection method">
            <button
              type="button"
              role="tab"
              aria-selected={selectionMode === "quantity"}
              className={`ex-seg-btn${selectionMode === "quantity" ? " is-active" : ""}`}
              onClick={() => setSelectionMode("quantity")}
            >
              <Shuffle size={14} aria-hidden />
              By Quantity
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectionMode === "range"}
              className={`ex-seg-btn${selectionMode === "range" ? " is-active" : ""}`}
              onClick={() => setSelectionMode("range")}
            >
              <Hash size={14} aria-hidden />
              By Range
            </button>
          </div>

          {selectionMode === "quantity" ? (
            <div className="ex-field-block">
              <span className="ex-field-label">How many questions?</span>
              <div className="ex-preset-grid" role="group" aria-label="Question count presets">
                {PRESET_COUNTS.filter((n) => n < selection.available).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={count === n}
                    className={`ex-preset-btn${count === n ? " is-active" : ""}`}
                    onClick={() => applyQuantity(n)}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={count === maxSelectable}
                  className={`ex-preset-btn${count === maxSelectable ? " is-active" : ""}`}
                  onClick={() => applyQuantity(maxSelectable)}
                >
                  All ({maxSelectable})
                </button>
              </div>
              <label className="ex-input-row">
                <span>Custom count (1–{maxSelectable})</span>
                <input
                  type="number"
                  name="count"
                  aria-label="Questions"
                  value={count}
                  min={1}
                  max={maxSelectable}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) applyQuantity(n);
                  }}
                />
              </label>
            </div>
          ) : (
            <div className="ex-field-block">
              <span className="ex-field-label">
                Question range (1–{selection.available}, max 100 per block)
              </span>
              <div className="ex-range-row">
                <label className="ex-input-row">
                  <span>From Q#</span>
                  <input
                    type="number"
                    name="rangeStart"
                    min={1}
                    max={selection.available}
                    value={rangeStart}
                    onChange={(e) => setRangeStart(e.target.value)}
                  />
                </label>
                <label className="ex-input-row">
                  <span>To Q#</span>
                  <input
                    type="number"
                    name="rangeEnd"
                    min={1}
                    max={selection.available}
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(e.target.value)}
                  />
                </label>
              </div>
              <input type="hidden" name="count" value={Math.max(1, rangeCount)} />
              <p className="ex-helper-note">
                {rangeValid
                  ? `Covers Q${parsedStart}–Q${parsedEnd} (${rangeCount} ${rangeCount === 1 ? "question" : "questions"} in sequential order).`
                  : `Enter a valid start and end between 1 and ${selection.available}.`}
              </p>
            </div>
          )}

          <div className="ex-two-fields">
            {topics.length > 0 ? (
              <label className="ex-input-row">
                <span>Topic</span>
                <select
                  name="topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                >
                  <option value="">All topics</option>
                  {topics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <input type="hidden" name="topic" value="" />
            )}

            <label className="ex-input-row">
              <span>Question pool</span>
              <select
                name="filter"
                value={filter}
                onChange={(e) =>
                  setFilter(e.target.value as "all" | "bookmarks" | "mistakes")
                }
              >
                <option value="all">All published questions</option>
                <option value="bookmarks">My bookmarks only</option>
                <option value="mistakes">Previous mistakes & blanks</option>
              </select>
            </label>
          </div>

          {mode === "exam" ? (
            <div className="ex-field-block">
              <div className="ex-field-head">
                <span className="ex-field-label">
                  <Clock size={14} aria-hidden /> Exam timer (minutes)
                </span>
                <div className="ex-mini-presets">
                  {[15, 30, 45, 60].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`ex-mini-btn${minutes === m ? " is-active" : ""}`}
                      onClick={() => setMinutes(m)}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                name="minutes"
                aria-label="Time in minutes"
                min={1}
                max={180}
                value={minutes}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!Number.isNaN(n)) setMinutes(Math.max(1, Math.min(180, n)));
                }}
              />
            </div>
          ) : (
            <input type="hidden" name="minutes" value={30} />
          )}

          {state.error && (
            <p className="ex-alert" role="alert">
              {state.error}
            </p>
          )}

          <div className="ex-modal-actions">
            <button
              type="button"
              className="ex-ghost-btn"
              onClick={onClose}
              disabled={pending}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="adm-btn-primary"
              disabled={!canStart}
            >
              {pending
                ? "Starting…"
                : mode === "exam"
                  ? `Start Exam · ${effectiveCount}Q`
                  : mode === "review"
                    ? `Open Review · ${effectiveCount}Q`
                    : `Begin Trial · ${effectiveCount}Q`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BookmarksRibbon({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="ex-inline-stat">
      <Bookmark size={14} aria-hidden />
      {count} {count === 1 ? "bookmarked question" : "bookmarked questions"}
    </span>
  );
}
