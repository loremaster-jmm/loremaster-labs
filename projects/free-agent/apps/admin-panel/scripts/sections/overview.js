/*
  scripts/sections/overview.js
  What this file is: the Overview section, "how is Cliff doing?".
  What it shows: when the app was last used, outings this month and last,
  his most-visited places, thumbs up and down, saved and removed ideas,
  and the ideas he keeps skipping.
*/

import { escapeHtml } from "../../../cliff-app/scripts/ui.js";
import { countByPlace, monthKey } from "../../../cliff-app/scripts/screens/stats.js";
import { allIdeas, titleOf } from "../ideas-list.js";

function when(iso) {
  if (!iso) return "never";
  return new Date(iso).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function tile(number, label) {
  return `<div class="tile"><span class="tile-number">${number}</span><span class="tile-label">${escapeHtml(label)}</span></div>`;
}

function list(items, empty) {
  if (items.length === 0) return `<p class="hint">${escapeHtml(empty)}</p>`;
  return `<ul class="plain-list">${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
}

export function render(ctx) {
  const { state } = ctx;
  if (!state) {
    return `<section class="card"><h2>No taps yet</h2>
      <p>Cliff hasn't opened the app while signed in. His numbers appear here after his first visit.</p></section>`;
  }
  const today = new Date();
  const thisKey = monthKey(today);
  const lastKey = monthKey(new Date(today.getFullYear(), today.getMonth() - 1, 1));
  // Demo stories happen in the future; use the story's own month there.
  const key = ctx.backend.isDemo ? ctx.data.scenario.now.slice(0, 7) : thisKey;
  const prevKey = ctx.backend.isDemo
    ? monthKey(new Date(Number(key.slice(0, 4)), Number(key.slice(5)) - 2, 1))
    : lastKey;

  const thisMonth = state.outings.filter((outing) => outing.at.startsWith(key));
  const lastMonth = state.outings.filter((outing) => outing.at.startsWith(prevKey));
  const ideas = allIdeas(ctx);
  const name = (id) => escapeHtml(titleOf(ctx, ideas, id));

  const top = countByPlace(thisMonth).map(([id, count]) => `${name(id)} <b>${count}×</b>`);
  const liked = state.ratings
    .filter((rating) => rating.liked)
    .map((rating) => name(rating.activityId));
  const disliked = state.ratings
    .filter((rating) => !rating.liked)
    .map((rating) => name(rating.activityId));
  const skipped = Object.entries(state.ideaSkips ?? {})
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => `${name(id)}: skipped ${count}×`);

  return `
    <p class="hint">Last used: <b>${escapeHtml(when(ctx.stateUpdatedAt))}</b></p>
    <div class="tiles">
      ${tile(thisMonth.length, "outings this month")}
      ${tile(lastMonth.length, "last month")}
      ${tile(state.outings.length, "all time")}
      ${tile((state.feedback ?? []).length, "feedback notes")}
    </div>
    <div class="columns">
      <section class="card"><h2>Most visited this month</h2>${list(top, "No outings yet this month.")}</section>
      <section class="card"><h2>👍 Would go again</h2>${list([...new Set(liked)], "No thumbs up yet.")}</section>
      <section class="card"><h2>👎 Not for him</h2>${list([...new Set(disliked)], "None so far.")}</section>
      <section class="card"><h2>Saved</h2>${list((state.favorites ?? []).map(name), "Nothing saved.")}</section>
      <section class="card"><h2>On his Calendar</h2>${list(
        (state.planned ?? [])
          .filter((plan) => !plan.logged)
          .sort((a, b) => a.date.localeCompare(b.date))
          .map(
            (plan) =>
              `${escapeHtml(plan.date)} ${escapeHtml(plan.block)}: ${name(plan.activityId)}`,
          ),
        "Nothing added.",
      )}</section>
      <section class="card"><h2>Keeps skipping</h2>${list(skipped, "Nothing skipped.")}</section>
      <section class="card"><h2>Removed by Cliff</h2>
        ${list(
          state.retiredIdeas.map((entry) => name(entry.id)),
          "Nothing removed.",
        )}
        <p class="hint">Restore them on the <a href="#ideas">Ideas</a> tab.</p></section>
    </div>`;
}
