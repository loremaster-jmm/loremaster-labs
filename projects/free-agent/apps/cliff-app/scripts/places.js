/*
  scripts/places.js
  What this file is: helpers about places: how far, is it open, how to get there.
  What it does: measures distance from home, checks opening hours, and builds
  links that open the phone's own map app for directions.
*/

import { dayKey, clockString, friendlyTime } from "./clock.js";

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

// ---------- Links ----------

/** A link that opens directions in Google Maps or Apple Maps. */
export function directionsUrl(place, mapApp = "google") {
  const destination = `${place.lat},${place.lng}`;
  return mapApp === "apple"
    ? `https://maps.apple.com/?daddr=${destination}`
    : `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}
