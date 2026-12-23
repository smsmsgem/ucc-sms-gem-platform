import { query } from './db';

export { stages, entryKinds } from './pbl-options';

export const memberGroupSql = `SELECT g.id,g.name FROM pbl_groups g
  JOIN pbl_members m ON m.group_id=g.id
  WHERE g.id=$1 AND m.account_id=$2 AND g.cohort_id=$3`;

export async function groupFor(groupId: string, account: { id: string; cohort_id: string }) {
  const [group] = await query<{ id: string; name: string }>(memberGroupSql, [groupId, account.id, account.cohort_id]);
  return group;
}
