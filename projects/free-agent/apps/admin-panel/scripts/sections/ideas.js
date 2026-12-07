/*
  scripts/sections/ideas.js
  What this file is: the Ideas section, where John shapes the idea bank.
  What it does:
    - Nudges: pick an idea to show on Cliff's Home as "Picked for you",
      with an optional note; cancel any that are still waiting.
    - Every idea: edit its title, blurb and cost note, hide it, or restore
      it when Cliff removed it.
    - Add a new idea: type the place's address and it is found on the map
      service, so it shows on Cliff's map with the right distance.
  Why edits are stored separately from the idea bank file: John's changes
  apply at once without a code change, and the file stays the clean base.
*/

import { escapeHtml } from "../../../cliff-app/scripts/ui.js";
import { allIdeas } from "../ideas-list.js";

const CATEGORIES = [
  "cards",
  "games",
  "food",
  "learning",
  "culture",
  "reading",
  "sports",
  "fitness",
  "outdoors",
  "volunteer",
  "events",
  "trips",
];
const HOME = { lat: 33.6395, lng: -112.1347 };

// Which idea's edit form is open, and the last address lookup result.
let editing = null;
let found = null;

// ---------- Nudges ----------

function nudgeList(ctx, ideas) {
  const dismissed = ctx.state?.dismissedNudges ?? [];
  if (ctx.shared.nudges.length === 0) return `<p class="hint">No nudges yet.</p>`;
  return `<ul class="plain-list">${ctx.shared.nudges
    .map((nudge) => {
      const idea = ideas.find((entry) => entry.id === nudge.ideaId);
      const seen = dismissed.includes(nudge.id);
      return `<li class="row">
        <span><b>${escapeHtml(idea?.title ?? nudge.ideaId)}</b>
          ${nudge.note ? `· “${escapeHtml(nudge.note)}”` : ""}
          <span class="badge">${seen ? "Cliff answered" : "Waiting on his Home screen"}</span></span>
        <button type="button" class="link-button" data-cancel-nudge="${escapeHtml(nudge.id)}">Remove</button>
      </li>`;
    })
    .join("")}</ul>`;
}

function nudgeForm(ideas) {
  const options = ideas
    .filter((idea) => !idea.hidden)
    .map((idea) => `<option value="${escapeHtml(idea.id)}">${escapeHtml(idea.title)}</option>`)
    .join("");
  return `
    <form class="stack" data-form="nudge">
      <label>Idea <select name="ideaId" required>${options}</select></label>
      <label>Short note for Cliff (optional)
        <input name="note" maxlength="120" placeholder="Shown on the card instead of the usual blurb">
      </label>
      <button type="submit" class="button">Put it on his Home screen</button>
    </form>`;
}

// ---------- Idea rows ----------

function statusBadges(ctx, idea) {
  const removed = (ctx.state?.retiredIdeas ?? []).some((entry) => entry.id === idea.id);
  const badges = [];
  if (idea.source === "added") badges.push("Added by you");
  if (idea.hidden) badges.push("Hidden");
  if (removed) badges.push("Removed by Cliff");
  return { removed, html: badges.map((text) => `<span class="badge">${text}</span>`).join(" ") };
}

function editForm(idea) {
  return `
    <form class="stack edit-form" data-form="edit" data-id="${escapeHtml(idea.id)}">
      <label>Title <input name="title" required value="${escapeHtml(idea.title)}"></label>
      <label>Blurb <textarea name="blurb" rows="2">${escapeHtml(idea.blurb)}</textarea></label>
      <label>Cost note <input name="costNote" value="${escapeHtml(idea.costNote ?? "")}"></label>
      <label class="inline"><input type="checkbox" name="hidden" ${idea.hidden ? "checked" : ""}> Hide from Cliff</label>
      <div class="row">
        <button type="submit" class="button">Save</button>
        <button type="button" class="link-button" data-cancel-edit>Cancel</button>
      </div>
    </form>`;
}

function ideaRow(ctx, idea) {
  const { removed, html } = statusBadges(ctx, idea);
  return `
    <li class="card idea-row">
      <div class="row">
        <span><b>${escapeHtml(idea.title)}</b> <span class="hint">${escapeHtml(idea.category)}</span> ${html}</span>
        <span class="row">
          ${removed ? `<button type="button" class="link-button" data-restore="${escapeHtml(idea.id)}">Restore</button>` : ""}
          <button type="button" class="link-button" data-edit="${escapeHtml(idea.id)}">Edit</button>
        </span>
      </div>
      ${editing === idea.id ? editForm(idea) : ""}
    </li>`;
}

// ---------- Add a new idea ----------

function addForm() {
  const categories = CATEGORIES.map((name) => `<option>${name}</option>`).join("");
  return `
    <form class="stack" data-form="add">
      <label>Title <input name="title" required placeholder="Trivia night at …"></label>
      <label>Blurb <textarea name="blurb" rows="2" required placeholder="One friendly sentence"></textarea></label>
      <div class="row wrap">
        <label>Category <select name="category">${categories}</select></label>
        <label>Cost <select name="cost"><option value="free">Free</option><option value="$">Low cost</option><option value="$$">Costs a bit more</option></select></label>
        <label>Setting <select name="setting"><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option></select></label>
        <label>People <select name="social"><option value="group">Meet people there</option><option value="solo-ok">Fine on your own</option></select></label>
      </div>
      <fieldset class="row wrap"><legend>Best times</legend>
        <label class="inline"><input type="checkbox" name="bestTimes" value="morning" checked> Morning</label>
        <label class="inline"><input type="checkbox" name="bestTimes" value="midday"> Midday</label>
        <label class="inline"><input type="checkbox" name="bestTimes" value="afternoon"> Afternoon</label>
        <label class="inline"><input type="checkbox" name="bestTimes" value="evening"> Evening</label>
      </fieldset>
      <label>Place name and address
        <span class="row"><input name="query" placeholder="Name, street, city"><button type="button" class="button secondary" data-find>Find</button></span>
      </label>
      <p class="hint" data-found>${found ? `📍 ${escapeHtml(found.address)}` : "Find the place so it shows on his map."}</p>
      <label>Phone (optional) <input name="phone" inputmode="tel"></label>
      <label>Website (optional) <input name="website" type="url"></label>
      <button type="submit" class="button">Add idea</button>
    </form>`;
}

async function findPlace(ctx, query) {
  const token = ctx.data.config.mapboxToken;
  if (!token) throw new Error("No map key");
  const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
  url.search = new URLSearchParams({
    q: query,
    proximity: `${HOME.lng},${HOME.lat}`,
    country: "us",
    limit: "1",
    access_token: token,
  });
  const response = await fetch(url);
  const feature = (await response.json()).features?.[0];
  if (!feature) return null;
  const [lng, lat] = feature.geometry.coordinates;
  return {
    name: feature.properties.name,
    address: feature.properties.full_address ?? feature.properties.place_formatted,
    lat,
    lng,
  };
}

/** "Trivia night at Tom's" becomes "trivia-night-at-toms". */
function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

// ---------- Section ----------

export function render(ctx) {
  const ideas = allIdeas(ctx);
  return `
    <section class="card">
      <h2>📌 Nudge an idea</h2>
      <p class="hint">Shows on Cliff's Home screen as “Picked for you” until he answers it.</p>
      ${nudgeForm(ideas)}
      ${nudgeList(ctx, ideas)}
    </section>
    <h2>All ideas (${ideas.length})</h2>
    <ul class="plain-list">${ideas.map((idea) => ideaRow(ctx, idea)).join("")}</ul>
    <section class="card">
      <h2>➕ Add an idea</h2>
      ${addForm()}
    </section>`;
}

export function bind(ctx, root) {
  const { shared } = ctx;

  root.querySelector('[data-form="nudge"]').addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    shared.nudges.unshift({
      id: `nudge-${Date.now()}`,
      ideaId: form.get("ideaId"),
      note: form.get("note").trim(),
      at: new Date().toISOString(),
    });
    ctx.saveShared("Nudge saved. Cliff sees it next time he opens the app.");
  });

  root.querySelectorAll("[data-cancel-nudge]").forEach((button) =>
    button.addEventListener("click", () => {
      shared.nudges = shared.nudges.filter((nudge) => nudge.id !== button.dataset.cancelNudge);
      ctx.saveShared("Nudge removed");
    }),
  );

  root.querySelectorAll("[data-edit]").forEach((button) =>
    button.addEventListener("click", () => {
      editing = editing === button.dataset.edit ? null : button.dataset.edit;
      ctx.rerender();
    }),
  );

  root.querySelector("[data-cancel-edit]")?.addEventListener("click", () => {
    editing = null;
    ctx.rerender();
  });

  root.querySelector('[data-form="edit"]')?.addEventListener("submit", (event) => {
    event.preventDefault();
    const id = event.target.dataset.id;
    const form = new FormData(event.target);
    const changes = {
      title: form.get("title").trim(),
      blurb: form.get("blurb").trim(),
      costNote: form.get("costNote").trim(),
      hidden: form.get("hidden") === "on",
    };
    const added = shared.addedIdeas.find((idea) => idea.id === id);
    if (added) Object.assign(added, changes);
    else shared.ideaEdits[id] = { ...(shared.ideaEdits[id] ?? {}), ...changes };
    editing = null;
    ctx.saveShared();
  });

  root.querySelectorAll("[data-restore]").forEach((button) =>
    button.addEventListener("click", () => {
      shared.restoredIdeas.push({ id: button.dataset.restore, at: new Date().toISOString() });
      ctx.saveShared("Restored. It comes back into his rotation next launch.");
    }),
  );

  const addFormElement = root.querySelector('[data-form="add"]');
  root.querySelector("[data-find]").addEventListener("click", async () => {
    const query = addFormElement.elements.query.value.trim();
    const note = root.querySelector("[data-found]");
    if (!query) return;
    note.textContent = "Looking it up…";
    try {
      found = await findPlace(ctx, query);
      note.textContent = found ? `📍 ${found.address}` : "Not found. Try adding the city.";
    } catch {
      found = null;
      note.textContent = "The map service didn't answer. Try again in a minute.";
    }
  });

  addFormElement.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const title = form.get("title").trim();
    const place = found
      ? {
          ...found,
          ...(form.get("phone").trim() ? { phone: form.get("phone").trim() } : {}),
          ...(form.get("website").trim() ? { website: form.get("website").trim() } : {}),
        }
      : null;
    shared.addedIdeas.push({
      id: `${slug(title)}-${Date.now().toString(36)}`,
      title,
      blurb: form.get("blurb").trim(),
      category: form.get("category"),
      social: form.get("social"),
      setting: form.get("setting"),
      bestTimes: form.getAll("bestTimes"),
      cost: form.get("cost"),
      place,
      // Why no hours: unknown hours show "Call ahead" in the app
      hours: null,
      hoursVerified: false,
      addedAt: new Date().toISOString(),
    });
    found = null;
    ctx.saveShared("Idea added. It joins Cliff's rotation next launch.");
  });
}
