CREATE TABLE assignment_status (
  item_id uuid NOT NULL REFERENCES class_schedule(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (item_id,account_id)
);
CREATE TABLE academic_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  title text NOT NULL,
  score numeric(8,2) NOT NULL,
  maximum numeric(8,2) NOT NULL CHECK (maximum > 0),
  result_date date NOT NULL,
  resit_date date,
  resit_score numeric(8,2),
  CHECK (score BETWEEN 0 AND maximum),
  CHECK (resit_score IS NULL OR (resit_date IS NOT NULL AND resit_score BETWEEN 0 AND maximum)),
  CHECK (resit_date IS NULL OR resit_date >= result_date)
);
CREATE INDEX academic_results_account_date ON academic_results(account_id,result_date);
CREATE TABLE attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  title text NOT NULL,
  session_date date NOT NULL,
  status text NOT NULL CHECK (status IN ('present','late','absent','excused')),
  UNIQUE (account_id,title,session_date)
);
CREATE TABLE academic_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  title text NOT NULL,
  amount numeric(10,2) NOT NULL CHECK (amount > 0),
  due_date date NOT NULL,
  monthly boolean NOT NULL DEFAULT false,
  paid boolean NOT NULL DEFAULT false,
  previous_paid_on date
);
CREATE INDEX academic_expenses_account_date ON academic_expenses(account_id,due_date);
