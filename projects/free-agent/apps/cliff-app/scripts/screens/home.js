/*
  scripts/screens/home.js
  What this file is: Cliff's Home screen.
  What it does, top to bottom:
    1. One check-in question about his last outing (when one is waiting).
       After a thumbs-up on a new idea: "Make it one of your regulars?"
       Early in a month, when nothing else is asked: "Pick last month's MVP".
    2. A What's new card after an update (dismissible).
    2b. A "Picked for you" card when John has nudged an idea.
    3. Today, in large print, split Morning / Afternoon.
    4. Six big buttons in a 2 x 3 grid.
    5. Small What's new and Options links.
  Things to Do Now is pinned to the bottom.
*/

import { now, greeting, friendlyTime, localStamp, DAY_NAMES } from "../clock.js";
import { planFor } from "../schedule.js";
import { escapeHtml, thingsToDoNowBar, findItem, showToast, playChime } from "../ui.js";
import { monthKey, countByPlace } from "./stats.js";
import { directionsUrl } from "../places.js";

const ONE_HOUR_MS = 60 * 60 * 1000;

// ---------- Check-in ----------

/**
 * The outing to ask about, if any.
 * Rules: never on first launch; never when John chose "suppress on next
 * startup"; only for outings at least an hour old that are not answered yet.
 */
function pendingCheckIn(ctx) {
  if (ctx.forceCheckIn) {
    return ctx.state.outings.find((outing) => !outing.checkedIn) ?? null;
  }
  if (!ctx.checkInAllowed) return null;
  const cutoff = now().getTime() - ONE_HOUR_MS;
  return (
    ctx.state.outings
      .filter((outing) => !outing.checkedIn && new Date(outing.at).getTime() <= cutoff)
      .sort((a, b) => b.at.localeCompare(a.at))[0] ?? null
  );
}

function checkInCard(ctx, outing) {
  const item = findItem(ctx, outing.activityId);
  if (!item) return "";
  return `
    <section class="card check-in" aria-labelledby="check-in-title">
      <p class="check-in-about">About: <strong>${escapeHtml(item.title)}</strong></p>
      <h2 id="check-in-title" class="check-in-title">Had a good time?<br>Would you go again?</h2>
      <div class="check-in-answers">
        <button class="answer-button answer-yes" data-answer="yes" type="button">
          <span aria-hidden="true">👍</span> Yes
        </button>
        <button class="answer-button answer-no" data-answer="no" type="button">
          <span aria-hidden="true">👎</span> No
        </button>
      </div>
      <button class="text-button" data-answer="skip" type="button">Skip for now</button>
    </section>`;
}

// ---------- "Make it a regular?" (right after a thumbs-up) ----------
// Why ask here: he just said he'd go again, so it's the natural moment, and
// it's one tap. Only for ideas, not things that are already regulars.
let offerRegularFor = null;

function regularOfferCard(ctx) {
  const item = findItem(ctx, offerRegularFor);
  if (!item || ctx.data.profile.activities.some((activity) => activity.id === item.id)) {
    offerRegularFor = null;
    return "";
  }
  return `
    <section class="card check-in" aria-labelledby="regular-title">
      <p class="check-in-about">About: <strong>${escapeHtml(item.title)}</strong></p>
      <h2 id="regular-title" class="check-in-title">Make it one of your regulars?</h2>
      <p class="muted">It moves to Activities, so it's quick to count each visit.</p>
      <div class="check-in-answers">
        <button class="answer-button answer-yes" data-regular="yes" type="button">Yes</button>
        <button class="answer-button answer-no" data-regular="no" type="button">Not now</button>
      </div>
    </section>`;
}

// ---------- Monthly pick-one ----------
// Once a month, one tap: which place did he enjoy most last month?
// Only asked when he went to at least two different places (otherwise
// there is nothing to pick from) and nothing else is being asked.

const MAX_MONTHLY_CHOICES = 4;

function lastMonthDate() {
  const date = now();
  return new Date(date.getFullYear(), date.getMonth() - 1, 1);
}

function pendingMonthlyPick(ctx) {
  const key = monthKey(lastMonthDate());
  if (ctx.state.monthlyPicks.some((pick) => pick.month === key)) return null;
  const counts = countByPlace(ctx.state.outings.filter((outing) => outing.at.startsWith(key)))
    .filter(([id]) => findItem(ctx, id))
    .slice(0, MAX_MONTHLY_CHOICES);
  return counts.length >= 2 ? { key, choices: counts.map(([id]) => findItem(ctx, id)) } : null;
}

function monthlyPickCard(pick) {
  const monthName = lastMonthDate().toLocaleDateString("en-US", { month: "long" });
  return `
    <section class="card check-in" aria-labelledby="monthly-title">
      <p class="reason-label">🏅 ${escapeHtml(monthName)} MVP</p>
      <h2 id="monthly-title" class="check-in-title">Which did you enjoy most?</h2>
      <div class="monthly-choices">
        ${pick.choices
          .map(
            (item) => `
          <button class="action-button action-secondary" type="button" data-monthly="${escapeHtml(item.id)}">
            ${escapeHtml(item.title)}
          </button>`,
          )
          .join("")}
      </div>
      <button class="text-button" data-monthly="" type="button">Skip</button>
    </section>`;
}

// ---------- What's new card ----------

function unseenNote(ctx) {
  const latest = ctx.data.whatsNew[0];
  if (ctx.forceWhatsNew) return latest;
  return latest && !ctx.state.seenWhatsNew.includes(latest.id) ? latest : null;
}

function whatsNewCard(note) {
  return `
    <section class="card whats-new-card" aria-labelledby="whats-new-title">
      <h2 id="whats-new-title">🎉 ${escapeHtml(note.title)}</h2>
      <ul class="bullets">${note.body.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>
      <button class="text-button" data-dismiss-note="${escapeHtml(note.id)}" type="button">Got it</button>
    </section>`;
}

// ---------- Picked for you (nudges from the admin panel) ----------
// Why no name on it: the card is about the idea, not who suggested it.

function pendingNudge(ctx) {
  return (
    (ctx.data.nudges ?? []).find(
      (nudge) => !ctx.state.dismissedNudges.includes(nudge.id) && findItem(ctx, nudge.ideaId),
    ) ?? null
  );
}

function nudgeCard(ctx, nudge) {
  const item = findItem(ctx, nudge.ideaId);
  return `
    <section class="card nudge-card" aria-labelledby="nudge-title">
      <p class="reason-label">📌 Picked for you</p>
      <h2 id="nudge-title" class="pick-title">${escapeHtml(item.title)}</h2>
      <p class="pick-blurb">${escapeHtml(nudge.note || item.blurb)}</p>
      <div class="idea-actions">
        <button class="action-button action-primary" type="button" data-nudge="try">👋 I'll try it</button>
        ${
          item.place
            ? `<a class="action-button action-secondary" target="_blank" rel="noopener"
                  href="${directionsUrl(item.place, ctx.state.settings.mapApp)}">Directions</a>`
            : ""
        }
        <button class="action-button action-quiet" type="button" data-nudge="later">Not now</button>
      </div>
    </section>`;
}

// ---------- Today ----------

function todayColumn(title, entries) {
  const rows = entries.length
    ? entries
        .map(
          (entry) => `
          <li class="today-item">
            <span class="today-item-title">${escapeHtml(entry.item.title)}</span>
            <span class="today-item-when">${
              entry.time ? friendlyTime(entry.time) : escapeHtml(entry.note ?? "Whenever you like")
            }</span>
          </li>`,
        )
        .join("")
    : `<li class="today-empty">Wide open</li>`;
  return `
    <div class="today-column">
      <h3 class="today-column-title">${title}</h3>
      <ul class="today-list">${rows}</ul>
    </div>`;
}

function todayCard(ctx) {
  const date = now();
  const plan = planFor(ctx, date);
  // Why two columns, not a timeline: Cliff thinks in "morning" and
  // "afternoon", and loose plans have no exact time.
  const morning = plan.filter((entry) => entry.block === "morning");
  const afternoon = plan.filter((entry) => entry.block !== "morning");
  return `
    <section class="card today-card" aria-labelledby="today-title">
      <h2 id="today-title" class="today-title">Today · ${DAY_NAMES[date.getDay()]}</h2>
      <div class="today-columns">
        ${todayColumn("Morning", morning)}
        ${todayColumn("Afternoon", afternoon)}
      </div>
    </section>`;
}

// ---------- Button grid ----------

const GRID_BUTTONS = [
  { href: "#my-week", icon: "📅", label: "My Week" },
  { href: "#activities", icon: "🏅", label: "Activities" },
  { href: "#ideas", icon: "💡", label: "Ideas" },
  { href: "#map", icon: "🗺️", label: "Map" },
  { href: "#feedback", icon: "💬", label: "Feedback" },
  { href: "#stats", icon: "📊", label: "Stats" },
];

function buttonGrid() {
  return `
    <nav class="button-grid" aria-label="Sections">
      ${GRID_BUTTONS.map(
        (button) => `
        <a class="grid-button" href="${button.href}">
          <span class="grid-button-icon" aria-hidden="true">${button.icon}</span>
          <span class="grid-button-label">${button.label}</span>
        </a>`,
      ).join("")}
    </nav>`;
}

// ---------- Screen ----------

export function render(ctx) {
  const outing = pendingCheckIn(ctx);
  // One question at a time: check-in, then the regular offer, then the monthly pick.
  const offer = !outing && offerRegularFor ? regularOfferCard(ctx) : "";
  const monthly = !outing && !offer && ctx.checkInAllowed ? pendingMonthlyPick(ctx) : null;
  const note = unseenNote(ctx);
  const nudge = pendingNudge(ctx);
  const date = now();
  return `
    <header class="home-header">
      <img class="home-logo" src="images/logo.png" alt="" width="64" height="64">
      <div>
        <p class="home-greeting">${greeting(date)}, Cliff</p>
        <p class="home-date">${date.toLocaleDateString("en-US", { month: "long", day: "numeric" })}</p>
      </div>
    </header>
    ${outing ? checkInCard(ctx, outing) : ""}
    ${offer}
    ${monthly ? monthlyPickCard(monthly) : ""}
    ${note ? whatsNewCard(note) : ""}
    ${nudge ? nudgeCard(ctx, nudge) : ""}
    ${todayCard(ctx)}
    ${buttonGrid()}
    <p class="small-links">
      <a href="#whats-new">What's new</a>
      <span aria-hidden="true">·</span>
      <a href="#options">Options</a>
    </p>
    ${thingsToDoNowBar()}`;
}

export function bind(ctx, root) {
  // Check-in answers
  root.querySelectorAll("[data-answer]").forEach((button) => {
    button.addEventListener("click", () => {
      const outing = pendingCheckIn(ctx);
      const answer = button.dataset.answer;
      ctx.forceCheckIn = false;
      if (!outing) return ctx.rerender();
      if (answer === "skip") {
        // Why not mark it answered: a skipped check-in can be asked next time.
        ctx.checkInAllowed = false;
      } else {
        ctx.state.ratings.push({
          activityId: outing.activityId,
          liked: answer === "yes",
          at: localStamp(now()),
        });
        outing.checkedIn = true;
        if (answer === "yes" && ctx.data.ideas.some((idea) => idea.id === outing.activityId)) {
          offerRegularFor = outing.activityId;
        }
        ctx.saveState();
        showToast(
          answer === "yes" ? "Great! We'll suggest it again." : "Got it. Thanks for telling us.",
        );
      }
      ctx.rerender();
    });
  });

  // "Make it one of your regulars?"
  root.querySelectorAll("[data-regular]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.regular === "yes" && offerRegularFor) {
        ctx.state.regulars.push({ id: offerRegularFor, since: localStamp(now()) });
        ctx.refreshRegulars();
        ctx.saveState();
        playChime(ctx);
        showToast("Added to your Activities 🏅");
      }
      offerRegularFor = null;
      ctx.rerender();
    });
  });

  // Monthly MVP pick (an empty value means Skip, which is remembered too)
  root.querySelectorAll("[data-monthly]").forEach((button) => {
    button.addEventListener("click", () => {
      const pick = pendingMonthlyPick(ctx);
      if (!pick) return ctx.rerender();
      ctx.state.monthlyPicks.push({
        month: pick.key,
        activityId: button.dataset.monthly || null,
        at: localStamp(now()),
      });
      ctx.saveState();
      if (button.dataset.monthly) showToast("Great pick! 🏅");
      ctx.rerender();
    });
  });

  // Picked for you: "I'll try it" logs an outing (check-in asks later)
  root.querySelectorAll("[data-nudge]").forEach((button) => {
    button.addEventListener("click", () => {
      const nudge = pendingNudge(ctx);
      if (!nudge) return;
      if (button.dataset.nudge === "try") {
        ctx.state.outings.push({
          activityId: nudge.ideaId,
          at: localStamp(now()),
          checkedIn: false,
        });
        showToast("Have fun! We'll ask how it went.");
      }
      ctx.state.dismissedNudges.push(nudge.id);
      ctx.saveState();
      ctx.rerender();
    });
  });

  // Dismiss What's new
  root.querySelectorAll("[data-dismiss-note]").forEach((button) => {
    button.addEventListener("click", () => {
      ctx.forceWhatsNew = false;
      if (!ctx.state.seenWhatsNew.includes(button.dataset.dismissNote)) {
        ctx.state.seenWhatsNew.push(button.dataset.dismissNote);
      }
      ctx.saveState();
      ctx.rerender();
    });
  });
}
