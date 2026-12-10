/*
  scripts/screens/home.js
  What this file is: Cliff's Home screen.
  What it does, top to bottom:
    0. The masthead (logo, greeting, date).
    1. One check-in question about his last outing (when one is waiting).
       After a thumbs-up on a new idea: "Make it one of your regulars?"
       Early in a month, when nothing else is asked: "Pick last month's MVP".
    2. A What's new card after an update (dismissible).
    3. Today, in large print, split Morning / Later today, with a line of
       weather. Tapping it opens the Calendar.
    4. The action bar: six buttons to get around.
    4b. A "Picked for you" card when John has nudged an idea (the same
        place card used everywhere). Why below the buttons: getting around
        should never need scrolling past a suggestion.
    4c. A road trip countdown when a trip is on the Calendar soon.
    4d. Sports talk of the day: one question, answer behind a tap.
    5. Small What's new and Options links, and the welcome tip.
  Things to Do Now is pinned to the bottom.
*/

import { now, greeting, friendlyTime, localStamp } from "../clock.js";
import { planFor } from "../schedule.js";
import { escapeHtml, masthead, thingsToDoNowBar, findItem, showToast, playChime } from "../ui.js";
import { monthKey, countByPlace } from "./stats.js";
import { actionBar } from "../components/action-bar.js";
import { placeCard, bindPlaceActions } from "../components/place-card.js";
import { infoTip, bindInfoTips } from "../components/info-tip.js";
import { weatherLine, bindWeather } from "../components/weather-line.js";
import { sportsTalkCard, bindSportsTalk } from "../components/sports-talk.js";
import { tripCard, bindTrip } from "../components/trip-countdown.js";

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
      <h2 id="check-in-title" class="check-in-title">Had a good time? Would you go again?</h2>
      <div class="check-in-answers">
        <button class="answer-button answer-yes" data-answer="yes" type="button">Yes</button>
        <button class="answer-button answer-no" data-answer="no" type="button">No</button>
      </div>
      <div class="check-in-more">
        ${outing.fromPlan ? `<button class="text-button" data-answer="didnt-go" type="button">I didn't go</button>` : ""}
        <button class="text-button" data-answer="skip" type="button">Skip for now</button>
      </div>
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
      <p class="reason-label">${escapeHtml(monthName)} MVP</p>
      <h2 id="monthly-title" class="check-in-title">Which did you enjoy most?</h2>
      <div class="monthly-choices">
        ${pick.choices
          .map(
            (item) => `
          <button class="big-button is-quiet" type="button" data-monthly="${escapeHtml(item.id)}">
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
      <h2 id="whats-new-title">${escapeHtml(note.title)}</h2>
      <ul class="bullets">${note.body.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>
      <button class="text-button" data-dismiss-note="${escapeHtml(note.id)}" type="button">Got it</button>
    </section>`;
}

// ---------- Picked for you (nudges from the admin panel) ----------
// Why no name on it: the card is about the idea, not who suggested it.

function pendingNudge(ctx) {
  // Why skip nudges already on the Calendar: he has said yes to it.
  const planned = new Set(ctx.state.planned.map((plan) => plan.activityId));
  return (
    (ctx.data.nudges ?? []).find(
      (nudge) =>
        !ctx.state.dismissedNudges.includes(nudge.id) &&
        !planned.has(nudge.ideaId) &&
        findItem(ctx, nudge.ideaId),
    ) ?? null
  );
}

function nudgeCard(ctx, nudge) {
  const item = findItem(ctx, nudge.ideaId);
  // John's note, if he wrote one, replaces the usual description.
  const shown = nudge.note ? { ...item, blurb: nudge.note } : item;
  return `
    <section class="nudge" aria-label="Picked for you">
      ${placeCard(ctx, shown, { label: "Picked for you" })}
      <button class="text-button" type="button" data-nudge="later">Not now</button>
    </section>`;
}

// ---------- Today ----------

function todayBlock(title, entries) {
  const rows = entries.length
    ? entries
        .map(
          (entry) => `
          <span class="today-item"><b>${escapeHtml(entry.item.title)}</b>
            <small>${escapeHtml(entry.time ? friendlyTime(entry.time) : (entry.note ?? (entry.kind === "planned" ? "You added this" : "Whenever you like")))}</small></span>`,
        )
        .join("")
    : `<span class="today-item is-open"><b>Wide open</b><small>Tap for your Calendar</small></span>`;
  return `
    <a class="today-block${entries.length ? "" : " is-open"}" href="#calendar">
      <span class="today-block-name">${title}</span>${rows}
    </a>`;
}

function todayCard(ctx) {
  const plan = planFor(ctx, now());
  // Why two parts, not a timeline: Cliff thinks in "morning" and "later",
  // and loose plans have no exact time.
  const morning = plan.filter((entry) => entry.block === "morning");
  const later = plan.filter((entry) => entry.block !== "morning");
  return `
    <section class="today" aria-labelledby="today-title">
      <div class="section-head">
        <h2 id="today-title" class="section-title">Today</h2>
        <a class="text-link" href="#calendar">Open Calendar</a>
      </div>
      ${weatherLine()}
      <div class="today-blocks">
        ${todayBlock("Morning", morning)}
        ${todayBlock("Later today", later)}
      </div>
    </section>`;
}

// ---------- Getting around: the action bar ----------

const NAV = [
  { href: "#calendar", icon: "calendar", label: "Calendar" },
  { href: "#activities", icon: "regulars", label: "Regulars" },
  { href: "#ideas", icon: "ideas", label: "Ideas" },
  { href: "#map", icon: "map", label: "Map" },
  { href: "#feedback", icon: "feedback", label: "Feedback" },
  { href: "#stats", icon: "stats", label: "Stats" },
];

// ---------- Screen ----------

export function render(ctx) {
  const outing = pendingCheckIn(ctx);
  // One question at a time: check-in, then the regular offer, then the monthly pick.
  const offer = !outing && offerRegularFor ? regularOfferCard(ctx) : "";
  const monthly = !outing && !offer && ctx.checkInAllowed ? pendingMonthlyPick(ctx) : null;
  const note = unseenNote(ctx);
  const nudge = pendingNudge(ctx);
  const date = now();
  const longDate = date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  return `
    ${masthead({ title: `${greeting(date)}, Cliff`, subtitle: longDate, home: true })}
    ${outing ? checkInCard(ctx, outing) : ""}
    ${offer}
    ${monthly ? monthlyPickCard(monthly) : ""}
    ${note ? whatsNewCard(note) : ""}
    ${todayCard(ctx)}
    ${actionBar(NAV, "Get around")}
    ${nudge ? nudgeCard(ctx, nudge) : ""}
    ${tripCard(ctx)}
    ${sportsTalkCard(ctx)}
    ${infoTip(ctx, "welcome", "Welcome to the new look", [
      "Tap Today to see your Calendar.",
      "The six buttons take you everywhere.",
      "Tap any place to see its card. The orange X closes it.",
      "Things to Do Now is always at the bottom.",
    ])}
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
      } else if (answer === "didnt-go") {
        // A Calendar plan he didn't make it to: not an outing after all.
        ctx.state.outings = ctx.state.outings.filter((entry) => entry !== outing);
        ctx.saveState();
        showToast("No problem. Maybe next time.");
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
        showToast("Added to your Regulars");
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
      if (button.dataset.monthly) showToast("Great pick!");
      ctx.rerender();
    });
  });

  // Picked for you: "Not now" puts the nudge away (the place card's own
  // buttons are wired by bindPlaceActions below)
  root.querySelectorAll("[data-nudge]").forEach((button) => {
    button.addEventListener("click", () => {
      const nudge = pendingNudge(ctx);
      if (!nudge) return;
      ctx.state.dismissedNudges.push(nudge.id);
      ctx.saveState();
      ctx.rerender();
    });
  });

  bindPlaceActions(ctx, root);
  bindInfoTips(ctx, root);
  bindWeather(ctx, root);
  bindSportsTalk(root);
  bindTrip(ctx, root);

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
