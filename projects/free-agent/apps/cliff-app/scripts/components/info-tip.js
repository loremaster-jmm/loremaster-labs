/*
  scripts/components/info-tip.js
  What this file is: the "i" info tip, the one way help text appears.
  What it does: the first time, a tip shows open: a title and a few short
  bullet steps, ending with "Tap to close". Once closed, it shrinks to a
  small "i" bubble Cliff can tap to open it again (and close it again).
  John can reopen every tip at once from his admin panel (see shared.js).
  Why: Cliff likes simple steps, but help should get out of the way once
  he knows the screen.
*/

import { escapeHtml } from "../ui.js";
import { icon } from "./icons.js";

/**
 * @param ctx      the app context (tips are remembered in ctx.state.tipsClosed)
 * @param id       a short name for the tip, for example "calendar"
 * @param title    one line, for example "Adding to your Calendar"
 * @param steps    a few short sentences, shown as bullets
 */
export function infoTip(ctx, id, title, steps) {
  if (ctx.state.tipsClosed[id]) {
    return `
      <button class="info-bubble" type="button" data-tip="${escapeHtml(id)}"
              aria-label="Show tips: ${escapeHtml(title)}">${icon("info")}</button>`;
  }
  return `
    <aside class="info-tip" aria-label="${escapeHtml(title)}">
      <p class="info-tip-title">${icon("info")}${escapeHtml(title)}</p>
      <ul class="info-tip-steps">${steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ul>
      <button class="info-tip-close" type="button" data-tip="${escapeHtml(id)}">Tap to close</button>
    </aside>`;
}

/** Make every tip on the screen open and close when tapped. Call from a screen's bind(). */
export function bindInfoTips(ctx, root) {
  root.querySelectorAll("[data-tip]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.tip;
      ctx.state.tipsClosed[id] = !ctx.state.tipsClosed[id];
      ctx.saveState();
      const y = window.scrollY;
      ctx.rerender();
      window.scrollTo(0, y);
    });
  });
}
