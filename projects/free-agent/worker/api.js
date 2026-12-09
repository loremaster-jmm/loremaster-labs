/*
  projects/free-agent/worker/api.js
  What this file is: Free Agent's API, the part of the app that talks to
  the responses database.
  Addresses (all need a signed-in person, see worker/access.js):
    GET /api/free-agent/me      who you are: { role: "cliff" | "admin" }
    GET /api/free-agent/state   Cliff's latest saved taps
    PUT /api/free-agent/state   save Cliff's taps (body: { state })
    GET /api/free-agent/shared  John's settings that Cliff's app follows
    PUT /api/free-agent/shared  save John's settings (admin only, body: { shared })
    GET /api/free-agent/export  everything, as one download (admin only)
    GET  /api/free-agent/backups      list of backups (admin only)
    POST /api/free-agent/backups      back up now (admin only)
    GET  /api/free-agent/backups/<id> one backup, as a download (admin only)
    POST /api/free-agent/restore      put a backup back (admin only;
                                      body: { id } or { backup: {...} })
    POST /api/free-agent/reset        start over (admin only; body:
                                      { confirm: "RESET", taps, settings })
    GET  /api/free-agent/feedback-log      every feedback note the server has
                                           seen, with email status and summary
                                           (admin only)
    POST /api/free-agent/feedback-summary  make or remake one note's summary
                                           (admin only; body: { note })
  New feedback: when Cliff's save holds notes his last save didn't, John
  is emailed and long notes get a summary (see feedback-mail.js). This runs
  after the reply, so his phone never waits for it.
  Resets and restores: both make a backup first, then give Cliff's taps a
  new "generation" stamp. His phone sees the new stamp on its next launch
  and takes the database's copy instead of its own (see cliff-app sync.js);
  a phone still holding the old generation can't save over it (409).
  Who may do what:
    cliff  reads and saves his own taps
    admin  (John) reads and saves Cliff's taps, for the admin panel
    anyone else signed in gets 403; not signed in gets 401
  Settings (hosting dashboard, never in the repo, because they are emails):
    CLIFF_EMAILS, ADMIN_EMAILS   comma-separated lists
*/

import { checkSignIn, emailList } from "../../../worker/access.js";
import { jsonResponse } from "../../../worker/responses.js";
import { makeBackup, listBackups, readBackup } from "./backups.js";
import { handleNewFeedback, readFeedbackLog, summarizeOne } from "./feedback-mail.js";

// Why a cap: a phone's whole state is a few KB; anything huge is a mistake.
const MAX_STATE_BYTES = 256 * 1024;
const HISTORY_DAYS = 30;
// Everything is about Cliff's data, whoever is asking.
const PERSON = "cliff";

/** "cliff", "admin" or null for this email. */
function roleFor(email, env) {
  if (emailList(env.ADMIN_EMAILS).includes(email)) return "admin";
  if (emailList(env.CLIFF_EMAILS).includes(email)) return "cliff";
  return null;
}

async function readState(db) {
  const row = await db
    .prepare("SELECT state, updated_at, updated_by FROM app_state WHERE person = ?")
    .bind(PERSON)
    .first();
  if (!row) return { state: null, updatedAt: null };
  return { state: JSON.parse(row.state), updatedAt: row.updated_at, updatedBy: row.updated_by };
}

/** The request body's `field` as a plain object, or a ready error reply. */
async function readObject(request, field) {
  const text = await request.text();
  if (text.length > MAX_STATE_BYTES) return { error: jsonResponse({ error: "Too large" }, 413) };
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return { error: jsonResponse({ error: "Not JSON" }, 400) };
  }
  const value = body?.[field];
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { error: jsonResponse({ error: `Expected { ${field}: {...} }` }, 400) };
  }
  return { value };
}

async function saveState(env, ctx, request, role, origin) {
  const db = env.RESPONSES_DB;
  const { value: state, error } = await readObject(request, "state");
  if (error) return error;

  // A phone that missed a reset or restore must not save over it.
  const current = (await readState(db)).state;
  if (current?.generation && state.generation !== current.generation) {
    return jsonResponse({ error: "Out of date", generation: current.generation }, 409);
  }
  const saved = await writeState(db, state, role);
  // Why only Cliff's saves: John's panel or a restore may carry old notes back in.
  if (role === "cliff") {
    ctx.waitUntil(handleNewFeedback(env, current, state, origin).catch(console.error));
  }
  return jsonResponse(saved);
}

/** Save a state as the latest, plus a history row. */
async function writeState(db, state, role) {
  const now = new Date().toISOString();
  const cutoff = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const json = JSON.stringify(state);
  // Why a batch: all three steps happen together or not at all.
  await db.batch([
    db
      .prepare(
        `INSERT INTO app_state (person, state, updated_at, updated_by) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT (person) DO UPDATE SET state = ?2, updated_at = ?3, updated_by = ?4`,
      )
      .bind(PERSON, json, now, role),
    db
      .prepare(
        "INSERT INTO state_history (person, state, saved_at, saved_by) VALUES (?1, ?2, ?3, ?4)",
      )
      .bind(PERSON, json, now, role),
    db.prepare("DELETE FROM state_history WHERE person = ? AND saved_at < ?").bind(PERSON, cutoff),
  ]);
  return { updatedAt: now };
}

// ---------- John's shared settings ----------
const PROJECT = "free-agent";

async function readShared(db) {
  const row = await db
    .prepare("SELECT data, updated_at FROM shared_data WHERE project = ?")
    .bind(PROJECT)
    .first();
  return row ? { shared: JSON.parse(row.data), updatedAt: row.updated_at } : { shared: null };
}

async function saveShared(db, request) {
  const { value: shared, error } = await readObject(request, "shared");
  if (error) return error;
  return jsonResponse(await writeShared(db, shared));
}

async function writeShared(db, shared) {
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO shared_data (project, data, updated_at) VALUES (?1, ?2, ?3)
       ON CONFLICT (project) DO UPDATE SET data = ?2, updated_at = ?3`,
    )
    .bind(PROJECT, JSON.stringify(shared), now)
    .run();
  return { updatedAt: now };
}

// ---------- Reset and restore ----------

/**
 * Start over. Body: { confirm: "RESET", taps: true|false, settings: true|false }.
 * Why the typed word: the panel asks several times, and the server checks
 * again, so no stray click or script can wipe anything.
 */
async function resetData(env, request) {
  const body = await request.json().catch(() => null);
  if (body?.confirm !== "RESET") return jsonResponse({ error: 'Send confirm: "RESET"' }, 400);
  if (!body.taps && !body.settings) return jsonResponse({ error: "Nothing chosen" }, 400);
  const backup = await makeBackup(env, "before-reset");
  const generation = new Date().toISOString();
  if (body.taps) await writeState(env.RESPONSES_DB, { generation, savedAt: generation }, "admin");
  if (body.settings) await writeShared(env.RESPONSES_DB, {});
  return jsonResponse({ backup, generation });
}

/**
 * Put a backup back. Body: { id } for a saved backup, or { backup } for a
 * downloaded file (an export or a backup download).
 */
async function restoreData(env, request) {
  const body = await request.json().catch(() => null);
  let source = null;
  if (body?.id) source = await readBackup(env, Number(body.id));
  else if (body?.backup && typeof body.backup === "object") source = fromFile(body.backup);
  if (!source) return jsonResponse({ error: "Backup not found" }, 404);
  if (!source.state && !source.shared) return jsonResponse({ error: "Backup is empty" }, 400);

  const backup = await makeBackup(env, "before-restore");
  const generation = new Date().toISOString();
  if (source.state) {
    await writeState(
      env.RESPONSES_DB,
      { ...source.state, generation, savedAt: generation },
      "admin",
    );
  }
  if (source.shared) await writeShared(env.RESPONSES_DB, source.shared);
  return jsonResponse({
    backup,
    generation,
    restored: { taps: !!source.state, settings: !!source.shared },
  });
}

/** Accept either a backup download or an "everything" export file. */
function fromFile(file) {
  // Export files nest things: { current: { state }, shared: { shared } }
  const state = file.state ?? file.current?.state ?? null;
  const shared = file.shared?.shared !== undefined ? file.shared.shared : (file.shared ?? null);
  const isObject = (value) => value && typeof value === "object" && !Array.isArray(value);
  return { state: isObject(state) ? state : null, shared: isObject(shared) ? shared : null };
}

/** One file with everything: latest taps, 30 days of history, John's settings, feedback log. */
async function exportAll(db) {
  const { results } = await db
    .prepare(
      "SELECT state, saved_at, saved_by FROM state_history WHERE person = ? ORDER BY saved_at",
    )
    .bind(PERSON)
    .all();
  return jsonResponse({
    exportedAt: new Date().toISOString(),
    current: await readState(db),
    shared: await readShared(db),
    feedbackLog: await readFeedbackLog(db),
    history: results.map((row) => ({
      savedAt: row.saved_at,
      savedBy: row.saved_by,
      state: JSON.parse(row.state),
    })),
  });
}

export async function handleFreeAgentApi(request, env, url, ctx) {
  const { email, reason } = await checkSignIn(request, env);
  if (!email) return jsonResponse({ error: "Not signed in", reason }, 401);
  const role = roleFor(email, env);
  if (!role) return jsonResponse({ error: "Not on the list" }, 403);
  if (!env.RESPONSES_DB) return jsonResponse({ error: "No database connected" }, 503);

  const path = url.pathname.replace(/\/$/, "");
  const route = `${request.method} ${path}`;

  // Backups, reset and restore: admin only, and they need the backups database.
  const backupMatch = path.match(/^\/api\/free-agent\/backups\/(\d+)$/);
  const adminTools = [
    "GET /api/free-agent/backups",
    "POST /api/free-agent/backups",
    "POST /api/free-agent/reset",
    "POST /api/free-agent/restore",
  ];
  if (adminTools.includes(route) || (backupMatch && request.method === "GET")) {
    if (role !== "admin") return jsonResponse({ error: "Admin only" }, 403);
    if (!env.BACKUPS_DB) return jsonResponse({ error: "No backups database connected" }, 503);
    if (backupMatch) {
      const backup = await readBackup(env, Number(backupMatch[1]));
      return backup ? jsonResponse(backup) : jsonResponse({ error: "Not found" }, 404);
    }
    if (route === "GET /api/free-agent/backups") {
      return jsonResponse({ backups: await listBackups(env) });
    }
    if (route === "POST /api/free-agent/backups") {
      return jsonResponse({ backup: await makeBackup(env, "manual") });
    }
    if (route === "POST /api/free-agent/reset") return resetData(env, request);
    return restoreData(env, request);
  }

  switch (route) {
    case "GET /api/free-agent/me":
      return jsonResponse({ role });
    case "GET /api/free-agent/state":
      return jsonResponse(await readState(env.RESPONSES_DB));
    case "PUT /api/free-agent/state":
      return saveState(env, ctx, request, role, url.origin);
    case "GET /api/free-agent/shared":
      return jsonResponse(await readShared(env.RESPONSES_DB));
    case "PUT /api/free-agent/shared":
      if (role !== "admin") return jsonResponse({ error: "Admin only" }, 403);
      return saveShared(env.RESPONSES_DB, request);
    case "GET /api/free-agent/export":
      if (role !== "admin") return jsonResponse({ error: "Admin only" }, 403);
      return exportAll(env.RESPONSES_DB);
    case "GET /api/free-agent/feedback-log":
      if (role !== "admin") return jsonResponse({ error: "Admin only" }, 403);
      return jsonResponse({ notes: await readFeedbackLog(env.RESPONSES_DB) });
    case "POST /api/free-agent/feedback-summary": {
      if (role !== "admin") return jsonResponse({ error: "Admin only" }, 403);
      const body = await request.json().catch(() => null);
      const result = await summarizeOne(env, body?.note);
      return jsonResponse(result, result.summary ? 200 : 400);
    }
    default:
      return jsonResponse({ error: "Not found" }, 404);
  }
}
