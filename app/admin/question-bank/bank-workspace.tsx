"use client";
/* eslint-disable @next/next/no-img-element -- authenticated embedded images are already data URIs. */

import {
  Archive,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileEdit,
  FolderTree,
  ImageIcon,
  LayoutGrid,
  List,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  X,
  Bookmark,
  Layers,
} from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import type {
  BankData,
  BankFilters,
  BankQuestion,
  BankCategory,
} from "../../../lib/mcq-bank";
import { bulkUpdateQuestions } from "./actions";

const metricLabels = [
  ["all", "All questions", BookOpen],
  ["published", "Live", CheckCircle2],
  ["draft", "Drafts", FileEdit],
  ["archived", "Archived", Archive],
  ["media", "With images", ImageIcon],
  ["assessment", "Assessment only", ShieldCheck],
] as const;
type Mode = "manager" | "legacy";
type SavedView = { name: string; filters: BankFilters };
const defaultFilters: BankFilters = {
  search: "",
  cohort: "",
  module: "",
  course: "",
  status: "all",
  media: "all",
  practice: "all",
  sort: "newest",
  page: 1,
  size: 18,
};
const moduleKey = (c: BankCategory) => JSON.stringify([c.cohort_id, c.module]);
const statusLabel = (s: string) =>
  s === "published" ? "Live" : s === "archived" ? "Archived" : "Draft";

function QuestionCard({
  q,
  checked,
  onCheck,
}: {
  q: BankQuestion;
  checked: boolean;
  onCheck: () => void;
}) {
  return (
    <article className={"mb-card" + (checked ? " is-selected" : "")}>
      <div className="mb-card-top">
        <input
          type="checkbox"
          aria-label={"Select question: " + q.stem.slice(0, 90)}
          checked={checked}
          onChange={onCheck}
        />
        <span className={"mb-status is-" + q.status}>
          {statusLabel(q.status)}
        </span>
        <span className="mb-card-use">
          {q.practice_enabled ? "Practice" : "Assessment only"}
        </span>
      </div>
      <Link href={"/admin/question-bank/" + q.id} className="mb-card-content">
        {q.thumbnail &&
          /^data:image\/(png|jpeg|gif|webp);base64,/.test(q.thumbnail) && (
            <div className="mb-thumbnail">
              <img src={q.thumbnail} alt="Question attachment" />
            </div>
          )}
        <h3>{q.stem}</h3>
        <p>
          {q.module_name} <span>›</span> {q.course_name}
        </p>
        {q.topic && <p className="mb-topic">{q.topic}</p>}
      </Link>
      <div className="mb-card-footer">
        <span>
          {q.option_count} choices{" "}
          {q.image_count > 0 && (
            <span>
              <ImageIcon size={13} /> {q.image_count}
            </span>
          )}{" "}
          {q.has_explanation && (
            <span title="Has explanation">
              <CheckCircle2 size={13} /> Rationale
            </span>
          )}
        </span>
        <Link href={"/admin/question-bank/" + q.id} className="mb-open">
          Open <ArrowRight size={14} />
        </Link>
      </div>
    </article>
  );
}

export function BankWorkspace({
  initial,
  initialFilters,
  assessmentOnly,
  preferenceKey,
}: {
  initial: BankData;
  initialFilters: BankFilters;
  assessmentOnly?: boolean;
  preferenceKey: string;
}) {
  const [mode, setMode] = useState<Mode>("manager");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [filters, setFilters] = useState(initialFilters);
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [categorySelection, setCategorySelection] = useState<string[]>([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [operation, setOperation] = useState("publish");
  const [targetCourse, setTargetCourse] = useState("");
  const [targetTopic, setTargetTopic] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const [viewName, setViewName] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRevision((n) => n + 1);
  }, [initial]);
  const [bulkState, bulkAction, pending] = useActionState(
    bulkUpdateQuestions,
    {},
  );
  useEffect(() => {
    try {
      const stored = localStorage.getItem(preferenceKey);
      if (stored) {
        const p = JSON.parse(stored);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (p.mode === "legacy" || p.mode === "manager") setMode(p.mode);
        if (p.layout === "grid" || p.layout === "list") setLayout(p.layout);
        if (Array.isArray(p.views)) setSavedViews(p.views.slice(0, 20));
      }
    } catch {
      /* browser storage unavailable */
    }
  }, [preferenceKey]);
  const remember = (
    nextMode: Mode,
    nextLayout: "grid" | "list",
    views: SavedView[],
  ) => {
    try {
      localStorage.setItem(
        preferenceKey,
        JSON.stringify({ mode: nextMode, layout: nextLayout, views }),
      );
    } catch {}
  };
  const change = (patch: Partial<BankFilters>) => {
    setLoading(true);
    setFilters((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));
    setSelected([]);
    setCategorySelection([]);
    setBulkOpen(false);
  };
  useEffect(() => {
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setFailed(false);
      try {
        const params = new URLSearchParams(
          Object.entries(filters).map(([k, v]) => [k, String(v)]),
        );
        const res = await fetch("/api/admin/mcq-bank?" + params, {
          signal: abort.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error();
        const result: BankData = await res.json();
        if (!abort.signal.aborted) setData(result);
      } catch {
        if (!abort.signal.aborted) setFailed(true);
      } finally {
        if (!abort.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [filters, revision]);
  useEffect(() => {
    if (bulkState.message) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelected([]);
      setCategorySelection([]);
      setBulkOpen(false);
      setRevision((n) => n + 1);
    }
  }, [bulkState]);
  const groups = useMemo(() => {
    const map = new Map<string, BankCategory[]>();
    for (const c of data.categories) {
      const k = moduleKey(c);
      map.set(k, [...(map.get(k) ?? []), c]);
    }
    return [...map.entries()];
  }, [data.categories]);
  const cohorts = [
    ...new Map(initial.categories.map((c) => [c.cohort_id, c.cohort_name])),
  ];
  const modules = [...new Set(data.categories.map((c) => c.module))].sort();
  const disciplines = data.categories.filter(
    (c) => !filters.module || c.module === filters.module,
  );
  const selectPage = () => {
    setCategorySelection([]);
    setSelected(
      data.questions.every((q) => selected.includes(q.id))
        ? []
        : data.questions.map((q) => q.id),
    );
  };
  const selectCategory = (ids: string[]) => {
    setSelected([]);
    setCategorySelection(ids);
    setBulkOpen(true);
  };
  const categoryCount = data.categories
    .filter((c) => categorySelection.includes(c.id))
    .reduce((n, c) => n + c.count, 0);
  const count = categorySelection.length ? categoryCount : selected.length;
  const active = Object.entries(filters).filter(
    ([k, v]) =>
      !["page", "size", "sort"].includes(k) &&
      v !== defaultFilters[k as keyof BankFilters],
  );
  const chooseMode = (next: Mode) => {
    setMode(next);
    change({ course: "", module: "", size: next === "legacy" ? 50 : 18 });
    remember(next, layout, savedViews);
  };
  const metric = (key: (typeof metricLabels)[number][0]) =>
    change({
      status: ["published", "draft", "archived"].includes(key) ? key : "all",
      media: key === "media" ? "with" : "all",
      practice: key === "assessment" ? "assessment" : "all",
    });
  const chooseCourse = (c: BankCategory) => {
    change({ cohort: c.cohort_id, module: c.module, course: c.id, size: 50 });
  };
  const toggleExpanded = (key: string) =>
    setExpanded((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  const saveView = () => {
    if (!viewName.trim()) return;
    const next = [
      ...savedViews.filter((v) => v.name !== viewName.trim()),
      { name: viewName.trim().slice(0, 40), filters: { ...filters, page: 1 } },
    ].slice(-20);
    setSavedViews(next);
    remember(mode, layout, next);
    setViewName("");
  };
  const pageCount = Math.max(1, Math.ceil(data.total / data.size));
  function results() {
    return (
      <>
        <div className="mb-results-bar">
          <label className="qb-check">
            <input
              type="checkbox"
              checked={
                !!data.questions.length &&
                data.questions.every((q) => selected.includes(q.id))
              }
              onChange={selectPage}
              disabled={loading || !data.questions.length}
            />{" "}
            Select page
          </label>
          <span aria-live="polite">
            {loading ? "Loading…" : `${data.total.toLocaleString()} questions`}
          </span>
          <div className="mb-spacer" />
          {mode === "manager" && (
            <div className="ex-seg" aria-label="Layout view">
              <button
                className={
                  "ex-seg-btn" + (layout === "grid" ? " is-active" : "")
                }
                aria-label="Grid"
                aria-pressed={layout === "grid"}
                onClick={() => {
                  setLayout("grid");
                  remember(mode, "grid", savedViews);
                }}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                className={
                  "ex-seg-btn" + (layout === "list" ? " is-active" : "")
                }
                aria-label="List"
                aria-pressed={layout === "list"}
                onClick={() => {
                  setLayout("list");
                  remember(mode, "list", savedViews);
                }}
              >
                <List size={16} />
              </button>
            </div>
          )}
        </div>
        {failed ? (
          <div className="ex-empty-card">
            <h3>Unable to load questions</h3>
            <button
              className="ex-ghost-btn"
              onClick={() => setRevision((n) => n + 1)}
            >
              Try again
            </button>
          </div>
        ) : !data.questions.length ? (
          <div className="ex-empty-card">
            <BookOpen size={28} />
            <h3>{loading ? "Loading questions…" : "No matching questions"}</h3>
            <p>Try changing filters or add a question.</p>
          </div>
        ) : (
          <div
            className={
              "mb-questions " +
              (mode === "legacy" || layout === "list" ? "is-list" : "") +
              (loading ? " is-loading" : "")
            }
          >
            {data.questions.map((q) => (
              <QuestionCard
                key={q.id}
                q={q}
                checked={
                  selected.includes(q.id) ||
                  categorySelection.includes(q.course_id)
                }
                onCheck={() => {
                  setCategorySelection([]);
                  setSelected((prev) =>
                    prev.includes(q.id)
                      ? prev.filter((id) => id !== q.id)
                      : [...prev, q.id],
                  );
                }}
              />
            ))}
          </div>
        )}
        {data.total > 0 && (
          <div className="mb-pagination">
            <span>
              {(data.page - 1) * data.size + 1}–
              {Math.min(data.page * data.size, data.total)} of {data.total}
            </span>
            <button
              className="ex-ghost-btn"
              aria-label="Previous page"
              disabled={loading || data.page <= 1}
              onClick={() => change({ page: data.page - 1 })}
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {data.page} / {pageCount}
            </span>
            <button
              className="ex-ghost-btn"
              aria-label="Next page"
              disabled={loading || data.page >= pageCount}
              onClick={() => change({ page: data.page + 1 })}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </>
    );
  }
  return (
    <section className="mb-workspace" aria-label="MCQ bank">
      <header className="mb-head">
        <h1>MCQ Bank</h1>
        <div className="ex-seg" aria-label="Bank workspace">
          <button
            className={"ex-seg-btn" + (mode === "manager" ? " is-active" : "")}
            aria-pressed={mode === "manager"}
            onClick={() => chooseMode("manager")}
          >
            <LayoutGrid size={16} /> Manager
          </button>
          <button
            className={"ex-seg-btn" + (mode === "legacy" ? " is-active" : "")}
            aria-pressed={mode === "legacy"}
            onClick={() => chooseMode("legacy")}
          >
            <FolderTree size={16} /> Legacy
          </button>
        </div>
      </header>
      <div className="mb-metrics">
        {metricLabels.map(([key, label, Icon]) => (
          <button
            type="button"
            key={key}
            className={
              "mb-metric" +
              ((
                key === "media"
                  ? filters.media === "with"
                  : key === "assessment"
                    ? filters.practice === "assessment"
                    : filters.status === key &&
                      filters.media === "all" &&
                      filters.practice === "all"
              )
                ? " is-active"
                : "")
            }
            onClick={() => metric(key)}
          >
            <span>
              <Icon size={15} />
              {label}
            </span>
            <strong>{data.counts[key].toLocaleString()}</strong>
          </button>
        ))}
      </div>
      <div className="mb-tools">
        <div className="mb-toolbar">
          <label className="ex-search-box mb-search">
            <Search size={17} />
            <input
              type="search"
              aria-label="Search bank"
              placeholder="Search questions, topics, disciplines…"
              maxLength={100}
              value={filters.search}
              onChange={(e) => change({ search: e.target.value })}
            />
          </label>
          <button
            className="ex-ghost-btn"
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen((v) => !v)}
          >
            <SlidersHorizontal size={16} /> Filters{" "}
            {active.length > 0 && (
              <span className="mb-filter-count">{active.length}</span>
            )}
          </button>
          <Link
            className="ex-ghost-btn"
            href={
              "/admin/question-bank?importer=1" +
              (assessmentOnly ? "&assessment=1" : "")
            }
          >
            <Upload size={16} /> Import
          </Link>
          <Link
            className="adm-btn-primary"
            href={
              "/admin/question-bank/new" +
              (assessmentOnly ? "?assessment=1" : "") +
              (filters.course
                ? (assessmentOnly ? "&" : "?") + "course=" + filters.course
                : "")
            }
          >
            <Plus size={16} /> New question
          </Link>
        </div>
        {filterOpen && (
          <div className="mb-filters">
            {cohorts.length > 1 && (
              <label className="qb-field">
                Cohort
                <select
                  value={filters.cohort}
                  onChange={(e) =>
                    change({ cohort: e.target.value, module: "", course: "" })
                  }
                >
                  <option value="">All cohorts</option>
                  {cohorts.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="qb-field">
              Module
              <select
                value={filters.module}
                onChange={(e) => change({ module: e.target.value, course: "" })}
              >
                <option value="">All modules</option>
                {modules.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="qb-field">
              Discipline
              <select
                value={filters.course}
                onChange={(e) => change({ course: e.target.value })}
              >
                <option value="">All disciplines</option>
                {disciplines.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.module}
                    {cohorts.length > 1 ? " · " + c.cohort_name : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="qb-field">
              Status
              <select
                value={filters.status}
                onChange={(e) => change({ status: e.target.value })}
              >
                <option value="all">All statuses</option>
                <option value="published">Live</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <label className="qb-field">
              Media
              <select
                value={filters.media}
                onChange={(e) => change({ media: e.target.value })}
              >
                <option value="all">All media</option>
                <option value="with">With images</option>
                <option value="without">Without images</option>
              </select>
            </label>
            <label className="qb-field">
              Availability
              <select
                value={filters.practice}
                onChange={(e) => change({ practice: e.target.value })}
              >
                <option value="all">All questions</option>
                <option value="practice">Practice</option>
                <option value="assessment">Assessment only</option>
              </select>
            </label>
            <label className="qb-field">
              Sort by
              <select
                value={filters.sort}
                onChange={(e) => change({ sort: e.target.value })}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="module">Module &amp; discipline</option>
              </select>
            </label>
          </div>
        )}
        {active.length > 0 && (
          <div className="mb-chips">
            {active.map(([k, v]) => (
              <button
                key={k}
                onClick={() =>
                  change({
                    [k]: defaultFilters[k as keyof BankFilters],
                    ...(k === "module" || k === "cohort" ? { course: "" } : {}),
                  })
                }
              >
                {k === "course"
                  ? (data.categories.find((c) => c.id === v)?.name ??
                    "Discipline")
                  : k === "cohort"
                    ? (cohorts.find((c) => c[0] === v)?.[1] ?? "Cohort")
                    : k === "status"
                      ? statusLabel(String(v))
                      : String(v)}{" "}
                <X size={13} />
              </button>
            ))}
            <button
              onClick={() =>
                change({ ...defaultFilters, size: mode === "legacy" ? 50 : 18 })
              }
            >
              Clear all
            </button>
          </div>
        )}
        <details className="mb-saved">
          <summary>
            <Bookmark size={15} /> Saved views{" "}
            {savedViews.length > 0 && `(${savedViews.length})`}
          </summary>
          <div className="mb-saved-body">
            {savedViews.map((v) => (
              <div className="mb-view" key={v.name}>
                <button
                  className="ex-ghost-btn"
                  onClick={() =>
                    change({ ...v.filters, size: mode === "legacy" ? 50 : 18 })
                  }
                >
                  {v.name}
                </button>
                <button
                  aria-label={"Remove saved view " + v.name}
                  onClick={() => {
                    const next = savedViews.filter((x) => x.name !== v.name);
                    setSavedViews(next);
                    remember(mode, layout, next);
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
            <input
              aria-label="Saved view name"
              placeholder="Name this view"
              maxLength={40}
              value={viewName}
              onChange={(e) => setViewName(e.target.value)}
            />
            <button
              className="ex-ghost-btn"
              disabled={!viewName.trim()}
              onClick={saveView}
            >
              Save current view
            </button>
          </div>
        </details>
      </div>
      {mode === "manager" && (
        <div className="mb-category-select">
          <Layers size={16} />
          <span>Select category</span>
          <select
            aria-label="Select category"
            value=""
            onChange={(e) => {
              if (!e.target.value) return;
              const [kind, key] = JSON.parse(e.target.value);
              selectCategory(
                kind === "module"
                  ? (groups.find((g) => g[0] === key)?.[1] ?? []).map(
                      (c) => c.id,
                    )
                  : [key],
              );
            }}
          >
            <option value="">Choose module or discipline…</option>
            {groups.map(([key, cs]) => (
              <optgroup
                key={key}
                label={
                  cs[0].module +
                  (cohorts.length > 1 ? " · " + cs[0].cohort_name : "")
                }
              >
                <option value={JSON.stringify(["module", key])}>
                  All disciplines · {cs[0].module} (
                  {cs.reduce((n, c) => n + c.count, 0)})
                </option>
                {cs.map((c) => (
                  <option key={c.id} value={JSON.stringify(["course", c.id])}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      )}
      {(selected.length > 0 || categorySelection.length > 0) && (
        <div className="mb-selection">
          <strong>
            {count} selected
            {categorySelection.length > 0 ? " · entire category" : ""}
          </strong>
          <button
            className="qb-inline-btn"
            onClick={() => {
              setSelected([]);
              setCategorySelection([]);
              setBulkOpen(false);
            }}
          >
            Clear
          </button>
          <div className="mb-spacer" />
          <a
            className="ex-ghost-btn"
            href={
              "/api/admin/mcq-bank/export?" +
              new URLSearchParams({
                ids: selected.join(","),
                courses: categorySelection.join(","),
              })
            }
          >
            Export JSON
          </a>
          <button
            className="adm-btn-primary"
            onClick={() => setBulkOpen((v) => !v)}
          >
            Bulk actions <ChevronDown size={15} />
          </button>
        </div>
      )}
      {bulkOpen && count > 0 && (
        <form action={bulkAction} className="mb-bulk">
          <h3>Bulk actions</h3>
          {selected.map((id) => (
            <input key={id} type="hidden" name="ids" value={id} />
          ))}
          {categorySelection.map((id) => (
            <input key={id} type="hidden" name="courses" value={id} />
          ))}
          <label className="qb-field">
            Action
            <select
              name="operation"
              value={operation}
              onChange={(e) => setOperation(e.target.value)}
            >
              <option value="publish">Publish</option>
              <option value="draft">Move to draft</option>
              <option value="archive">Archive</option>
              <option value="enable_practice">Enable practice</option>
              <option value="disable_practice">Assessment only</option>
              <option value="move">Change discipline</option>
              <option value="topic">Set topic</option>
            </select>
          </label>
          {operation === "move" && (
            <label className="qb-field">
              Destination discipline
              <select
                name="targetCourse"
                value={targetCourse}
                onChange={(e) => setTargetCourse(e.target.value)}
              >
                <option value="">Choose discipline</option>
                {initial.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.module} / {c.name}
                    {cohorts.length > 1 ? " · " + c.cohort_name : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          {operation === "topic" && (
            <label className="qb-field">
              New topic
              <input
                name="targetTopic"
                maxLength={120}
                value={targetTopic}
                onChange={(e) => setTargetTopic(e.target.value)}
                placeholder="Leave empty to clear topic"
              />
            </label>
          )}
          <p className="qb-muted-note">
            Applies to {count} selected questions. Existing attempt revisions
            are preserved.
          </p>
          <div className="mb-toolbar">
            <button
              type="button"
              className="ex-ghost-btn"
              onClick={() => setBulkOpen(false)}
            >
              Cancel
            </button>
            <button
              className="adm-btn-primary"
              disabled={
                pending || loading || (operation === "move" && !targetCourse)
              }
            >
              {pending ? "Applying…" : "Apply action"}
            </button>
          </div>
        </form>
      )}
      {bulkState.message && (
        <p className="qb-status-ok" role="status">
          {bulkState.message}
        </p>
      )}
      {bulkState.error && (
        <p className="ex-alert" role="alert">
          {bulkState.error}
        </p>
      )}
      {mode === "manager" ? (
        results()
      ) : (
        <div className="mb-hierarchy">
          {!filters.course && filters.search && results()}
          {groups.map(([key, cs]) => (
            <section key={key} className="mb-module">
              <div className="mb-module-head">
                <button
                  aria-expanded={expanded.includes(key)}
                  onClick={() => toggleExpanded(key)}
                >
                  <ChevronRight
                    size={18}
                    className={expanded.includes(key) ? "mb-rotated" : ""}
                  />
                  <Layers size={19} />
                  <div>
                    <strong>{cs[0].module}</strong>
                    <small>
                      {cs.length} disciplines ·{" "}
                      {cs.reduce((n, c) => n + c.count, 0)} questions
                      {cohorts.length > 1 ? " · " + cs[0].cohort_name : ""}
                    </small>
                  </div>
                </button>
                <button
                  className="ex-ghost-btn"
                  onClick={() => selectCategory(cs.map((c) => c.id))}
                >
                  Select module
                </button>
              </div>
              {expanded.includes(key) && (
                <div className="mb-disciplines">
                  {cs.map((c) => (
                    <div key={c.id} className="mb-discipline">
                      <div className="mb-discipline-row">
                        <button
                          aria-expanded={filters.course === c.id}
                          onClick={() =>
                            filters.course === c.id
                              ? change({ course: "" })
                              : chooseCourse(c)
                          }
                        >
                          <ChevronRight
                            size={16}
                            className={
                              filters.course === c.id ? "mb-rotated" : ""
                            }
                          />
                          <BookOpen size={17} />
                          <strong>{c.name}</strong>
                          <span>{c.count} questions</span>
                        </button>
                        <Link
                          className="ex-ghost-btn"
                          aria-label={"Add question to " + c.name}
                          href={
                            "/admin/question-bank/new?course=" +
                            c.id +
                            (assessmentOnly ? "&assessment=1" : "")
                          }
                        >
                          <Plus size={16} />
                        </Link>
                        <button
                          className="ex-ghost-btn"
                          aria-label={"Select all " + c.name}
                          onClick={() => selectCategory([c.id])}
                        >
                          Select
                        </button>
                      </div>
                      {filters.course === c.id && (
                        <div className="mb-discipline-results">{results()}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
