import type { Account } from "./session";
import { query } from "./db";

export type BankFilters = {
  search: string;
  cohort: string;
  module: string;
  course: string;
  status: string;
  media: string;
  practice: string;
  sort: string;
  page: number;
  size: number;
};
export type BankCounts = {
  all: number;
  published: number;
  draft: number;
  archived: number;
  media: number;
  assessment: number;
};
export type BankCategory = {
  id: string;
  cohort_id: string;
  cohort_name: string;
  module: string;
  name: string;
  count: number;
};
export type BankQuestion = {
  id: string;
  cohort_id: string;
  course_id: string;
  course_name: string;
  module_name: string;
  topic: string;
  source: string;
  status: string;
  practice_enabled: boolean;
  stem: string;
  image_count: number;
  thumbnail: string | null;
  has_explanation: boolean;
  option_count: number;
};
export type BankData = {
  counts: BankCounts;
  categories: BankCategory[];
  questions: BankQuestion[];
  total: number;
  page: number;
  size: number;
};

export function bankFilters(params: URLSearchParams): BankFilters {
  const pick = (key: string, values: string[], fallback: string) =>
    values.includes(params.get(key) ?? "") ? params.get(key)! : fallback;
  return {
    search: (params.get("search") ?? "").trim().slice(0, 100),
    cohort: (params.get("cohort") ?? "").slice(0, 120),
    module: (params.get("module") ?? "").slice(0, 120),
    course: (params.get("course") ?? "").slice(0, 36),
    status: pick("status", ["all", "published", "draft", "archived"], "all"),
    media: pick("media", ["all", "with", "without"], "all"),
    practice: pick("practice", ["all", "practice", "assessment"], "all"),
    sort: pick("sort", ["newest", "oldest", "module"], "newest"),
    page: Math.max(
      1,
      Math.min(100000, Math.trunc(Number(params.get("page")) || 1)),
    ),
    size: params.get("size") === "50" ? 50 : 18,
  };
}

export async function loadMcqBank(
  admin: Account,
  f: BankFilters,
): Promise<BankData> {
  const scope = [admin.cohort_id, admin.role === "super_admin", f.cohort];
  const where = `(q.cohort_id=$1 OR $2::boolean) AND ($3='' OR q.cohort_id=$3)`;
  const from = `FROM mcq_questions q JOIN class_courses c ON c.id=q.course_id AND c.cohort_id=q.cohort_id JOIN mcq_revisions r ON r.id=q.current_revision`;
  const match = `${where} AND ($4='' OR c.module=$4) AND ($5='' OR c.id::text=$5)
    AND ($6='all' OR q.status=$6)
    AND ($7='all' OR ($7='with' AND jsonb_array_length(r.images)>0) OR ($7='without' AND jsonb_array_length(r.images)=0))
    AND ($8='all' OR ($8='practice' AND q.practice_enabled) OR ($8='assessment' AND NOT q.practice_enabled))
    AND ($9='' OR strpos(lower(concat_ws(' ',r.stem,r.options::text,r.explanation,q.topic,q.source,c.module,c.name)), lower($9))>0)`;
  const values = [
    ...scope,
    f.module,
    f.course,
    f.status,
    f.media,
    f.practice,
    f.search,
  ];
  const [countsRows, categories, totals] = await Promise.all([
    query<BankCounts>(
      `SELECT count(*)::int AS "all", count(*) FILTER (WHERE q.status='published')::int AS published,
      count(*) FILTER (WHERE q.status='draft')::int AS draft, count(*) FILTER (WHERE q.status='archived')::int AS archived,
      count(*) FILTER (WHERE jsonb_array_length(r.images)>0)::int AS media, count(*) FILTER (WHERE NOT q.practice_enabled)::int AS assessment
      ${from} WHERE ${where}`,
      scope,
    ),
    query<BankCategory>(
      `SELECT c.id,c.cohort_id,h.name AS cohort_name,c.module,c.name,count(q.id)::int AS count
      FROM class_courses c JOIN cohorts h ON h.id=c.cohort_id
      LEFT JOIN mcq_questions q ON q.course_id=c.id AND q.cohort_id=c.cohort_id AND q.current_revision IS NOT NULL
      WHERE (c.cohort_id=$1 OR $2::boolean) AND ($3='' OR c.cohort_id=$3)
      GROUP BY c.id,h.name ORDER BY h.name,c.module,c.name`,
      scope,
    ),
    query<{ total: number }>(
      `SELECT count(*)::int AS total ${from} WHERE ${match}`,
      values,
    ),
  ]);
  const total = totals[0]?.total ?? 0;
  const page = Math.min(f.page, Math.max(1, Math.ceil(total / f.size)));
  const order =
    f.sort === "oldest"
      ? "q.created_at ASC, q.id"
      : f.sort === "module"
        ? "c.module,c.name,q.created_at DESC,q.id"
        : "q.created_at DESC,q.id";
  const questions = await query<BankQuestion>(
    `SELECT q.id,q.cohort_id,q.course_id,c.name AS course_name,c.module AS module_name,q.topic,q.source,q.status,q.practice_enabled,
    left(r.stem,700) AS stem,jsonb_array_length(r.images)::int AS image_count,
    CASE WHEN length(r.images->>0) <= 65000 THEN r.images->>0 ELSE NULL END AS thumbnail,
    length(trim(r.explanation))>0 AS has_explanation,jsonb_array_length(r.options)::int AS option_count
    ${from} WHERE ${match} ORDER BY ${order} LIMIT $10 OFFSET $11`,
    [...values, f.size, (page - 1) * f.size],
  );
  return {
    counts: countsRows[0],
    categories,
    questions,
    total,
    page,
    size: f.size,
  };
}
