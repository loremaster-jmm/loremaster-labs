/*
  scripts/screens/calendar.js
  What this file is: the Calendar screen (it replaced "My Week" and the
  "Loose" tab, which were two screens for one idea).
  What it does:
    1. A row of day chips: today and the next 13 days.
    2. The chosen day, in four roomy parts: morning, midday, afternoon,
       evening. Each part lists what's planned (John's plans, easy plans
       like the gym, and anything Cliff added). An open part has a
       "Find something" button that suggests one idea for that time.
    3. Coming up: everything Cliff added, soonest first.
  Tapping anything on this screen opens the same place card pop-over as
  everywhere else. Nothing here is a commitment.
*/

import { now, addDays, BLOCKS, friendlyTime } from "../clock.js";
import { planFor } from "../schedule.js";
import { comingUp, dayLabel, dateKey, fromKey } from "../calendar.js";
import { ideaForBlock, REASON_LABELS } from "../suggest.js";
import { escapeHtml, masthead, thingsToDoNowBar, findItem } from "../ui.js";
import { bindPlaceActions } from "../components/place-card.js";
import { chipScroller, bindChipScrollers } from "../components/chip-scroller.js";
import { infoTip, bindInfoTips } from "../components/info-tip.js";
import { icon } from "../components/icons.js";

// Which day is showing (0 = today), and which open part shows its idea.
let selectedOffset = 0;
let revealed = null; // block id

const DAYS_SHOWN = 14;

/** One row that opens the place card: what, when, and a ›. */
function planRow(entry, date) {
  const when = entry.time
    ? friendlyTime(entry.time)
    : entry.kind === "planned"
      ? "You added this"
      : (entry.note ?? "Flexible");
  return `
    <button class="list-row" type="button" data-open-place="${escapeHtml(entry.item.id)}"
            data-plan-id="${escapeHtml(entry.planId ?? "")}" data-day="${dateKey(date)}">
      <span><b>${escapeHtml(entry.item.title)}</b><small>${escapeHtml(when)}</small></span>
      ${icon("next")}
    </button>`;
}

function openSlot(ctx, date, block) {
  if (revealed !== block.id) {
    return `
      <div class="slot-open">
        <span class="slot-open-word">Open</span>
        <button class="chip" type="button" data-reveal="${block.id}">Find something</button>
      </div>`;
  }
  const pick = ideaForBlock({
    ...ctx.data,
    activities: ctx.data.profile.activities,
    state: ctx.state,
    date,
    block,
  });
  if (!pick) return `<p class="muted">Nothing nearby fits this time. Enjoy the quiet.</p>`;
  return `
    <button class="list-row is-suggestion" type="button" data-open-place="${escapeHtml(pick.item.id)}"
            data-day="${dateKey(date)}" data-block="${block.id}">
      <span><small>${escapeHtml(REASON_LABELS[pick.reason])}</small><b>${escapeHtml(pick.item.title)}</b></span>
      ${icon("next")}
    </button>`;
}

function dayPlan(ctx, date) {
  const entries = planFor(ctx, date);
  return BLOCKS.map((block) => {
    const here = entries.filter((entry) => entry.block === block.id);
    return `
      <section class="slot" aria-label="${block.label}">
        <h3 class="slot-name">${block.label} <span>${block.hours}</span></h3>
        ${here.length ? here.map((entry) => planRow(entry, date)).join("") : openSlot(ctx, date, block)}
      </section>`;
  }).join("");
}

function comingUpList(ctx) {
  const plans = comingUp(ctx.state).filter((plan) => findItem(ctx, plan.activityId));
  if (plans.length === 0) {
    return `<p class="muted">Nothing added yet. Tap "Add to Calendar" on any place.</p>`;
  }
  return plans
    .map((plan) => {
      const block = BLOCKS.find((entry) => entry.id === plan.block);
      return `
        <button class="list-row" type="button" data-open-place="${escapeHtml(plan.activityId)}"
                data-plan-id="${escapeHtml(plan.id)}" data-day="${plan.date}">
          <span><small>${escapeHtml(dayLabel(fromKey(plan.date)))}, ${block.label.toLowerCase()}</small>
            <b>${escapeHtml(findItem(ctx, plan.activityId).title)}</b></span>
          ${icon("next")}
        </button>`;
    })
    .join("");
}

export function render(ctx) {
  const today = now();
  const date = addDays(today, selectedOffset);
  const chips = Array.from({ length: DAYS_SHOWN }, (_, offset) => {
    const day = addDays(today, offset);
    return `<button class="chip" type="button" data-offset="${offset}"
              aria-pressed="${offset === selectedOffset}">${escapeHtml(dayLabel(day))}</button>`;
  }).join("");
  return `
    ${masthead({ title: "Calendar", subtitle: "Your week, loosely" })}
    ${chipScroller(chips, "Pick a day")}
    <h2 class="section-title">${escapeHtml(dayLabel(date))}</h2>
    ${dayPlan(ctx, date)}
    <h2 class="section-title">Coming up</h2>
    <div class="list">${comingUpList(ctx)}</div>
    ${infoTip(ctx, "calendar", "Adding to your Calendar", [
      "Find a place in Ideas or on the Map.",
      "Tap Add to Calendar.",
      "Pick a day and a time of day.",
      "Tap it here any time to see the place again.",
    ])}
    ${thingsToDoNowBar()}`;
}

export function bind(ctx, root) {
  bindChipScrollers(root);
  bindInfoTips(ctx, root);
  bindPlaceActions(ctx, root);
  root.querySelectorAll("[data-offset]").forEach((chip) =>
    chip.addEventListener("click", () => {
      selectedOffset = Number(chip.dataset.offset);
      revealed = null;
      ctx.rerender();
    }),
  );
  root.querySelectorAll("[data-reveal]").forEach((button) =>
    button.addEventListener("click", () => {
      revealed = button.dataset.reveal;
      const y = window.scrollY;
      ctx.rerender();
      window.scrollTo(0, y);
    }),
  );
}
