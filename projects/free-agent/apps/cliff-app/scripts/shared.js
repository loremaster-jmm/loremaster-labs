/*
  scripts/shared.js
  What this file is: applies the settings John makes in his admin panel.
  What it does, once at start:
    - Ideas: John's edits (title, blurb, cost note), hidden ideas, and
      brand-new ideas he added.
    - What's new: notes John wrote, shown before the built-in ones.
    - Restored ideas: an idea Cliff removed comes back into rotation.
    - "Skip the check-in next time": the next launch doesn't ask.
    - Nudges: ideas John picked for Cliff, shown on Home as "Picked for you".
    - "Reset info tips": every "i" tip shows open again, once.
    - Plans: My Week and Loose plans John set (applied in regulars.js).
  Where the settings come from: the responses database (kept on the phone
  too, so they still apply with no signal). In demo mode: the scenario's
  fake settings, if any.
*/

const SHARED_URL = "/api/free-agent/shared";
const TIMEOUT_MS = 4000;

/** An empty set of settings: nothing changed by John. */
export function emptyShared() {
  return {
    ideaEdits: {},
    addedIdeas: [],
    restoredIdeas: [],
    nudges: [],
    whatsNew: [],
    suppressCheckInAt: null,
    resetTipsAt: null,
    // null until John saves plans; then { myWeek: [...], loose: [...] }
    plan: null,
  };
}

/** John's settings: from the database, or the last copy saved on the phone. */
export async function loadShared(store, demoScenario) {
  if (demoScenario) return { ...emptyShared(), ...(demoScenario.shared ?? {}) };
  const cached = store.get("shared", null);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(SHARED_URL, {
      credentials: "same-origin",
      signal: controller.signal,
    });
    if (response.ok) {
      const { shared } = await response.json();
      const fresh = { ...emptyShared(), ...(shared ?? {}) };
      store.set("shared", fresh);
      return fresh;
    }
  } catch {
    // No signal: fall back to the copy on the phone
  } finally {
    clearTimeout(timer);
  }
  return { ...emptyShared(), ...(cached ?? {}) };
}

/** Change the loaded data files to match John's edits. */
export function applySharedToData(data, shared) {
  const edited = data.ideas
    .map((idea) => ({ ...idea, ...(shared.ideaEdits[idea.id] ?? {}) }))
    .filter((idea) => !idea.hidden);
  const knownIds = new Set(edited.map((idea) => idea.id));
  const added = shared.addedIdeas.filter((idea) => !idea.hidden && !knownIds.has(idea.id));
  data.ideas = [...edited, ...added];

  // John's notes first (newest first); a note of his that rewords a
  // built-in one ("replaces") takes that note's place.
  const replaced = new Set(shared.whatsNew.map((note) => note.replaces ?? note.id));
  data.whatsNew = [...shared.whatsNew, ...data.whatsNew.filter((note) => !replaced.has(note.id))];
  data.nudges = shared.nudges;
}

/**
 * Apply John's one-time actions to Cliff's saved taps.
 * @returns {boolean} true when this launch should skip the check-in
 */
export function applySharedToState(state, shared) {
  // Restored ideas: each restore is applied once (remembered by id + time).
  for (const restore of shared.restoredIdeas) {
    const key = `${restore.id}@${restore.at}`;
    if (state.appliedRestores.includes(key)) continue;
    state.retiredIdeas = state.retiredIdeas.filter((entry) => entry.id !== restore.id);
    state.ideaSkips[restore.id] = 0;
    state.appliedRestores.push(key);
  }

  // Reopen every info tip, once for each time John presses "Reset info tips".
  if (shared.resetTipsAt && shared.resetTipsAt !== state.seenTipsReset) {
    state.seenTipsReset = shared.resetTipsAt;
    state.tipsClosed = {};
  }

  // Skip the check-in once for each time John flips the switch.
  if (shared.suppressCheckInAt && shared.suppressCheckInAt !== state.seenSuppressAt) {
    state.seenSuppressAt = shared.suppressCheckInAt;
    return true;
  }
  return false;
}
