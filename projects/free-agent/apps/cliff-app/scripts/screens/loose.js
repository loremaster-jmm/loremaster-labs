/*
  scripts/screens/loose.js
  What this file is: the Loose tab.
  What it does: shows one day at a time as three roomy blocks (morning,
  midday, afternoon). Easy plans like "gym, any morning" sit in their block;
  an open block can be tapped for an idea. Nothing here is a commitment.
*/

import { now, addDays, BLOCKS, DAY_NAMES } from "../clock.js";
import { planFor } from "../schedule.js";
import { ideaForBlock, REASON_LABELS } from "../suggest.js";
import { distanceMiles, friendlyDistance, directionsUrl } from "../places.js";
import { escapeHtml, backButton, thingsToDoNowBar } from "../ui.js";

// Which day is showing (0 = today). Kept between renders while the app is open.
let selectedOffset = 0;
// Which open block has its idea revealed, for example "midday".
let revealedBlock = null;

function dayChips(start) {
  return Array.from({ length: 7 }, (_, offset) => {
    const date = addDays(start, offset);
    const label =
      offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : DAY_NAMES[date.getDay()].slice(0, 3);
    return `
      <button class="day-chip" type="button" data-offset="${offset}"
              aria-pressed="${offset === selectedOffset}">${label}</button>`;
  }).join("");
}

function ideaPreview(ctx, date, block) {
  const pick = ideaForBlock({
    ...ctx.data,
    activities: ctx.data.profile.activities,
    state: ctx.state,
    date,
    block,
  });
  if (!pick) return `<p class="block-idea">Nothing nearby fits this time. Enjoy the quiet!</p>`;
  const { item, reason } = pick;
  const miles = distanceMiles(ctx.data.profile.home, item.place);
  return `
    <div class="block-idea">
      <p class="reason-label">${REASON_LABELS[reason]}</p>
      <p class="block-idea-title">${escapeHtml(item.title)}</p>
      <p class="muted">${friendlyDistance(miles)} away</p>
      <a class="small-button" href="${directionsUrl(item.place, ctx.state.settings.mapApp)}"
         target="_blank" rel="noopener">Directions</a>
    </div>`;
}

function blockCard(ctx, date, block, entries) {
  const planned = entries.filter((entry) => entry.block === block.id);
  const body = planned.length
    ? planned
        .map(
          (entry) => `
          <p class="block-plan">${escapeHtml(entry.item.title)}</p>
          ${entry.note ? `<p class="muted">${escapeHtml(entry.note)}</p>` : ""}`,
        )
        .join("")
    : revealedBlock === block.id
      ? ideaPreview(ctx, date, block)
      : `<button class="open-block-button" type="button" data-block="${block.id}">
           Open. Tap for an idea
         </button>`;
  return `
    <li class="card loose-block">
      <h3 class="loose-block-title">${block.label} <span class="muted">${block.hours}</span></h3>
      ${body}
    </li>`;
}

export function render(ctx) {
  const start = now();
  const date = addDays(start, selectedOffset);
  const entries = planFor(ctx, date);
  return `
    ${backButton()}
    <h1 class="screen-title">Loose</h1>
    <p class="screen-subtitle">Easy time. Nothing here is a commitment.</p>
    <div class="day-chips" role="group" aria-label="Pick a day">${dayChips(start)}</div>
    <ul class="loose-blocks">${BLOCKS.map((block) => blockCard(ctx, date, block, entries)).join("")}</ul>
    ${thingsToDoNowBar()}`;
}

export function bind(ctx, root) {
  root.querySelectorAll("[data-offset]").forEach((chip) => {
    chip.addEventListener("click", () => {
      selectedOffset = Number(chip.dataset.offset);
      revealedBlock = null;
      ctx.rerender();
    });
  });
  root.querySelectorAll("[data-block]").forEach((button) => {
    button.addEventListener("click", () => {
      revealedBlock = button.dataset.block;
      ctx.rerender();
    });
  });
}
