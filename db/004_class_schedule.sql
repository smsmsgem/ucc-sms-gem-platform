CREATE TABLE class_schedule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id text REFERENCES cohorts(id),
  owner_id uuid NOT NULL REFERENCES accounts(id),
  kind text NOT NULL CHECK (kind IN ('announcement', 'lecture', 'tutorial', 'practical', 'assignment', 'exam', 'personal')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  details text NOT NULL DEFAULT '',
  event_date date,
  event_time time,
  repeat_until date,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((cohort_id IS NULL) = (kind = 'personal')),
  CHECK ((event_date IS NULL) = (kind = 'announcement')),
  CHECK (repeat_until IS NULL OR (kind IN ('lecture', 'tutorial', 'practical') AND repeat_until >= event_date))
);
CREATE INDEX class_schedule_cohort_date ON class_schedule (cohort_id, event_date) WHERE archived_at IS NULL;
CREATE INDEX class_schedule_owner_date ON class_schedule (owner_id, event_date) WHERE cohort_id IS NULL AND archived_at IS NULL;
