"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createHash } from "node:crypto";
import { query, transaction } from "../../../lib/db";
import { questionDraft } from "../../../lib/mcq";
import { extractImport, makeImageCollector } from "../../../lib/mcq-import-document";
import { contentKey, courseForDraft, importBatches, IMPORT_MAX_QUESTIONS, IMPORT_FILE_BYTES, resolveCourse, type ImportCourse, type ImportDraft, type ImportMetadata } from "../../../lib/mcq-import";
import { existingImportKeys, resolvedImages, reviewKeys, usableDraft } from "../../../lib/mcq-import-review";
import { requireRole } from "../../../lib/session";

type State = { error?: string; saved?: boolean; id?: string };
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
  const admin = await requireRole("admin");
  const fallbackId = String(form.get("course") ?? "");
  if (fallbackId && !uuid.safeParse(fallbackId).success) return { error: "Choose a valid fallback course." };
  const courses = await query<ImportCourse & { cohort_id: string }>(
    "SELECT id,module,name,cohort_id FROM class_courses WHERE cohort_id=$1 OR $2::boolean ORDER BY module,name,id",
    [admin.cohort_id, admin.role === "super_admin"],
  );
  const fallback = courses.find(c => c.id === fallbackId);
  if (fallbackId && !fallback) return { error: "This course is unavailable." };
  const cohort = fallback?.cohort_id ?? admin.cohort_id;
  const scopedCourses = courses.filter(c => c.cohort_id === cohort);
  const anchor = fallback ?? scopedCourses[0];
  if (!anchor) return { error: "Create a module and discipline for this cohort first." };
  const uploaded = form.get("file");
  const file = uploaded instanceof File && uploaded.size ? uploaded : null;
  const pasted = String(form.get("pastedQuestions") ?? "").trim();
  if (file && pasted) return { error: "Choose one source: a file or pasted text." };
  if (!file && !pasted) return { error: "Choose a document or paste questions." };
  if (file && file.size > IMPORT_FILE_BYTES) return { error: "Choose a file up to 3 MB." };
  const assessmentOnly = form.get("assessmentOnly") === "true";
  const suffix = assessmentOnly ? "&assessment=1" : "";
  const fingerprint = createHash("sha256")
    .update("gem-import-v2\0" + fallbackId + "\0" + cohort + "\0" + assessmentOnly + "\0" + (file?.name.split(".").pop()?.toLowerCase() ?? "paste") + "\0")
    .update(file ? Buffer.from(await file.arrayBuffer()) : pasted).digest("hex");
  const source = file ? file.name.slice(0, 160) : "Pasted questions";
  let batchId: string;
  try {
    // Persisted source fingerprints let the admin reopen an interrupted review
    // without extracting or storing the same file a second time.
    const [prior] = await query<{ id: string }>(
      "SELECT id FROM mcq_imports WHERE owner_id=$1 AND metadata->>'fingerprint'=$2 ORDER BY created_at DESC LIMIT 1",
      [admin.id, fingerprint],
    );
    if (prior) batchId = prior.id;
    else {
      const extracted = await extractImport(file, pasted);
      const drafts = extracted.drafts.map(draft => ({
        ...draft, courseId: resolveCourse(draft, scopedCourses, fallback),
      }));
      const metadata: ImportMetadata = { fingerprint, images: extracted.images, warnings: extracted.warnings, assessmentOnly };
      batchId = await transaction(async run => {
        // Serialize imports for this owner to make retry/re-upload idempotent.
        await run("SELECT id FROM accounts WHERE id=$1 FOR UPDATE", [admin.id]);
        const [existing] = await run<{ id: string }>(
          "SELECT id FROM mcq_imports WHERE owner_id=$1 AND metadata->>'fingerprint'=$2 LIMIT 1",
          [admin.id, fingerprint],
        );
        if (existing) return existing.id;
        const [saved] = await run<{ id: string }>(
          "INSERT INTO mcq_imports (owner_id,course_id,source,extracted_text,drafts,metadata) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
          [admin.id, anchor.id, source, extracted.text, JSON.stringify(drafts), JSON.stringify(metadata)],
        );
        await run("INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,'import.stage',$2)", [admin.id,saved.id]);
        return saved.id;
      });
    }
  } catch (error) {
    return { error: error instanceof Error && !/column|relation|syntax|database|violat/i.test(error.message) ? error.message : "Import could not be saved. Please try again." };
  }
  redirect("/admin/question-bank?import=" + batchId + suffix);
}

export async function saveQuestion(_: State, form: FormData): Promise<State> {
  const courseId = uuid.safeParse(form.get("course"));
  const id = z.union([uuid, z.literal("")]).safeParse(form.get("id") ?? "");
  const options = form.has("option") ? form.getAll("option").map(String) : String(form.get("options") ?? "").split("\n").map(x => x.trim()).filter(Boolean);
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
  const uploadedImages = form.getAll("newImage").map(String);
  try {
    const collector = makeImageCollector();
    for (const uri of uploadedImages) collector.add(uri);
  } catch {
    return {error:"Choose valid PNG, JPEG or WebP images, with a combined maximum of 3 MB."};
  }
  const saved = await transaction(async (run) => {
    let questionId = id.data;
    let images: string[] = [];
    await run("SELECT id FROM class_courses WHERE id=$1 FOR UPDATE", [course.id]);
    const importId = String(form.get("importId") ?? "");
    const position = Number(form.get("position"));
    if (importId) {
      if (
        !uuid.safeParse(importId).success ||
        !Number.isInteger(position) ||
        position < 0 ||
        position >= IMPORT_MAX_QUESTIONS
      )
        return false;
      const [batch] = await run<{ id: string; drafts: ImportDraft[]; metadata: ImportMetadata }>(
        `SELECT i.id,i.drafts,i.metadata FROM mcq_imports i JOIN class_courses c ON c.id=i.course_id
          WHERE i.id=$1 AND i.owner_id=$2 AND c.cohort_id=$3 FOR UPDATE OF i`,
        [importId, admin.id, course.cohort_id],
      );
      if (!batch || !batch.drafts[position] || questionId) return false;
      const draft = batch.drafts[position];
      const permitted = new Set([...(draft.imageIds ?? []), ...(draft.candidateImageIds ?? [])]);
      const selected = form.getAll("image").map(String);
      if (selected.some(id => !permitted.has(id))) return false;
      images = resolvedImages(batch.metadata, selected);
      const existing = await run(
        "SELECT id FROM mcq_questions WHERE import_id=$1 AND import_position=$2",
        [importId, position],
      );
      if (existing.length) return "duplicate";
      const keys = await existingImportKeys(run, course.cohort_id, [{ ...item, courseId: course.id }], course.id);
      if (keys.has(contentKey(item,course.id))) return "duplicate";
    }
    if (questionId) {
      const [existing] = await run<{ id: string; images: string[] }>(
        "SELECT q.id,r.images FROM mcq_questions q JOIN mcq_revisions r ON q.current_revision=r.id WHERE q.id=$1 AND q.cohort_id=$2 FOR UPDATE OF q",
        [questionId, course.cohort_id],
      );
      if (!existing) return false;
      const selected = new Set(form.getAll("image").map(String));
      images = (existing.images ?? []).filter((_,index) => selected.has("saved-" + index));
      if (uploadedImages.length) {
        const collector = makeImageCollector();
        try { for (const uri of [...images,...uploadedImages]) collector.add(uri); }
        catch { return "invalid_media"; }
        images = collector.images.map(i=>i.dataUri);
      }
      await run(
        "UPDATE mcq_questions SET course_id=$2,topic=$3,source=$4,status=$5,practice_enabled=$6 WHERE id=$1",
        [questionId, course.id, topic.data, source.data, status, practice],
      );
    } else {
      if (uploadedImages.length && !importId) { const collector=makeImageCollector(); for(const uri of uploadedImages) collector.add(uri); images=collector.images.map(i=>i.dataUri); }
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
      "INSERT INTO mcq_revisions (question_id,stem,options,answer,explanation,images) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
      [
        questionId,
        item.stem,
        JSON.stringify(item.options),
        item.answer,
        item.explanation,
        JSON.stringify(images),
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
    return questionId;
  });
  if (saved === "invalid_media") return {error:"Combined images exceed the supported size or format."};
  if (saved === "duplicate")
    return {
      error:
        "This import item or an identical question is already saved. Edit it in Saved questions below.",
    };
  if (!saved) return { error: "This question is unavailable." };
  revalidatePath("/admin/question-bank");
  revalidatePath("/exam-prep");
  return { saved: true, id: saved };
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
      course_id: string; cohort_id: string; source: string; drafts: ImportDraft[]; metadata: ImportMetadata;
    }>(
      `SELECT i.course_id,c.cohort_id,i.source,i.drafts,i.metadata
       FROM mcq_imports i JOIN class_courses c ON c.id=i.course_id
       WHERE i.id=$1 AND i.owner_id=$2 AND (c.cohort_id=$3 OR $4::boolean)`,
      [id.data, admin.id, admin.cohort_id, admin.role === "super_admin"],
    );
    if (!batch) return null;
    const ids = [...new Set(batch.drafts.map(draft => courseForDraft(draft, batch.course_id)).filter((v): v is string => !!v))].sort();
    const authorized = new Set((await run<{ id: string }>(
      "SELECT id FROM class_courses WHERE cohort_id=$1 AND id=ANY($2::uuid[]) ORDER BY id FOR UPDATE",
      [batch.cohort_id, ids],
    )).map(c => c.id));
    // Lock order matches individual saving (course then import) to prevent races.
    await run("SELECT id FROM mcq_imports WHERE id=$1 FOR UPDATE", [id.data]);
    const saved = await run<{ import_position: number }>(
      "SELECT import_position FROM mcq_questions WHERE import_id=$1", [id.data],
    );
    const savedPositions = new Set(saved.map(row => row.import_position));
    const frequencies = reviewKeys(batch.drafts, batch.course_id);
    const existing = await existingImportKeys(run, batch.cohort_id, batch.drafts, batch.course_id);
    const status = publishBatch ? "published" : "draft";
    let count = 0;
    // Keep document order and use MedNexus's 25-question save grouping.
    const positions = batch.drafts.map((draft, position) => ({ draft, position }));
    for (const group of importBatches(positions)) for (const { draft, position } of group) {
      const courseId = courseForDraft(draft, batch.course_id);
      if (!courseId || !authorized.has(courseId) || savedPositions.has(position) || !usableDraft(draft)) continue;
      const parsed = questionDraft.safeParse(draft);
      if (!parsed.success) continue;
      const item = parsed.data;
      const key = contentKey(item, courseId);
      if (frequencies.get(key) !== 1 || existing.has(key)) continue;
      const images = resolvedImages(batch.metadata, draft.imageIds ?? []);
      const [question] = await run<{ id: string }>(
        `INSERT INTO mcq_questions (cohort_id,course_id,created_by,topic,source,status,practice_enabled,import_id,import_position)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [batch.cohort_id, courseId, admin.id, topic.data, batch.source, status, practiceEnabled, id.data, position],
      );
      const [revision] = await run<{ id: string }>(
        "INSERT INTO mcq_revisions (question_id,stem,options,answer,explanation,images) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
        [question.id, item.stem, JSON.stringify(item.options), item.answer, item.explanation, JSON.stringify(images)],
      );
      await run("UPDATE mcq_questions SET current_revision=$2 WHERE id=$1", [question.id, revision.id]);
      await run("INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,$2,$3)",
        [admin.id, publishBatch ? "question.publish" : "question.save", question.id]);
      existing.add(key);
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
    "move",
    "topic",
  ]),
  ids: z.array(z.uuid()).max(200),
  courses: z.array(z.uuid()).max(200),
}).refine(v => v.ids.length > 0 || v.courses.length > 0);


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
    courses: form.getAll("courses").map(String),
  });
  if (!parsed.success) {
    return { error: "Select at least one question and a valid action." };
  }
  const { operation, ids, courses } = parsed.data;
  const isSuper = admin.role === "super_admin";
  const destination = uuid.safeParse(form.get("targetCourse"));
  const topic = z.string().trim().max(120).safeParse(form.get("targetTopic") ?? "");
  if (operation === "move" && !destination.success) return {error:"Choose a destination discipline."};
  if (operation === "topic" && !topic.success) return {error:"Enter a topic up to 120 characters."};

  const updatedIds = await transaction(async (run) => {
    let rows: { id: string }[] = [];
    if (operation === "move" && destination.success) {
      const [target] = await run<{cohort_id:string}>("SELECT cohort_id FROM class_courses WHERE id=$1 AND (cohort_id=$2 OR $3::boolean)",[destination.data,admin.cohort_id,isSuper]);
      if (!target) return null;
      const [outside] = await run<{count:number}>(`SELECT count(*)::int AS count FROM mcq_questions WHERE (id=ANY($1::uuid[]) OR course_id=ANY($2::uuid[])) AND (cohort_id=$3 OR $4::boolean) AND cohort_id<>$5`,[ids,courses,admin.cohort_id,isSuper,target.cohort_id]);
      if (outside.count) return null;
      rows=await run<{id:string}>(`UPDATE mcq_questions SET course_id=$1 WHERE (id=ANY($2::uuid[]) OR course_id=ANY($3::uuid[])) AND cohort_id=$4 RETURNING id`,[destination.data,ids,courses,target.cohort_id]);
    } else if (operation === "topic" && topic.success) {
      rows=await run<{id:string}>(`UPDATE mcq_questions SET topic=$1 WHERE (id=ANY($2::uuid[]) OR course_id=ANY($5::uuid[])) AND (cohort_id=$3 OR $4::boolean) RETURNING id`,[topic.data,ids,admin.cohort_id,isSuper,courses]);
    } else if (operation === "publish" || operation === "draft" || operation === "archive") {
      const nextStatus =
        operation === "publish"
          ? "published"
          : operation === "draft"
            ? "draft"
            : "archived";
      rows = await run<{ id: string }>(
        `UPDATE mcq_questions SET status=$1
         WHERE (id=ANY($2::uuid[]) OR course_id=ANY($5::uuid[])) AND (cohort_id=$3 OR $4::boolean)
         RETURNING id`,
        [nextStatus, ids, admin.cohort_id, isSuper, courses],
      );
    } else {
      const enable = operation === "enable_practice";
      rows = await run<{ id: string }>(
        `UPDATE mcq_questions SET practice_enabled=$1
         WHERE (id=ANY($2::uuid[]) OR course_id=ANY($5::uuid[])) AND (cohort_id=$3 OR $4::boolean)
         RETURNING id`,
        [enable, ids, admin.cohort_id, isSuper, courses],
      );
    }
    const auditAction =
      operation === "publish"
        ? "question.publish"
        : operation === "archive"
          ? "question.archive"
          : "question.save";
    if (rows.length) await run(
      "INSERT INTO mcq_audit(actor_id,action,target_id) SELECT $1,$2,id FROM unnest($3::uuid[]) AS id",
      [admin.id, auditAction, rows.map(row => row.id)],
    );
    return rows.length;
  });

  if (updatedIds === null) return { error: "Questions can only be moved within their own authorized cohort." };
  revalidatePath("/admin/question-bank");
  revalidatePath("/exam-prep");
  const verb =
    operation === "move" ? "moved to the selected discipline" : operation === "topic" ? "updated with the selected topic" : operation === "publish"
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
