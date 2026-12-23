import { query } from '../../../lib/db';
import { requireApprovedAccount } from '../../../lib/session';

export async function GET() {
  const account = await requireApprovedAccount();
  const [entries, tasks] = await Promise.all([
    query('SELECT tool,title,event_date::text,details,entry_value,url,completed FROM workspace_entries WHERE owner_id=$1', [account.id]),
    query('SELECT title,completed FROM tasks WHERE owner_id=$1', [account.id]),
  ]);
  return Response.json({ format: 'ucc-gem-workspace', version: 1, entries, tasks }, {
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Disposition': 'attachment; filename="ucc-gem-workspace.json"',
    },
  });
}
