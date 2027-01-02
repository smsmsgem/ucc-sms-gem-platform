import { currentAccount, canAccessAdmin } from "../../../../lib/session";
import { bankFilters, loadMcqBank } from "../../../../lib/mcq-bank";

export async function GET(request: Request) {
  const admin = await currentAccount();
  if (
    !admin ||
    admin.approval_status !== "approved" ||
    !canAccessAdmin(admin.role)
  )
    return Response.json({ error: "Forbidden" }, { status: 403 });
  try {
    const result = await loadMcqBank(
      admin,
      bankFilters(new URL(request.url).searchParams),
    );
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json(
      { error: "Could not load the question bank." },
      { status: 500 },
    );
  }
}
