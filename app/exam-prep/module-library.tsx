"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Eye,
  Folder,
  FolderOpen,
  GraduationCap,
  Hash,
  Layers,
  Search,
  Shuffle,
  SlidersHorizontal,
  Star,
  Timer,
  CheckCircle2,
  X,
} from "lucide-react";
import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { startSession } from "./actions";

export type ExamCourse = {
  id: string;
  name: string;
  module: string;
  available: number;
};

export type StudyMode = "practice" | "exam" | "review";
type SortKey = "starred" | "az" | "most" | "starred_only";

const FAV_KEY = "mms-exam-fav-modules";
const FAV_EVENT = "mms-exam-fav-change";
const PRESET_COUNTS = [10, 20, 30, 50, 75, 100, 150] as const;

const SORT_OPTIONS: { value: SortKey; label: string; desc: string }[] = [
  { value: "starred", label: "Starred first", desc: "Pinned folders at the top" },
  { value: "az", label: "A to Z", desc: "Alphabetical module order" },
  { value: "most", label: "Most questions", desc: "Largest question pools first" },
  { value: "starred_only", label: "Starred only", desc: "Show only pinned modules" },
];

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

const FOLDER_ACCENTS = [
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
  return FOLDER_ACCENTS[hash % FOLDER_ACCENTS.length];
}

export function ModuleLibrary({
  courses,
  search,
  onClearSearch,
  activeMode,
  activeModule,
  onSelectModule,
  reviewModeOn = false,
  onToggleReviewMode,
}: {
  courses: ExamCourse[];
  search: string;
  onClearSearch: () => void;
  activeMode: StudyMode;
  activeModule: string | null;
  onSelectModule: (moduleName: string | null) => void;
  reviewModeOn?: boolean;
  onToggleReviewMode?: () => void;
}) {
  const [sort, setSort] = useState<SortKey>("starred");
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const filterMenuRef = useRef<HTMLDivElement | null>(null);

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

  const [selection, setSelection] = useState<{
    module: string;
    courseId: string;
    disciplineLabel: string;
    available: number;
  } | null>(null);
  const [modalMode, setModalMode] = useState<StudyMode>(activeMode);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        filterMenuRef.current &&
        !filterMenuRef.current.contains(e.target as Node)
      ) {
        setFilterMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (filterMenuOpen) setFilterMenuOpen(false);
        else if (selection) setSelection(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [filterMenuOpen, selection]);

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
    let list = modules.filter((m) => {
      if (sort === "starred_only" && !favorites.includes(m.name)) {
        return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.disciplines.some((d) => d.name.toLowerCase().includes(q))
      );
    });

    list = [...list].sort((a, b) => {
      if (sort === "starred" || sort === "starred_only") {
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
    return list;
  }, [modules, search, sort, favorites]);

  const openDisciplineSetup = (
    moduleName: string,
    courseId: string,
    disciplineLabel: string,
    available: number,
  ) => {
    setModalMode(activeMode);
    setSelection({ module: moduleName, courseId, disciplineLabel, available });
  };

  const activeModuleObj = activeModule
    ? modules.find((m) => m.name === activeModule) ?? null
    : null;

  const activeSortOption =
    SORT_OPTIONS.find((opt) => opt.value === sort) ?? SORT_OPTIONS[0];

  const activeModeLabel =
    activeMode === "exam"
      ? "Exam Mode"
      : activeMode === "review"
        ? "Review Mode"
        : "Trial Mode";

  if (!courses.length) {
    return (
      <div className="ex-empty-card">
        <Folder size={28} aria-hidden />
        <h2>No study modules yet</h2>
        <p>
          Once your cohort courses and practice questions are published in the
          Question Bank, your study folders will appear right here.
        </p>
      </div>
    );
  }

  return (
    <section className="ex-library" aria-label="Study Modules">
      {activeModuleObj ? (
        <div className="ex-drilldown">
          {/* Top Back Button Bar */}
          <div className="ex-drill-bar">
            <button
              type="button"
              className="ex-back-btn"
              onClick={() => onSelectModule(null)}
            >
              <ArrowLeft size={16} aria-hidden />
              Back to Study Modules
            </button>

            <button
              type="button"
              className={`ex-drill-star${favorites.includes(activeModuleObj.name) ? " is-starred" : ""}`}
              onClick={() => toggleFavorite(activeModuleObj.name)}
              aria-pressed={favorites.includes(activeModuleObj.name)}
              aria-label={
                favorites.includes(activeModuleObj.name)
                  ? `Unstar ${activeModuleObj.name}`
                  : `Star ${activeModuleObj.name}`
              }
            >
              <Star
                size={16}
                fill={
                  favorites.includes(activeModuleObj.name)
                    ? "currentColor"
                    : "none"
                }
                aria-hidden
              />
              <span>
                {favorites.includes(activeModuleObj.name)
                  ? "Starred"
                  : "Star module"}
              </span>
            </button>
          </div>

          <div className="ex-drill-folder-banner">
            <span
              className="ex-drill-folder-icon"
              style={{ color: accentFor(activeModuleObj.name) }}
              aria-hidden
            >
              <FolderOpen size={24} />
            </span>
            <div className="ex-drill-copy">
              <h2>{activeModuleObj.name}</h2>
              <p className="ex-meta-line">
                <span className="tabular">
                  {activeModuleObj.total}{" "}
                  {activeModuleObj.total === 1 ? "question" : "questions"}
                </span>
                <span aria-hidden>·</span>
                <span className="tabular">
                  {activeModuleObj.disciplines.length}{" "}
                  {activeModuleObj.disciplines.length === 1
                    ? "discipline"
                    : "disciplines"}
                </span>
                <span aria-hidden>·</span>
                <span className="ex-inline-stat">{activeModeLabel}</span>
              </p>
            </div>
          </div>

          <div className="ex-card-grid">
            <button
              type="button"
              className="ex-study-card is-featured"
              onClick={() =>
                openDisciplineSetup(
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
                <span className="tabular">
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
                    openDisciplineSetup(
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
                    <span className="tabular">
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
          {/* Clean Study Modules Header + Review Mode Pill + Theme-Matched Filter Menu */}
          <div className="ex-modules-row-head">
            <h2 className="ex-section-title">Study Modules</h2>

            <div className="ex-modules-row-actions">
              {onToggleReviewMode && (
                <button
                  type="button"
                  aria-pressed={reviewModeOn}
                  className={`ex-review-pill-btn${reviewModeOn ? " is-active" : ""}`}
                  onClick={onToggleReviewMode}
                >
                  <Eye size={14} aria-hidden />
                  <span>{reviewModeOn ? "Review On" : "Review"}</span>
                </button>
              )}

              <div className="ex-filter-wrap" ref={filterMenuRef}>
              <button
                type="button"
                className={`ex-filter-trigger${filterMenuOpen ? " is-open" : ""}`}
                onClick={() => setFilterMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={filterMenuOpen}
              >
                <SlidersHorizontal size={15} aria-hidden />
                <span>{activeSortOption.label}</span>
                <ChevronDown
                  size={15}
                  className={filterMenuOpen ? "is-rotated" : ""}
                  aria-hidden
                />
              </button>

              {filterMenuOpen && (
                <div
                  className="ex-filter-popover"
                  role="menu"
                  aria-label="Filter and sort modules"
                >
                  {SORT_OPTIONS.map((opt) => {
                    const selected = sort === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        className={`ex-filter-option${selected ? " is-selected" : ""}`}
                        onClick={() => {
                          setSort(opt.value);
                          setFilterMenuOpen(false);
                        }}
                      >
                        <span className="ex-filter-option-copy">
                          <b>{opt.label}</b>
                          <small>{opt.desc}</small>
                        </span>
                        {selected && (
                          <span className="ex-filter-check" aria-hidden>
                            <Check size={14} strokeWidth={2.75} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {filteredModules.length ? (
            <div className="ex-folder-grid">
              {filteredModules.map((mod) => {
                const starred = favorites.includes(mod.name);
                const folderColor = accentFor(mod.name);
                return (
                  <article
                    key={mod.name}
                    className={`ex-folder-item${starred ? " is-starred" : ""}`}
                    style={
                      {
                        "--folder-accent": folderColor,
                      } as React.CSSProperties
                    }
                  >
                    {/* Continuous Seamless SVG Back Folder Shell (Zero Gap Between Tab and Body) */}
                    <svg
                      className="ex-folder-svg"
                      viewBox="0 0 320 206"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        className="ex-folder-svg-back"
                        d="M 18 2 L 116 2 C 127 2 133 8 140 17 L 146 25 C 150 30 155 32 162 32 L 302 32 C 311 32 318 39 318 48 L 318 188 C 318 197 311 204 302 204 L 18 204 C 9 204 2 197 2 188 L 2 18 C 2 9 9 2 18 2 Z"
                      />
                    </svg>

                    {/* Tab Label Sitting Flush Inside the Joined Folder Tab */}
                    <span className="ex-folder-tab-caption tabular" aria-hidden>
                      {mod.disciplines.length}{" "}
                      {mod.disciplines.length === 1
                        ? "discipline"
                        : "disciplines"}
                    </span>

                    {/* Two Stacked Study Sheets Tucked Inside the Folder Pocket */}
                    <span className="ex-folder-paper is-back" aria-hidden />
                    <span className="ex-folder-paper is-front" aria-hidden>
                      <span className="ex-paper-line is-long" />
                      <span className="ex-paper-line is-short" />
                    </span>

                    {/* Front Folder Pocket Overlapping the Sheets */}
                    <div
                      className="ex-folder-pocket"
                      onClick={() => onSelectModule(mod.name)}
                    >
                      <div className="ex-folder-pocket-head">
                        <span className="ex-folder-title">{mod.name}</span>
                        <button
                          type="button"
                          className={`ex-folder-star${starred ? " is-starred" : ""}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(mod.name);
                          }}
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

                      <div className="ex-folder-pocket-foot">
                        <span className="ex-folder-meta tabular">
                          {mod.total}{" "}
                          {mod.total === 1 ? "question" : "questions"}
                        </span>

                        <button
                          type="button"
                          className="ex-open-pill"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectModule(mod.name);
                          }}
                        >
                          <span>Open</span>
                          <ArrowRight size={14} aria-hidden />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="ex-empty-card">
              {sort === "starred_only" && !search ? (
                <>
                  <Star size={24} aria-hidden />
                  <h3>No starred modules yet</h3>
                  <p>
                    Tap the star icon on any module folder to pin your priority
                    subjects for quick access.
                  </p>
                  <button
                    type="button"
                    className="ex-ghost-btn"
                    onClick={() => setSort("starred")}
                  >
                    Show all modules
                  </button>
                </>
              ) : (
                <>
                  <Search size={24} aria-hidden />
                  <p>No study modules match your search or filter.</p>
                  <button
                    type="button"
                    className="ex-ghost-btn"
                    onClick={() => {
                      onClearSearch();
                      setSort("starred");
                    }}
                  >
                    Reset filters
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Simplified Session Setup Modal (No Topic, No Question Pool, Presets up to 150) */}
      {selection && (
        <SessionSetupModal
          selection={selection}
          mode={modalMode}
          onChangeMode={setModalMode}
          onClose={() => setSelection(null)}
        />
      )}
    </section>
  );
}

function SessionSetupModal({
  selection,
  mode,
  onChangeMode,
  onClose,
}: {
  selection: {
    module: string;
    courseId: string;
    disciplineLabel: string;
    available: number;
  };
  mode: StudyMode;
  onChangeMode: (m: StudyMode) => void;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(startSession, {});
  const maxSelectable = Math.min(150, Math.max(1, selection.available));
  const [selectionMode, setSelectionMode] = useState<"quantity" | "range">(
    "quantity",
  );
  const [count, setCount] = useState<number>(Math.min(10, maxSelectable));
  const [rangeStart, setRangeStart] = useState<string>("1");
  const [rangeEnd, setRangeEnd] = useState<string>(
    String(Math.min(20, maxSelectable)),
  );
  const [minutes, setMinutes] = useState<number>(
    Math.max(5, Math.min(240, Math.ceil(Math.min(10, maxSelectable) * 1.5))),
  );

  const parsedStart = parseInt(rangeStart, 10);
  const parsedEnd = parseInt(rangeEnd, 10);
  const rangeValid =
    !Number.isNaN(parsedStart) &&
    !Number.isNaN(parsedEnd) &&
    parsedStart >= 1 &&
    parsedEnd <= selection.available &&
    parsedEnd >= parsedStart &&
    parsedEnd - parsedStart + 1 <= 150;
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
      setMinutes(Math.max(5, Math.min(240, Math.ceil(clamped * 1.5))));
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
            <p className="ex-modal-kicker">
              {selection.module} ·{" "}
              <span className="tabular">{selection.available} available</span>
            </p>
            <h2 id="exSetupTitle">{selection.disciplineLabel}</h2>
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

        {selection.available === 0 ? (
          <div className="ex-empty-inline">
            <p>
              This discipline has no published practice questions yet. Choose
              another discipline or ask your course admin to publish questions
              in the Question Bank.
            </p>
            <button
              type="button"
              className="ex-ghost-btn"
              onClick={onClose}
            >
              Back to disciplines
            </button>
          </div>
        ) : (
          <form action={action} className="ex-setup-form">
            <input type="hidden" name="mode" value={mode} />
            <input type="hidden" name="module" value={selection.module} />
            <input type="hidden" name="course" value={selection.courseId} />
            <input type="hidden" name="selectionMode" value={selectionMode} />
            <input type="hidden" name="topic" value="" />
            <input type="hidden" name="filter" value="all" />

            {/* Compact Mode Switcher (pre-selected from Header Trial/Exam or Review Mode) */}
            <div className="ex-field-block">
              <span className="ex-field-label">Study mode</span>
              <div
                className="ex-seg is-three"
                role="radiogroup"
                aria-label="Study mode"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === "practice"}
                  className={`ex-seg-btn${mode === "practice" ? " is-active" : ""}`}
                  onClick={() => onChangeMode("practice")}
                >
                  <CheckCircle2 size={14} aria-hidden />
                  Trial
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === "exam"}
                  className={`ex-seg-btn${mode === "exam" ? " is-active" : ""}`}
                  onClick={() => onChangeMode("exam")}
                >
                  <Timer size={14} aria-hidden />
                  Exam
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === "review"}
                  className={`ex-seg-btn${mode === "review" ? " is-active" : ""}`}
                  onClick={() => onChangeMode("review")}
                >
                  <Eye size={14} aria-hidden />
                  Review
                </button>
              </div>
            </div>

            <div
              className="ex-seg is-full"
              role="tablist"
              aria-label="Selection method"
            >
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
                <div
                  className="ex-preset-grid"
                  role="group"
                  aria-label="Question count presets"
                >
                  {PRESET_COUNTS.map((n) => {
                    const unavailable = n > selection.available;
                    return (
                      <button
                        key={n}
                        type="button"
                        disabled={unavailable}
                        aria-pressed={count === n && !unavailable}
                        title={
                          unavailable
                            ? `Only ${selection.available} available`
                            : `${n} questions`
                        }
                        className={`ex-preset-btn tabular${count === n && !unavailable ? " is-active" : ""}`}
                        onClick={() => applyQuantity(n)}
                      >
                        {n}
                      </button>
                    );
                  })}
                  {!(PRESET_COUNTS as readonly number[]).includes(
                    maxSelectable,
                  ) && (
                    <button
                      type="button"
                      aria-pressed={count === maxSelectable}
                      className={`ex-preset-btn tabular${count === maxSelectable ? " is-active" : ""}`}
                      onClick={() => applyQuantity(maxSelectable)}
                    >
                      All ({maxSelectable})
                    </button>
                  )}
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
                  Question range (1–{selection.available}, max 150 per block)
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
                <input
                  type="hidden"
                  name="count"
                  value={Math.max(1, rangeCount)}
                />
                <p className="ex-helper-note">
                  {rangeValid
                    ? `Covers Q${parsedStart}–Q${parsedEnd} (${rangeCount} ${rangeCount === 1 ? "question" : "questions"} in sequential order).`
                    : `Enter a valid start and end between 1 and ${selection.available}.`}
                </p>
              </div>
            )}

            {mode === "exam" ? (
              <div className="ex-field-block">
                <div className="ex-field-head">
                  <span className="ex-field-label">
                    <Clock size={14} aria-hidden /> Exam timer (minutes)
                  </span>
                  <div className="ex-mini-presets">
                    {[15, 30, 45, 60, 90].map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`ex-mini-btn tabular${minutes === m ? " is-active" : ""}`}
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
                  max={240}
                  value={minutes}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n))
                      setMinutes(Math.max(1, Math.min(240, n)));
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
        )}
      </div>
    </div>
  );
}
