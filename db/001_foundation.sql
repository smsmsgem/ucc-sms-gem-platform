CREATE TABLE cohorts (
  id text PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id text NOT NULL REFERENCES cohorts(id),
  index_number text UNIQUE NOT NULL,
  display_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('student', 'admin', 'super_admin')),
  password_hash text,
  activation_hash text,
  activation_expires_at timestamptz,
  suspended boolean NOT NULL DEFAULT false
);
CREATE INDEX accounts_cohort_role_idx ON accounts (cohort_id, role, index_number);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_account_idx ON sessions (account_id);

CREATE TABLE auth_buckets (
  bucket text PRIMARY KEY,
  attempts integer NOT NULL,
  expires_at timestamptz NOT NULL
);

CREATE TABLE tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tasks_owner_created_idx ON tasks (owner_id, created_at DESC);

CREATE TABLE roster_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES accounts(id),
  student_id uuid NOT NULL REFERENCES accounts(id),
  recorded_at timestamptz NOT NULL DEFAULT now()
);
