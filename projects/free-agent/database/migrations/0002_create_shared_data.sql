-- database/migrations/0002_create_shared_data.sql
-- What this file is: adds the table for things John sets from the admin panel.
-- What it does: one row per project holding John's changes as JSON: idea
-- edits and additions, restored ideas, nudges, What's new notes and the
-- "skip the check-in next time" switch. Cliff's app reads it on launch.
-- Why separate from app_state: Cliff's phone and John's panel never
-- overwrite each other's saves.

CREATE TABLE IF NOT EXISTS shared_data (
  project    TEXT PRIMARY KEY,  -- "free-agent"
  data       TEXT NOT NULL,     -- John's settings, JSON
  updated_at TEXT NOT NULL      -- server time of the last save (ISO 8601, UTC)
);
