/*
  scripts/main.js
  What this file is: the starting point of Cliff's app.
  What it does:
    1. Works out whether this is real use or a demo (demo=... in the address).
    2. Loads the data files and Cliff's saved taps (phone copy, then the
       responses database when he is signed in; see sync.js).
    3. Applies John's settings and Cliff's regulars (shared.js, regulars.js).
    4. Shows the right screen for the address (#home, #calendar ...) and
       redraws it whenever something changes.
    5. Keeps a copy of the app on the phone so it opens with no signal
       (sw.js; real use only).
  View-only mode (?peek=1, John's "See what Cliff sees" in the admin panel):
  loads Cliff's real taps from the database, in his look and text size,
  and saves nothing anywhere: not to the database, not to Cliff's shelf.
*/

import { setFixedNow } from "./clock.js";
import { DEFAULT_STATE, withDefaults } from "./state-defaults.js";
import { createStore } from "./store.js";
import { loadAppData } from "./data.js";
import { pullOnStart, schedulePush, retryWhenOnline, readOnlyState } from "./sync.js";
import { loadShared, applySharedToData, applySharedToState } from "./shared.js";
import { applyRegulars } from "./regulars.js";
import { installIcons } from "./components/icons.js";
import { closePopover } from "./components/place-card.js";
import * as home from "./screens/home.js";
import * as calendar from "./screens/calendar.js";
import * as thingsToDoNow from "./screens/things-to-do-now.js";
import * as ideas from "./screens/ideas.js";
import * as map from "./screens/map.js";
import * as activities from "./screens/activities.js";
import * as feedback from "./screens/feedback.js";
import * as stats from "./screens/stats.js";
import * as whatsNew from "./screens/whats-new.js";
import * as options from "./screens/options.js";

// ---------- Screens by address ----------
// Why "my-week" and "loose" still work: old bookmarks open the Calendar,
// which replaced both screens.
const SCREENS = {
  home,
  calendar,
  "my-week": calendar,
  loose: calendar,
  now: thingsToDoNow,
  ideas,
  map,
  activities,
  feedback,
  stats,
  "whats-new": whatsNew,
  options,
};

// ---------- Demo mode ----------
// Address options (demo only): demo=<scenario>, now=<date-time>,
// theme=light|dark|match, text=large|extra-large,
// trigger=check-in|whats-new|first-launch|remove-prompt
function readDemoOptions() {
  const params = new URLSearchParams(location.search);
  const scenario = params.get("demo");
  if (!scenario) return null;
  return {
    scenario,
    now: params.get("now"),
    theme: params.get("theme"),
    textSize: params.get("text"),
    trigger: params.get("trigger"),
  };
}

/**
 * Fill the demo shelf with a scenario's fake taps.
 * Why wipe first: every demo load starts from the same known story.
 * Cliff's real shelf ("cliff") is a different namespace and is never touched.
 */
function seedDemoState(store, scenario, demo) {
  store.clear();
  const state = { ...structuredClone(DEFAULT_STATE), ...structuredClone(scenario.state) };
  state.settings = {
    ...DEFAULT_STATE.settings,
    theme: demo.theme ?? "match",
    textSize: demo.textSize ?? "large",
  };
  if (demo.trigger === "first-launch") state.launchCount = 0;
  if (demo.trigger === "check-in" && !state.outings.some((outing) => !outing.checkedIn)) {
    state.outings.push({ activityId: "gym-eos-fitness", at: scenario.now, checkedIn: false });
  }
  store.set("state", state);
  return state;
}

/**
 * Demo only: make the first idea on the Ideas screen show the
 * "Stop showing this one?" prompt, as if Cliff had skipped it 3 times.
 */
function seedRemovePrompt(store, ctxLike) {
  const first = ideas.ideasInRotation(ctxLike)[0];
  if (!first) return;
  ctxLike.state.ideaCursor = 0;
  ctxLike.state.ideaSkips[first.id] = ideas.SKIP_LIMIT;
  store.set("state", ctxLike.state);
}

function showPeekBanner(found) {
  const banner = document.getElementById("demo-banner");
  banner.textContent = found
    ? "VIEW ONLY · Cliff's real data · nothing you tap is saved"
    : "VIEW ONLY · couldn't load Cliff's data (sign in as admin first)";
  banner.hidden = false;
}

function showDemoBanner(scenario) {
  const banner = document.getElementById("demo-banner");
  banner.textContent = `DEMO · ${scenario.label} · fake data`;
  banner.hidden = false;
}

// ---------- Start up ----------
async function start() {
  installIcons();
  const demo = readDemoOptions();
  // Why its own shelf: view-only mode must never touch Cliff's shelf ("cliff").
  const peek = !demo && new URLSearchParams(location.search).has("peek");
  const store = createStore(demo ? "demo" : peek ? "peek" : "cliff");
  const data = await loadAppData(demo?.scenario ?? null);

  if (demo && data.scenario) {
    setFixedNow(demo.now ?? data.scenario.now);
    const seeded = seedDemoState(store, data.scenario, demo);
    if (demo.trigger === "remove-prompt") seedRemovePrompt(store, { data, state: seeded });
    showDemoBanner(data.scenario);
  }

  // John's admin-panel settings (idea edits, notes, nudges ...)
  const shared = await loadShared(store, demo ? data.scenario : null);
  applySharedToData(data, shared);

  let state = withDefaults(store.get("state", {}));
  if (peek) {
    store.clear();
    const cliffs = await readOnlyState();
    state = withDefaults(cliffs ?? {});
    showPeekBanner(Boolean(cliffs));
  } else if (!demo) {
    state = withDefaults(await pullOnStart(state, store));
    retryWhenOnline(() => state, store);
  }
  state.launchCount += 1;

  // Check-in rules for this launch: never on first launch, and never when
  // John has switched on "suppress on next startup" (which then resets).
  const johnSkippedCheckIn = applySharedToState(state, shared);
  const checkInAllowed = state.launchCount > 1 && !state.suppressCheckInOnce && !johnSkippedCheckIn;
  state.suppressCheckInOnce = false;
  applyRegulars(data, state, shared);

  const root = document.getElementById("screen");
  // A copy of the state as of the last save, so the Undo button can put it back.
  let lastSaved = null;
  const ctx = {
    data,
    state,
    isDemo: Boolean(demo),
    checkInAllowed,
    forceCheckIn: demo?.trigger === "check-in",
    forceWhatsNew: demo?.trigger === "whats-new",
    saveState: () => {
      // View-only: changes stay on screen until the page is closed, nowhere else.
      if (peek) return;
      ctx.beforeLastSave = lastSaved;
      state.savedAt = new Date().toISOString();
      store.set("state", state);
      lastSaved = structuredClone(state);
      if (!demo) schedulePush(state, store);
    },
    // The state just before the latest save (for Undo), or null.
    beforeLastSave: null,
    /**
     * Put the state back to an earlier copy (the Undo button).
     * Why change it in place: every screen holds this same state object.
     */
    restoreState: (snapshot) => {
      if (!snapshot) return;
      closePopover(); // Why: an open card could be showing the undone change
      Object.keys(state).forEach((key) => delete state[key]);
      Object.assign(state, structuredClone(snapshot));
      applyRegulars(data, state, shared);
      ctx.saveState();
      const y = window.scrollY;
      renderCurrent(ctx, root);
      window.scrollTo(0, y);
    },
    applySettings: () => applySettings(state.settings),
    // After Cliff adds or drops a regular: move it between Ideas and Activities.
    refreshRegulars: () => applyRegulars(data, state, shared),
    rerender: () => renderCurrent(ctx, root),
  };

  ctx.saveState();
  ctx.applySettings();
  window.addEventListener("hashchange", () => {
    closePopover();
    // Why: a screen can reset itself when Cliff arrives (the Calendar always opens on Today)
    currentScreen()?.onEnter?.(ctx);
    renderCurrent(ctx, root);
    window.scrollTo(0, 0);
  });
  renderCurrent(ctx, root);
  if (!demo && !peek) keepOfflineCopy();
}

/**
 * Ask the phone to keep a copy of the app (sw.js) so it opens with no signal.
 * Why real use only: the demo should always show the newest files.
 */
function keepOfflineCopy() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("sw.js").catch((error) => {
    // Not fatal: the app works fine online without it.
    console.warn("Offline copy not set up", error);
  });
}

/** Look, theme and text size live on <html> so the styles can react. */
function applySettings(settings) {
  const html = document.documentElement;
  html.dataset.skin = settings.skin;
  if (settings.theme === "match") delete html.dataset.theme;
  else html.dataset.theme = settings.theme;
  html.dataset.textSize = settings.textSize;
}

function currentScreen() {
  const screenId = location.hash.replace("#", "") || "home";
  return SCREENS[screenId] ?? home;
}

function renderCurrent(ctx, root) {
  const screen = currentScreen();
  root.innerHTML = screen.render(ctx);
  screen.bind?.(ctx, root);
  // Why: move focus to the new screen so screen readers announce it.
  root.focus({ preventScroll: true });
}

start().catch((error) => {
  // Why a plain message: if data fails to load, Cliff should see something
  // calm and clear, not a blank screen.
  console.error(error);
  document.getElementById("screen").innerHTML = `
    <section class="card empty-note">
      <p><strong>Something went wrong loading the app.</strong></p>
      <p>Please close it and try again in a minute.</p>
    </section>`;
});
