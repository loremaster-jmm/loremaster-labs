-- database/backups-migrations/0001_create_backups.sql
-- What this file is: the one table in the backups database.
-- What it does: one row per backup copy of Free Agent: Cliff's latest taps
-- plus John's settings, as JSON. Made every week automatically, and before
-- any reset or restore, or when John presses "Back up now".
-- Why a separate database: a reset or a mistake in the responses database
-- can never touch the backups.

CREATE TABLE IF NOT EXISTS backups (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  project    TEXT NOT NULL,     -- "free-agent"
  created_at TEXT NOT NULL,     -- server time (ISO 8601, UTC)
  reason     TEXT NOT NULL,     -- weekly | manual | before-reset | before-restore
  bytes      INTEGER NOT NULL,  -- size of payload, shown in the admin panel
  payload    TEXT NOT NULL      -- { state, stateUpdatedAt, shared } as JSON
);

CREATE INDEX IF NOT EXISTS backups_by_project_time ON backups (project, created_at);
