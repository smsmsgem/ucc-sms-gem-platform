"use client";

import {
  CheckCircle2,
  ClipboardPaste,
  FileText,
  FileUp,
  Save,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { importQuestions, saveImportDrafts, saveQuestion } from "./actions";
import type { DraftQuestion } from "../../../lib/mcq";

export type Course = { id: string; name: string; module: string };

const SAMPLE_QUESTIONS = `1. Which cranial nerve exits the skull through the stylomastoid foramen?
A. Trigeminal nerve (CN V)
B. Facial nerve (CN VII)
C. Glossopharyngeal nerve (CN IX)
D. Vagus nerve (CN X)
Answer: B
Explanation: The facial nerve (CN VII) exits the cranium via the stylomastoid foramen to supply the muscles of facial expression.

2. A 54-year-old patient has a resting blood pressure of 152/94 mmHg on two separate visits. Which class is an appropriate first-line option without compelling contraindications?
A. Thiazide-like diuretic
B. Loop diuretic
C. Alpha-1 blocker
D. Centrally acting alpha-2 agonist
Answer: A
Explanation: Thiazide-like diuretics, ACE inhibitors, ARBs, and dihydropyridine calcium channel blockers are established first-line agents for primary hypertension.`;

export function ImportForm({ courses, assessmentOnly = false }: { courses: Course[]; assessmentOnly?: boolean }) {
  const [state, action, pending] = useActionState(importQuestions, {});
  const [fileName, setFileName] = useState("");
  const [pasted, setPasted] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const modules = [...new Set(courses.map((c) => c.module))].sort();

  const clearFile = () => {
    setFileName("");
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <form action={action} className="qb-import-form">
      {assessmentOnly && <input type="hidden" name="assessmentOnly" value="true" />}
      <div className="qb-field">
        <label htmlFor="qb-import-course">Course</label>
        <select
          id="qb-import-course"
          aria-label="Course"
          name="course"
          required
        >
          {modules.map((module) => (
            <optgroup key={module} label={module}>
              {courses
                .filter((c) => c.module === module)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="qb-import-split">
        <div className={`qb-dropzone${fileName ? " has-file" : ""}`}>
          <div className="qb-drop-head">
            <span className="qb-drop-ico" aria-hidden>
              <FileUp size={18} />
            </span>
            <div>
              <strong>Upload document</strong>
              <small>.docx, .pdf, or UTF-8 .txt · up to 3 MB</small>
            </div>
          </div>

          <label className="qb-file-label" htmlFor="qb-import-file">
            <span className="qb-file-label-text">Question document</span>
            <input
              ref={fileRef}
              id="qb-import-file"
              type="file"
              name="file"
              accept=".docx,.pdf,.txt"
              onChange={(e) => {
                const picked = e.target.files?.[0]?.name ?? "";
                setFileName(picked);
                if (picked) setPasted("");
              }}
            />
          </label>

          {fileName ? (
            <div className="qb-file-pill">
              <FileText size={14} aria-hidden />
              <span>{fileName}</span>
              <button
                type="button"
                className="qb-file-clear"
                onClick={clearFile}
                aria-label="Remove selected file"
              >
                <X size={14} aria-hidden />
              </button>
            </div>
          ) : (
            <p className="qb-drop-hint">
              Choose a Word, PDF, or text file with numbered questions and A–F
              options. Scanned PDFs need OCR first.
            </p>
          )}
        </div>

        <div className="qb-paste-box">
          <div className="qb-paste-head">
            <label htmlFor="qb-import-paste" className="qb-paste-title">
              <ClipboardPaste size={16} aria-hidden />
              Or paste question text
            </label>
            <button
              type="button"
              className="qb-inline-btn"
              onClick={() => {
                clearFile();
                setPasted(SAMPLE_QUESTIONS);
              }}
            >
              <Sparkles size={13} aria-hidden />
              Insert sample
            </button>
          </div>
          <textarea
            id="qb-import-paste"
            name="pastedQuestions"
            maxLength={400000}
            rows={7}
            value={pasted}
            onChange={(e) => {
              setPasted(e.target.value);
              if (e.target.value.trim()) clearFile();
            }}
            placeholder={"1. Question stem...\nA. First choice\nB. Second choice\nC. Third choice\nD. Fourth choice\nAnswer: B\nExplanation: Short rationale."}
          />
        </div>
      </div>

      <div className="qb-import-foot">
        <p className="qb-muted-note">
          Up to 200 questions per batch · supports A./(A)/A) options, Answer:/Key:,
          and Explanation:/Rationale: blocks.
        </p>
        <button
          type="submit"
          className="adm-btn-primary"
          disabled={pending}
        >
          <Upload size={15} aria-hidden />
          {pending ? "Parsing questions…" : "Preview import"}
        </button>
      </div>

      {state.error && (
        <p className="ex-alert" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}

export function QuestionForm({
  courses,
  course,
  id = "",
  initial,
  source = "",
  importId = "",
  position = 0,
}: {
  courses: Course[];
  course?: string;
  id?: string;
  source?: string;
  importId?: string;
  position?: number;
  initial?: Partial<DraftQuestion> & {
    topic?: string;
    practice_enabled?: boolean;
    status?: string;
  };
}) {
  const [state, action, pending] = useActionState(saveQuestion, {});
  const [optionsText, setOptionsText] = useState(
    initial?.options?.join("\n") ?? "",
  );
  const optionCount = optionsText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean).length;
  const modules = [...new Set(courses.map((c) => c.module))].sort();

  return (
    <form action={action} className="qb-qform">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="importId" value={importId} />
      <input type="hidden" name="position" value={position} />

      <div className="qb-grid-2">
        <label className="qb-field">
          <span>Course</span>
          <select
            aria-label="Course"
            name="course"
            defaultValue={course}
            required
          >
            {modules.map((module) => (
              <optgroup key={module} label={module}>
                {courses
                  .filter((c) => c.module === module)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label className="qb-field">
          <span>Topic</span>
          <input
            name="topic"
            defaultValue={initial?.topic}
            maxLength={120}
            placeholder="e.g. Cranial Nerves, Hypertension"
          />
        </label>
      </div>

      <label className="qb-field">
        <span>Question</span>
        <textarea
          aria-label="Question"
          name="stem"
          defaultValue={initial?.stem}
          rows={3}
          required
          maxLength={6000}
          placeholder="Enter the full clinical vignette or question stem…"
        />
      </label>

      <label className="qb-field">
        <span className="qb-field-row">
          <span>Options — one per line</span>
          <small className="tabular">
            {optionCount} {optionCount === 1 ? "option" : "options"} (2–6
            required)
          </small>
        </span>
        <textarea
          aria-label="Options — one per line"
          name="options"
          value={optionsText}
          onChange={(e) => setOptionsText(e.target.value)}
          rows={4}
          required
          placeholder={"Option A\nOption B\nOption C\nOption D"}
        />
      </label>

      <div className="qb-grid-2">
        <label className="qb-field">
          <span>Correct answer</span>
          <select
            aria-label="Correct answer"
            name="answer"
            defaultValue={
              typeof initial?.answer === "number" && initial.answer >= 0
                ? String(initial.answer)
                : ""
            }
            required
          >
            <option value="">Choose an answer</option>
            {["A", "B", "C", "D", "E", "F"].map((v, i) => (
              <option key={v} value={i}>
                {v} — option {i + 1}
              </option>
            ))}
          </select>
        </label>

        <label className="qb-field">
          <span>Source / attribution</span>
          <input
            name="source"
            defaultValue={source}
            maxLength={160}
            placeholder="e.g. Lecturer review set, 2026"
          />
        </label>
      </div>

      <label className="qb-field">
        <span>Explanation</span>
        <textarea
          aria-label="Explanation"
          name="explanation"
          defaultValue={initial?.explanation}
          rows={3}
          placeholder="Explain why the correct answer is right and why key distractors are incorrect…"
        />
      </label>

      <div className="qb-check-row">
        <label className="qb-check">
          <input
            type="checkbox"
            name="practice"
            defaultChecked={initial?.practice_enabled ?? true}
          />
          <span>Available for practice</span>
        </label>
        <label className="qb-check">
          <input
            type="checkbox"
            name="publish"
            defaultChecked={initial?.status === "published"}
          />
          <span>Publish after saving</span>
        </label>
      </div>

      <div className="qb-qform-foot">
        <button
          type="submit"
          className="adm-btn-primary"
          disabled={pending || state.saved}
        >
          {state.saved ? (
            <>
              <CheckCircle2 size={15} aria-hidden /> Saved
            </>
          ) : (
            <>
              <Save size={15} aria-hidden />
              {pending ? "Saving…" : "Save question"}
            </>
          )}
        </button>

        {state.saved && (
          <p className="qb-status-ok" role="status">
            Saved. Refresh this page to edit it again.
          </p>
        )}
        {state.error && (
          <p className="ex-alert" role="alert">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}

export function SaveImportDraftsForm({
  importId,
  readyCount,
  assessmentOnly = false,
}: {
  importId: string;
  readyCount: number;
  assessmentOnly?: boolean;
}) {
  const [state, action, pending] = useActionState(saveImportDrafts, {});
  const [publishBatch, setPublishBatch] = useState(false);

  return (
    <form action={action} className="qb-batch-bar">
      <input type="hidden" name="importId" value={importId} />

      <div className="qb-batch-fields">
        <label className="qb-field">
          <span>Topic for this batch</span>
          <input
            name="topic"
            maxLength={120}
            placeholder="Optional topic applied to all saved questions"
          />
        </label>

        <label className="qb-check qb-batch-toggle">
          <input
            type="checkbox"
            name="publishBatch"
            checked={publishBatch}
            onChange={(e) => setPublishBatch(e.target.checked)}
          />
          <span>Publish valid questions immediately</span>
        </label>
        <label className="qb-check qb-batch-toggle">
          <input type="checkbox" name="assessmentOnly" defaultChecked={assessmentOnly} />
          <span>Assessment-only questions (exclude from practice)</span>
        </label>
      </div>

      <div className="qb-batch-foot">
        <p className="qb-muted-note">
          {readyCount} valid {readyCount === 1 ? "question" : "questions"} ready.
          Repeated stems and items needing correction are skipped for individual
          review.
        </p>
        <button
          type="submit"
          className="adm-btn-primary"
          disabled={pending || readyCount === 0}
        >
          {pending
            ? "Saving…"
            : publishBatch
              ? "Save & publish valid questions"
              : "Save valid drafts"}
        </button>
      </div>

      {state.message && (
        <p className="qb-status-ok" role="status">
          {state.message}
        </p>
      )}
      {state.error && (
        <p className="ex-alert" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
