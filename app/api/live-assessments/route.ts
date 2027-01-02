import { currentAccount } from "../../../lib/session";
import { isManualAssessment, openAssessmentSummaries } from "../../../lib/live-assessments";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  const account = await currentAccount();
  if (!account) return Response.json({ error: "Sign in required" }, { status: 401, headers });
  if (account.approval_status !== "approved") return Response.json({ error: "Forbidden" }, { status: 403, headers });
  const rows = await openAssessmentSummaries(account);
  return Response.json({ assessments: rows.map(row => ({
    id: row.id,
    title: row.title,
    module: row.module,
    cohort: account.role === "super_admin" ? row.cohort_name : null,
    durationMinutes: row.duration_minutes,
    questionCount: row.question_count,
    closesAt: isManualAssessment(row.closes_at) ? null : new Date(row.closes_at).toISOString(),
  })) }, { headers });
}
