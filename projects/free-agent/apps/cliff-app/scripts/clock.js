/*
  scripts/clock.js
  What this file is: the app's single source of "what time is it?".
  What it does: returns the current date and time, and sorts times into the
  day blocks Cliff sees (morning, midday, afternoon, evening).
  Why it exists: demo mode can freeze the clock at any date ("a July
  afternoon") so features can be shown without waiting for real time.
*/

// ---------- Fixed clock for demo mode ----------
let fixedNow = null;

/** Freeze the clock at an ISO date-time string, or pass null to use real time. */
export function setFixedNow(isoString) {
  fixedNow = isoString ? new Date(isoString) : null;
}

/** The current date and time (real, or frozen in demo mode). */
export function now() {
  return fixedNow ? new Date(fixedNow) : new Date();
}

// ---------- Days ----------
// Why short keys: the data files use "mon", "tue" ... so they stay readable.
export const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function dayKey(date) {
  return DAY_KEYS[date.getDay()];
}

export function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

// ---------- Day blocks ----------
// Roomy 2 to 3 hour blocks, the parts of the day on the Calendar.
// endHour: when the block is over (used to turn Calendar plans into outings).
export const BLOCKS = [
  { id: "morning", label: "Morning", hours: "6 to 11", sampleHour: 9, endHour: 11 },
  { id: "midday", label: "Midday", hours: "11 to 2", sampleHour: 12, endHour: 14 },
  { id: "afternoon", label: "Afternoon", hours: "2 to 5", sampleHour: 15, endHour: 17 },
  { id: "evening", label: "Evening", hours: "5 to 8", sampleHour: 18, endHour: 20 },
];

/** Which block a time falls in: morning, midday, afternoon or evening. */
export function blockOf(date) {
  const hour = date.getHours();
  if (hour < 11) return "morning";
  if (hour < 14) return "midday";
  if (hour < 17) return "afternoon";
  return "evening";
}

/** "14:05" style string, for comparing against opening hours. */
export function clockString(date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** Turns "14:00" into "2 PM" and "07:30" into "7:30 AM". */
export function friendlyTime(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 && h < 24 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour12} ${suffix}` : `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/**
 * True during Phoenix's hot season (June to September) between 10 AM and 7 PM.
 * Why: outdoor ideas in that window are a bad suggestion for anyone.
 */
export function isHotOutside(date) {
  const month = date.getMonth(); // 0 = January
  const hour = date.getHours();
  return month >= 5 && month <= 8 && hour >= 10 && hour < 19;
}

/** Friendly greeting for the top of Home. */
export function greeting(date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/**
 * Local date-time stamp like "2027-02-16T14:00".
 * Why not toISOString(): that converts to UTC, which would shift Cliff's
 * evening outings into "tomorrow". Local stamps also sort correctly as text.
 */
export function localStamp(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${clockString(date)}`;
}
