/*
  scripts/screens/things-to-do-now.js
  What this file is: the Things to Do Now screen.
  What it does: shows exactly three good options for right now (never a
  long list), each with distance, hours, Directions and "I'm going!".
  Tapping "I'm going!" logs an outing, so Home can ask the check-in later.
*/

import { now, localStamp } from "../clock.js";
import { pickThingsToDo, REASON_LABELS } from "../suggest.js";
import { distanceMiles, friendlyDistance, hoursLine, directionsUrl } from "../places.js";
import { escapeHtml, backButton, showToast } from "../ui.js";

function pickCard(ctx, { item, reason }, date) {
  const miles = distanceMiles(ctx.data.profile.home, item.place);
  const going = ctx.state.outings.some(
    (outing) =>
      outing.activityId === item.id && outing.at.slice(0, 10) === localStamp(date).slice(0, 10),
  );
  return `
    <li class="card pick-card">
      <p class="reason-label">${REASON_LABELS[reason]}</p>
      <h2 class="pick-title">${escapeHtml(item.title)}</h2>
      <p class="pick-blurb">${escapeHtml(item.blurb)}</p>
      <p class="pick-facts">
        <span>📍 ${friendlyDistance(miles)}</span>
        <span>🕘 ${hoursLine(item, date)}</span>
      </p>
      <div class="pick-actions">
        <a class="action-button action-secondary"
           href="${directionsUrl(item.place, ctx.state.settings.mapApp)}" target="_blank" rel="noopener">
          Directions
        </a>
        <button class="action-button action-primary" type="button" data-going="${escapeHtml(item.id)}"
                ${going ? "disabled" : ""}>
          ${going ? "Have fun! 👋" : "I'm going!"}
        </button>
      </div>
    </li>`;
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
    ${backButton()}
    <h1 class="screen-title">Things to Do Now</h1>
    <p class="screen-subtitle">Open now and close to home.</p>
    ${
      picks.length
        ? `<ol class="pick-list">${picks.map((pick) => pickCard(ctx, pick, date)).join("")}</ol>`
        : `<p class="card empty-note">Most places are closed right now.
             Check back in the morning for fresh ideas. 🌙</p>`
    }`;
}

export function bind(ctx, root) {
  root.querySelectorAll("[data-going]").forEach((button) => {
    button.addEventListener("click", () => {
      ctx.state.outings.push({
        activityId: button.dataset.going,
        at: localStamp(now()),
        checkedIn: false,
      });
      ctx.saveState();
      showToast("Have fun! We'll ask how it went.");
      ctx.rerender();
    });
  });
}
