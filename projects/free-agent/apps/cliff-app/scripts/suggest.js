/*
  scripts/suggest.js
  What this file is: the brains behind Things to Do Now and the Calendar's
  "+ Add" picks.
  What it does: looks at Cliff's activities and the idea bank, keeps only
  what makes sense right now, and picks a short list.

  The rules, in order:
    1. Must have a place, be within his distance, and be in season.
    2. Must suit this time of day (morning, midday ...).
    3. Must be open now and for at least the next hour.
    4. In summer heat (June to September, 10 AM to 7 PM) skip outdoor ideas.
  Then pick up to three: a favorite, something he liked, and something new.
  Empty slots are filled with his regulars, then more new ideas.
*/

import { blockOf, isHotOutside } from "./clock.js";
import { distanceMiles, isOpenAt } from "./places.js";

const PICKS = 3;
const ONE_HOUR_MS = 60 * 60 * 1000;

// Labels Cliff sees above each pick
export const REASON_LABELS = {
  favorite: "One you saved",
  liked: "You liked this",
  regular: "Your regular",
  new: "Something new",
};

// ---------- Rule check ----------

/** True if an item passes every rule above at this date and time. */
export function fitsRightNow(item, date, { home, radiusMiles }) {
  if (!item.place) return false;
  if (distanceMiles(home, item.place) > radiusMiles) return false;
  if (item.seasonMonths && !item.seasonMonths.includes(date.getMonth() + 1)) return false;
  if (!item.bestTimes.includes(blockOf(date))) return false;
  // Why check an hour ahead too: suggesting a place that closes in 10 minutes is no help.
  const inOneHour = new Date(date.getTime() + ONE_HOUR_MS);
  if (!isOpenAt(item, date) || !isOpenAt(item, inOneHour)) return false;
  if (isHotOutside(date) && item.setting === "outdoor") return false;
  return true;
}

// ---------- Helpers ----------

/** Latest thumbs-up or thumbs-down for an item, or undefined if never rated. */
function latestRating(ratings, itemId) {
  return ratings
    .filter((rating) => rating.activityId === itemId)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
}

/** Day number in the year. Why: rotates "something new" daily so it never feels stuck. */
function dayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date - start) / (24 * ONE_HOUR_MS));
}

function byDistance(home) {
  return (a, b) => distanceMiles(home, a.place) - distanceMiles(home, b.place);
}

/** Rotate a list by the day, so the first "new" idea changes each day. */
function rotateForDay(list, date) {
  if (list.length === 0) return list;
  const offset = dayOfYear(date) % list.length;
  return [...list.slice(offset), ...list.slice(0, offset)];
}

// ---------- Main picker ----------

/**
 * Pick up to three things to do at this date and time.
 * @returns {Array<{item, reason}>}
 */
export function pickThingsToDo({ activities, ideas, profile, state, date }) {
  // Why the smaller of the two: Cliff can shrink his range in Options, never
  // stretch it past what the profile allows.
  const radiusMiles = Math.min(state.settings?.distanceMiles ?? Infinity, profile.radiusMiles);
  const context = { home: profile.home, radiusMiles };
  const sortNear = byDistance(profile.home);

  const fitActivities = activities.filter((item) => fitsRightNow(item, date, context));
  // Why skip retired ideas: Cliff asked not to see them again.
  const retired = (state.retiredIdeas ?? []).map((entry) => entry.id);
  const fitIdeas = ideas.filter(
    (item) => !retired.includes(item.id) && fitsRightNow(item, date, context),
  );
  const everything = [...fitActivities, ...fitIdeas];

  const picks = [];
  const taken = new Set();
  const take = (item, reason) => {
    if (item && !taken.has(item.id) && picks.length < PICKS) {
      picks.push({ item, reason });
      taken.add(item.id);
    }
  };

  // Slot 1: a favorite he starred
  take(
    everything.filter((item) => state.favorites.includes(item.id)).sort(sortNear)[0],
    "favorite",
  );

  // Slot 2: something whose latest rating was a thumbs-up
  take(
    everything
      .filter((item) => !taken.has(item.id) && latestRating(state.ratings, item.id)?.liked)
      .sort(sortNear)[0],
    "liked",
  );

  // Slot 3: an idea he has never rated
  const newIdeas = rotateForDay(
    fitIdeas.filter((item) => !latestRating(state.ratings, item.id)).sort(sortNear),
    date,
  );
  take(newIdeas[0], "new");

  // Fill any empty slots: his regulars first, then more new ideas.
  // Why skip thumbs-down items: he told us he would not go again.
  fitActivities
    .filter((item) => latestRating(state.ratings, item.id)?.liked !== false)
    .sort(sortNear)
    .forEach((item) => take(item, "regular"));
  newIdeas.forEach((item) => take(item, "new"));

  return picks;
}

/**
 * Three picks for one part of one day, for the Calendar's "+ Add".
 * Same rules as Things to Do Now (in range, in season, open, not too hot),
 * checked at a sample time in the middle of that part of the day.
 * At least one pick is something new whenever a new idea fits.
 * @param skipIds  places already planned that day (not suggested again)
 */
export function picksForSlot({ ideas, activities, profile, state, date, block, skipIds = [] }) {
  const sample = new Date(date);
  sample.setHours(block.sampleHour, 0, 0, 0);
  const notPlanned = (item) => !skipIds.includes(item.id);
  const picks = pickThingsToDo({
    activities: activities.filter(notPlanned),
    ideas: ideas.filter(notPlanned),
    profile,
    state,
    date: sample,
  });
  return picks;
}
