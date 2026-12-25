"use client";

import {
  Archive,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FileEdit,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useActionState, useMemo, useState } from "react";
import type { DraftQuestion } from "../../../lib/mcq";
import { archiveQuestion, bulkUpdateQuestions, restoreQuestion } from "./actions";
import { QuestionForm, type Course } from "./forms";

export type BankQuestion = DraftQuestion & {
  id: string;
  course_id: string;
  course_name: string;
  module_name: string;
  topic: string;
  source: string;
  status: string;
  practice_enabled: boolean;
};

type StatusFilter = "all" | "published" | "draft" | "archived";
type ViewMode = "list" | "grid";

export function BankWorkspace({
  questions,
  courses,
  initialSearch,
  initialCourse,
}: {
  questions: BankQuestion[];
  courses: Course[];
  initialSearch: string;
  initialCourse: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [courseFilter, setCourseFilter] = useState(initialCourse);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [bulkState, bulkAction, bulkPending] = useActionState(
    bulkUpdateQuestions,
    {},
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (courseFilter && item.course_id !== courseFilter) return false;
      if (q) {
        const hay =
          `${item.stem} ${item.topic} ${item.course_name} ${item.module_name} ${item.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [questions, search, courseFilter, statusFilter]);

  const visibleIdSet = useMemo(
    () => new Set(filtered.map((q) => q.id)),
    [filtered],
  );
  const activeSelected = useMemo(
    () => selectedIds.filter((id) => visibleIdSet.has(id)),
    [selectedIds, visibleIdSet],
  );
  const allVisibleSelected =
    filtered.length > 0 && activeSelected.length === filtered.length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIdSet.has(id)));
    } else {
      setSelectedIds(filtered.map((q) => q.id));
    }
  };

  const counts = useMemo(() => {
    let published = 0;
    let draft = 0;
    let archived = 0;
    for (const q of questions) {
      if (q.status === "published") published++;
      else if (q.status === "archived") archived++;
      else draft++;
    }
    return { all: questions.length, published, draft, archived };
  }, [questions]);

  return (
    <section className="qb-workspace" aria-label="Saved questions">
      <div className="qb-ws-head">
        <div>
          <h2>Saved questions ({filtered.length})</h2>
          <p className="qb-muted-note">
            Filter live, edit inline, or select multiple questions for bulk
            publishing and status changes.
          </p>
        </div>

        <div className="ex-seg" role="group" aria-label="Layout view">
          <button
            type="button"
            className={`ex-seg-btn${viewMode === "list" ? " is-active" : ""}`}
            onClick={() => setViewMode("list")}
            aria-pressed={viewMode === "list"}
          >
            <List size={14} aria-hidden />
            List
          </button>
          <button
            type="button"
            className={`ex-seg-btn${viewMode === "grid" ? " is-active" : ""}`}
            onClick={() => setViewMode("grid")}
            aria-pressed={viewMode === "grid"}
          >
            <LayoutGrid size={14} aria-hidden />
            Grid
          </button>
        </div>
      </div>

      {/* Filter Toolbar (also acts as server search form for >200 banks) */}
      <form className="qb-toolbar" method="get">
        <label className="ex-search-box qb-search-input">
          <Search size={15} aria-hidden />
          <input
            name="search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={100}
            placeholder="Search stems, topics, modules…"
            aria-label="Search bank"
          />
          {search && (
            <button
              type="button"
              className="qb-clear-ico"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden />
            </button>
          )}
        </label>

        <select
          name="course"
          aria-label="Filter course"
          className="ex-sort-select"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">All courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.module} — {c.name}
            </option>
          ))}
        </select>

        <button type="submit" className="ex-ghost-btn">
          Search questions
        </button>
      </form>

      {/* Status tabs + Select all */}
      <div className="qb-subbar">
        <div className="ex-seg" role="tablist" aria-label="Filter by status">
          {(
            [
              ["all", `All (${counts.all})`],
              ["published", `Published (${counts.published})`],
              ["draft", `Draft (${counts.draft})`],
              ["archived", `Archived (${counts.archived})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={statusFilter === key}
              className={`ex-seg-btn${statusFilter === key ? " is-active" : ""}`}
              onClick={() => setStatusFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {filtered.length > 0 && (
          <label className="qb-check qb-select-all">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleSelectAll}
            />
            <span>Select all shown ({filtered.length})</span>
          </label>
        )}
      </div>

      {/* Bulk Action Bar */}
      {activeSelected.length > 0 && (
        <form action={bulkAction} className="qb-bulk-bar" aria-label="Bulk actions">
          {activeSelected.map((id) => (
            <input key={id} type="hidden" name="ids" value={id} />
          ))}
          <div className="qb-bulk-left">
            <strong className="tabular">
              {activeSelected.length} selected
            </strong>
            <button
              type="button"
              className="qb-inline-btn"
              onClick={() => setSelectedIds([])}
            >
              Clear
            </button>
          </div>
          <div className="qb-bulk-actions">
            <button
              type="submit"
              name="operation"
              value="publish"
              className="adm-btn-primary qb-sm-btn"
              disabled={bulkPending}
            >
              <CheckCircle2 size={14} aria-hidden /> Publish
            </button>
            <button
              type="submit"
              name="operation"
              value="draft"
              className="ex-ghost-btn qb-sm-btn"
              disabled={bulkPending}
            >
              <FileEdit size={14} aria-hidden /> Move to draft
            </button>
            <button
              type="submit"
              name="operation"
              value="enable_practice"
              className="ex-ghost-btn qb-sm-btn"
              disabled={bulkPending}
            >
              <BookOpen size={14} aria-hidden /> Enable practice
            </button>
            <button
              type="submit"
              name="operation"
              value="disable_practice"
              className="ex-ghost-btn qb-sm-btn"
              disabled={bulkPending}
            >
              <ShieldCheck size={14} aria-hidden /> Assessment only
            </button>
            <button
              type="submit"
              name="operation"
              value="archive"
              className="ex-ghost-btn qb-sm-btn is-danger"
              disabled={bulkPending}
            >
              <Archive size={14} aria-hidden /> Archive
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

      {/* Question Cards / Rows */}
      {filtered.length ? (
        <div
          className={`qb-q-list${viewMode === "grid" ? " is-grid" : ""}`}
        >
          {filtered.map((q) => {
            const isSelected = activeSelected.includes(q.id);
            const isExpanded = expandedId === q.id;
            const answerLetter =
              typeof q.answer === "number" && q.answer >= 0
                ? String.fromCharCode(65 + q.answer)
                : "—";

            return (
              <article
                key={q.id}
                className={`qb-q-card${isSelected ? " is-selected" : ""}${
                  isExpanded ? " is-expanded" : ""
                }`}
              >
                <div className="qb-q-head">
                  <label className="qb-q-check" aria-label={`Select question`}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(q.id)}
                    />
                  </label>

                  <button
                    type="button"
                    className="qb-q-summary"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : q.id)
                    }
                    aria-expanded={isExpanded}
                  >
                    <div className="qb-q-meta">
                      <span
                        className={`qb-state-dot is-${q.status}`}
                      >
                        {q.status === "published"
                          ? "Published"
                          : q.status === "archived"
                            ? "Archived"
                            : "Draft"}
                      </span>
                      <span aria-hidden>·</span>
                      <span>
                        {q.practice_enabled ? "Practice" : "Assessment only"}
                      </span>
                      <span aria-hidden>·</span>
                      <span>
                        {q.module_name} / {q.course_name}
                      </span>
                      {q.topic && (
                        <>
                          <span aria-hidden>·</span>
                          <span>{q.topic}</span>
                        </>
                      )}
                      <span aria-hidden>·</span>
                      <span className="tabular">Ans: {answerLetter}</span>
                    </div>
                    <p className="qb-q-stem">{q.stem}</p>
                  </button>

                  <button
                    type="button"
                    className="ex-icon-btn qb-expand-btn"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : q.id)
                    }
                    aria-label={isExpanded ? "Collapse editor" : "Edit question"}
                    aria-expanded={isExpanded}
                  >
                    <ChevronDown
                      size={16}
                      className={isExpanded ? "is-rotated" : ""}
                      aria-hidden
                    />
                  </button>
                </div>

                {isExpanded && (
                  <div className="qb-q-editor">
                    <QuestionForm
                      courses={courses}
                      course={q.course_id}
                      id={q.id}
                      initial={q}
                      source={q.source}
                    />
                    <div className="qb-q-danger-row">
                      {q.status === "archived" ? (
                        <form action={restoreQuestion}>
                          <input name="id" type="hidden" value={q.id} />
                          <button type="submit" className="ex-ghost-btn qb-sm-btn">
                            <RotateCcw size={14} aria-hidden /> Restore to draft
                          </button>
                        </form>
                      ) : (
                        <form action={archiveQuestion}>
                          <input name="id" type="hidden" value={q.id} />
                          <button
                            type="submit"
                            className="ex-ghost-btn qb-sm-btn is-danger"
                          >
                            <Archive size={14} aria-hidden /> Archive question
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="ex-empty-card">
          <BookOpen size={26} aria-hidden />
          <h3>
            {questions.length
              ? "No matching questions"
              : "No questions yet"}
          </h3>
          <p>
            {questions.length
              ? "Try clearing your search or switching the status filter."
              : "Use the Universal Importer above or add your first question manually."}
          </p>
        </div>
      )}
    </section>
  );
}
