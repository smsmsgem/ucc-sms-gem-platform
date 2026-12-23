CREATE TABLE class_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id text NOT NULL REFERENCES cohorts(id),
  module text NOT NULL CHECK (char_length(module) BETWEEN 1 AND 120),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cohort_id,module,name)
);
CREATE TABLE course_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES class_courses(id),
  author_id uuid NOT NULL REFERENCES accounts(id),
  personal boolean NOT NULL,
  kind text NOT NULL CHECK (kind IN ('note','objective','guide','reading','question','diagram')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  details text NOT NULL DEFAULT '',
  external_url text NOT NULL DEFAULT '',
  folder text NOT NULL DEFAULT '',
  progress integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX course_materials_course_active ON course_materials(course_id,personal,author_id) WHERE archived_at IS NULL;
CREATE TABLE course_files (
  material_id uuid PRIMARY KEY REFERENCES course_materials(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  mime text NOT NULL CHECK (mime IN ('application/pdf','image/png','image/jpeg')),
  bytes bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 3000000)
);
