"use client";
/* eslint-disable @next/next/no-img-element -- authenticated embedded images are already data URIs. */

import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileText,
  ImageIcon,
  ListChecks,
  Plus,
  Save,
  Tags,
  Trash2,
  Upload,
  Archive,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { archiveQuestion, restoreQuestion, saveQuestion } from "../actions";
import type { Course } from "../forms";

export type EditorQuestion = {
  id: string;
  cohort_id: string;
  course_id: string;
  status: string;
  practice_enabled: boolean;
  topic: string;
  source: string;
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
  images: string[];
};
const tabs = [
  ["Question", FileText],
  ["Answers", ListChecks],
  ["Explanation", CheckCircle2],
  ["Media", ImageIcon],
  ["Classification", Tags],
  ["Preview", Eye],
] as const;
type Tab = (typeof tabs)[number][0];
export function QuestionEditor({
  question,
  courses,
  defaultCourse = "",
  assessmentOnly = false,
}: {
  question?: EditorQuestion;
  courses: (Course & { cohort_name?: string })[];
  defaultCourse?: string;
  assessmentOnly?: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("Question");
  const [stem, setStem] = useState(question?.stem ?? "");
  const [options, setOptions] = useState(question?.options ?? ["", "", "", ""]);
  const [answer, setAnswer] = useState(question?.answer ?? -1);
  const [explanation, setExplanation] = useState(question?.explanation ?? "");
  const [course, setCourse] = useState(question?.course_id ?? defaultCourse);
  const [topic, setTopic] = useState(question?.topic ?? "");
  const [source, setSource] = useState(question?.source ?? "");
  const [practice, setPractice] = useState(
    question?.practice_enabled ?? !assessmentOnly,
  );
  const [status, setStatus] = useState(
    question?.status === "published" ? "published" : "draft",
  );
  const [images, setImages] = useState(
    (question?.images ?? []).map((src, index) => ({
      src,
      index,
      key: String(index),
    })),
  );
  const [mediaError, setMediaError] = useState("");
  const mediaRef = useRef<HTMLInputElement>(null);
  async function addImages(files: FileList | null) {
    if (!files?.length) return;
    setMediaError("");
    if (
      images.length + files.length > 50 ||
      Array.from(files).some(
        (f) => !["image/png", "image/jpeg", "image/webp"].includes(f.type),
      ) ||
      images.reduce((n, i) => n + i.src.length * 0.75, 0) +
        Array.from(files).reduce((n, f) => n + f.size, 0) >
        3_000_000
    ) {
      setMediaError("Use PNG, JPEG or WebP files, up to 3 MB combined.");
      return;
    }
    try {
      const uploaded = await Promise.all(
        Array.from(files).map(
          (file) =>
            new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = reject;
              reader.readAsDataURL(file);
            }),
        ),
      );
      setImages((prev) => [
        ...prev,
        ...uploaded
          .filter(
            (src, i) =>
              !prev.some((p) => p.src === src) && uploaded.indexOf(src) === i,
          )
          .map((src) => ({ src, index: -1, key: crypto.randomUUID() })),
      ]);
    } catch {
      setMediaError("The image could not be read.");
    }
    if (mediaRef.current) mediaRef.current.value = "";
  }
  const [savedId, setSavedId] = useState(question?.id ?? "");
  const [state, action, pending] = useActionState(
    async (
      prev: { error?: string; saved?: boolean; id?: string },
      form: FormData,
    ) => {
      const result = await saveQuestion(prev, form);
      if (result.id) {
        setSavedId(result.id);
        setImages((prev) =>
          prev.map((i, index) => ({ ...i, index, key: String(index) })),
        );
        if (!question) router.replace("/admin/question-bank/" + result.id);
      }
      return result;
    },
    {},
  );
  const classified = courses.find((c) => c.id === course);
  const moduleGroups = [
    ...new Set(
      courses.map(
        (c) => (c.cohort_name ? c.cohort_name + " · " : "") + c.module,
      ),
    ),
  ];
  const valid =
    !!stem.trim() &&
    options.length >= 2 &&
    options.every((o) => o.trim()) &&
    new Set(options.map((o) => o.trim().toLowerCase())).size ===
      options.length &&
    answer >= 0 &&
    answer < options.length &&
    !!course;
  const remove = (i: number) => {
    setOptions((prev) => prev.filter((_, j) => j !== i));
    setAnswer((a) => (a === i ? -1 : a > i ? a - 1 : a));
  };
  return (
    <div className="adm-page qb-page mb-editor">
      <Link href="/admin/question-bank" className="mb-back">
        <ArrowLeft size={16} /> Back to MCQ Bank
      </Link>
      <form action={action}>
        <input type="hidden" name="id" value={savedId} />
        <input type="hidden" name="stem" value={stem} />
        {options.map((o, i) => (
          <input key={i} type="hidden" name="option" value={o} />
        ))}
        <input type="hidden" name="answer" value={answer} />
        <input type="hidden" name="explanation" value={explanation} />
        <input type="hidden" name="course" value={course} />
        <input type="hidden" name="topic" value={topic} />
        <input type="hidden" name="source" value={source} />
        {practice && <input type="hidden" name="practice" value="on" />}
        {images.map((i) => (
          <input
            type="hidden"
            name={i.index < 0 ? "newImage" : "image"}
            value={i.index < 0 ? i.src : "saved-" + i.index}
            key={i.key}
          />
        ))}
        <header className="mb-head mb-editor-head">
          <div>
            <h1>{question ? "Edit question" : "New question"}</h1>
            <p className="qb-muted-note">
              {classified
                ? classified.module + " / " + classified.name
                : "Choose a module and discipline"}
            </p>
          </div>
          <div className="mb-toolbar">
            <label className="qb-field mb-status-select">
              Status
              <select
                aria-label="Publication status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="published">Live</option>
              </select>
            </label>
            <button
              className="ex-ghost-btn"
              name="publish"
              value={status === "published" ? "on" : "off"}
              disabled={!valid || pending}
            >
              <Save size={16} /> Save question
            </button>
            <button
              className="adm-btn-primary"
              name="publish"
              value="on"
              disabled={!valid || pending}
              onClick={() => setStatus("published")}
            >
              {pending ? "Saving…" : "Save and publish"}
            </button>
          </div>
        </header>
        {state.error && (
          <p className="ex-alert" role="alert">
            {state.error}
          </p>
        )}
        {state.saved && (
          <p className="qb-status-ok" role="status">
            Saved.
          </p>
        )}
        <div className="mb-editor-layout">
          <nav className="mb-editor-tabs" aria-label="Question editor sections">
            {tabs.map(([t, Icon]) => (
              <button
                type="button"
                key={t}
                aria-current={tab === t ? "page" : undefined}
                className={tab === t ? "is-active" : ""}
                onClick={() => setTab(t)}
              >
                <Icon size={17} />
                {t}
              </button>
            ))}
          </nav>
          <section className="mb-editor-panel" aria-label={tab}>
            {tab === "Question" && (
              <>
                <h2>Question</h2>
                <label className="qb-field">
                  Question stem
                  <textarea
                    value={stem}
                    maxLength={6000}
                    rows={9}
                    onChange={(e) => setStem(e.target.value)}
                    placeholder="Enter the question or clinical vignette…"
                  />
                </label>
                {images.length > 0 && (
                  <button
                    type="button"
                    className="ex-ghost-btn"
                    onClick={() => setTab("Media")}
                  >
                    <ImageIcon size={16} /> {images.length} attached images
                  </button>
                )}
              </>
            )}
            {tab === "Answers" && (
              <>
                <h2>Answer choices</h2>
                <p className="qb-muted-note">Select one correct answer.</p>
                <div className="mb-answers">
                  {options.map((o, i) => (
                    <div
                      className={
                        "mb-answer" + (answer === i ? " is-correct" : "")
                      }
                      key={i}
                    >
                      <label className="mb-answer-radio">
                        <input
                          type="radio"
                          name="correct-choice"
                          aria-label={
                            "Correct answer " + String.fromCharCode(65 + i)
                          }
                          checked={answer === i}
                          onChange={() => setAnswer(i)}
                        />
                        <strong>{String.fromCharCode(65 + i)}</strong>
                      </label>
                      <textarea
                        aria-label={"Option " + String.fromCharCode(65 + i)}
                        rows={2}
                        maxLength={2000}
                        value={o}
                        onChange={(e) =>
                          setOptions((prev) =>
                            prev.map((v, j) => (j === i ? e.target.value : v)),
                          )
                        }
                        placeholder={"Option " + String.fromCharCode(65 + i)}
                      />
                      <button
                        type="button"
                        aria-label={
                          "Remove option " + String.fromCharCode(65 + i)
                        }
                        className="ex-ghost-btn"
                        disabled={options.length <= 2}
                        onClick={() => remove(i)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="ex-ghost-btn"
                  disabled={options.length >= 6}
                  onClick={() => setOptions((prev) => [...prev, ""])}
                >
                  <Plus size={16} /> Add option
                </button>
              </>
            )}
            {tab === "Explanation" && (
              <>
                <h2>Explanation</h2>
                <label className="qb-field">
                  Explanation
                  <textarea
                    aria-label="Explanation"
                    rows={10}
                    maxLength={6000}
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Explain why the correct answer is right…"
                  />
                </label>
              </>
            )}
            {tab === "Media" && (
              <>
                <h2>Question media</h2>
                <label className="qb-field">
                  Attach images
                  <input
                    type="file"
                    ref={mediaRef}
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => void addImages(e.target.files)}
                  />
                </label>
                <p className="qb-muted-note">
                  PNG, JPEG or WebP · up to 3 MB combined
                </p>
                {mediaError && (
                  <p className="ex-alert" role="alert">
                    {mediaError}
                  </p>
                )}
                {images.length === 0 ? (
                  <div className="ex-empty-card">
                    <ImageIcon size={28} />
                    <h3>No attached images</h3>
                    <p>
                      Upload a diagram or image, or use the Universal Importer
                      for embedded document images.
                    </p>
                    <Link
                      href="/admin/question-bank?importer=1"
                      className="ex-ghost-btn"
                    >
                      <Upload size={16} /> Universal Importer
                    </Link>
                  </div>
                ) : (
                  <div className="mb-editor-images">
                    {images.map((i) => (
                      <div key={i.key} className="mb-image">
                        <img src={i.src} alt="Question attachment" />
                        <button
                          type="button"
                          className="ex-ghost-btn"
                          onClick={() =>
                            setImages((prev) =>
                              prev.filter((x) => x.key !== i.key),
                            )
                          }
                        >
                          <Trash2 size={15} /> Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
            {tab === "Classification" && (
              <>
                <h2>Classification</h2>
                <label className="qb-field">
                  Module &amp; discipline
                  <select
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                  >
                    <option value="">Choose a discipline</option>
                    {moduleGroups.map((m) => (
                      <optgroup key={m} label={m}>
                        {courses
                          .filter(
                            (c) =>
                              (c.cohort_name ? c.cohort_name + " · " : "") +
                                c.module ===
                              m,
                          )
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
                  Topic
                  <input
                    maxLength={120}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />
                </label>
                <label className="qb-field">
                  Source
                  <input
                    maxLength={160}
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                  />
                </label>
                <label className="qb-check">
                  <input
                    type="checkbox"
                    checked={practice}
                    onChange={(e) => setPractice(e.target.checked)}
                  />{" "}
                  Available in student practice
                </label>
                <p className="qb-muted-note">
                  Turn off to make this question assessment-only.
                </p>
              </>
            )}
            {tab === "Preview" && (
              <>
                <h2>Student preview</h2>
                <p className="mb-preview-stem">
                  {stem || "No question entered."}
                </p>
                {images.map((i) => (
                  <div key={i.key} className="mb-image">
                    <img src={i.src} alt="Question attachment" />
                  </div>
                ))}
                {options.map((o, i) => (
                  <div
                    className={
                      "mb-preview-choice" + (answer === i ? " is-correct" : "")
                    }
                    key={i}
                  >
                    <strong>{String.fromCharCode(65 + i)}.</strong>{" "}
                    {o || "Empty option"}{" "}
                    {answer === i && <CheckCircle2 size={18} />}
                  </div>
                ))}
                {explanation && (
                  <div className="mb-preview-explanation">
                    <h3>Explanation</h3>
                    <p>{explanation}</p>
                  </div>
                )}
              </>
            )}
            <div className="mb-editor-nav">
              {tab !== "Question" && (
                <button
                  type="button"
                  className="ex-ghost-btn"
                  onClick={() =>
                    setTab(tabs[tabs.findIndex((t) => t[0] === tab) - 1][0])
                  }
                >
                  Previous
                </button>
              )}
              <div className="mb-spacer" />
              {tab !== "Preview" && (
                <button
                  type="button"
                  className="ex-ghost-btn"
                  onClick={() =>
                    setTab(tabs[tabs.findIndex((t) => t[0] === tab) + 1][0])
                  }
                >
                  Next
                </button>
              )}
            </div>
          </section>
          <aside className="mb-editor-summary">
            <h3>Question readiness</h3>
            {[
              [!!stem.trim(), "Question stem"],
              [
                options.length >= 2 && options.every((o) => o.trim()),
                "Answer choices",
              ],
              [answer >= 0 && answer < options.length, "Correct answer"],
              [!!course, "Classification"],
              [!!explanation.trim(), "Explanation (optional)"],
            ].map(([ok, label]) => (
              <div key={String(label)}>
                <CheckCircle2
                  size={17}
                  className={ok ? "is-ready" : "is-unready"}
                />
                {String(label)}
              </div>
            ))}
            {!valid && (
              <p className="qb-muted-note">
                Complete the required sections to save.
              </p>
            )}
          </aside>
        </div>
      </form>
      {question && (
        <form
          action={
            question.status === "archived" ? restoreQuestion : archiveQuestion
          }
        >
          <input type="hidden" name="id" value={question.id} />
          <button
            className="ex-ghost-btn"
            onClick={(e) => {
              if (
                !window.confirm(
                  question.status === "archived"
                    ? "Restore this question to draft?"
                    : "Archive this question? Existing attempt records will remain intact.",
                )
              )
                e.preventDefault();
            }}
          >
            {question.status === "archived" ? (
              <>
                <RotateCcw size={16} /> Restore to draft
              </>
            ) : (
              <>
                <Archive size={16} /> Archive question
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
