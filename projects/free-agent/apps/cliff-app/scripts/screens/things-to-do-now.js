/*
  scripts/screens/things-to-do-now.js
  What this file is: the Things to Do Now screen.
  What it does: shows exactly three good options for right now (never a
  long list): why it's suggested, the name, how far, and its hours today.
  Tapping one opens the same place card pop-over as everywhere else, where
  "Add to Calendar" (today is already picked) or "Directions" gets him going.
*/

import { now } from "../clock.js";
import { pickThingsToDo, REASON_LABELS } from "../suggest.js";
import { driveLine, hoursLine, openBadgeHtml } from "../places.js";
import { escapeHtml, masthead } from "../ui.js";
import { bindPlaceActions } from "../components/place-card.js";
import { icon } from "../components/icons.js";

function pickRow(ctx, { item, reason }, date) {
  // Why the badge falls back to words: unchecked hours still say "Call ahead".
  const hours = openBadgeHtml(item, date) || escapeHtml(hoursLine(item, date));
  return `
    <button class="list-row is-pick" type="button" data-open-place="${escapeHtml(item.id)}">
      <span>
        <small class="pick-reason">${escapeHtml(REASON_LABELS[reason])}</small>
        <b>${escapeHtml(item.title)}</b>
        <small>${escapeHtml(driveLine(ctx.data.profile.home, item))} · ${hours}</small>
      </span>
      ${icon("next")}
    </button>`;
}

export function render(ctx) {
  const date = now();
  const picks = pickThingsToDo({
    activities: ctx.data.profile.activities,
    ideas: ctx.data.ideas,
    profile: ctx.data.profile,
    state: ctx.state,
    date,
  });
  return `
    ${masthead({ title: "Things to Do Now", subtitle: "Open now and close to home" })}
    ${
      picks.length
        ? `<div class="list">${picks.map((pick) => pickRow(ctx, pick, date)).join("")}</div>`
        : `<p class="card empty-note">Most places are closed right now.
             Check back in the morning for fresh ideas.</p>`
    }`;
}

export function bind(ctx, root) {
  bindPlaceActions(ctx, root);
}
