-- database/migrations/0003_create_feedback_log.sql
-- What this file is: adds the feedback log.
-- What it does: one row per note Cliff sends from his Feedback screen,
-- written by the server (worker/feedback-mail.js) the first time it sees it.
-- It records whether John was emailed and, for notes over 1,000 characters,
-- an AI summary kept beside his exact words.
-- Why a table apart from app_state: Cliff's phone saves app_state whole, so
-- anything the server adds there would be overwritten by his next save.

CREATE TABLE IF NOT EXISTS feedback_log (
  note_key      TEXT PRIMARY KEY,  -- note time stamp + fingerprint of its words
  note_at       TEXT NOT NULL,     -- when he sent it (his phone's local time)
  chip          TEXT,              -- quick pick id, e.g. "idea" (or null)
  text          TEXT NOT NULL,     -- his exact words ("" if none)
  logged_at     TEXT NOT NULL,     -- server time the note was first seen (UTC)
  summary       TEXT,              -- AI summary, Markdown (only long notes)
  summary_model TEXT,              -- which AI model wrote it
  summary_error TEXT,              -- why there's no summary, if it failed
  summarized_at TEXT,              -- server time of the summary (UTC)
  emailed_at    TEXT,              -- server time John was emailed (UTC)
  email_error   TEXT               -- why no email went out, if it didn't
);
