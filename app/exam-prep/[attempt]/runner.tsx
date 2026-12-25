"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  answerQuestion,
  bookmarkQuestion,
  sessionStatus,
  submitSession,
} from "../actions";
import type { PublicQuestion, SavedAnswers } from "../../../lib/mcq";
export function Runner({
  id,
  questions,
  initialAnswers,
  deadline,
  serverNow,
  practice,
  initialFeedback,
  initialBookmarks,
}: {
  id: string;
  questions: PublicQuestion[];
  initialAnswers: SavedAnswers;
  deadline: string | null;
  serverNow: number;
  practice: boolean;
  initialFeedback: Record<string, { answer: number; explanation: string }>;
  initialBookmarks: string[];
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState(initialAnswers);
  const [feedback, setFeedback] = useState(initialFeedback);
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [flags, setFlags] = useState<string[]>([]);
  const [status, setStatus] = useState("All answers saved");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(
    deadline ? Math.max(0, new Date(deadline).getTime() - serverNow) : null,
  );
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(new Map<string, number>());
  const offset = useRef(0);
  const submitting = useRef(false);
  const q = questions[index];
  function flush() {
    queue.current = queue.current.then(async () => {
      for (const [key, value] of pending.current) {
        try {
          const result = await answerQuestion(id, key, value);
          if (result.error) {
            setStatus(result.error);
            if ("submitted" in result && result.submitted) router.refresh();
            return;
          }
          if (pending.current.get(key) === value) pending.current.delete(key);
          if ("answer" in result && typeof result.answer === "number") {
            setAnswers((a) => ({ ...a, [key]: result.selected ?? value }));
            setFeedback((f) => ({
              ...f,
              [key]: {
                answer: result.answer!,
                explanation: result.explanation ?? "",
              },
            }));
          }
        } catch {
          setStatus(
            "Offline or connection interrupted. Keep this page open; answers will retry when connected.",
          );
          return;
        }
      }
      setStatus(pending.current.size ? "Saving…" : "All answers saved");
    });
    return queue.current;
  }
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });
  useEffect(() => {
    const online = () => void flushRef.current();
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current.size) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("online", online);
    window.addEventListener("beforeunload", warn);
    const retry = setInterval(online, 15000);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("beforeunload", warn);
      clearInterval(retry);
    };
  }, []);
  useEffect(() => {
    offset.current = serverNow - Date.now();
    let alive = true;
    const timer = setInterval(() => {
      if (deadline)
        setRemaining(
          Math.max(
            0,
            new Date(deadline).getTime() - Date.now() - offset.current,
          ),
        );
    }, 1000);
    const sync = setInterval(async () => {
      try {
        const s = await sessionStatus(id);
        if (!alive || !s) return;
        offset.current = s.now - Date.now();
        if (s.submitted) router.refresh();
      } catch {
        /* Retry on next poll. */
      }
    }, 10000);
    return () => {
      alive = false;
      clearInterval(timer);
      clearInterval(sync);
    };
  }, [deadline, id, router, serverNow]);
  useEffect(() => {
    if (remaining === 0 && !submitting.current) {
      submitting.current = true;
      void flushRef
        .current()
        .then(() => submitSession(id))
        .catch(() => {
          submitting.current = false;
          setStatus("Time ended. Reconnect to retrieve your submitted result.");
        });
    }
  }, [remaining, id]);
  function choose(value: number) {
    if (
      busy ||
      (practice && (feedback[q.id] || pending.current.has(q.id))) ||
      remaining === 0
    )
      return;
    setAnswers((a) => ({ ...a, [q.id]: value }));
    pending.current.set(q.id, value);
    setStatus("Saving…");
    void flush();
  }
  async function finish() {
    if (
      !window.confirm(
        "Submit this session? You cannot change answers after submission.",
      )
    )
      return;
    setBusy(true);
    await flush();
    if (pending.current.size) {
      setStatus("Some answers are not saved. Reconnect before submitting.");
      setBusy(false);
      return;
    }
    try {
      await submitSession(id);
    } catch {
      setStatus(
        "Submission could not be confirmed. Retry to check the saved result.",
      );
      setBusy(false);
    }
  }
  return (
    <>
      <div className="exam-actions exam-session-bar">
        <p>
          Question {index + 1} of {questions.length} ·{" "}
          {Object.keys(answers).length} answered
        </p>
        {remaining !== null && (
          <p className="exam-timer" aria-label="Time remaining">
            {Math.floor(remaining / 60000)}:
            {String(Math.floor(remaining / 1000) % 60).padStart(2, "0")}
          </p>
        )}
      </div>
      <p role="status" aria-live="polite">
        {status}
      </p>
      <div className="exam-runner-layout">
      <article className="exam-card">
        <h2 className="exam-review">{q.stem}</h2>
        <fieldset disabled={busy || remaining === 0 || !!feedback[q.id]}>
          <legend className="sr-only">Choose one answer</legend>
          {q.options.map((option, i) => (
            <label className="exam-option" key={i}>
              <input
                type="radio"
                name={q.id}
                checked={answers[q.id] === i}
                onChange={() => choose(i)}
              />
              <span>
                {String.fromCharCode(65 + i)}. {option}
              </span>
            </label>
          ))}
        </fieldset>
        {feedback[q.id] && (
          <div className="exam-card" role="status">
            <strong>
              {answers[q.id] === feedback[q.id].answer
                ? "Correct"
                : "Incorrect"}{" "}
              · Correct answer:{" "}
              {String.fromCharCode(65 + feedback[q.id].answer)}
            </strong>
            <p className="exam-review">
              {feedback[q.id].explanation || "No explanation supplied."}
            </p>
          </div>
        )}
        <div className="exam-actions">
          <button
            type="button"
            aria-pressed={flags.includes(q.id)}
            onClick={() =>
              setFlags((f) =>
                f.includes(q.id) ? f.filter((x) => x !== q.id) : [...f, q.id],
              )
            }
          >
            {flags.includes(q.id) ? "Unflag" : "Flag for review"}
          </button>
          {practice && (
            <button
              type="button"
              aria-pressed={bookmarks.includes(q.questionId)}
              onClick={async () => {
                await bookmarkQuestion(id, q.questionId);
                setBookmarks((b) =>
                  b.includes(q.questionId)
                    ? b.filter((x) => x !== q.questionId)
                    : [...b, q.questionId],
                );
              }}
            >
              {bookmarks.includes(q.questionId)
                ? "Remove bookmark"
                : "Bookmark"}
            </button>
          )}
        </div>
      </article>
      <aside className="exam-card exam-question-panel">
        <h2>Question navigator</h2>
        <p className="exam-meta">{questions.length - Object.keys(answers).length} unanswered · {flags.length} flagged</p>
      <nav className="exam-grid" aria-label="Questions">
        {questions.map((item, i) => (
          <button
            type="button"
            key={item.id}
            aria-current={i === index ? "step" : undefined}
            aria-label={`Question ${i + 1}${Object.hasOwn(answers, item.id) ? ", answered" : ""}${flags.includes(item.id) ? ", flagged" : ""}`}
            onClick={() => setIndex(i)}
          >
            {i + 1}
            {flags.includes(item.id)
              ? " ⚑"
              : Object.hasOwn(answers, item.id)
                ? " ✓"
                : ""}
          </button>
        ))}
      </nav>
      </aside>
      </div>
      <div className="exam-actions">
        <button disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
          Previous
        </button>
        <button
          disabled={index === questions.length - 1}
          onClick={() => setIndex((i) => i + 1)}
        >
          Next
        </button>
        <button disabled={busy} onClick={finish}>
          Submit session
        </button>
      </div>
      <p className="exam-meta">
        Saved answers follow your account across devices. Unsaved answers need
        this page to remain open. Timers keep running during disconnection.
        Flags are temporary on this device.
      </p>
    </>
  );
}
