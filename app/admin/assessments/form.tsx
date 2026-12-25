"use client";
import { useActionState, useState } from "react";
import { createAssessment } from "./actions";
export function AssessmentForm({
  courses,
  questions,
}: {
  courses: { id: string; name: string; module: string }[];
  questions: { id: string; course_id: string; stem: string }[];
}) {
  const [course, setCourse] = useState(courses[0]?.id ?? "");
  const [state, action, pending] = useActionState(createAssessment, {});
  return (
    <form action={action} className="exam-form">
      <label>
        Title
        <input name="title" required maxLength={160} />
      </label>
      <label>
        Course
        <select
          aria-label="Course"
          name="course"
          value={course}
          onChange={(e) => setCourse(e.target.value)}
        >
          {[...new Set(courses.map(c => c.module))].sort().map(module => (
            <optgroup key={module} label={module}>
              {courses.filter(c => c.module === module).map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label>
        Opens (Ghana time)
        <input type="datetime-local" name="opens" required />
      </label>
      <label>
        Closes (Ghana time)
        <input type="datetime-local" name="closes" required />
      </label>
      <label>
        Duration in minutes
        <input
          type="number"
          name="duration"
          defaultValue={30}
          min={1}
          max={180}
        />
      </label>
      <label>
        Allowed attempts
        <input type="number" name="attempts" defaultValue={1} min={1} max={5} />
      </label>
      <label>
        Pass mark (%)
        <input type="number" name="pass" defaultValue={50} min={0} max={100} />
      </label>
      <label>
        Marking
        <select aria-label="Marking" name="grading">
          <option value="standard">Standard: +1 correct, 0 wrong</option>
          <option value="negative">
            Negative: +1 correct, −1 wrong, 0 blank
          </option>
        </select>
      </label>
      <p>{questions.filter(question => question.course_id === course).length} published questions available for this course.</p>
      <fieldset>
        <legend>Select published questions (up to 100)</legend>
        {questions
          .filter((q) => q.course_id === course)
          .map((q) => (
            <label key={q.id}>
              <span>
                <input type="checkbox" name="items" value={q.id} /> {q.stem}
              </span>
            </label>
          ))}
      </fieldset>
      <button disabled={pending || !!state.saved}>Save assessment draft</button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.saved && (
        <p role="status">Draft saved. Publish it below when ready.</p>
      )}
    </form>
  );
}
