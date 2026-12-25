CREATE TABLE mcq_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id text NOT NULL REFERENCES cohorts(id),
  course_id uuid NOT NULL REFERENCES class_courses(id),
  topic text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  practice_enabled boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL REFERENCES accounts(id),
  current_revision uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE mcq_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES mcq_questions(id),
  stem text NOT NULL CHECK (char_length(stem) BETWEEN 1 AND 6000),
  options jsonb NOT NULL CHECK (jsonb_typeof(options)='array' AND jsonb_array_length(options) BETWEEN 2 AND 6),
  answer integer NOT NULL CHECK (answer BETWEEN 0 AND 5),
  explanation text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (answer < jsonb_array_length(options))
);
ALTER TABLE mcq_questions ADD FOREIGN KEY (current_revision) REFERENCES mcq_revisions(id);
CREATE INDEX mcq_questions_scope ON mcq_questions(cohort_id,course_id,status);
CREATE TABLE mcq_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES accounts(id),
  course_id uuid NOT NULL REFERENCES class_courses(id),
  source text NOT NULL,
  extracted_text text NOT NULL,
  drafts jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE mcq_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id text NOT NULL REFERENCES cohorts(id),
  course_id uuid NOT NULL REFERENCES class_courses(id),
  created_by uuid NOT NULL REFERENCES accounts(id),
  title text NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes BETWEEN 1 AND 180),
  attempts_allowed integer NOT NULL DEFAULT 1 CHECK (attempts_allowed BETWEEN 1 AND 5),
  pass_mark integer NOT NULL DEFAULT 50 CHECK (pass_mark BETWEEN 0 AND 100),
  grading text NOT NULL DEFAULT 'standard' CHECK (grading IN ('standard','negative')),
  opens_at timestamptz NOT NULL,
  closes_at timestamptz NOT NULL,
  state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft','published','closed')),
  results_released boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (closes_at > opens_at)
);
CREATE TABLE mcq_assessment_items (
  assessment_id uuid NOT NULL REFERENCES mcq_assessments(id),
  revision_id uuid NOT NULL REFERENCES mcq_revisions(id),
  position integer NOT NULL,
  PRIMARY KEY (assessment_id,revision_id),
  UNIQUE (assessment_id,position)
);
CREATE TABLE mcq_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES accounts(id),
  cohort_id text NOT NULL REFERENCES cohorts(id),
  assessment_id uuid REFERENCES mcq_assessments(id),
  attempt_number integer,
  mode text NOT NULL CHECK (mode IN ('practice','exam','live')),
  title text NOT NULL,
  grading text NOT NULL CHECK (grading IN ('standard','negative')),
  pass_mark integer NOT NULL DEFAULT 50,
  questions jsonb NOT NULL CHECK (jsonb_typeof(questions)='array' AND jsonb_array_length(questions) BETWEEN 1 AND 100),
  answers jsonb NOT NULL DEFAULT '{}',
  started_at timestamptz NOT NULL DEFAULT now(),
  deadline timestamptz,
  submitted_at timestamptz,
  score integer,
  UNIQUE (assessment_id,owner_id,attempt_number),
  CHECK ((assessment_id IS NULL) = (mode <> 'live'))
);
CREATE INDEX mcq_attempts_owner ON mcq_attempts(owner_id,started_at DESC);
CREATE TABLE mcq_bookmarks (
  owner_id uuid NOT NULL REFERENCES accounts(id),
  question_id uuid NOT NULL REFERENCES mcq_questions(id),
  PRIMARY KEY (owner_id,question_id)
);
ALTER TABLE mcq_questions ADD COLUMN import_id uuid REFERENCES mcq_imports(id);
ALTER TABLE mcq_questions ADD COLUMN import_position integer;
ALTER TABLE mcq_questions ADD UNIQUE(import_id,import_position);
CREATE TABLE mcq_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 actor_id uuid NOT NULL REFERENCES accounts(id),
 action text NOT NULL,
 target_id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
