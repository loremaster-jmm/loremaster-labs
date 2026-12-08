/*
  scripts/screens/stats.js
  What this file is: the Stats screen, Cliff's "season scorecard".
  What it does:
    1. Big headline: how many times he got out this month (and last month).
    2. Scorecard: each place this month, how many times, and his thumbs.
    3. His MVP: the place he went most this month.
    4. Streak: weeks in a row with at least one outing.
    5. Milestone badges, styled like trading cards, earned over all time.
  What counts as "got out": every outing logged, either "Try it" on the
  Ideas screen or "I went today" on the Activities screen.
*/

import { now } from "../clock.js";
import { escapeHtml, masthead, thingsToDoNowBar, findItem } from "../ui.js";
import { bindPlaceActions } from "../components/place-card.js";
import { icon } from "../components/icons.js";

// ---------- Badges ----------
// Why these steps: an early win (1) keeps it fun, then a steady climb.
// "New things" counts different ideas tried, not repeats.
const BADGES = [
  { id: "rookie", icon: "🧢", title: "Rookie", text: "First outing", outings: 1 },
  { id: "starter", icon: "🏃", title: "Starter", text: "5 outings", outings: 5 },
  { id: "all-star", icon: "⭐", title: "All-Star", text: "10 outings", outings: 10 },
  { id: "explorer", icon: "🧭", title: "Explorer", text: "3 new things tried", newThings: 3 },
  { id: "veteran", icon: "🏆", title: "Veteran", text: "25 outings", outings: 25 },
  { id: "hall-of-fame", icon: "🎖️", title: "Hall of Fame", text: "50 outings", outings: 50 },
  // Streak badges count weeks in a row with at least one outing (best ever).
  { id: "hot-streak", icon: "🔥", title: "Hot Streak", text: "4 weeks in a row", weeks: 4 },
  { id: "iron-man", icon: "🦾", title: "Iron Man", text: "12 weeks in a row", weeks: 12 },
];

// ---------- Streaks ----------
// A week runs Monday to Sunday. Why weeks, not days: "got out at least once
// this week" is a friendly goal; a daily streak would feel like a chore.

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Monday 00:00 of the week a date falls in, as a number (ms). */
function weekStart(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday.getTime();
}

/** Weeks (as Monday ms) that have at least one outing. */
function activeWeeks(outings) {
  return new Set(outings.map((outing) => weekStart(new Date(outing.at))));
}

/**
 * Current streak and best streak, in weeks.
 * Why this week doesn't break it: the week isn't over yet, so the current
 * streak counts back from last week when this week has no outing so far.
 */
function streaks(outings, date) {
  const weeks = activeWeeks(outings);
  let cursor = weekStart(date);
  if (!weeks.has(cursor)) cursor -= WEEK_MS;
  let current = 0;
  // Why step back half a week and snap to Monday: a week that crosses a
  // clock change is not exactly 7 x 24 hours long.
  while (weeks.has(cursor)) {
    current += 1;
    cursor = weekStart(new Date(cursor - WEEK_MS / 2));
  }
  let best = 0;
  let run = 0;
  let previous = null;
  [...weeks]
    .sort((a, b) => a - b)
    .forEach((week) => {
      const gap = previous === null ? null : Math.round((week - previous) / WEEK_MS);
      run = gap === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      previous = week;
    });
  return { current, best };
}

// ---------- Counting ----------

/** "2027-02" for a date. */
function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function outingsIn(ctx, key) {
  return ctx.state.outings.filter((outing) => outing.at.startsWith(key));
}

/** { activityId: count }, most visited first. */
function countByPlace(outings) {
  const counts = new Map();
  outings.forEach((outing) => {
    counts.set(outing.activityId, (counts.get(outing.activityId) ?? 0) + 1);
  });
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

/** Different ideas (not regulars) he has tried, all time. */
function newThingsTried(ctx) {
  const regularIds = ctx.data.profile.activities.map((item) => item.id);
  return new Set(
    ctx.state.outings.map((outing) => outing.activityId).filter((id) => !regularIds.includes(id)),
  ).size;
}

function latestThumb(ctx, id) {
  const latest = ctx.state.ratings
    .filter((rating) => rating.activityId === id)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  if (!latest) return "";
  return latest.liked ? "Would go again" : "Not for you";
}

// ---------- Pieces ----------

function headline(thisMonth, lastMonth, monthName, streak) {
  const times = thisMonth === 1 ? "time" : "times";
  let compare = "";
  if (lastMonth > 0) {
    compare =
      thisMonth > lastMonth ? `Up from ${lastMonth} last month.` : `Last month: ${lastMonth}.`;
  }
  return `
    <section class="card stats-headline" aria-labelledby="stats-number">
      <p class="reason-label">${escapeHtml(monthName)}</p>
      <p id="stats-number" class="stats-number">${thisMonth}</p>
      <p class="stats-caption">${thisMonth === 0 ? "Your season starts with one outing." : `You got out ${thisMonth} ${times} this month!`}</p>
      ${compare ? `<p class="muted">${compare}</p>` : ""}
      ${streak >= 2 ? `<p class="stats-streak">${streak} weeks in a row</p>` : ""}
    </section>`;
}

function scorecard(ctx, counts) {
  if (counts.length === 0) return "";
  const top = counts[0][1];
  const rows = counts
    .map(([id, count]) => {
      const item = findItem(ctx, id);
      const name = item?.title ?? "Somewhere new";
      const thumb = latestThumb(ctx, id);
      const inside = `
          <span><b>${escapeHtml(name)}</b>${thumb ? `<small>${escapeHtml(thumb)}</small>` : ""}
            <span class="score-bar"><i style="width:${Math.round((count / top) * 100)}%"></i></span></span>
          <span class="score-count">${count}</span>`;
      // Why a button only when the place still exists: it opens its card.
      return item
        ? `<button class="list-row" type="button" data-open-place="${escapeHtml(id)}">${inside}${icon("next")}</button>`
        : `<div class="list-row">${inside}</div>`;
    })
    .join("");
  return `
    <section aria-labelledby="score-title">
      <h2 id="score-title" class="section-title">This month's scorecard</h2>
      <div class="list">${rows}</div>
    </section>`;
}

function mvp(ctx, counts) {
  if (counts.length === 0) return "";
  const [id, count] = counts[0];
  const item = findItem(ctx, id);
  if (!item) return "";
  return `
    <button class="card stats-mvp" type="button" data-open-place="${escapeHtml(id)}">
      <span class="place-label">This month's MVP</span>
      <span class="place-name">${escapeHtml(item.title)}</span>
      <span class="muted">${count} ${count === 1 ? "visit" : "visits"}</span>
    </button>`;
}

/** True once a badge's goal is met. */
function isEarned(badge, totals) {
  if (badge.outings) return totals.outings >= badge.outings;
  if (badge.weeks) return totals.bestStreak >= badge.weeks;
  return totals.newThings >= badge.newThings;
}

function badgeShelf(ctx, bestStreak) {
  const total = ctx.state.outings.length;
  const totals = { outings: total, newThings: newThingsTried(ctx), bestStreak };
  const cards = BADGES.map((badge) => {
    const earned = isEarned(badge, totals);
    return `
      <li class="badge-card ${earned ? "earned" : "locked"}">
        <span class="badge-icon" aria-hidden="true">${earned ? badge.icon : "🔒"}</span>
        <span class="badge-title">${escapeHtml(badge.title)}</span>
        <span class="badge-text">${escapeHtml(badge.text)}</span>
        <span class="visually-hidden">${earned ? "Earned" : "Not earned yet"}</span>
      </li>`;
  }).join("");
  return `
    <section aria-labelledby="badges-title">
      <h2 id="badges-title" class="saved-title">Your card collection</h2>
      <p class="muted">${total} ${total === 1 ? "outing" : "outings"} all time</p>
      <ul class="badge-shelf">${cards}</ul>
    </section>`;
}

// ---------- Screen ----------

export function render(ctx) {
  const date = now();
  const lastMonthDate = new Date(date.getFullYear(), date.getMonth() - 1, 1);
  const thisMonth = outingsIn(ctx, monthKey(date));
  const lastMonth = outingsIn(ctx, monthKey(lastMonthDate));
  const counts = countByPlace(thisMonth);
  const monthName = date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const streak = streaks(ctx.state.outings, date);
  return `
    ${masthead({ title: "Your stats", subtitle: "How the season is going" })}
    ${headline(thisMonth.length, lastMonth.length, monthName, streak.current)}
    ${mvp(ctx, counts)}
    ${scorecard(ctx, counts)}
    ${badgeShelf(ctx, streak.best)}
    ${thingsToDoNowBar()}`;
}

export function bind(ctx, root) {
  bindPlaceActions(ctx, root);
}

// Exported for tests and the admin panel's monthly summary.
export { countByPlace, monthKey, streaks, BADGES };
