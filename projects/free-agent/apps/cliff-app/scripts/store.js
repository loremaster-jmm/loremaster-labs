/*
  scripts/store.js
  What this file is: a tiny wrapper around the phone's local storage.
  What it does: saves and loads Cliff's taps (ratings, outings, favorites,
  settings) on his phone, under a named "shelf" (namespace).
  Why namespaces: Cliff's real data lives under "cliff" and demo data under
  "demo". The demo can wipe its own shelf freely and never touch Cliff's.
  The phone copy is always written first, so the app works with no signal;
  sync.js then copies Cliff's real taps to the responses database. The demo
  shelf stays on the phone only.
*/

const PREFIX = "free-agent";

/** Create a store for one namespace, for example createStore("cliff"). */
export function createStore(namespace) {
  const fullKey = (key) => `${PREFIX}:${namespace}:${key}`;

  return {
    namespace,

    /** Read a saved value, or return the fallback if nothing is saved yet. */
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(fullKey(key));
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        // Why: a corrupted entry should never stop the app from opening.
        return fallback;
      }
    },

    set(key, value) {
      localStorage.setItem(fullKey(key), JSON.stringify(value));
    },

    /** Remove everything on this shelf only. Other namespaces are untouched. */
    clear() {
      const mine = `${PREFIX}:${namespace}:`;
      Object.keys(localStorage)
        .filter((key) => key.startsWith(mine))
        .forEach((key) => localStorage.removeItem(key));
    },
  };
}
