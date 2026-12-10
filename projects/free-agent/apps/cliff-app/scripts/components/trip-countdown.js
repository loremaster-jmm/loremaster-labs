/*
  scripts/components/trip-countdown.js
  What this file is: Home's road trip card.
  What it does: when a trip (an idea in the "trips" category) is on the
  Calendar in the next 60 days, Home counts down to it ("Sedona in 23
  days") and keeps a short packing list he can tick off. Tapping the trip's
  name opens its usual place card.
  Why: he drafted the Sedona trip. Something to look forward to, and one
  less thing to remember on the morning he leaves.
  Ticks are saved per trip and date in state.tripPacking.
*/

import { now, addDays } from "../clock.js";
import { planFor } from "../schedule.js";
import { dateKey } from "../calendar.js";
import { escapeHtml } from "../ui.js";

const LOOK_AHEAD_DAYS = 60;

// Why fixed and short: a nudge to remember the basics, not a chore.
export const PACKING_LIST = [
  "Water bottle",
  "Sunscreen and a hat",
  "Comfortable walking shoes",
  "A light jacket",
  "Phone charger",
  "Medications",
  "Snacks for the drive",
  "Wallet, ID and cards",
];

/** The next trip on the Calendar: { item, date, key } or null. */
export function nextTrip(ctx) {
  const today = now();
  for (let ahead = 0; ahead <= LOOK_AHEAD_DAYS; ahead += 1) {
    const date = addDays(today, ahead);
    const entry = planFor(ctx, date).find((plan) => plan.item.category === "trips");
    if (entry) return { item: entry.item, date, ahead, key: `${dateKey(date)}:${entry.item.id}` };
  }
  return null;
}

function countdownWords(ahead) {
  if (ahead === 0) return "Today's the day!";
  if (ahead === 1) return "Tomorrow!";
  return `In ${ahead} days`;
}

export function tripCard(ctx) {
  const trip = nextTrip(ctx);
  if (!trip) return "";
  const ticked = ctx.state.tripPacking?.[trip.key] ?? [];
  const when = trip.date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const rows = PACKING_LIST.map(
    (thing, index) => `
      <button class="packing-row" type="button" data-pack="${index}"
              aria-pressed="${ticked.includes(index)}">
        <span class="repeat-box" aria-hidden="true"></span>${escapeHtml(thing)}
      </button>`,
  ).join("");
  return `
    <section class="card trip-card" aria-labelledby="trip-title">
      <p class="place-label">Road trip</p>
      <button class="trip-name" type="button" data-open-place="${escapeHtml(trip.item.id)}" id="trip-title">
        ${escapeHtml(trip.item.title)}
      </button>
      <p class="trip-count">${countdownWords(trip.ahead)}<small>${escapeHtml(when)}</small></p>
      <details class="packing">
        <summary>Packing list · ${ticked.length} of ${PACKING_LIST.length} packed</summary>
        ${rows}
      </details>
    </section>`;
}

export function bindTrip(ctx, root) {
  const card = root.querySelector(".trip-card");
  if (!card) return;
  const trip = nextTrip(ctx);
  card.querySelectorAll("[data-pack]").forEach((button) =>
    button.addEventListener("click", () => {
      const index = Number(button.dataset.pack);
      const ticked = new Set(ctx.state.tripPacking[trip.key] ?? []);
      if (ticked.has(index)) ticked.delete(index);
      else ticked.add(index);
      ctx.state.tripPacking = { ...ctx.state.tripPacking, [trip.key]: [...ticked].sort() };
      ctx.saveState();
      // Redraw just this card's ticks and count, keeping the list open.
      button.setAttribute("aria-pressed", String(ticked.has(index)));
      card.querySelector(".packing summary").textContent =
        `Packing list · ${ticked.size} of ${PACKING_LIST.length} packed`;
    }),
  );
}
