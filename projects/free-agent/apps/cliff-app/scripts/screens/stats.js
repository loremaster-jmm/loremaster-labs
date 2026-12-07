/*
  scripts/screens/stats.js
  What this file is: the Stats screen, Cliff's "season scorecard".
  What it does:
    1. Big headline: how many times he got out this month (and last month).
    2. Scorecard: each place this month, how many times, and his thumbs.
    3. His MVP: the place he went most this month.
    4. Milestone badges, styled like trading cards, earned over all time.
  What counts as "got out": every outing logged, either "Try it" on the
  Ideas screen or "I went today" on the Activities screen.
*/

import { now } from "../clock.js";
import { escapeHtml, backButton, findItem } from "../ui.js";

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
];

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
  return latest.liked ? "👍" : "👎";
}

// ---------- Pieces ----------

function headline(thisMonth, lastMonth, monthName) {
  const times = thisMonth === 1 ? "time" : "times";
  let compare = "";
  if (lastMonth > 0) {
    compare =
      thisMonth > lastMonth ? `Up from ${lastMonth} last month. 📈` : `Last month: ${lastMonth}.`;
  }
  return `
    <section class="card stats-headline" aria-labelledby="stats-number">
      <p class="reason-label">${escapeHtml(monthName)}</p>
      <p id="stats-number" class="stats-number">${thisMonth}</p>
      <p class="stats-caption">${thisMonth === 0 ? "Your season starts with one outing." : `You got out ${thisMonth} ${times} this month!`}</p>
      ${compare ? `<p class="muted">${compare}</p>` : ""}
    </section>`;
}

function scorecard(ctx, counts) {
  if (counts.length === 0) return "";
  const rows = counts
    .map(([id, count]) => {
      const item = findItem(ctx, id);
      const name = item?.title ?? "Somewhere new";
      return `
        <li class="score-row">
          <span class="score-name">${escapeHtml(name)}</span>
          <span class="score-thumb" aria-label="Your rating">${latestThumb(ctx, id)}</span>
          <span class="score-count">${count}×</span>
        </li>`;
    })
    .join("");
  return `
    <section class="card" aria-labelledby="score-title">
      <h2 id="score-title" class="saved-title">This month's scorecard</h2>
      <ul class="score-list">${rows}</ul>
    </section>`;
}

function mvp(ctx, counts) {
  if (counts.length === 0) return "";
  const [id, count] = counts[0];
  const item = findItem(ctx, id);
  if (!item) return "";
  return `
    <section class="card stats-mvp">
      <p class="reason-label">🏅 This month's MVP</p>
      <h2 class="pick-title">${escapeHtml(item.title)}</h2>
      <p class="muted">${count} ${count === 1 ? "visit" : "visits"}</p>
    </section>`;
}

function badgeShelf(ctx) {
  const total = ctx.state.outings.length;
  const tried = newThingsTried(ctx);
  const cards = BADGES.map((badge) => {
    const earned = badge.outings ? total >= badge.outings : tried >= badge.newThings;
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
  return `
    ${backButton()}
    <h1 class="screen-title"><span aria-hidden="true">📊</span> Stats</h1>
    ${headline(thisMonth.length, lastMonth.length, monthName)}
    ${mvp(ctx, counts)}
    ${scorecard(ctx, counts)}
    ${badgeShelf(ctx)}`;
}

// Exported for tests and the admin panel's monthly summary.
export { countByPlace, monthKey, BADGES };
