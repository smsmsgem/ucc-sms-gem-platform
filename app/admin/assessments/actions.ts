"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { transaction } from "../../../lib/db";
import { requireRole } from "../../../lib/session";
import { MANUAL_CLOSE, isManualAssessment } from "../../../lib/live-assessments";
import { finalizeExpired } from "../../../lib/mcq-server";

export async function createAssessment(
  _: { error?: string; saved?: boolean },
  form: FormData,
): Promise<{ error?: string; saved?: boolean }> {
  const admin = await requireRole("admin");
  const parsed = z.object({
    moduleAnchor: z.uuid(),
    course: z.union([z.uuid(), z.literal("all")]),
    source: z.union([z.uuid(), z.literal("all")]),
    title: z.string().trim().min(1).max(160),
    duration: z.coerce.number().int().min(1).max(180),
    attempts: z.coerce.number().int().min(1).max(5),
    pass: z.coerce.number().int().min(0).max(100),
    grading: z.enum(["standard", "negative"]),
    publication: z.enum(["manual","scheduled"]),
    selection: z.enum(["automatic","manual"]),
    count: z.coerce.number().int().min(1).max(100),
    items: z.array(z.uuid()).max(100),
  }).safeParse({
    moduleAnchor: form.get("moduleAnchor"), course: form.get("course"), source: form.get("source"),
    title: form.get("title"), duration: form.get("duration"), attempts: form.get("attempts"),
    pass: form.get("pass"), grading: form.get("grading"), publication: form.get("publication"),
    selection: form.get("selection"), count: form.get("count"), items: form.getAll("items"),
  });
  if (!parsed.success) return {error:"Complete all required settings and choose 1–100 questions."};
  const d = parsed.data;
  const scheduled = d.publication === "scheduled";
  let opens = new Date().toISOString(), closes = MANUAL_CLOSE;
  if (scheduled) {
    const times = z.object({opens:z.iso.datetime(), closes:z.iso.datetime()}).safeParse({
      opens: String(form.get("opens")) + ":00Z", closes: String(form.get("closes")) + ":00Z",
    });
    if (!times.success) return {error:"Choose a valid opening and closing time (Ghana time)."};
    opens=times.data.opens; closes=times.data.closes;
    if (Date.parse(closes)<=Math.max(Date.parse(opens),Date.now()) || isManualAssessment(closes)) return {error:"Closing time must be in the future and after opening time."};
  }
  if(d.selection==="manual" && (d.items.length !== d.count || new Set(d.items).size!==d.count)) return {error:"Select exactly the requested number of questions."};

  const saved = await transaction(async run=>{
    const [anchor] = await run<{cohort_id:string;module:string}>(
      "SELECT cohort_id,module FROM class_courses WHERE id=$1 AND (cohort_id=$2 OR $3::boolean)",
      [d.moduleAnchor, admin.cohort_id, admin.role==="super_admin"]);
    if(!anchor)return false;
    const candidates = await run<{id:string;course_id:string}>(
      `SELECT r.id,q.course_id FROM mcq_questions q
       JOIN mcq_revisions r ON r.id=q.current_revision
       JOIN class_courses c ON c.id=q.course_id AND c.cohort_id=q.cohort_id
       WHERE q.cohort_id=$1 AND c.module=$2 AND q.status='published'
         AND ($3='all' OR q.course_id::text=$3) AND ($4='all' OR q.import_id::text=$4)
         AND ($5::boolean OR r.id=ANY($6::uuid[]))
       ORDER BY random() LIMIT $7`, [anchor.cohort_id,anchor.module,d.course,d.source,d.selection==="automatic",d.items,d.count]);
    if(candidates.length!==d.count)return false;
    // course_id is the existing FK; every selected revision is scoped to the
    // same cohort and module. The selected items define the assessment itself.
    const courseId = candidates[0].course_id;
    const ids = d.selection==="manual" ? d.items : candidates.map(i=>i.id);
    const [assessment]=await run<{id:string}>(
      `INSERT INTO mcq_assessments(cohort_id,course_id,created_by,title,duration_minutes,attempts_allowed,pass_mark,grading,opens_at,closes_at,state)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [anchor.cohort_id,courseId,admin.id,d.title,d.duration,d.attempts,d.pass,d.grading,opens,closes,scheduled?"published":"draft"]);
    // One statement rather than a network roundtrip for every question.
    await run(`INSERT INTO mcq_assessment_items(assessment_id,revision_id,position)
      SELECT $1,revision_id,position::integer-1 FROM unnest($2::uuid[]) WITH ORDINALITY AS selected(revision_id,position)`,[assessment.id,ids]);
    await run("INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,$2,$3)",[admin.id,scheduled?"assessment.schedule":"assessment.create",assessment.id]);
    return true;
  });
  if(!saved)return {error:"Not enough eligible published questions in this module and source. Refresh or change the question selection."};
  revalidatePath("/admin/assessments");
  revalidatePath("/live-assessments");
  return {saved:true};
}

export async function changeAssessment(form: FormData) {
  const admin=await requireRole("admin");
  const id=z.uuid().safeParse(form.get("id"));
  const action=z.enum(["publish","close","release"]).safeParse(form.get("action"));
  if(!id.success||!action.success)return;
  await transaction(async run=>{
    const [row]=await run<{id:string;cohort_id:string;state:string;closes_at:Date;results_released:boolean}>(
      "SELECT id,cohort_id,state,closes_at,results_released FROM mcq_assessments WHERE id=$1 AND (cohort_id=$2 OR $3::boolean) FOR UPDATE",
      [id.data,admin.cohort_id,admin.role==="super_admin"]);
    if(!row)return;
    const expired=new Date(row.closes_at).getTime()<=Date.now();
    if(action.data==="release"){
      if(row.results_released || row.state==="draft" || (row.state!=="closed"&&!expired))return;
      await finalizeExpired(run,row.cohort_id,false);
      await run("UPDATE mcq_assessments SET results_released=true WHERE id=$1",[row.id]);
    }else if(action.data==="publish"){
      if(row.state!=="draft"||expired)return;
      if(isManualAssessment(row.closes_at)) await run("UPDATE mcq_assessments SET state='published',opens_at=now() WHERE id=$1",[row.id]);
      else await run("UPDATE mcq_assessments SET state='published' WHERE id=$1",[row.id]);
    }else{
      if(row.state!=="published")return;
      await run("UPDATE mcq_assessments SET state='closed' WHERE id=$1",[row.id]);
      await finalizeExpired(run,row.cohort_id,false);
    }
    await run("INSERT INTO mcq_audit(actor_id,action,target_id) VALUES($1,$2,$3)",[admin.id,"assessment."+action.data,row.id]);
  });
  revalidatePath("/admin/assessments");
  revalidatePath("/admin/assessments/"+id.data);
  revalidatePath("/live-assessments");
}
