/*
  scripts/sync.js
  What this file is: keeps Cliff's taps in the responses database.
  What it does:
    - On start: fetches his saved taps. Whichever copy was saved last (the
      phone's or the database's) wins, and the other side is brought up to date.
    - On every save: the phone copy is written at once, then sent to the
      database a moment later (several quick taps become one send).
    - No signal or not signed in: the phone copy keeps working, and anything
      unsent goes up on the next save, when signal returns, or next launch.
    - After John resets or restores (a new "generation" on the server), the
      database copy always wins, and the phone's old copy is set aside. If
      the app was open during the reset, the server refuses the phone's
      next save (409) and the app reloads to pick up the new copy.
  Never used in demo mode: demo taps stay on the demo shelf only.
*/

const STATE_URL = "/api/free-agent/state";
// Why short: the app must open quickly even with weak signal.
const START_TIMEOUT_MS = 4000;
// Why a pause: tapping through Ideas fast shouldn't send a save per tap.
const SEND_DELAY_MS = 1500;

/**
 * Status shown on the Options screen:
 *   "synced"     saved to his account
 *   "pending"    saved on the phone, waiting to send
 *   "phone-only" not signed in (or no database), saved on this phone only
 */
let status = "phone-only";
let sendTimer = null;

export function syncStatus() {
  return status;
}

async function request(method, body, timeoutMs) {
  const controller = new AbortController();
  const timer = timeoutMs ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(STATE_URL, {
      method,
      credentials: "same-origin",
      headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/** Newer of two saved states, by their savedAt stamp (missing counts as oldest). */
function newer(a, b) {
  return (a?.savedAt ?? "") >= (b?.savedAt ?? "") ? a : b;
}

/**
 * Called once at start. Returns the state the app should use: the phone's
 * copy, or the database's copy when that one is newer.
 * @param {object} localState  what the phone has (already filled with defaults)
 * @param {object} store       the phone storage shelf, for the "unsent" flag
 */
export async function pullOnStart(localState, store) {
  try {
    const response = await request("GET", null, START_TIMEOUT_MS);
    if (!response.ok) {
      status = "phone-only";
      return localState;
    }
    const { state: serverState } = await response.json();
    // A reset or restore since this phone last synced: the server's copy wins.
    const replaced = serverState?.generation && serverState.generation !== localState.generation;
    if (replaced) store.set("before-reset", localState);
    const winner = replaced
      ? serverState
      : serverState
        ? newer(localState, serverState)
        : localState;
    if (winner === localState) {
      // The phone is ahead (or the database is empty): send the phone copy up.
      await pushNow(localState, store);
    } else {
      store.set("unsent", false);
      status = "synced";
    }
    return winner;
  } catch {
    // No signal or timed out: carry on with the phone copy.
    status = store.get("unsent", false) ? "pending" : "phone-only";
    return localState;
  }
}

/**
 * John's "See what Cliff sees": read Cliff's saved taps and nothing else.
 * Why separate from pullOnStart: that one can send the phone's copy up;
 * this one never writes anything, anywhere.
 * @returns {Promise<object|null>} Cliff's state, or null if it can't be read
 */
export async function readOnlyState() {
  try {
    const response = await request("GET", null, START_TIMEOUT_MS);
    if (!response.ok) return null;
    return (await response.json()).state ?? null;
  } catch {
    return null;
  }
}

async function pushNow(state, store) {
  try {
    const response = await request("PUT", { state });
    if (response.ok) {
      store.set("unsent", false);
      status = "synced";
      return;
    }
    if (response.status === 409) {
      // John reset or restored while the app was open: start fresh from the
      // server's copy. Why reload: every screen then sees the new taps.
      store.set("unsent", false);
      store.set("before-reset", state);
      store.set("state", { generation: "pending-reload" });
      location.reload();
      return;
    }
    status = response.status === 401 || response.status === 403 ? "phone-only" : "pending";
  } catch {
    status = "pending";
  }
  store.set("unsent", status === "pending");
}

/** Called after every phone save: send to the database shortly. */
export function schedulePush(state, store) {
  if (status === "phone-only") return;
  status = "pending";
  store.set("unsent", true);
  clearTimeout(sendTimer);
  sendTimer = setTimeout(() => pushNow(state, store), SEND_DELAY_MS);
}

/** When signal comes back, send anything waiting. */
export function retryWhenOnline(getState, store) {
  window.addEventListener("online", () => {
    if (status === "pending") pushNow(getState(), store);
  });
}
