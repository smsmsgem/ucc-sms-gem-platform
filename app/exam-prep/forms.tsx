"use client";
import { useActionState, useState } from "react";
import { startSession } from "./actions";
export function StartForm({
  courses,
  mode,
  topics,
}: {
  courses: { id: string; name: string; module: string; available: number }[];
  mode: "practice" | "exam";
  topics: { course_id: string; topic: string }[];
}) {
  const [state, action, pending] = useActionState(startSession, {});
  const modules = [...new Set(courses.map((c) => c.module))].sort();
  const [module, setModule] = useState(courses[0]?.module ?? "");
  const [selected, setSelected] = useState(courses[0]?.id ?? "");
  const disciplines = courses.filter((c) => c.module === module);
  const selectedDisciplines =
    selected === "all"
      ? disciplines
      : disciplines.filter((course) => course.id === selected);
  const available = selectedDisciplines.reduce(
    (total, course) => total + course.available,
    0,
  );
  const visibleTopics = [
    ...new Set(
      topics
        .filter((topic) =>
          selectedDisciplines.some((course) => course.id === topic.course_id),
        )
        .map((topic) => topic.topic),
    ),
  ].sort();
  return (
    <>
      <fieldset className="exam-module-picker">
        <legend>Choose a module</legend>
        <div className="exam-module-grid">
          {modules.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={module === name}
              onClick={() => {
                setModule(name);
                setSelected("all");
              }}
            >
              <strong>{name}</strong>
              <span>
                {courses
                  .filter((c) => c.module === name)
                  .reduce((total, c) => total + c.available, 0)}{" "}
                questions
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      {module && (
        <form action={action} className="exam-form" key={module}>
          <input type="hidden" name="mode" value={mode} />
          <input type="hidden" name="module" value={module} />
          <label>
            Discipline
            <select
              aria-label="Course"
              name="course"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="all">All disciplines</option>
              {disciplines.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <p className="exam-meta">
            {available} published practice question(s) in{" "}
            {selected === "all" ? "this module" : "this discipline"}.
          </p>
          <label>
            Topic
            <select aria-label="Topic" name="topic" key={selected}>
              <option value="">All topics</option>
              {visibleTopics.map((topic) => (
                <option key={topic}>{topic}</option>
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
      )}
    </>
  );
}
export function LiveStart({ id }: { id: string }) {
  const [state, action, pending] = useActionState(startSession, {});
  return (
    <form action={action} className="ex-live-start-form">
      <input type="hidden" name="assessment" value={id} />
      <button type="submit" className="adm-btn-primary" disabled={pending}>
        {pending ? "Starting…" : "Start or resume assessment"}
      </button>
      {state.error && (
        <p className="ex-alert" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
