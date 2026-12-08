/*
  scripts/screens/ideas.js
  What this file is: the Ideas screen.
  What it does: shows one new idea at a time as a big featured card, with
  three choices:
    - Try:  "I'm going." Logs an outing (so Home asks the check-in later)
            and shows directions.
    - Save: keeps it in a "Saved for later" list at the bottom.
    - Skip: moves on. Skipped ideas come back around later.
  Every choice moves to the next idea, rotating through the whole bank.
  After the 3rd skip of the same idea, the app asks whether to stop showing
  it. Removed ideas go to a retired list that John can restore from his
  admin panel.
*/

import { now, localStamp } from "../clock.js";
import { distanceMiles, friendlyDistance, hoursLine, directionsUrl } from "../places.js";
import { escapeHtml, backButton, showToast } from "../ui.js";

// Why 3: John's rule. An idea is only a removal candidate on its 3rd skip.
export const SKIP_LIMIT = 3;

// ---------- Which ideas rotate ----------

/**
 * Ideas in rotation order: Cliff's own Draft Day picks first, then the rest
 * nearest first. Retired ideas and anything out of range are left out.
 * Trips have no single place, so they always stay in.
 */
export function ideasInRotation(ctx) {
  const { home } = ctx.data.profile;
  // Cliff can shrink his range in Options, never stretch it past the profile's.
  const radiusMiles = Math.min(ctx.state.settings.distanceMiles, ctx.data.profile.radiusMiles);
  const retired = ctx.state.retiredIdeas.map((entry) => entry.id);
  // Why Infinity for trips: they have no single place, so they sort to the end.
  const distance = (idea) => (idea.place ? distanceMiles(home, idea.place) : Infinity);
  return ctx.data.ideas
    .filter((idea) => !retired.includes(idea.id))
    .filter((idea) => !idea.place || distance(idea) <= radiusMiles)
    .sort(
      (a, b) =>
        Number(Boolean(b.fromDraftDay)) - Number(Boolean(a.fromDraftDay)) ||
        distance(a) - distance(b) ||
        0,
    );
}

/** The idea on the featured card right now. */
function currentIdea(ctx, ideas) {
  if (ideas.length === 0) return null;
  return ideas[ctx.state.ideaCursor % ideas.length];
}

function moveToNext(ctx, ideas) {
  ctx.state.ideaCursor = (ctx.state.ideaCursor + 1) % Math.max(ideas.length, 1);
}

// ---------- Small labels ----------

const TIME_WORDS = {
  morning: "Mornings",
  midday: "Midday",
  afternoon: "Afternoons",
  evening: "Evenings",
};
const COST_WORDS = { free: "Free", $: "Low cost", $$: "Costs a bit more" };

function factsList(ctx, idea) {
  const date = now();
  const facts = [];
  if (idea.place)
    facts.push(`📍 ${friendlyDistance(distanceMiles(ctx.data.profile.home, idea.place))}`);
  if (idea.bestTimes.length)
    facts.push(`🕘 ${idea.bestTimes.map((time) => TIME_WORDS[time]).join(", ")}`);
  facts.push(
    `💵 ${COST_WORDS[idea.cost] ?? idea.cost}${idea.costNote ? ` · ${idea.costNote}` : ""}`,
  );
  facts.push(idea.social === "group" ? "👥 Meet people there" : "🙂 Fine on your own");
  if (idea.place && idea.hours !== null) facts.push(`🚪 ${hoursLine(idea, date)}`);
  return facts.map((fact) => `<li>${escapeHtml(fact)}</li>`).join("");
}

// ---------- Cards ----------

function featuredCard(ctx, idea, position, total) {
  const saved = ctx.state.savedIdeas.includes(idea.id);
  return `
    <article class="card idea-card" aria-labelledby="idea-title">
      <p class="reason-label">${idea.fromDraftDay ? "⭐ One of your Draft Day picks" : "✨ Something new"}</p>
      <h2 id="idea-title" class="idea-title">${escapeHtml(idea.title)}</h2>
      <p class="idea-blurb">${escapeHtml(idea.blurb)}</p>
      <ul class="idea-facts">${factsList(ctx, idea)}</ul>
      ${idea.place ? `<p class="muted">${escapeHtml(idea.place.name)} · ${escapeHtml(idea.place.address)}</p>` : ""}
      <div class="idea-actions">
        <button class="action-button action-primary idea-try" type="button" data-idea-action="try">
          <span aria-hidden="true">👋</span> Try it
        </button>
        <button class="action-button action-secondary" type="button" data-idea-action="save" ${saved ? "disabled" : ""}>
          ${saved ? "Saved ✓" : "Save"}
        </button>
        <button class="action-button action-quiet" type="button" data-idea-action="skip">Skip</button>
      </div>
      <p class="muted idea-count">Idea ${position} of ${total}</p>
    </article>`;
}

/** Shown instead of the featured card on an idea's 3rd skip. */
function removePrompt(idea) {
  return `
    <article class="card idea-card remove-prompt" aria-labelledby="remove-title">
      <h2 id="remove-title" class="idea-title">Stop showing this one?</h2>
      <p>You've skipped <strong>${escapeHtml(idea.title)}</strong> three times.</p>
      <div class="idea-actions two">
        <button class="action-button action-primary" type="button" data-remove="yes">Remove it</button>
        <button class="action-button action-secondary" type="button" data-remove="no">Keep it</button>
      </div>
    </article>`;
}

/** After "Try it": directions right away, then on to the next idea. */
function tryCard(ctx, idea) {
  return `
    <article class="card idea-card" aria-live="polite">
      <p class="reason-label">👋 Have fun!</p>
      <h2 class="idea-title">${escapeHtml(idea.title)}</h2>
      <p>We'll ask how it went next time you open the app.</p>
      <div class="idea-actions two">
        ${
          idea.place
            ? `<a class="action-button action-secondary" target="_blank" rel="noopener"
                  href="${directionsUrl(idea.place, ctx.state.settings.mapApp)}">Directions</a>`
            : ""
        }
        <button class="action-button action-primary" type="button" data-next>Next idea</button>
      </div>
    </article>`;
}

function savedList(ctx) {
  const saved = ctx.state.savedIdeas
    .map((id) => ctx.data.ideas.find((idea) => idea.id === id))
    .filter(Boolean);
  if (saved.length === 0) return "";
  return `
    <section class="saved-ideas" aria-labelledby="saved-title">
      <h2 id="saved-title" class="saved-title">Saved for later</h2>
      <ul>
        ${saved
          .map(
            (idea) => `
          <li class="saved-row">
            <span class="saved-name">${escapeHtml(idea.title)}</span>
            <button class="text-button" type="button" data-unsave="${escapeHtml(idea.id)}">Remove</button>
          </li>`,
          )
          .join("")}
      </ul>
    </section>`;
}

// ---------- Screen ----------

// Which idea just got "Try it" (shows the Have fun card until Next).
let triedId = null;

export function render(ctx) {
  const ideas = ideasInRotation(ctx);
  const idea = currentIdea(ctx, ideas);
  let card;
  if (!idea) {
    card = `<p class="card empty-note">You've seen every idea. Fresh ones arrive with the next update. 🎉</p>`;
  } else if (triedId === idea.id) {
    card = tryCard(ctx, idea);
  } else if ((ctx.state.ideaSkips[idea.id] ?? 0) >= SKIP_LIMIT) {
    card = removePrompt(idea);
  } else {
    card = featuredCard(ctx, idea, ideas.indexOf(idea) + 1, ideas.length);
  }
  return `
    ${backButton()}
    <h1 class="screen-title">Ideas</h1>
    <p class="screen-subtitle">One new thing at a time. No pressure.</p>
    ${card}
    ${savedList(ctx)}`;
}

export function bind(ctx, root) {
  const ideas = ideasInRotation(ctx);
  const idea = currentIdea(ctx, ideas);
  const finish = (message) => {
    ctx.saveState();
    if (message) showToast(message);
    ctx.rerender();
  };

  // Try / Save / Skip
  root.querySelectorAll("[data-idea-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.ideaAction;
      if (action === "try") {
        ctx.state.outings.push({ activityId: idea.id, at: localStamp(now()), checkedIn: false });
        triedId = idea.id;
        return finish();
      }
      if (action === "save") {
        ctx.state.savedIdeas.push(idea.id);
        moveToNext(ctx, ideas);
        return finish("Saved for later");
      }
      // Skip: count it. On the 3rd skip the same idea stays put and the
      // remove prompt shows instead of the card.
      ctx.state.ideaSkips[idea.id] = (ctx.state.ideaSkips[idea.id] ?? 0) + 1;
      if (ctx.state.ideaSkips[idea.id] < SKIP_LIMIT) moveToNext(ctx, ideas);
      finish();
    });
  });

  // Answer to "Stop showing this one?"
  root.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.remove === "yes") {
        // Why keep a record instead of deleting: John can restore it from admin.
        ctx.state.retiredIdeas.push({ id: idea.id, at: localStamp(now()) });
        ctx.state.savedIdeas = ctx.state.savedIdeas.filter((id) => id !== idea.id);
        // The list just got shorter, so the cursor already points at the next idea.
        return finish("Removed. You won't see it again.");
      }
      // Keep it: start the count over, so it can come back around.
      ctx.state.ideaSkips[idea.id] = 0;
      moveToNext(ctx, ideas);
      finish("Kept. It'll come around again.");
    });
  });

  root.querySelector("[data-next]")?.addEventListener("click", () => {
    triedId = null;
    moveToNext(ctx, ideas);
    finish();
  });

  root.querySelectorAll("[data-unsave]").forEach((button) => {
    button.addEventListener("click", () => {
      ctx.state.savedIdeas = ctx.state.savedIdeas.filter((id) => id !== button.dataset.unsave);
      finish();
    });
  });
}
