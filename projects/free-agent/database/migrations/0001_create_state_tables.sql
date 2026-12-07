-- database/migrations/0001_create_state_tables.sql
-- What this file is: the first layout of the responses database.
-- What it does: makes two tables.
--   app_state      one row per person: their latest saved taps, as JSON
--   state_history  a copy of every save from the last 30 days, so any
--                  moment can be restored and John's admin panel can look back
-- Why JSON in one column: the app already keeps its taps as one object;
-- storing it whole means new features need no database change.

CREATE TABLE IF NOT EXISTS app_state (
  person     TEXT PRIMARY KEY,  -- "cliff"
  state      TEXT NOT NULL,     -- the app's saved taps, JSON
  updated_at TEXT NOT NULL,     -- server time of the last save (ISO 8601, UTC)
  updated_by TEXT NOT NULL      -- role that saved it: "cliff" or "admin"
);

CREATE TABLE IF NOT EXISTS state_history (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  person   TEXT NOT NULL,
  state    TEXT NOT NULL,
  saved_at TEXT NOT NULL,
  saved_by TEXT NOT NULL
);

-- Why: history is always read newest first for one person
CREATE INDEX IF NOT EXISTS state_history_by_person ON state_history (person, saved_at);
