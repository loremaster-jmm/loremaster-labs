/*
  scripts/main.js
  What this file is: the starting point of John's admin panel.
  What it does:
    1. Picks the backend: live (signed in as admin) or demo (?demo=...).
    2. Loads the data files, Cliff's taps and John's settings.
    3. Draws the section named in the address (#overview, #ideas ...).
  Every change John makes goes through ctx.saveShared(), which saves the
  whole settings object and shows "Saved".
*/

import { loadAppData } from "../../cliff-app/scripts/data.js";
import { escapeHtml } from "../../cliff-app/scripts/ui.js";
import { liveBackend, demoBackend } from "./backend.js";
import * as overview from "./sections/overview.js";
import * as feedback from "./sections/feedback.js";
import * as ideas from "./sections/ideas.js";
import * as updates from "./sections/updates.js";
import * as tools from "./sections/tools.js";
import * as summary from "./sections/summary.js";
import * as plans from "./sections/plans.js";
import * as notes from "./sections/notes.js";

const SECTIONS = { overview, summary, feedback, notes, plans, ideas, updates, tools };

const statusLine = document.getElementById("admin-status");
const panel = document.getElementById("panel");

function showSaved(message) {
  const note = document.getElementById("saved-note");
  note.textContent = message;
  note.hidden = false;
  clearTimeout(showSaved.timer);
  showSaved.timer = setTimeout(() => {
    note.hidden = true;
  }, 2500);
}

function renderSection(ctx) {
  const id = location.hash.replace("#", "") || "overview";
  const section = SECTIONS[id] ?? overview;
  document.querySelectorAll(".tabs a").forEach((tab) => {
    tab.toggleAttribute("aria-current", tab.getAttribute("href") === `#${id}`);
  });
  panel.innerHTML = section.render(ctx);
  section.bind?.(ctx, panel);
}

/** The calm message shown when the panel can't load real data. */
function showBlocked(error) {
  const reasons = {
    401: "The server couldn't confirm your sign-in.",
    403: "This account isn't on the admin list.",
  };
  statusLine.textContent = "Can't load Cliff's data";
  panel.innerHTML = `
    <section class="card">
      <h2>${reasons[error.status] ?? "The server didn't answer. Try again in a minute."}</h2>
      ${error.reason ? `<p class="hint">Server says: ${escapeHtml(error.reason)}.</p>` : ""}
      <p>Meanwhile, the panel works on fake data:
        <a href="?demo=busy-month#overview">open the demo admin panel</a>.</p>
    </section>`;
}

async function start() {
  const demoId = new URLSearchParams(location.search).get("demo");
  const data = await loadAppData(demoId);
  const backend = demoId && data.scenario ? demoBackend(data.scenario) : liveBackend();

  let loaded;
  try {
    loaded = await backend.load();
  } catch (error) {
    console.error(error);
    showBlocked(error);
    return;
  }

  const ctx = {
    data,
    backend,
    state: loaded.state,
    stateUpdatedAt: loaded.stateUpdatedAt,
    shared: loaded.shared,
    async saveShared(message = "Saved ✓") {
      try {
        await backend.saveShared(ctx.shared);
        showSaved(backend.isDemo ? "Demo: not really saved" : message);
      } catch (error) {
        console.error(error);
        showSaved("Couldn't save. Check your connection and try again.");
      }
      renderSection(ctx);
    },
    rerender: () => renderSection(ctx),
    showSaved,
    // After a reset or restore: fetch everything again so every section is current.
    async reload() {
      const fresh = await backend.load();
      Object.assign(ctx, {
        state: fresh.state,
        stateUpdatedAt: fresh.stateUpdatedAt,
        shared: fresh.shared,
      });
      renderSection(ctx);
    },
  };

  statusLine.textContent = backend.isDemo
    ? `DEMO · ${data.scenario.label} · fake data, nothing is saved`
    : "Live · Cliff's real data";
  document.body.classList.toggle("is-demo", backend.isDemo);
  window.addEventListener("hashchange", () => renderSection(ctx));
  renderSection(ctx);
}

start().catch((error) => {
  console.error(error);
  statusLine.textContent = "Something went wrong loading the panel.";
});
