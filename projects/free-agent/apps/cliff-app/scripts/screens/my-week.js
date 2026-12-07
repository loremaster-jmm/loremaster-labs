/*
  scripts/screens/my-week.js
  What this file is: the My Week screen.
  What it does: lists the next seven days with Cliff's fixed plans (things
  with a set day and time, like a weekly card game). Easy, flexible plans
  live on the Loose tab instead.
*/

import { now, addDays, friendlyTime, DAY_NAMES } from "../clock.js";
import { planFor } from "../schedule.js";
import { escapeHtml, backButton, thingsToDoNowBar } from "../ui.js";

function dayRow(ctx, date, index) {
  const fixed = planFor(ctx, date).filter((entry) => entry.kind === "fixed");
  const name = index === 0 ? "Today" : index === 1 ? "Tomorrow" : DAY_NAMES[date.getDay()];
  const items = fixed.length
    ? fixed
        .map(
          (entry) => `
          <li class="week-item">
            <span class="week-item-time">${entry.time ? friendlyTime(entry.time) : ""}</span>
            <span class="week-item-title">${escapeHtml(entry.item.title)}</span>
          </li>`,
        )
        .join("")
    : `<li class="week-empty">Nothing fixed</li>`;
  return `
    <li class="week-day${index === 0 ? " is-today" : ""}">
      <h3 class="week-day-name">${name}</h3>
      <ul class="week-items">${items}</ul>
    </li>`;
}

export function render(ctx) {
  const start = now();
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const hasAnyPlans = ctx.data.profile.myWeek.length > 0;
  return `
    ${backButton()}
    <h1 class="screen-title">My Week</h1>
    ${
      hasAnyPlans
        ? ""
        : `<p class="card empty-note">No regular plans yet, and that's fine.
             When something becomes a weekly habit, it will show up here.
             For easy, no-pressure time, see the <a href="#loose">Loose tab</a>.</p>`
    }
    <ol class="week-list">${days.map((date, index) => dayRow(ctx, date, index)).join("")}</ol>
    <p class="small-links"><a href="#loose">Open the Loose tab ›</a></p>
    ${thingsToDoNowBar()}`;
}
