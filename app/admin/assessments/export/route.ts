import { requireRole } from "../../../../lib/session";
import { query, transaction } from "../../../../lib/db";
import { finalizeExpired } from "../../../../lib/mcq-server";
export async function GET() {
  const a = await requireRole("admin");
  await transaction((run) =>
    finalizeExpired(run, a.cohort_id, a.role === "super_admin"),
  );
  const rows = await query<{
    title: string;
    state: string;
    started: string;
    submitted: string;
    average: string | null;
  }>(
    `SELECT s.title,s.state,count(a.id)::text AS started,count(a.submitted_at)::text AS submitted,round(avg(100.0*a.score/jsonb_array_length(a.questions)),2)::text AS average FROM mcq_assessments s LEFT JOIN mcq_attempts a ON a.assessment_id=s.id WHERE s.cohort_id=$1 OR $2::boolean GROUP BY s.id ORDER BY s.created_at DESC`,
    [a.cohort_id, a.role === "super_admin"],
  );
  const cell = (value: string | null) =>
    '"' +
    String(value ?? "")
      .replace(/^[=+\-@\t\r]/, "'$&")
      .replace(/"/g, '""') +
    '"';
  const csv = [
    "Assessment,State,Started,Submitted,Average percent",
    ...rows.map((r) =>
      [r.title, r.state, r.started, r.submitted, r.average].map(cell).join(","),
    ),
  ].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="assessment-summary.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
