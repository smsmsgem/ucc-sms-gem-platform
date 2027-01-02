import { z } from "zod";
import { currentAccount, canAccessAdmin } from "../../../../../lib/session";
import { query } from "../../../../../lib/db";

export async function GET(request: Request) {
  const admin = await currentAccount();
  if (
    !admin ||
    admin.approval_status !== "approved" ||
    !canAccessAdmin(admin.role)
  )
    return Response.json({ error: "Forbidden" }, { status: 403 });
  const params = new URL(request.url).searchParams;
  const ids = z
    .array(z.uuid())
    .max(200)
    .safeParse((params.get("ids") ?? "").split(",").filter(Boolean));
  const courses = z
    .array(z.uuid())
    .max(200)
    .safeParse((params.get("courses") ?? "").split(",").filter(Boolean));
  if (
    !ids.success ||
    !courses.success ||
    (!ids.data.length && !courses.data.length)
  )
    return Response.json(
      { error: "Select questions or categories." },
      { status: 400 },
    );
  const scope = [
    admin.cohort_id,
    admin.role === "super_admin",
    ids.data,
    courses.data,
  ];
  const selection = `FROM mcq_questions q JOIN class_courses c ON q.course_id=c.id JOIN mcq_revisions r ON q.current_revision=r.id
    WHERE (q.cohort_id=$1 OR $2::boolean) AND (q.id=ANY($3::uuid[]) OR c.id=ANY($4::uuid[]))`;
  const [size] = await query<{ count: number; bytes: number }>(
    `SELECT count(*)::int AS count, COALESCE(sum(octet_length(r.images::text)+octet_length(r.stem)+octet_length(r.options::text)+octet_length(r.explanation)),0)::float8 AS bytes ${selection}`,
    scope,
  );
  if (size.count > 1000 || size.bytes > 3_000_000)
    return Response.json(
      {
        error:
          "Export up to 1,000 questions and 3 MB at a time. Choose smaller categories.",
      },
      { status: 413 },
    );
  const rows = await query<{
    module: string;
    subject: string;
    stem: string;
    options: string[];
    answer: number;
    explanation: string;
    images: string[];
    topic: string;
    source: string;
  }>(
    `SELECT c.module,c.name AS subject,r.stem,r.options,r.answer,r.explanation,r.images,q.topic,q.source
    ${selection} ORDER BY c.module,c.name,q.created_at,q.id LIMIT 1001`,
    scope,
  );
  if (rows.length > 1000)
    return Response.json(
      {
        error:
          "Export up to 1,000 questions at a time. Choose smaller categories.",
      },
      { status: 413 },
    );
  return new Response(
    JSON.stringify(
      rows.map((r) => ({
        module: r.module,
        subject: r.subject,
        vignette: r.stem,
        options: r.options.map((text, i) => ({
          id: String.fromCharCode(65 + i),
          text,
        })),
        correctAnswer: String.fromCharCode(65 + r.answer),
        explanation: r.explanation,
        images: r.images,
        topic: r.topic,
        source: r.source,
      })),
      null,
      2,
    ),
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": "attachment; filename=gem-mcq-bank.json",
        "Cache-Control": "private, no-store",
      },
    },
  );
}
