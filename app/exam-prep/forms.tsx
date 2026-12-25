"use client";
import { useActionState, useState } from "react";
import { startSession } from "./actions";
export function StartForm({
  courses,
  mode,
  topics,
}: {
  courses: { id: string; name: string; available: number }[];
  mode: "practice" | "exam";
  topics: string[];
}) {
  const [state, action, pending] = useActionState(startSession, {});
  const [selected, setSelected] = useState(courses[0]?.id ?? "");
  const available = courses.find((c) => c.id === selected)?.available ?? 0;
  return (
    <form action={action} className="exam-form">
      <input type="hidden" name="mode" value={mode} />
      <label>
        Course
        <select
          aria-label="Course"
          name="course"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <p className="exam-meta">
        {available} published practice question(s) in this course.
      </p>
      <label>
        Topic
        <select aria-label="Topic" name="topic">
          <option value="">All topics</option>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        Questions
        <input
          type="number"
          name="count"
          key={selected}
          defaultValue={Math.max(1, Math.min(10, available))}
          min={1}
          max={100}
        />
      </label>
      <label>
        Question selection
        <select aria-label="Question selection" name="filter">
          <option value="all">All practice questions</option>
          <option value="bookmarks">My bookmarks</option>
          <option value="mistakes">My previous mistakes and blanks</option>
        </select>
      </label>
      {mode === "exam" ? (
        <label>
          Time in minutes
          <input
            type="number"
            name="minutes"
            defaultValue={30}
            min={1}
            max={180}
          />
        </label>
      ) : (
        <input type="hidden" name="minutes" value={30} />
      )}
      <button disabled={pending || available === 0}>
        Start {mode === "exam" ? "practice exam" : "practice"}
      </button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
export function LiveStart({ id }: { id: string }) {
  const [state, action, pending] = useActionState(startSession, {});
  return (
    <form action={action}>
      <input type="hidden" name="assessment" value={id} />
      <button disabled={pending}>Start or resume assessment</button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
