/*
  scripts/schedule.js
  What this file is: works out what is on Cliff's plate for a given day.
  What it does: combines, for one date:
    - fixed plans with a set time (John's "My Week" plans),
    - easy plans like "gym, any morning" (John's "Loose" plans),
    - plans Cliff added himself with "Add to Calendar" (calendar.js).
*/

import { dayKey, blockOf } from "./clock.js";
import { findItem } from "./ui.js";
import { plansOn } from "./calendar.js";

/**
 * Everything planned for one date, each tagged with its block.
 * @returns {Array<{item, block, time, note, kind, planId}>}
 *   kind is "fixed", "loose" or "planned" (planId is set for "planned")
 */
export function planFor(ctx, date) {
  const today = dayKey(date);
  const { myWeek, loose } = ctx.data.profile;

  const fixed = myWeek
    .filter((entry) => entry.day === today)
    .map((entry) => ({
      item: findItem(ctx, entry.activityId),
      // Why derive the block from the time: one source of truth for when it is.
      block: entry.time ? blockOf(new Date(`2000-01-01T${entry.time}`)) : entry.block,
      time: entry.time,
      note: entry.note,
      kind: "fixed",
    }));

  const easy = loose
    .filter((entry) => entry.day === "any" || entry.day === today)
    .map((entry) => ({
      item: findItem(ctx, entry.activityId),
      block: entry.block,
      time: null,
      note: entry.note,
      kind: "loose",
    }));

  const mine = plansOn(ctx.state, date).map((plan) => ({
    item: findItem(ctx, plan.activityId),
    block: plan.block,
    time: null,
    note: null,
    kind: "planned",
    planId: plan.id,
  }));

  return [...fixed, ...easy, ...mine]
    .filter((entry) => entry.item)
    .sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
}
