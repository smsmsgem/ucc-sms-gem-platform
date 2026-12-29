-- Private versioned notebook snapshots; existing application tables are unchanged.
CREATE TABLE notebook_sync_documents (
  owner_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  document_key text NOT NULL CHECK (char_length(document_key) BETWEEN 1 AND 500),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 240),
  kind text NOT NULL CHECK (kind IN ('lecture','minutes','case')),
  revision integer NOT NULL CHECK (revision >= 1),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 41943040),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, document_key)
);
CREATE TABLE notebook_sync_chunks (
  owner_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  upload_id uuid NOT NULL,
  document_key text NOT NULL CHECK (char_length(document_key) BETWEEN 1 AND 500),
  part integer NOT NULL CHECK (part BETWEEN 0 AND 79),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 524288),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '1 day',
  PRIMARY KEY (owner_id, upload_id, part)
);
CREATE INDEX notebook_sync_chunk_expiry ON notebook_sync_chunks(owner_id, expires_at);
