/*
  scripts/state-defaults.js
  What this file is: the shape of Cliff's saved taps, with starting values.
  What it does: lists every saved field and fills in any that an older save
  (or a demo story, or the admin panel's copy) is missing.
  Why its own file: the app and John's admin panel both need it.
*/

// Everything Cliff's taps change. Defaults are used the very first time.
export const DEFAULT_STATE = {
  launchCount: 0,
  ratings: [],
  outings: [],
  favorites: [],
  seenWhatsNew: [],
  // Ideas screen: where the rotation is, saved ideas, skip counts, and
  // ideas Cliff asked to remove (kept so John can restore them)
  ideaCursor: 0,
  // Old "Saved for later" list; now merged into favorites (see withDefaults)
  savedIdeas: [],
  ideaSkips: {},
  retiredIdeas: [],
  // Feedback screen: notes for John, word for word
  feedback: [],
  // Ideas Cliff made his regulars: [{ id, since }] (see regulars.js)
  regulars: [],
  // Monthly "pick one" answers: [{ month: "2026-11", activityId | null, at }]
  monthlyPicks: [],
  // Plans Cliff added with "Add to Calendar":
  // [{ id, activityId, date: "2026-12-10", block, addedAt, repeat?: "weekly",
  //    skipDates?: [...] }]  (older plans may also carry logged: true)
  planned: [],
  // Calendar notes, day or plan: [{ id, date, entryKey | null, text, at }]
  calendarNotes: [],
  // John's plans Cliff has opened at least once (their gold glow stops): { key: true }
  seenJohnPlans: {},
  // Days whose "How did today go?" card he closed with Done: { "2026-12-10": true }
  recapDone: {},
  // Road trip packing ticks: { "2027-03-14:trip-sedona-flagstaff": [0, 2] }
  tripPacking: {},
  // Info tips he closed: { calendar: true, ... }. John can reopen them all
  // from the admin panel (resetTipsAt in shared.js).
  tipsClosed: {},
  seenTipsReset: null,
  suppressCheckInOnce: false,
  // John's admin actions already applied on this phone (see shared.js)
  appliedRestores: [],
  seenSuppressAt: null,
  dismissedNudges: [],
  // When this copy was last saved (real time, ISO). Decides which copy wins
  // when the phone and the database differ.
  savedAt: null,
  // Set by the server when John resets or restores. A different stamp on
  // the server means "throw away the phone copy and use mine" (sync.js).
  generation: null,
  settings: {
    // The look: "game-day" (default) or "classic". Same screens, different colors and type.
    skin: "game-day",
    theme: "match",
    textSize: "large",
    mapApp: "google",
    distanceMiles: 25,
    sounds: true,
    // This Month's style: "grid" (big day blocks, default) or "calendar" (weeks in rows)
    monthStyle: "grid",
  },
};

/** Saved taps filled out with defaults for anything added since they were saved. */
export function withDefaults(saved) {
  // Why structuredClone: a fresh copy of the defaults, so pushing to a list
  // never changes DEFAULT_STATE itself.
  const fresh = structuredClone(DEFAULT_STATE);
  const state = { ...fresh, ...saved, settings: { ...fresh.settings, ...saved.settings } };
  // "Saved for later" on Ideas and "Favorites" on the Map became one list
  // ("Save" on every place card). Move any old saved ideas across once.
  if (state.savedIdeas?.length) {
    state.favorites = [...new Set([...state.favorites, ...state.savedIdeas])];
    state.savedIdeas = [];
  }
  return state;
}
