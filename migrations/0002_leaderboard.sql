-- Companion tables leave 0001's draft-only constraints and intake untouched.
CREATE TABLE leaderboard_models (
 slug TEXT PRIMARY KEY, name TEXT NOT NULL, org TEXT, family TEXT, released_on TEXT,
 license TEXT, params_total REAL, params_active REAL, quant_class TEXT, ctx_native INTEGER,
 modality TEXT, source_url TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE ingest_keys (
 key_hash TEXT PRIMARY KEY, label TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 last_used_at TEXT, revoked_at TEXT, can_verify INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE leaderboard_runs (
 id TEXT PRIMARY KEY, model_slug TEXT NOT NULL REFERENCES leaderboard_models(slug),
 engine TEXT NOT NULL, hardware TEXT NOT NULL, suite TEXT NOT NULL,
 config_json TEXT NOT NULL CHECK(json_valid(config_json)), recorded_at TEXT NOT NULL,
 verification TEXT NOT NULL CHECK(verification IN ('measured','verified','community','estimated')),
 submitted_by TEXT NOT NULL, evidence_url TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX leaderboard_runs_model ON leaderboard_runs(model_slug,recorded_at);
CREATE TABLE metrics (
 id INTEGER PRIMARY KEY, run_id TEXT NOT NULL REFERENCES leaderboard_runs(id), task TEXT NOT NULL,
 metric TEXT NOT NULL, score REAL NOT NULL, n INTEGER NOT NULL CHECK(n>0), stderr REAL,
 higher_is_better INTEGER NOT NULL DEFAULT 1 CHECK(higher_is_better IN (0,1)),
 extra_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(extra_json)), UNIQUE(run_id,task,metric)
);
CREATE TABLE ingest_limits (id TEXT PRIMARY KEY, key_hash TEXT NOT NULL REFERENCES ingest_keys(key_hash), at INTEGER NOT NULL);
CREATE INDEX ingest_limits_time ON ingest_limits(key_hash,at);
CREATE TRIGGER ingest_quota BEFORE INSERT ON ingest_limits
WHEN (SELECT COUNT(*) FROM ingest_limits WHERE key_hash=NEW.key_hash AND at>NEW.at-3600000)>=120
BEGIN SELECT RAISE(ABORT,'OWA_INGEST_RATE_LIMIT'); END;
-- Publication state is separate because posts.status is deliberately draft-only.
CREATE TABLE post_publications (
 post_id TEXT PRIMARY KEY REFERENCES posts(id), slug TEXT NOT NULL UNIQUE,
 title TEXT NOT NULL, tag TEXT NOT NULL CHECK(tag IN ('news','methodology','postmortem')),
 body TEXT NOT NULL, published_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
