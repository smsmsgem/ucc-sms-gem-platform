-- Additive: keep existing bank and immutable assessment revisions intact.
ALTER TABLE mcq_imports ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE mcq_revisions ADD COLUMN IF NOT EXISTS images jsonb NOT NULL DEFAULT '[]'::jsonb;
