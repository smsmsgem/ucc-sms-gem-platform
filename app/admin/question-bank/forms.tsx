"use client";
import { useActionState } from "react";
import { importQuestions, saveImportDrafts, saveQuestion } from "./actions";
import type { DraftQuestion } from "../../../lib/mcq";
export type Course = { id: string; name: string; module: string };
export function ImportForm({ courses }: { courses: Course[] }) {
  const [state, action, pending] = useActionState(importQuestions, {});
  return (
    <form action={action} className="exam-form">
      <label>
        Course
        <select aria-label="Course" name="course" required>
          {[...new Set(courses.map((c) => c.module))].sort().map((module) => (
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
      <label>
        Question document
        <input type="file" name="file" accept=".docx,.pdf,.txt" />
      </label>
      <label>
        Or paste question text
        <textarea name="pastedQuestions" maxLength={400000} rows={5} />
      </label>
      <p>
        Word, PDF or UTF-8 text · up to 3 MB and 200 questions. Scanned PDFs
        need OCR.
      </p>
      <button disabled={pending}>Preview import</button>
      {state.error && <p role="alert">{state.error}</p>}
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
  return (
    <form action={action} className="exam-form">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="importId" value={importId} />
      <input type="hidden" name="position" value={position} />
      <label>
        Course
        <select
          aria-label="Course"
          name="course"
          defaultValue={course}
          required
        >
          {[...new Set(courses.map((c) => c.module))].sort().map((module) => (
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
      <label>
        Topic
        <input name="topic" defaultValue={initial?.topic} maxLength={120} />
      </label>
      <label>
        Question
        <textarea
          aria-label="Question"
          name="stem"
          defaultValue={initial?.stem}
          required
          maxLength={6000}
        />
      </label>
      <label>
        Options — one per line
        <textarea
          aria-label="Options — one per line"
          name="options"
          defaultValue={initial?.options?.join("\n")}
          required
        />
      </label>
      <label>
        Correct answer
        <select
          aria-label="Correct answer"
          name="answer"
          defaultValue={initial?.answer ?? ""}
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
      <label>
        Explanation
        <textarea
          aria-label="Explanation"
          name="explanation"
          defaultValue={initial?.explanation}
        />
      </label>
      <label>
        Source / attribution
        <input name="source" defaultValue={source} maxLength={160} />
      </label>
      <label>
        <input
          type="checkbox"
          name="practice"
          defaultChecked={initial?.practice_enabled ?? true}
        />{" "}
        Available for practice
      </label>
      <label>
        <input
          type="checkbox"
          name="publish"
          defaultChecked={initial?.status === "published"}
        />{" "}
        Publish after saving
      </label>
      <button disabled={pending || state.saved}>
        {pending ? "Saving…" : state.saved ? "Saved" : "Save question"}
      </button>
      {state.saved && (
        <p role="status">Saved. Refresh this page to edit it again.</p>
      )}
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}

export function SaveImportDraftsForm({ importId }: { importId: string }) {
  const [state, action, pending] = useActionState(saveImportDrafts, {});
  return (
    <form action={action} className="exam-form">
      <input type="hidden" name="importId" value={importId} />
      <label>
        Topic for this batch
        <input name="topic" maxLength={120} />
      </label>
      <p>
        Save valid questions as drafts. Review repeated stems and missing
        answers individually.
      </p>
      <button disabled={pending}>
        {pending ? "Saving…" : "Save valid drafts"}
      </button>
      {state.message && <p role="status">{state.message}</p>}
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
