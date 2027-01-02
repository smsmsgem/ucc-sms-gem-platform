import { notFound } from "next/navigation";
import { requireRole } from "../../../../lib/session";
import { query } from "../../../../lib/db";
import { ensureStarterExamModules } from "../../../../lib/exam-seed";
import type { Course } from "../forms";
import { QuestionEditor, type EditorQuestion } from "./question-editor";
import "../../../exam-prep/exam.css";

export default async function QuestionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ course?: string; assessment?: string }>;
}) {
  const admin = await requireRole("admin");
  const { id } = await params;
  const paramsQuery = await searchParams;
  const scope = [admin.cohort_id, admin.role === "super_admin"];
  await ensureStarterExamModules(admin.cohort_id, admin.id);
  const courses = await query<
    Course & { cohort_id: string; cohort_name: string }
  >(
    "SELECT c.id,c.name,c.module,c.cohort_id,h.name AS cohort_name FROM class_courses c JOIN cohorts h ON h.id=c.cohort_id WHERE c.cohort_id=$1 OR $2::boolean ORDER BY h.name,c.module,c.name",
    scope,
  );
  if (id === "new")
    return (
      <QuestionEditor
        courses={courses}
        defaultCourse={
          courses.find((c) => c.id === paramsQuery.course)?.id ?? ""
        }
        assessmentOnly={paramsQuery.assessment === "1"}
      />
    );
  if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id))
    notFound();
  const [question] = await query<EditorQuestion>(
    `SELECT q.id,q.cohort_id,q.course_id,q.status,q.practice_enabled,q.topic,q.source,r.stem,r.options,r.answer,r.explanation,r.images
    FROM mcq_questions q JOIN mcq_revisions r ON r.id=q.current_revision WHERE q.id=$1 AND (q.cohort_id=$2 OR $3::boolean)`,
    [id, ...scope],
  );
  if (!question) notFound();
  return (
    <QuestionEditor
      question={question}
      courses={courses.filter((c) => c.cohort_id === question.cohort_id)}
    />
  );
}
