/*
  scripts/sections/summary.js
  What this file is: the Summary section, John's weekly and monthly report.
  What it does: for one week (Monday to Sunday) or one month, shows:
    - outings, different places, new things tried, check-in answers,
      and the change from the period before
    - his week-in-a-row streak and days since his last outing
    - each place he went, how often, and his latest thumbs
    - which days and times of day he goes out
    - new regulars, removed ideas, his monthly MVP pick
    - his feedback notes from that period, word for word
    - "Worth a look": short notes on anything that may need John
  Arrows move to the period before or after. "Copy as text" puts the whole
  report on the clipboard, ready to paste into a chat.
  Nothing here asks Cliff for anything: it only reads taps he already made.
*/

import { escapeHtml } from "../../../cliff-app/scripts/ui.js";
// Why a namespace import: streaks() arrives with the Cliff-app update; until
// then the streak tile shows a dash instead of breaking the panel.
import * as stats from "../../../cliff-app/scripts/screens/stats.js";
import { DAY_NAMES, blockOf } from "../../../cliff-app/scripts/clock.js";
import { FEEDBACK_CHIPS } from "../../../cliff-app/scripts/screens/feedback.js";
import { allIdeas, titleOf } from "../ideas-list.js";

/** "too-much" becomes "😮‍💨 Too much". */
function chipLabel(id) {
  const chip = FEEDBACK_CHIPS.find((entry) => entry.id === id);
  return chip ? `${chip.icon} ${chip.label}` : "Note";
}

const DAY_MS = 24 * 60 * 60 * 1000;
const QUIET_DAYS = 7;
const BLOCK_NAMES = {
  morning: "Morning",
  midday: "Midday",
  afternoon: "Afternoon",
  evening: "Evening",
};
// Monday first, matching how the week is counted.
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

// Which view is showing: "week" or "month", and how many periods back (0 = current).
const view = { kind: "week", back: 0 };

// ---------- Periods ----------

/** "Today" for the report: the real date, or the demo story's date. */
function today(ctx) {
  return ctx.backend.isDemo ? new Date(ctx.data.scenario.now) : new Date();
}

/** Start (inclusive) and end (exclusive) of a week or month, plus a label. */
function periodFor(kind, back, date) {
  if (kind === "month") {
    const start = new Date(date.getFullYear(), date.getMonth() - back, 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    return {
      start,
      end,
      label: start.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    };
  }
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) - 7 * back);
  const end = new Date(monday);
  end.setDate(end.getDate() + 7);
  const sunday = new Date(end.getTime() - DAY_MS);
  const short = (day) => day.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return { start: monday, end, label: `Week of ${short(monday)} to ${short(sunday)}` };
}

/** Entries whose time stamp (field) falls inside a period. */
function within(entries, field, period) {
  return (entries ?? []).filter((entry) => {
    const at = new Date(entry[field]);
    return at >= period.start && at < period.end;
  });
}

// ---------- Working out the numbers ----------

/** Everything the report shows, for one period. Plain data, no HTML. */
export function buildSummary(ctx, kind, back) {
  const { state } = ctx;
  const date = today(ctx);
  const period = periodFor(kind, back, date);
  const before = periodFor(kind, back + 1, date);
  const ideas = allIdeas(ctx);
  const name = (id) => titleOf(ctx, ideas, id);

  const outings = within(state.outings, "at", period);
  const earlier = state.outings.filter((outing) => new Date(outing.at) < period.start);
  const seenBefore = new Set(earlier.map((outing) => outing.activityId));
  const newThings = [...new Set(outings.map((outing) => outing.activityId))].filter(
    (id) => !seenBefore.has(id),
  );
  const ratings = within(state.ratings, "at", period);
  const latestThumb = (id) =>
    state.ratings
      .filter((rating) => rating.activityId === id)
      .sort((a, b) => b.at.localeCompare(a.at))[0];

  const byDay = WEEK_ORDER.map((day) => ({
    label: DAY_NAMES[day].slice(0, 3),
    count: outings.filter((outing) => new Date(outing.at).getDay() === day).length,
  }));
  const byBlock = Object.entries(BLOCK_NAMES).map(([id, label]) => ({
    label,
    count: outings.filter((outing) => blockOf(new Date(outing.at)) === id).length,
  }));

  const last = [...state.outings].sort((a, b) => b.at.localeCompare(a.at))[0];
  const daysSinceLast = last ? Math.floor((date - new Date(last.at)) / DAY_MS) : null;
  const monthKeyOf = `${period.start.getFullYear()}-${String(period.start.getMonth() + 1).padStart(2, "0")}`;
  const mvpPick =
    kind === "month"
      ? (state.monthlyPicks ?? []).find((pick) => pick.month === monthKeyOf)
      : undefined;

  const summary = {
    kind,
    label: period.label,
    isCurrent: back === 0,
    outings: outings.length,
    outingsBefore: within(state.outings, "at", before).length,
    places: stats.countByPlace(outings).map(([id, count]) => ({
      name: name(id),
      count,
      thumb: latestThumb(id) ? (latestThumb(id).liked ? "👍" : "👎") : "",
    })),
    newThings: newThings.map(name),
    thumbsUp: ratings.filter((rating) => rating.liked).map((rating) => name(rating.activityId)),
    thumbsDown: ratings.filter((rating) => !rating.liked).map((rating) => name(rating.activityId)),
    unanswered: outings.filter((outing) => !outing.checkedIn).length,
    byDay,
    byBlock,
    streak: stats.streaks ? stats.streaks(state.outings, date).current : null,
    daysSinceLast,
    newRegulars: within(state.regulars, "since", period).map((entry) => name(entry.id)),
    removed: within(state.retiredIdeas, "at", period).map((entry) => name(entry.id)),
    mvpPick: mvpPick ? (mvpPick.activityId ? name(mvpPick.activityId) : "skipped") : null,
    feedback: within(state.feedback, "at", period),
  };
  summary.notes = worthALook(ctx, summary);
  return summary;
}

/** Short notes on anything John may want to act on. */
function worthALook(ctx, summary) {
  const notes = [];
  if (summary.isCurrent && summary.daysSinceLast !== null && summary.daysSinceLast >= QUIET_DAYS) {
    notes.push(
      `No outing logged for ${summary.daysSinceLast} days. A nudge on the Ideas tab might help.`,
    );
  }
  if (summary.outingsBefore > 0 && summary.outings < summary.outingsBefore / 2) {
    notes.push(`Outings dropped from ${summary.outingsBefore} to ${summary.outings}.`);
  }
  summary.thumbsDown.forEach((place) =>
    notes.push(`He wouldn't go back to ${place}. Consider hiding it.`),
  );
  const skipCounts = Object.entries(ctx.state.ideaSkips ?? {}).filter(([, count]) => count === 2);
  if (skipCounts.length) {
    notes.push(
      `${skipCounts.length} idea${skipCounts.length === 1 ? " is" : "s are"} one skip away from the "stop showing?" question.`,
    );
  }
  if (summary.unanswered > 2) {
    notes.push(`${summary.unanswered} outings still wait for a check-in answer.`);
  }
  if (
    summary.feedback.some((note) => note.chip === "something-wrong" || note.chip === "too-much")
  ) {
    notes.push("He left feedback that may need a change. See below.");
  }
  return notes;
}

// ---------- Plain text (for Copy as text) ----------

export function summaryText(summary) {
  const lines = [
    `Free Agent ${summary.kind === "week" ? "weekly" : "monthly"} summary: ${summary.label}`,
  ];
  lines.push(
    `Outings: ${summary.outings} (before: ${summary.outingsBefore}) · Places: ${summary.places.length} · New things: ${summary.newThings.length}`,
  );
  lines.push(
    `Streak: ${summary.streak ?? "?"} week(s) in a row` +
      (summary.daysSinceLast === null ? "" : ` · Last outing: ${summary.daysSinceLast} day(s) ago`),
  );
  if (summary.places.length) {
    lines.push("Where he went:");
    summary.places.forEach((place) =>
      lines.push(`- ${place.name}: ${place.count}x ${place.thumb}`.trimEnd()),
    );
  }
  if (summary.newThings.length) lines.push(`First visits: ${summary.newThings.join(", ")}`);
  if (summary.thumbsUp.length) lines.push(`Would go again: ${summary.thumbsUp.join(", ")}`);
  if (summary.thumbsDown.length) lines.push(`Not again: ${summary.thumbsDown.join(", ")}`);
  if (summary.newRegulars.length) lines.push(`New regulars: ${summary.newRegulars.join(", ")}`);
  if (summary.removed.length) lines.push(`Removed ideas: ${summary.removed.join(", ")}`);
  if (summary.mvpPick) lines.push(`His MVP pick: ${summary.mvpPick}`);
  lines.push(`Days out: ${summary.byDay.map((day) => `${day.label} ${day.count}`).join(", ")}`);
  lines.push(
    `Time of day: ${summary.byBlock.map((block) => `${block.label} ${block.count}`).join(", ")}`,
  );
  summary.feedback.forEach((note) =>
    lines.push(`Feedback (${chipLabel(note.chip)}): ${note.text || "(no words)"}`),
  );
  summary.notes.forEach((note) => lines.push(`Worth a look: ${note}`));
  return lines.join("\n");
}

// ---------- Drawing ----------

function tile(number, label) {
  return `<div class="tile"><span class="tile-number">${escapeHtml(number)}</span><span class="tile-label">${escapeHtml(label)}</span></div>`;
}

function list(items, empty) {
  if (items.length === 0) return `<p class="hint">${escapeHtml(empty)}</p>`;
  return `<ul class="plain-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

/** A row of counts with a simple bar for each (days or times of day). */
function countRows(rows) {
  const most = Math.max(1, ...rows.map((row) => row.count));
  return `<ul class="count-rows">${rows
    .map(
      (row) => `<li>
        <span class="count-label">${escapeHtml(row.label)}</span>
        <span class="count-bar"><span style="width:${(row.count / most) * 100}%"></span></span>
        <span class="count-number">${row.count}</span>
      </li>`,
    )
    .join("")}</ul>`;
}

function change(now, before) {
  if (before === 0) return now === 0 ? "" : "first outings in a while";
  const diff = now - before;
  if (diff === 0) return "same as before";
  return `${diff > 0 ? "up" : "down"} ${Math.abs(diff)} from ${before}`;
}

export function render(ctx) {
  if (!ctx.state) {
    return `<section class="card"><h2>No taps yet</h2>
      <p>The summary fills in once Cliff has used the app while signed in.</p></section>`;
  }
  const summary = buildSummary(ctx, view.kind, view.back);
  const kindButton = (kind, label) =>
    `<button type="button" class="chip-toggle" data-kind="${kind}" aria-pressed="${view.kind === kind}">${label}</button>`;

  return `
    <div class="row wrap summary-controls">
      ${kindButton("week", "Weekly")}
      ${kindButton("month", "Monthly")}
      <button type="button" class="link-button" data-step="1" aria-label="Earlier">‹ Earlier</button>
      <b>${escapeHtml(summary.label)}</b>
      <button type="button" class="link-button" data-step="-1" ${summary.isCurrent ? "disabled" : ""} aria-label="Later">Later ›</button>
      <button type="button" class="button secondary" data-copy>Copy as text</button>
    </div>
    <div class="tiles">
      ${tile(summary.outings, `outings (${change(summary.outings, summary.outingsBefore)})`)}
      ${tile(summary.places.length, "different places")}
      ${tile(summary.newThings.length, "new things tried")}
      ${tile(summary.streak === null ? "–" : `${summary.streak} wk`, "streak, weeks in a row")}
      ${tile(summary.daysSinceLast ?? "–", "days since last outing")}
    </div>
    ${
      summary.notes.length
        ? `<section class="card worth-a-look"><h2>Worth a look</h2>${list(summary.notes, "")}</section>`
        : ""
    }
    <div class="columns">
      <section class="card"><h2>Where he went</h2>${list(
        summary.places.map((place) => `${place.name}: ${place.count}× ${place.thumb}`.trim()),
        "No outings in this period.",
      )}</section>
      <section class="card"><h2>Days out</h2>${countRows(summary.byDay)}</section>
      <section class="card"><h2>Time of day</h2>${countRows(summary.byBlock)}</section>
      <section class="card"><h2>Check-ins</h2>
        ${list(
          [
            ...summary.thumbsUp.map((place) => `👍 ${place}`),
            ...summary.thumbsDown.map((place) => `👎 ${place}`),
          ],
          "No check-in answers in this period.",
        )}
        ${summary.unanswered ? `<p class="hint">${summary.unanswered} not answered yet.</p>` : ""}
      </section>
      <section class="card"><h2>Changes he made</h2>${list(
        [
          ...summary.newThings.map((place) => `First visit: ${place}`),
          ...summary.newRegulars.map((place) => `New regular: ${place}`),
          ...summary.removed.map((place) => `Removed: ${place}`),
          ...(summary.mvpPick ? [`MVP pick: ${summary.mvpPick}`] : []),
        ],
        "Nothing new.",
      )}</section>
      <section class="card"><h2>His feedback</h2>${
        summary.feedback.length
          ? summary.feedback
              .map(
                (note) =>
                  `<p class="chip">${escapeHtml(chipLabel(note.chip))}</p>${note.text ? `<blockquote>${escapeHtml(note.text)}</blockquote>` : ""}`,
              )
              .join("")
          : `<p class="hint">No notes in this period.</p>`
      }</section>
    </div>`;
}

export function bind(ctx, root) {
  root.querySelectorAll("[data-kind]").forEach((button) =>
    button.addEventListener("click", () => {
      view.kind = button.dataset.kind;
      view.back = 0;
      ctx.rerender();
    }),
  );
  root.querySelectorAll("[data-step]").forEach((button) =>
    button.addEventListener("click", () => {
      view.back = Math.max(0, view.back + Number(button.dataset.step));
      ctx.rerender();
    }),
  );
  root.querySelector("[data-copy]")?.addEventListener("click", async () => {
    const text = summaryText(buildSummary(ctx, view.kind, view.back));
    try {
      await navigator.clipboard.writeText(text);
      ctx.showSaved("Copied. Paste it anywhere.");
    } catch {
      ctx.showSaved("Couldn't copy. Your browser blocked it.");
    }
  });
}
