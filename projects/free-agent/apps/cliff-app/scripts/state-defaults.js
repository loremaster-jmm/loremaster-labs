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
  savedIdeas: [],
  ideaSkips: {},
  retiredIdeas: [],
  // Feedback screen: notes for John, word for word
  feedback: [],
  // Ideas Cliff made his regulars: [{ id, since }] (see regulars.js)
  regulars: [],
  // Monthly "pick one" answers: [{ month: "2026-11", activityId | null, at }]
  monthlyPicks: [],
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
    theme: "match",
    textSize: "large",
    mapApp: "google",
    distanceMiles: 25,
    sounds: true,
  },
};

/** Saved taps filled out with defaults for anything added since they were saved. */
export function withDefaults(saved) {
  // Why structuredClone: a fresh copy of the defaults, so pushing to a list
  // never changes DEFAULT_STATE itself.
  const fresh = structuredClone(DEFAULT_STATE);
  return { ...fresh, ...saved, settings: { ...fresh.settings, ...saved.settings } };
}
