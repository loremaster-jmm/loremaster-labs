/*
  scripts/main.js
  What this file is: the starting point of Cliff's app.
  What it does:
    1. Works out whether this is real use or a demo (demo=... in the address).
    2. Loads the data files and Cliff's saved taps.
    3. Shows the right screen for the address (#home, #my-week ...) and
       redraws it whenever something changes.
*/

import { setFixedNow } from "./clock.js";
import { createStore } from "./store.js";
import { loadAppData } from "./data.js";
import * as home from "./screens/home.js";
import * as myWeek from "./screens/my-week.js";
import * as loose from "./screens/loose.js";
import * as thingsToDoNow from "./screens/things-to-do-now.js";
import * as comingSoon from "./screens/coming-soon.js";
import * as whatsNew from "./screens/whats-new.js";
import * as options from "./screens/options.js";

// ---------- Screens by address ----------
const SCREENS = {
  home,
  "my-week": myWeek,
  loose,
  now: thingsToDoNow,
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
  suppressCheckInOnce: false,
  settings: { theme: "match", textSize: "large", mapApp: "google" },
};

function loadState(store) {
  const saved = store.get("state", {});
  return { ...DEFAULT_STATE, ...saved, settings: { ...DEFAULT_STATE.settings, ...saved.settings } };
}

// ---------- Demo mode ----------
// Address options (demo only): demo=<scenario>, now=<date-time>,
// theme=light|dark|match, text=large|extra-large, trigger=check-in|whats-new|first-launch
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
  const state = { ...DEFAULT_STATE, ...structuredClone(scenario.state) };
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
    seedDemoState(store, data.scenario, demo);
    showDemoBanner(data.scenario);
  }

  const state = loadState(store);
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
    saveState: () => store.set("state", state),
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
  if (comingSoon.COMING_SOON_IDS.includes(screenId)) {
    root.innerHTML = comingSoon.render(ctx, screenId);
    return;
  }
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
