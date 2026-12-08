/*
  projects/free-agent/worker/backups.js
  What this file is: Free Agent's backups, kept in their own database.
  What it does:
    - makeBackup: copies Cliff's latest taps and John's settings into the
      backups database, with a reason (weekly, manual, before-reset ...).
    - Keeps the newest 12 weekly copies and the newest 12 of every other
      kind; older ones are deleted when a new one is made.
    - listBackups / readBackup: for the admin panel's Tools section.
    - weeklyBackup: run by the hosting schedule (see wrangler.jsonc).
  Why a separate database: a reset, or a mistake in the responses database,
  can never touch the backups.
*/

const PROJECT = "free-agent";
const PERSON = "cliff";
// Why 12: about three months of weekly copies, which is plenty for one person.
const KEEP_PER_REASON = 12;
export const BACKUP_REASONS = ["weekly", "manual", "before-reset", "before-restore"];

/** Cliff's latest taps and John's settings, as one object. */
export async function snapshot(responsesDb) {
  const [stateRow, sharedRow] = await Promise.all([
    responsesDb
      .prepare("SELECT state, updated_at FROM app_state WHERE person = ?")
      .bind(PERSON)
      .first(),
    responsesDb.prepare("SELECT data FROM shared_data WHERE project = ?").bind(PROJECT).first(),
  ]);
  return {
    state: stateRow ? JSON.parse(stateRow.state) : null,
    stateUpdatedAt: stateRow?.updated_at ?? null,
    shared: sharedRow ? JSON.parse(sharedRow.data) : null,
  };
}

/** Save a backup now. Returns { id, createdAt, reason, bytes }. */
export async function makeBackup(env, reason) {
  if (!BACKUP_REASONS.includes(reason)) throw new Error(`Unknown backup reason: ${reason}`);
  const payload = JSON.stringify(await snapshot(env.RESPONSES_DB));
  const createdAt = new Date().toISOString();
  const db = env.BACKUPS_DB;
  const result = await db
    .prepare(
      "INSERT INTO backups (project, created_at, reason, bytes, payload) VALUES (?1, ?2, ?3, ?4, ?5)",
    )
    .bind(PROJECT, createdAt, reason, payload.length, payload)
    .run();
  // Trim: keep only the newest copies of this kind.
  await db
    .prepare(
      `DELETE FROM backups WHERE project = ?1 AND reason = ?2 AND id NOT IN (
         SELECT id FROM backups WHERE project = ?1 AND reason = ?2
         ORDER BY created_at DESC LIMIT ?3)`,
    )
    .bind(PROJECT, reason, KEEP_PER_REASON)
    .run();
  return { id: result.meta.last_row_id, createdAt, reason, bytes: payload.length };
}

/** Every backup, newest first, without the contents. */
export async function listBackups(env) {
  const { results } = await env.BACKUPS_DB.prepare(
    "SELECT id, created_at, reason, bytes FROM backups WHERE project = ? ORDER BY created_at DESC",
  )
    .bind(PROJECT)
    .all();
  return results.map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    reason: row.reason,
    bytes: row.bytes,
  }));
}

/** One backup with its contents, or null. */
export async function readBackup(env, id) {
  const row = await env.BACKUPS_DB.prepare(
    "SELECT id, created_at, reason, payload FROM backups WHERE project = ? AND id = ?",
  )
    .bind(PROJECT, id)
    .first();
  if (!row) return null;
  return {
    id: row.id,
    createdAt: row.created_at,
    reason: row.reason,
    ...JSON.parse(row.payload),
  };
}

/** Run by the weekly schedule. Skips quietly if a database is missing. */
export async function weeklyBackup(env) {
  if (!env.RESPONSES_DB || !env.BACKUPS_DB) return;
  const made = await makeBackup(env, "weekly");
  console.log(`Weekly backup ${made.id} saved (${made.bytes} bytes)`);
}
