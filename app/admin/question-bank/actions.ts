"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import mammoth from "mammoth";
import { query, transaction } from "../../../lib/db";
import { parseQuestionText, questionDraft } from "../../../lib/mcq";
import { requireRole } from "../../../lib/session";

type State = { error?: string; saved?: boolean };
const uuid = z.uuid();

async function allowedCourse(id: string) {
  const admin = await requireRole("admin");
  const [course] = await query<{ id: string; cohort_id: string }>(
    "SELECT id,cohort_id FROM class_courses WHERE id=$1 AND (cohort_id=$2 OR $3::boolean)",
    [id, admin.cohort_id, admin.role === "super_admin"],
  );
  return { admin, course };
}

export async function importQuestions(
  _: State,
  form: FormData,
): Promise<State> {
  const id = uuid.safeParse(form.get("course"));
  if (!id.success) return { error: "Choose a course." };
  const { admin, course } = await allowedCourse(id.data);
  if (!course) return { error: "This course is unavailable." };
  const file = form.get("file");
  const pasted = String(form.get("pastedQuestions") ?? "").trim();
  if (pasted && file instanceof File && file.size) {
    return {
      error: "Choose one source: upload a document or paste question text.",
    };
  }
  let text = pasted;
  let source = "Pasted questions";
  if (!pasted) {
    if (!(file instanceof File) || !file.size || file.size > 3_000_000)
      return { error: "Choose a Word, PDF or text file up to 3 MB." };
    const bytes = Buffer.from(await file.arrayBuffer());
    const extension = file.name.toLowerCase().split(".").pop();
    try {
      if (extension === "docx" && bytes[0] === 80 && bytes[1] === 75) {
        text = (await mammoth.extractRawText({ buffer: bytes })).value;
      } else if (
        extension === "pdf" &&
        bytes.subarray(0, 5).toString() === "%PDF-"
      ) {
        const { PDFParse } = await import("pdf-parse");
        const { getData } = await import("pdf-parse/worker");
        PDFParse.setWorker(getData());
        const parser = new PDFParse({ data: bytes });
        try {
          text = (await parser.getText()).text;
        } finally {
          await parser.destroy();
        }
      } else if (extension === "txt" && !bytes.includes(0)) {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } else
        return {
          error:
            extension === "doc"
              ? "Save this Word document as .docx and upload it again."
              : "Use a .docx, .pdf or UTF-8 .txt file.",
        };
    } catch {
      return {
        error:
          "This document could not be read. Try exporting it again or use a text document.",
      };
    }
    source = file.name.slice(0, 160);
  }
  if (text.trim().length < 10)
    return {
      error:
        "No readable question text was found. Scanned PDFs need OCR or a text export.",
    };
  if (text.length > 400_000)
    return {
      error: "Split this document into smaller batches of up to 200 questions.",
    };
  const drafts = parseQuestionText(text);
  if (!drafts.length || drafts.length > 200)
    return {
      error:
        "No questions could be separated. Number questions and label choices A–F.",
    };
  const [saved] = await query<{ id: string }>(
    "INSERT INTO mcq_imports (owner_id,course_id,source,extracted_text,drafts) VALUES ($1,$2,$3,$4,$5) RETURNING id",
    [admin.id, course.id, source, text, JSON.stringify(drafts)],
  );
  redirect("/admin/question-bank?import=" + saved.id + (form.get("assessmentOnly") === "true" ? "&assessment=1" : ""));
}

export async function saveQuestion(_: State, form: FormData): Promise<State> {
  const courseId = uuid.safeParse(form.get("course"));
  const id = z.union([uuid, z.literal("")]).safeParse(form.get("id") ?? "");
  const options = String(form.get("options") ?? "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const data = questionDraft.safeParse({
    stem: form.get("stem"),
    options,
    answer:
      form.get("answer") === "" || form.get("answer") === null
        ? -1
        : Number(form.get("answer")),
    explanation: form.get("explanation") ?? "",
  });
  const topic = z
    .string()
    .trim()
    .max(120)
    .safeParse(form.get("topic") ?? "");
  const source = z
    .string()
    .trim()
    .max(160)
    .safeParse(form.get("source") ?? "");
  if (
    !courseId.success ||
    !id.success ||
    !data.success ||
    !topic.success ||
    !source.success
  ) {
    return {
      error:
        "Enter a question, 2–6 distinct options, and one valid answer number.",
    };
  }
  const { admin, course } = await allowedCourse(courseId.data);
  if (!course) return { error: "This course is unavailable." };
  const status = form.get("publish") === "on" ? "published" : "draft";
  const practice = form.get("practice") === "on";
  const item = data.data;
  const saved = await transaction(async (run) => {
    let questionId = id.data;
    const importId = String(form.get("importId") ?? "");
    const position = Number(form.get("position"));
    if (importId) {
      if (
        !uuid.safeParse(importId).success ||
        !Number.isInteger(position) ||
        position < 0 ||
        position >= 200
      )
        return false;
      const [batch] = await run<{ id: string }>(
        "SELECT id FROM mcq_imports WHERE id=$1 AND owner_id=$2 AND course_id=$3 FOR UPDATE",
        [importId, admin.id, course.id],
      );
      if (!batch) return false;
      const existing = await run(
        "SELECT id FROM mcq_questions WHERE import_id=$1 AND import_position=$2",
        [importId, position],
      );
      if (existing.length) return "duplicate";
    }
    if (questionId) {
      const [existing] = await run<{ id: string }>(
        "SELECT id FROM mcq_questions WHERE id=$1 AND cohort_id=$2 FOR UPDATE",
        [questionId, course.cohort_id],
      );
      if (!existing) return false;
      await run(
        "UPDATE mcq_questions SET course_id=$2,topic=$3,source=$4,status=$5,practice_enabled=$6 WHERE id=$1",
        [questionId, course.id, topic.data, source.data, status, practice],
      );
    } else {
      const [question] = await run<{ id: string }>(
        "INSERT INTO mcq_questions (cohort_id,course_id,created_by,topic,source,status,practice_enabled) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id",
        [
          course.cohort_id,
          course.id,
          admin.id,
          topic.data,
          source.data,
          status,
          practice,
        ],
      );
      questionId = question.id;
    }
    const [revision] = await run<{ id: string }>(
      "INSERT INTO mcq_revisions (question_id,stem,options,answer,explanation) VALUES ($1,$2,$3,$4,$5) RETURNING id",
      [
        questionId,
        item.stem,
        JSON.stringify(item.options),
        item.answer,
        item.explanation,
      ],
    );
    await run(
      "UPDATE mcq_questions SET current_revision=$2,import_id=COALESCE(import_id,$3::uuid),import_position=COALESCE(import_position,$4) WHERE id=$1",
      [questionId, revision.id, importId || null, importId ? position : null],
    );
    await run(
      "INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,$2,$3)",
      [
        admin.id,
        status === "published" ? "question.publish" : "question.save",
        questionId,
      ],
    );
    return true;
  });
  if (saved === "duplicate")
    return {
      error:
        "This import item is already saved. Edit it in Saved questions below.",
    };
  if (!saved) return { error: "This question is unavailable." };
  revalidatePath("/admin/question-bank");
  revalidatePath("/exam-prep");
  return { saved: true };
}

export async function archiveQuestion(form: FormData) {
  const admin = await requireRole("admin");
  const id = uuid.safeParse(form.get("id"));
  if (!id.success) return;
  await transaction(async (run) => {
    const updated = await run(
      "UPDATE mcq_questions SET status='archived' WHERE id=$1 AND (cohort_id=$2 OR $3::boolean) RETURNING id",
      [id.data, admin.cohort_id, admin.role === "super_admin"],
    );
    if (updated.length)
      await run(
        "INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,$2,$3)",
        [admin.id, "question.archive", id.data],
      );
  });
  revalidatePath("/admin/question-bank");
}

export async function saveImportDrafts(
  _: { message?: string; error?: string },
  form: FormData,
): Promise<{ message?: string; error?: string }> {
  const admin = await requireRole("admin");
  const id = uuid.safeParse(form.get("importId"));
  const topic = z
    .string()
    .trim()
    .max(120)
    .safeParse(form.get("topic") ?? "");
  const publishBatch = form.get("publishBatch") === "on";
  const practiceEnabled = form.get("assessmentOnly") !== "on";
  if (!id.success || !topic.success)
    return { error: "Check the import and topic." };

  const count = await transaction(async (run) => {
    const [batch] = await run<{
      course_id: string;
      cohort_id: string;
      source: string;
      drafts: unknown[];
    }>(
      `SELECT i.course_id,c.cohort_id,i.source,i.drafts
       FROM mcq_imports i JOIN class_courses c ON c.id=i.course_id
       WHERE i.id=$1 AND i.owner_id=$2 AND (c.cohort_id=$3 OR $4::boolean)
       FOR UPDATE OF i`,
      [id.data, admin.id, admin.cohort_id, admin.role === "super_admin"],
    );
    if (!batch) return null;

    const saved = await run<{ import_position: number }>(
      "SELECT import_position FROM mcq_questions WHERE import_id=$1",
      [id.data],
    );
    const savedPositions = new Set(saved.map((row) => row.import_position));
    const stemKey = (stem: string) =>
      stem.trim().replace(/\s+/g, " ").toLowerCase();
    const drafts = batch.drafts.map((draft) => questionDraft.safeParse(draft));
    const frequencies = new Map<string, number>();
    for (const raw of batch.drafts) {
      if (
        typeof raw !== "object" ||
        raw === null ||
        !("stem" in raw) ||
        typeof raw.stem !== "string"
      )
        continue;
      const key = stemKey(raw.stem);
      frequencies.set(key, (frequencies.get(key) ?? 0) + 1);
    }
    const matches = await run<{ key: string }>(
      `SELECT DISTINCT lower(trim(regexp_replace(r.stem, '[[:space:]]+', ' ', 'g'))) AS key
       FROM mcq_questions q JOIN mcq_revisions r ON r.id=q.current_revision
       WHERE q.course_id=$1 AND q.cohort_id=$2
         AND lower(trim(regexp_replace(r.stem, '[[:space:]]+', ' ', 'g')))=ANY($3::text[])`,
      [batch.course_id, batch.cohort_id, [...frequencies.keys()]],
    );
    const existing = new Set(matches.map((row) => row.key));
    const targetStatus = publishBatch ? "published" : "draft";
    const auditAction = publishBatch ? "question.publish" : "question.save";
    let count = 0;
    for (const [position, parsed] of drafts.entries()) {
      if (!parsed.success || savedPositions.has(position)) continue;
      const item = parsed.data;
      const key = stemKey(item.stem);
      if (frequencies.get(key) !== 1 || existing.has(key)) continue;
      const [question] = await run<{ id: string }>(
        `INSERT INTO mcq_questions (cohort_id,course_id,created_by,topic,source,status,practice_enabled,import_id,import_position)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [
          batch.cohort_id,
          batch.course_id,
          admin.id,
          topic.data,
          batch.source,
          targetStatus,
          practiceEnabled,
          id.data,
          position,
        ],
      );
      const [revision] = await run<{ id: string }>(
        "INSERT INTO mcq_revisions (question_id,stem,options,answer,explanation) VALUES ($1,$2,$3,$4,$5) RETURNING id",
        [
          question.id,
          item.stem,
          JSON.stringify(item.options),
          item.answer,
          item.explanation,
        ],
      );
      await run("UPDATE mcq_questions SET current_revision=$2 WHERE id=$1", [
        question.id,
        revision.id,
      ]);
      await run(
        "INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,$2,$3)",
        [admin.id, auditAction, question.id],
      );
      count++;
    }
    return count;
  });
  if (count === null) return { error: "This import is unavailable." };
  revalidatePath("/admin/question-bank");
  revalidatePath("/exam-prep");
  if (publishBatch) {
    return {
      message:
        count === 1
          ? "1 question published to the bank."
          : `${count} questions published to the bank.`,
    };
  }
  return { message: count === 1 ? "1 draft saved." : `${count} drafts saved.` };
}

const bulkActionSchema = z.object({
  operation: z.enum([
    "publish",
    "draft",
    "archive",
    "enable_practice",
    "disable_practice",
  ]),
  ids: z.array(z.uuid()).min(1).max(200),
});

export async function bulkUpdateQuestions(
  _: { message?: string; error?: string },
  form: FormData,
): Promise<{ message?: string; error?: string }> {
  const admin = await requireRole("admin");
  const rawIds = form
    .getAll("ids")
    .map((v) => String(v))
    .filter(Boolean);
  const parsed = bulkActionSchema.safeParse({
    operation: form.get("operation"),
    ids: rawIds,
  });
  if (!parsed.success) {
    return { error: "Select at least one question and a valid action." };
  }
  const { operation, ids } = parsed.data;
  const isSuper = admin.role === "super_admin";

  const updatedIds = await transaction(async (run) => {
    let rows: { id: string }[] = [];
    if (operation === "publish" || operation === "draft" || operation === "archive") {
      const nextStatus =
        operation === "publish"
          ? "published"
          : operation === "draft"
            ? "draft"
            : "archived";
      rows = await run<{ id: string }>(
        `UPDATE mcq_questions SET status=$1
         WHERE id=ANY($2::uuid[]) AND (cohort_id=$3 OR $4::boolean)
         RETURNING id`,
        [nextStatus, ids, admin.cohort_id, isSuper],
      );
    } else {
      const enable = operation === "enable_practice";
      rows = await run<{ id: string }>(
        `UPDATE mcq_questions SET practice_enabled=$1
         WHERE id=ANY($2::uuid[]) AND (cohort_id=$3 OR $4::boolean)
         RETURNING id`,
        [enable, ids, admin.cohort_id, isSuper],
      );
    }
    const auditAction =
      operation === "publish"
        ? "question.publish"
        : operation === "archive"
          ? "question.archive"
          : "question.save";
    for (const row of rows) {
      await run(
        "INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,$2,$3)",
        [admin.id, auditAction, row.id],
      );
    }
    return rows.length;
  });

  revalidatePath("/admin/question-bank");
  revalidatePath("/exam-prep");
  const verb =
    operation === "publish"
      ? "published"
      : operation === "draft"
        ? "moved to draft"
        : operation === "archive"
          ? "archived"
          : operation === "enable_practice"
            ? "enabled for practice"
            : "set to assessment-only";
  return {
    message:
      updatedIds === 1
        ? `1 question ${verb}.`
        : `${updatedIds} questions ${verb}.`,
  };
}

export async function restoreQuestion(form: FormData) {
  const admin = await requireRole("admin");
  const id = uuid.safeParse(form.get("id"));
  if (!id.success) return;
  await transaction(async (run) => {
    const updated = await run(
      "UPDATE mcq_questions SET status='draft' WHERE id=$1 AND (cohort_id=$2 OR $3::boolean) RETURNING id",
      [id.data, admin.cohort_id, admin.role === "super_admin"],
    );
    if (updated.length) {
      await run(
        "INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,'question.save',$2)",
        [admin.id, id.data],
      );
    }
  });
  revalidatePath("/admin/question-bank");
  revalidatePath("/exam-prep");
}
