ALTER TABLE mcq_attempts DROP CONSTRAINT IF EXISTS mcq_attempts_mode_check;
ALTER TABLE mcq_attempts
  ADD CONSTRAINT mcq_attempts_mode_check
  CHECK (mode IN ('practice', 'exam', 'live', 'review'));
