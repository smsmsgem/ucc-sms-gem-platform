UPDATE accounts SET index_number = replace(upper(index_number), '/', '');

ALTER TABLE accounts
  ADD COLUMN phone_number text,
  ADD COLUMN approval_status text NOT NULL DEFAULT 'approved'
    CHECK (approval_status IN ('approved', 'pending')),
  ADD CONSTRAINT accounts_index_canonical
    CHECK (index_number ~ '^[A-Z0-9-]{4,24}$');

INSERT INTO cohorts (id, name) VALUES
  ('level-100', 'Level 100'), ('level-200', 'Level 200'),
  ('level-300', 'Level 300'), ('level-400', 'Level 400'),
  ('level-500', 'Level 500'), ('level-600', 'Level 600'),
  ('gem-250', 'GEM 250'), ('gem-300', 'GEM 300'),
  ('system', 'Platform administration')
ON CONFLICT (id) DO NOTHING;
