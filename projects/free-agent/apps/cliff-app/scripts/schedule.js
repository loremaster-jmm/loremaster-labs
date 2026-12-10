/*
  scripts/schedule.js
  What this file is: works out what is on Cliff's plate for a given day.
  What it does: combines, for one date:
    - fixed plans with a set time (John's "My Week" plans),
    - easy plans like "gym, any morning" (John's "Loose" plans),
    - plans Cliff added himself with "Add to Calendar" (calendar.js).
  Each entry gets a key that stays the same from day to day, used for its
  notes, its "I went" answer and its gold glow.
  A part of the day holds at most MAX_PER_SLOT plans (John's rule, not a
  setting); the Calendar squeezes its rows as a slot fills up.
*/

import { dayKey, blockOf } from "./clock.js";
import { findItem } from "./ui.js";
import { plansOn } from "./calendar.js";

// Most plans one part of the day can hold.
export const MAX_PER_SLOT = 3;

/**
 * Everything planned for one date, each tagged with its block.
 * @returns {Array<{item, block, time, note, kind, key, fromJohn, planId, repeat, logged}>}
 *   kind is "fixed", "loose" or "planned" (planId is set for "planned").
 *   fromJohn is true for John's plans (fixed and loose), which glow gold.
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
      fromJohn: true,
      key: `fixed:${entry.activityId}:${entry.day}:${entry.time ?? entry.block}`,
    }));

  const easy = loose
    .filter((entry) => entry.day === "any" || entry.day === today)
    .map((entry) => ({
      item: findItem(ctx, entry.activityId),
      block: entry.block,
      time: null,
      note: entry.note,
      kind: "loose",
      fromJohn: true,
      // "Any day" plans (like the gym) are standing options, not dated plans:
      // the Week and Month views leave them out so busy days stand out.
      everyDay: entry.day === "any",
      key: `loose:${entry.activityId}:${entry.day}:${entry.block}`,
    }));

  const mine = plansOn(ctx.state, date).map((plan) => ({
    item: findItem(ctx, plan.activityId),
    block: plan.block,
    time: null,
    note: null,
    kind: "planned",
    fromJohn: false,
    key: plan.id,
    planId: plan.id,
    repeat: plan.repeat ?? null,
    // Older plans were turned into outings automatically (before the recap card)
    logged: Boolean(plan.logged),
  }));

  return [...fixed, ...easy, ...mine]
    .filter((entry) => entry.item)
    .sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
}

/** How many plans each part of the day holds: { morning: 2, midday: 0, ... }. */
export function slotCounts(ctx, date) {
  const counts = { morning: 0, midday: 0, afternoon: 0, evening: 0 };
  planFor(ctx, date).forEach((entry) => {
    counts[entry.block] = (counts[entry.block] ?? 0) + 1;
  });
  return counts;
}
