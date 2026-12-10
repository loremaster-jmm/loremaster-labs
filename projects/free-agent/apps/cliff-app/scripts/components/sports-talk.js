/*
  scripts/components/sports-talk.js
  What this file is: Home's "Sports talk of the day" card.
  What it does: shows one sports question a day from data/sports-talk.json,
  with the answer behind a "Show answer" button. Same question all day;
  the next one tomorrow, starting over at the end of the list.
  Why: Cliff loves talking sports. It gives him an opener for breakfast or
  the card table. Nothing is saved and nothing nags: it's just there.
*/

import { now } from "../clock.js";
import { escapeHtml } from "../ui.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's question, the same all day on every phone. */
function questionFor(items, date) {
  // Why days since a fixed date: the list moves on by one each day.
  const start = new Date(2026, 0, 1);
  const days = Math.floor((date - start) / DAY_MS);
  return items[((days % items.length) + items.length) % items.length];
}

export function sportsTalkCard(ctx) {
  const items = ctx.data.sportsTalk ?? [];
  if (!items.length) return "";
  const item = questionFor(items, now());
  return `
    <section class="card sports-talk" aria-labelledby="sports-talk-title">
      <p class="place-label" id="sports-talk-title">Sports talk of the day</p>
      <p class="sports-talk-q">${escapeHtml(item.q)}</p>
      <button class="big-button is-quiet" type="button" data-sports-answer aria-expanded="false">Show answer</button>
      <p class="sports-talk-a" hidden>${escapeHtml(item.a)}</p>
    </section>`;
}

export function bindSportsTalk(root) {
  const button = root.querySelector("[data-sports-answer]");
  if (!button) return;
  button.addEventListener("click", () => {
    const answer = button.nextElementSibling;
    answer.hidden = !answer.hidden;
    button.setAttribute("aria-expanded", String(!answer.hidden));
    button.textContent = answer.hidden ? "Show answer" : "Hide answer";
  });
}
