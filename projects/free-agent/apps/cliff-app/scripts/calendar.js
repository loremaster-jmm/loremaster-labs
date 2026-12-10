/*
  scripts/calendar.js
  What this file is: the plans Cliff adds himself with "Add to Calendar",
  plus his Calendar notes and the "How did today go?" answers.
  What it does:
    - Saves a plan: which place, which day, which part of the day, and
      whether it repeats every week (like the gym).
    - Lists plans for a day, and everything coming up.
    - Keeps notes: any number on a whole day, any number on one plan.
    - Records "I went" from the recap card, which is what Stats counts.
  Why plans are loose (a part of the day, not a clock time): nothing here
  is a commitment. Fixed plans with a set time still come from John's
  plans (see regulars.js and schedule.js).
*/

import { now, localStamp, BLOCKS } from "./clock.js";

// Longest note Cliff can save, in characters. Why a limit: notes travel in
// every sync, and 500 characters is plenty for "bring the reading glasses".
export const NOTE_MAX = 500;

/** "2026-12-10" for a date, in Cliff's own time zone. */
export function dateKey(date) {
  return localStamp(date).slice(0, 10);
}

/** A Date from a "2026-12-10" key (local time, not UTC). */
export function fromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

const shortId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

// ---------- Plans ----------

/**
 * Add a plan. Returns it.
 * @param repeat "weekly" makes it come back on the same weekday every week.
 */
export function addPlan(state, { activityId, date, block, repeat = null }) {
  const plan = {
    id: shortId("plan"),
    activityId,
    date: dateKey(date),
    block,
    addedAt: localStamp(now()),
  };
  if (repeat) plan.repeat = repeat;
  state.planned.push(plan);
  return plan;
}

/** Take a plan off the Calendar completely (a repeating one stops repeating). */
export function removePlan(state, planId) {
  state.planned = state.planned.filter((plan) => plan.id !== planId);
}

/** Take one day out of a repeating plan, keeping the other weeks. */
export function skipOneDay(state, planId, key) {
  const plan = state.planned.find((entry) => entry.id === planId);
  if (!plan) return;
  plan.skipDates = [...new Set([...(plan.skipDates ?? []), key])];
}

/** True if a plan is on this date (counting weekly repeats). */
function isOn(plan, key) {
  if (plan.date === key) return true;
  if (plan.repeat !== "weekly" || key < plan.date) return false;
  if (plan.skipDates?.includes(key)) return false;
  return fromKey(plan.date).getDay() === fromKey(key).getDay();
}

/** Plans Cliff added that fall on one date (repeats included). */
export function plansOn(state, date) {
  const key = dateKey(date);
  return state.planned.filter((plan) => isOn(plan, key));
}

/** Is this part of the day over yet? (Only today's can be; past days are over.) */
export function isBlockOver(date, blockId) {
  const current = now();
  const key = dateKey(date);
  const today = dateKey(current);
  if (key < today) return true;
  if (key > today) return false;
  const block = BLOCKS.find((entry) => entry.id === blockId) ?? BLOCKS[0];
  return current.getHours() >= block.endHour;
}

// ---------- Notes ----------
// Saved as one list: [{ id, date, entryKey | null, text, at }].
// entryKey null = a note on the whole day.

/** Notes for one day (entryKey null) or for one plan on that day. */
export function notesFor(state, key, entryKey = null) {
  return (state.calendarNotes ?? []).filter(
    (note) => note.date === key && (note.entryKey ?? null) === entryKey,
  );
}

/** Save a note (trimmed and cut to NOTE_MAX). Returns it, or null if empty. */
export function addNote(state, { key, entryKey = null, text }) {
  const clean = text.trim().slice(0, NOTE_MAX);
  if (!clean) return null;
  const note = { id: shortId("note"), date: key, entryKey, text: clean, at: localStamp(now()) };
  state.calendarNotes = [...(state.calendarNotes ?? []), note];
  return note;
}

export function removeNote(state, noteId) {
  state.calendarNotes = (state.calendarNotes ?? []).filter((note) => note.id !== noteId);
}

// ---------- "How did today go?" ----------
// Tapping a plan on the recap card adds an outing (what Stats counts).
// Untapped plans are simply not counted: no "missed" record, no nagging.

/** The outing recorded for this plan on this date, if he said he went. */
export function wentOuting(state, key, entryKey) {
  return state.outings.find((outing) => outing.recap === `${key}|${entryKey}`);
}

/**
 * Flip "I went" for one plan on one date.
 * @param asksLater true for plans he added himself: Home then asks
 *                  "Had a good time?" (his John-set regulars don't ask).
 */
export function toggleWent(state, { key, entryKey, activityId, block, asksLater }) {
  const existing = wentOuting(state, key, entryKey);
  if (existing) {
    state.outings = state.outings.filter((outing) => outing !== existing);
    return false;
  }
  const hour = (BLOCKS.find((entry) => entry.id === block) ?? BLOCKS[0]).sampleHour;
  state.outings.push({
    activityId,
    at: `${key}T${String(hour).padStart(2, "0")}:00`,
    checkedIn: !asksLater,
    recap: `${key}|${entryKey}`,
  });
  return true;
}

// ---------- Labels ----------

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
