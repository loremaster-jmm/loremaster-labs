/*
  scripts/screens/activities.js
  What this file is: the Regulars screen (address #activities).
  What it does: one place card per regular (the same card used everywhere).
  On regulars, the last action button is "I went today", which logs an
  outing so it counts on the Stats screen. For ideas Cliff made regulars,
  a small "Not a regular anymore" link sends it back to Ideas.
  Why "I went today" lives here: regulars like the gym never pass through
  the Ideas screen, so this is the one-tap way to count them.
*/

import { escapeHtml, masthead, thingsToDoNowBar, showToast } from "../ui.js";
import { isCliffsRegular } from "../regulars.js";
import { placeCard, bindPlaceActions } from "../components/place-card.js";

function regularCard(ctx, item) {
  return `
    <section class="regular">
      ${placeCard(ctx, item)}
      ${
        isCliffsRegular(ctx.state, item.id)
          ? `<button class="text-button" type="button" data-drop="${escapeHtml(item.id)}">Not a regular anymore</button>`
          : ""
      }
    </section>`;
}

export function render(ctx) {
  const regulars = ctx.data.profile.activities;
  const cards = regulars.length
    ? regulars.map((item) => regularCard(ctx, item)).join("")
    : `<p class="card empty-note">No regulars yet. Ideas you love can become regulars.</p>`;
  return `
    ${masthead({ title: "Your regulars", subtitle: 'Tap "I went today" so it counts' })}
    ${cards}
    ${thingsToDoNowBar()}`;
}

export function bind(ctx, root) {
  bindPlaceActions(ctx, root);
  root.querySelectorAll("[data-drop]").forEach((button) => {
    button.addEventListener("click", () => {
      ctx.state.regulars = ctx.state.regulars.filter((entry) => entry.id !== button.dataset.drop);
      ctx.refreshRegulars();
      ctx.saveState();
      const before = ctx.beforeLastSave;
      showToast("Moved back to Ideas", { undo: () => ctx.restoreState(before) });
      ctx.rerender();
    });
  });
}
