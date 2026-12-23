CREATE TABLE workspace_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  tool text NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  details text NOT NULL DEFAULT '',
  event_date date,
  entry_value text NOT NULL DEFAULT '',
  url text NOT NULL DEFAULT '',
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX workspace_entries_owner_tool_idx ON workspace_entries (owner_id, tool, event_date, created_at DESC);
