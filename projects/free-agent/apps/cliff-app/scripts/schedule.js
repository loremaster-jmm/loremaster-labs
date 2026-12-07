/*
  scripts/schedule.js
  What this file is: works out what is on Cliff's plate for a given day.
  What it does: combines My Week (fixed plans with a time) and the Loose tab
  (easy, no-commitment plans like "gym, any morning") for one date.
*/

import { dayKey, blockOf } from "./clock.js";
import { findItem } from "./ui.js";

/**
 * Everything planned for one date, each tagged with its block.
 * @returns {Array<{item, block, time, note, kind}>}  kind is "fixed" or "loose"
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

  return [...fixed, ...easy]
    .filter((entry) => entry.item)
    .sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
}
