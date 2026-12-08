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
  Who may do what:
    cliff  reads and saves his own taps
    admin  (John) reads and saves Cliff's taps, for the admin panel
    anyone else signed in gets 403; not signed in gets 401
  Settings (hosting dashboard, never in the repo, because they are emails):
    CLIFF_EMAILS, ADMIN_EMAILS   comma-separated lists
*/

import { checkSignIn, emailList } from "../../../worker/access.js";
import { jsonResponse } from "../../../worker/responses.js";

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

async function saveState(db, request, role) {
  const { value: state, error } = await readObject(request, "state");
  if (error) return error;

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
  return jsonResponse({ updatedAt: now });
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
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO shared_data (project, data, updated_at) VALUES (?1, ?2, ?3)
       ON CONFLICT (project) DO UPDATE SET data = ?2, updated_at = ?3`,
    )
    .bind(PROJECT, JSON.stringify(shared), now)
    .run();
  return jsonResponse({ updatedAt: now });
}

/** One file with everything: latest taps, 30 days of history, John's settings. */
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
    history: results.map((row) => ({
      savedAt: row.saved_at,
      savedBy: row.saved_by,
      state: JSON.parse(row.state),
    })),
  });
}

export async function handleFreeAgentApi(request, env, url) {
  const { email, reason } = await checkSignIn(request, env);
  if (!email) return jsonResponse({ error: "Not signed in", reason }, 401);
  const role = roleFor(email, env);
  if (!role) return jsonResponse({ error: "Not on the list" }, 403);
  if (!env.RESPONSES_DB) return jsonResponse({ error: "No database connected" }, 503);

  const route = `${request.method} ${url.pathname.replace(/\/$/, "")}`;
  switch (route) {
    case "GET /api/free-agent/me":
      return jsonResponse({ role });
    case "GET /api/free-agent/state":
      return jsonResponse(await readState(env.RESPONSES_DB));
    case "PUT /api/free-agent/state":
      return saveState(env.RESPONSES_DB, request, role);
    case "GET /api/free-agent/shared":
      return jsonResponse(await readShared(env.RESPONSES_DB));
    case "PUT /api/free-agent/shared":
      if (role !== "admin") return jsonResponse({ error: "Admin only" }, 403);
      return saveShared(env.RESPONSES_DB, request);
    case "GET /api/free-agent/export":
      if (role !== "admin") return jsonResponse({ error: "Admin only" }, 403);
      return exportAll(env.RESPONSES_DB);
    default:
      return jsonResponse({ error: "Not found" }, 404);
  }
}
