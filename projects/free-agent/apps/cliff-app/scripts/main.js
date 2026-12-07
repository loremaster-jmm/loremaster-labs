/*
  scripts/main.js
  What this file is: the starting point of Cliff's app.
  What it does:
    1. Works out whether this is real use or a demo (demo=... in the address).
    2. Loads the data files and Cliff's saved taps (phone copy, then the
       responses database when he is signed in; see sync.js).
    3. Shows the right screen for the address (#home, #my-week ...) and
       redraws it whenever something changes.
*/

import { setFixedNow } from "./clock.js";
import { createStore } from "./store.js";
import { loadAppData } from "./data.js";
import { pullOnStart, schedulePush, retryWhenOnline } from "./sync.js";
import * as home from "./screens/home.js";
import * as myWeek from "./screens/my-week.js";
import * as loose from "./screens/loose.js";
import * as thingsToDoNow from "./screens/things-to-do-now.js";
import * as ideas from "./screens/ideas.js";
import * as map from "./screens/map.js";
import * as activities from "./screens/activities.js";
import * as feedback from "./screens/feedback.js";
import * as stats from "./screens/stats.js";
import * as whatsNew from "./screens/whats-new.js";
import * as options from "./screens/options.js";

// ---------- Screens by address ----------
const SCREENS = {
  home,
  "my-week": myWeek,
  loose,
  now: thingsToDoNow,
  ideas,
  map,
  activities,
  feedback,
  stats,
  "whats-new": whatsNew,
  options,
};

// ---------- Saved state ----------
// Everything Cliff's taps change. Defaults are used the very first time.
const DEFAULT_STATE = {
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
  suppressCheckInOnce: false,
  // When this copy was last saved (real time, ISO). Decides which copy wins
  // when the phone and the database differ.
  savedAt: null,
  settings: { theme: "match", textSize: "large", mapApp: "google" },
};

/** Saved taps filled out with defaults for anything added since they were saved. */
function withDefaults(saved) {
  // Why structuredClone: a fresh copy of the defaults, so pushing to a list
  // never changes DEFAULT_STATE itself.
  const fresh = structuredClone(DEFAULT_STATE);
  return { ...fresh, ...saved, settings: { ...fresh.settings, ...saved.settings } };
}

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

function showDemoBanner(scenario) {
  const banner = document.getElementById("demo-banner");
  banner.textContent = `DEMO · ${scenario.label} · fake data`;
  banner.hidden = false;
}

// ---------- Start up ----------
async function start() {
  const demo = readDemoOptions();
  const store = createStore(demo ? "demo" : "cliff");
  const data = await loadAppData(demo?.scenario ?? null);

  if (demo && data.scenario) {
    setFixedNow(demo.now ?? data.scenario.now);
    const seeded = seedDemoState(store, data.scenario, demo);
    if (demo.trigger === "remove-prompt") seedRemovePrompt(store, { data, state: seeded });
    showDemoBanner(data.scenario);
  }

  let state = withDefaults(store.get("state", {}));
  if (!demo) {
    state = withDefaults(await pullOnStart(state, store));
    retryWhenOnline(() => state, store);
  }
  state.launchCount += 1;

  // Check-in rules for this launch: never on first launch, and never when
  // John has switched on "suppress on next startup" (which then resets).
  const checkInAllowed = state.launchCount > 1 && !state.suppressCheckInOnce;
  state.suppressCheckInOnce = false;

  const root = document.getElementById("screen");
  const ctx = {
    data,
    state,
    isDemo: Boolean(demo),
    checkInAllowed,
    forceCheckIn: demo?.trigger === "check-in",
    forceWhatsNew: demo?.trigger === "whats-new",
    saveState: () => {
      state.savedAt = new Date().toISOString();
      store.set("state", state);
      if (!demo) schedulePush(state, store);
    },
    applySettings: () => applySettings(state.settings),
    rerender: () => renderCurrent(ctx, root),
  };

  ctx.saveState();
  ctx.applySettings();
  window.addEventListener("hashchange", () => {
    renderCurrent(ctx, root);
    window.scrollTo(0, 0);
  });
  renderCurrent(ctx, root);
}

/** Theme and text size live on <html> so the shared brand tokens can react. */
function applySettings(settings) {
  const html = document.documentElement;
  if (settings.theme === "match") delete html.dataset.theme;
  else html.dataset.theme = settings.theme;
  html.dataset.textSize = settings.textSize;
}

function renderCurrent(ctx, root) {
  const screenId = location.hash.replace("#", "") || "home";
  const screen = SCREENS[screenId] ?? home;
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
