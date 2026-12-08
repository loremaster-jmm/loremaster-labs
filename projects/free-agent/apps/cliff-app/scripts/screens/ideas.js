/*
  scripts/screens/ideas.js
  What this file is: the Ideas screen.
  What it does: shows one new idea at a time on the same place card used
  everywhere, with a picture area at the top and the six place actions
  (Add to Calendar, Directions, Call, Save, Website, Not for me).
    - "Next idea" moves on without saying anything about this one.
    - "Not for me" counts against the idea and moves on. On the 3rd time
      for the same idea, the app asks whether to stop showing it. Removed
      ideas go to a retired list John can restore from his admin panel.
    - Ideas he saved are listed at the bottom.
  It rotates through the whole idea bank.
*/

import { escapeHtml, masthead, thingsToDoNowBar } from "../ui.js";
import { placeCard, bindPlaceActions, openPlace, SKIP_LIMIT } from "../components/place-card.js";
import { infoTip, bindInfoTips } from "../components/info-tip.js";
import { distanceMiles } from "../places.js";
import { icon } from "../components/icons.js";

export { SKIP_LIMIT };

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

// ---------- Pieces ----------

function savedList(ctx) {
  const saved = ctx.state.favorites
    .map((id) => ctx.data.ideas.find((idea) => idea.id === id))
    .filter(Boolean);
  if (saved.length === 0) return "";
  return `
    <section aria-labelledby="saved-title">
      <h2 id="saved-title" class="section-title">Ideas you saved</h2>
      <div class="list">
        ${saved
          .map(
            (idea) => `
          <button class="list-row" type="button" data-open-place="${escapeHtml(idea.id)}">
            <span><b>${escapeHtml(idea.title)}</b></span>${icon("next")}
          </button>`,
          )
          .join("")}
      </div>
    </section>`;
}

// ---------- Screen ----------

export function render(ctx) {
  const ideas = ideasInRotation(ctx);
  const idea = currentIdea(ctx, ideas);
  const card = idea
    ? `
      <p class="place-count">Idea ${ideas.indexOf(idea) + 1} of ${ideas.length}</p>
      ${placeCard(ctx, idea, {
        photo: true,
        label: idea.fromDraftDay ? "One of your Draft Day picks" : "Something new",
      })}
      <div class="next-row">
        <button class="text-button" type="button" data-step="-1">${icon("back")}Back</button>
        <button class="text-button" type="button" data-step="1">Next idea${icon("next")}</button>
      </div>`
    : `<p class="card empty-note">You've seen every idea. Fresh ones arrive with the next update.</p>`;
  return `
    ${masthead({ title: "Ideas to try", subtitle: "Something new, close to home" })}
    ${card}
    ${infoTip(ctx, "ideas", "How ideas work", [
      "Add to Calendar if you'd like to go.",
      "Save it to come back to later.",
      "Next idea moves on.",
      "Not for me hides it for a while. Three times and we ask if it should go.",
    ])}
    ${savedList(ctx)}
    ${thingsToDoNowBar()}`;
}

export function bind(ctx, root) {
  const ideas = ideasInRotation(ctx);
  const idea = currentIdea(ctx, ideas);

  // "Not for me" moves on to the next idea (unless it asks to remove it).
  bindPlaceActions(ctx, root, { afterNotForMe: () => moveToNext(ctx, ideas) });
  bindInfoTips(ctx, root);

  root.querySelectorAll("[data-step]").forEach((button) =>
    button.addEventListener("click", () => {
      const step = Number(button.dataset.step);
      ctx.state.ideaCursor =
        (ctx.state.ideaCursor + step + ideas.length) % Math.max(ideas.length, 1);
      ctx.saveState();
      ctx.rerender();
    }),
  );

  // An idea already at its 3rd "Not for me" asks right away (demo trigger too).
  if (idea && (ctx.state.ideaSkips[idea.id] ?? 0) >= SKIP_LIMIT) {
    openPlace(ctx, idea.id, { view: "remove" });
  }
}
