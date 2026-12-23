import { z } from 'zod';
import { query } from '../../../../lib/db';
import { groupFor, memberGroupSql } from '../../../../lib/pbl';
import { requireRole } from '../../../../lib/session';

export async function GET(_: Request, { params }: { params: Promise<{ group: string }> }) {
  const account = await requireRole('student');
  const id = z.uuid().safeParse((await params).group);
  const group = id.success ? await groupFor(id.data,account) : undefined;
  if (!group) return new Response('Group not found.', { status:404 });
  const rows = await query<{ title: string; details: string; case_title: string; created: string }>(
    `SELECT e.title,e.details,c.title AS case_title,e.created_at::date::text AS created
     FROM pbl_entries e JOIN pbl_cases c ON c.group_id=e.group_id AND c.id=e.case_id
     WHERE e.group_id=$1 AND e.kind='minutes' AND EXISTS (${memberGroupSql}) ORDER BY e.created_at`,
    [group.id,account.id,account.cohort_id]
  );
  const text = [group.name + ' — Meeting minutes', ...rows.map(row =>
    [row.created + ' · ' + row.case_title, row.title, row.details].join('\n')
  )].join('\n\n');
  return new Response(text, { headers: {
    'Content-Type':'text/plain; charset=utf-8', 'Cache-Control':'private, no-store',
    'Content-Disposition':'attachment; filename="pbl-meeting-minutes.txt"',
  } });
}
