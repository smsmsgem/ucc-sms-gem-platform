"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { transaction } from "../../../lib/db";
import { requireRole } from "../../../lib/session";
export async function createAssessment(
  _: { error?: string; saved?: boolean },
  form: FormData,
): Promise<{ error?: string; saved?: boolean }> {
  const admin = await requireRole("admin");
  const parsed = z
    .object({
      course: z.uuid(),
      title: z.string().trim().min(1).max(160),
      duration: z.coerce.number().int().min(1).max(180),
      attempts: z.coerce.number().int().min(1).max(5),
      pass: z.coerce.number().int().min(0).max(100),
      grading: z.enum(["standard", "negative"]),
      opens: z.iso.datetime({ offset: true }),
      closes: z.iso.datetime({ offset: true }),
      items: z.array(z.uuid()).min(1).max(100),
    })
    .safeParse({
      course: form.get("course"),
      title: form.get("title"),
      duration: form.get("duration"),
      attempts: form.get("attempts"),
      pass: form.get("pass"),
      grading: form.get("grading"),
      opens: String(form.get("opens")) + ":00Z",
      closes: String(form.get("closes")) + ":00Z",
      items: form.getAll("items"),
    });
  if (!parsed.success)
    return {
      error:
        "Complete all settings and select 1–100 published questions. Times use Ghana time (UTC).",
    };
  const d = parsed.data;
  if (new Date(d.closes) <= new Date(d.opens))
    return { error: "Closing time must follow opening time." };
  const saved = await transaction(async (run) => {
    const [course] = await run<{ cohort_id: string }>(
      "SELECT cohort_id FROM class_courses WHERE id=$1 AND (cohort_id=$2 OR $3::boolean)",
      [d.course, admin.cohort_id, admin.role === "super_admin"],
    );
    if (!course) return false;
    const items = await run<{ id: string }>(
      "SELECT r.id FROM mcq_revisions r JOIN mcq_questions q ON q.current_revision=r.id WHERE r.id=ANY($1::uuid[]) AND q.course_id=$2 AND q.status='published'",
      [d.items, d.course],
    );
    if (items.length !== d.items.length) return false;
    const [assessment] = await run<{ id: string }>(
      `INSERT INTO mcq_assessments (cohort_id,course_id,created_by,title,duration_minutes,attempts_allowed,pass_mark,grading,opens_at,closes_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [
        course.cohort_id,
        d.course,
        admin.id,
        d.title,
        d.duration,
        d.attempts,
        d.pass,
        d.grading,
        d.opens,
        d.closes,
      ],
    );
    await run(
      "INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,$2,$3)",
      [admin.id, "assessment.create", assessment.id],
    );
    for (const [i, id] of d.items.entries())
      await run("INSERT INTO mcq_assessment_items VALUES ($1,$2,$3)", [
        assessment.id,
        id,
        i,
      ]);
    return true;
  });
  if (!saved)
    return { error: "Choose published questions from the selected course." };
  revalidatePath("/admin/assessments");
  return { saved: true };
}
export async function changeAssessment(form: FormData) {
  const admin = await requireRole("admin");
  const id = z.uuid().safeParse(form.get("id"));
  const action = z
    .enum(["publish", "close", "release"])
    .safeParse(form.get("action"));
  if (!id.success || !action.success) return;
  await transaction(async (run) => {
    const [row] = await run<{ id: string; state: string; closes_at: Date }>(
      "SELECT id,state,closes_at FROM mcq_assessments WHERE id=$1 AND (cohort_id=$2 OR $3::boolean) FOR UPDATE",
      [id.data, admin.cohort_id, admin.role === "super_admin"],
    );
    if (!row) return;
    if (action.data === "release") {
      if (
        row.state !== "closed" &&
        new Date(row.closes_at).getTime() > Date.now()
      )
        return;
      await run(
        "UPDATE mcq_assessments SET results_released=true WHERE id=$1",
        [row.id],
      );
    } else {
      if (row.state !== (action.data === "publish" ? "draft" : "published"))
        return;
      await run("UPDATE mcq_assessments SET state=$2 WHERE id=$1", [
        row.id,
        action.data === "publish" ? "published" : "closed",
      ]);
    }
    await run(
      "INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,$2,$3)",
      [admin.id, "assessment." + action.data, row.id],
    );
  });
  revalidatePath("/admin/assessments");
  revalidatePath("/exam-prep");
}
