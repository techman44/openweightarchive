-- This intake is independent of model submissions and the editorial queue.
CREATE TABLE benchlab_records (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(id) = 64 AND id NOT GLOB '*[^0-9a-f]*'),
  status TEXT NOT NULL CHECK (status IN ('draft','published','withdrawn')),
  record_json TEXT,
  created_at TEXT NOT NULL,
  published_at TEXT,
  withdrawn_at TEXT,
  CHECK (
    (status = 'draft' AND record_json IS NOT NULL AND published_at IS NULL AND withdrawn_at IS NULL)
    OR (status = 'published' AND record_json IS NOT NULL AND published_at IS NOT NULL AND withdrawn_at IS NULL)
    OR (status = 'withdrawn' AND record_json IS NULL AND withdrawn_at IS NOT NULL)
  ),
  CHECK (record_json IS NULL OR (
    json_valid(record_json) = 1 AND json_extract(record_json, '$.record_sha256') IS id
  ))
);
CREATE INDEX benchlab_public_order ON benchlab_records(published_at DESC, id) WHERE status = 'published';

-- Withdrawals retain the stable identifier only as a tombstone. Old commands
-- cannot restore the payload, replace a reviewed record or demote a publication.
CREATE TRIGGER benchlab_transition
BEFORE UPDATE ON benchlab_records
WHEN OLD.status = 'withdrawn'
  OR OLD.id IS NOT NEW.id OR OLD.created_at IS NOT NEW.created_at
  OR NOT (
    (OLD.status = 'draft' AND NEW.status = 'published' AND OLD.record_json IS NEW.record_json)
    OR (NEW.status = 'withdrawn' AND OLD.published_at IS NEW.published_at)
  )
BEGIN
  SELECT RAISE(ABORT, 'BENCHLAB_INVALID_TRANSITION');
END;

CREATE TABLE benchlab_nonces (
  nonce TEXT PRIMARY KEY NOT NULL CHECK (length(nonce) = 32 AND nonce NOT GLOB '*[^0-9a-f]*'),
  issued_at INTEGER NOT NULL
);
CREATE INDEX benchlab_nonce_expiry ON benchlab_nonces(issued_at);
