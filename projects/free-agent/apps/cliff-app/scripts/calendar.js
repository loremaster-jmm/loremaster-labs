/*
  scripts/calendar.js
  What this file is: the plans Cliff adds himself with "Add to Calendar".
  What it does:
    - Saves a plan: which place, which day, which part of the day.
    - Lists plans for a day, and everything coming up.
    - Once a plan's time has passed, turns it into an outing, so Home asks
      "Had a good time?" the next time he opens the app (he can answer
      "I didn't go" too).
  Why plans are loose (a part of the day, not a clock time): nothing here
  is a commitment. Fixed plans with a set time still come from John's
  plans (see regulars.js and schedule.js).
*/

import { now, localStamp, BLOCKS } from "./clock.js";

/** "2026-12-10" for a date, in Cliff's own time zone. */
export function dateKey(date) {
  return localStamp(date).slice(0, 10);
}

/** Add a plan. Returns it. */
export function addPlan(state, { activityId, date, block }) {
  const plan = {
    id: `plan-${Date.now().toString(36)}`,
    activityId,
    date: dateKey(date),
    block,
    addedAt: localStamp(now()),
  };
  state.planned.push(plan);
  return plan;
}

export function removePlan(state, planId) {
  state.planned = state.planned.filter((plan) => plan.id !== planId);
}

/** Plans for one date that are still on (not yet turned into outings). */
export function plansOn(state, date) {
  const key = dateKey(date);
  return state.planned.filter((plan) => plan.date === key && !plan.logged);
}

/** Plans from today on, soonest first. */
export function comingUp(state) {
  const today = dateKey(now());
  const order = (block) => BLOCKS.findIndex((entry) => entry.id === block);
  return state.planned
    .filter((plan) => plan.date >= today && !plan.logged)
    .sort((a, b) => a.date.localeCompare(b.date) || order(a.block) - order(b.block));
}

/**
 * Turn plans whose time has passed into outings (so the check-in asks).
 * A plan's time has passed once its part of the day is over.
 * @returns {boolean} true if anything changed
 */
export function logPastPlans(state) {
  const current = now();
  const today = dateKey(current);
  let changed = false;
  for (const plan of state.planned) {
    if (plan.logged) continue;
    const block = BLOCKS.find((entry) => entry.id === plan.block) ?? BLOCKS[0];
    const over = plan.date < today || (plan.date === today && current.getHours() >= block.endHour);
    if (!over) continue;
    plan.logged = true;
    state.outings.push({
      activityId: plan.activityId,
      at: `${plan.date}T${String(block.sampleHour).padStart(2, "0")}:00`,
      checkedIn: false,
      fromPlan: plan.id,
    });
    changed = true;
  }
  return changed;
}

/** "Today", "Tomorrow" or "Thu, Dec 10". */
export function dayLabel(date) {
  const key = dateKey(date);
  const today = now();
  if (key === dateKey(today)) return "Today";
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (key === dateKey(tomorrow)) return "Tomorrow";
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** A Date from a "2026-12-10" key (local time, not UTC). */
export function fromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}
