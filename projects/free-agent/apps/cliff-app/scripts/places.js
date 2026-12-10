/*
  scripts/places.js
  What this file is: helpers about places: how far, is it open, how to get there.
  What it does: measures distance from home, says how long the drive is,
  checks opening hours (and turns them into an "Open till 8 PM" badge), and
  builds links that open the phone's own map app for directions.
*/

import { DAY_KEYS, DAY_NAMES, dayKey, clockString, friendlyTime } from "./clock.js";

// ---------- Distance ----------

/**
 * Straight-line distance in miles between two {lat, lng} points.
 * Why straight-line for now: it needs no internet service. Drive distances
 * from the map service replace this when the Map screen arrives.
 */
export function distanceMiles(from, to) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const EARTH_RADIUS_MILES = 3958.8;
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(a));
}

export function friendlyDistance(miles) {
  if (miles < 1) return "Under a mile";
  return `${miles.toFixed(miles < 10 ? 1 : 0)} miles`;
}

// ---------- Drive time ----------

/**
 * Minutes to drive there from home, or null when we don't know yet.
 * Where the number comes from: place.driveMinutes in the idea bank, worked
 * out once from Cliff's home with the map service's typical-traffic drive
 * times (see data/README.md). Why stored, not looked up live: it works with
 * no signal and costs nothing per tap.
 */
export function driveMinutes(item) {
  return item.place?.driveMinutes ?? null;
}

/**
 * "4 min drive" when the drive time is known, otherwise "2.6 miles".
 * Why minutes first: that's how people decide whether a trip is worth it.
 */
export function driveLine(home, item) {
  const minutes = driveMinutes(item);
  if (minutes) return `${minutes} min drive`;
  return friendlyDistance(distanceMiles(home, item.place));
}

/** Sort helper: drive minutes when known, else a rough guess from miles. */
export function travelScore(home, item) {
  // Why 2.2 min a mile: about what the city drives here average out to.
  return driveMinutes(item) ?? distanceMiles(home, item.place) * 2.2;
}

// ---------- Opening hours ----------

/**
 * Is the place open at this date and time?
 * Items with no hours listed (like the gym) count as always open.
 * Why string comparison works: "09:30" < "14:00" sorts the same as the times.
 */
export function isOpenAt(item, date) {
  if (!item.hours) return true;
  const todayHours = item.hours[dayKey(date)];
  if (!todayHours) return false;
  const [opens, closes] = todayHours;
  const time = clockString(date);
  return time >= opens && time < closes;
}

/** Short line about hours, for the bottom of a suggestion card. */
export function hoursLine(item, date) {
  if (!item.hoursVerified) return "Call ahead to check hours";
  const todayHours = item.hours?.[dayKey(date)];
  return todayHours ? `Open until ${friendlyTime(todayHours[1])}` : "Closed today";
}

// Why 60: "Closes at 1 PM" turns orange when there's under an hour left.
const CLOSING_SOON_MINUTES = 60;

function minutesOf(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/**
 * The "Open now" badge for a place, or null when there shouldn't be one.
 * Returns { kind, text }:
 *   kind "open"    green   "Open till 8 PM"
 *   kind "soon"    orange  "Closes at 1 PM" (under an hour left)
 *   kind "closed"  grey    "Opens at 9 AM" / "Opens Mon 9 AM" / "Closed this week"
 * No badge when hours aren't checked (the info box says "Call ahead") or
 * the place has no set hours (like the gym).
 */
export function openBadge(item, date) {
  if (!item.place || !item.hoursVerified || !item.hours) return null;
  const today = item.hours[dayKey(date)];
  const minute = minutesOf(clockString(date));
  if (today) {
    const [opens, closes] = today.map(minutesOf);
    if (minute >= opens && minute < closes) {
      return closes - minute <= CLOSING_SOON_MINUTES
        ? { kind: "soon", text: `Closes at ${friendlyTime(today[1])}` }
        : { kind: "open", text: `Open till ${friendlyTime(today[1])}` };
    }
    if (minute < opens) return { kind: "closed", text: `Opens at ${friendlyTime(today[0])}` };
  }
  // Closed for the rest of today: find the next day it opens.
  for (let ahead = 1; ahead <= 7; ahead += 1) {
    const index = (date.getDay() + ahead) % 7;
    const hours = item.hours[DAY_KEYS[index]];
    if (hours) {
      const day = ahead === 1 ? "tomorrow" : DAY_NAMES[index].slice(0, 3);
      return { kind: "closed", text: `Opens ${day} ${friendlyTime(hours[0])}` };
    }
  }
  return { kind: "closed", text: "Closed this week" };
}

/** The badge as HTML (empty when there's none). Text is ours, so safe. */
export function openBadgeHtml(item, date) {
  const badge = openBadge(item, date);
  return badge ? `<span class="open-badge is-${badge.kind}">${badge.text}</span>` : "";
}

// ---------- Links ----------

/** A link that opens directions in Google Maps or Apple Maps. */
export function directionsUrl(place, mapApp = "google") {
  const destination = `${place.lat},${place.lng}`;
  return mapApp === "apple"
    ? `https://maps.apple.com/?daddr=${destination}`
    : `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}
