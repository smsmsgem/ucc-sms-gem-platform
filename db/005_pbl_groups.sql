CREATE TABLE pbl_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id text NOT NULL REFERENCES cohorts(id),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  UNIQUE (cohort_id,name)
);
CREATE TABLE pbl_members (
  group_id uuid NOT NULL REFERENCES pbl_groups(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id,account_id)
);
CREATE INDEX pbl_members_account_idx ON pbl_members(account_id);
CREATE TABLE pbl_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES pbl_groups(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES accounts(id),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  opening text NOT NULL DEFAULT '',
  stage text NOT NULL DEFAULT 'opening' CHECK (stage IN ('opening','research','review','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (group_id,id)
);
CREATE TABLE pbl_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES pbl_groups(id) ON DELETE CASCADE,
  case_id uuid,
  author_id uuid NOT NULL REFERENCES accounts(id),
  kind text NOT NULL CHECK (kind IN ('objective','research','meeting','minutes','rotation','study')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  details text NOT NULL DEFAULT '',
  event_date date,
  chair_id uuid REFERENCES accounts(id),
  secretary_id uuid REFERENCES accounts(id),
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (group_id,case_id) REFERENCES pbl_cases(group_id,id),
  CHECK ((kind IN ('objective','research','minutes')) = (case_id IS NOT NULL)),
  CHECK ((kind IN ('meeting','rotation','study')) = (event_date IS NOT NULL)),
  CHECK ((kind = 'rotation') = (chair_id IS NOT NULL AND secretary_id IS NOT NULL)),
  CHECK (chair_id IS NULL OR chair_id <> secretary_id)
);
CREATE INDEX pbl_entries_group_case_idx ON pbl_entries(group_id,case_id);
