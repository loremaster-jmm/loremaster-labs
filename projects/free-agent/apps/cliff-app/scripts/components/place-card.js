/*
  scripts/components/place-card.js
  What this file is: the place card and the pop-over that shows it.
  What it does:
    - placeCard(): one place's details: a small icon, name, what it is and
      how far, a short description, an info box (address, hours, phone,
      website) and the action bar with the six place actions.
    - The pop-over: tapping ANY place, anywhere (a map pin, a list row, a
      Calendar plan, a Stats row ...), opens that same card on top of the
      screen, near the top, with a big orange X to close it.
    - The six place actions, always in this order:
        Add to Calendar · Directions · Call · Save · Website · Not for me
      (for his regulars the last one is "I went today" instead, since he
      already knows he likes them).
    - "Add to Calendar" and "Stop showing this one?" open inside the same
      pop-over, so every step looks the same.
  Why one card for everything: Cliff's biggest hurdle is things changing
  shape. One card, one set of buttons, one way to close it.
*/

import { now, localStamp, addDays, BLOCKS } from "../clock.js";
import { distanceMiles, friendlyDistance, hoursLine, directionsUrl } from "../places.js";
import { escapeHtml, findItem, showToast, formatPhone, playChime } from "../ui.js";
import { addPlan, removePlan, dayLabel, dateKey, fromKey } from "../calendar.js";
import { actionBar } from "./action-bar.js";
import { chipScroller, bindChipScrollers } from "./chip-scroller.js";
import { icon } from "./icons.js";

// Why 3: John's rule. An idea is only a removal candidate on its 3rd "Not for me".
export const SKIP_LIMIT = 3;

const CATEGORY_WORDS = {
  cards: "Cards",
  games: "Games",
  food: "Food",
  reading: "Reading",
  learning: "Learning",
  culture: "Culture",
  sports: "Sports",
  fitness: "Fitness",
  outdoors: "Outdoors",
  volunteer: "Volunteering",
  events: "Event",
  trips: "Trip",
};
const COST_WORDS = { free: "Free", $: "Low cost", $$: "Costs a bit more" };

// ---------- Small helpers ----------

export function isRegular(ctx, item) {
  return ctx.data.profile.activities.some((activity) => activity.id === item.id);
}

/** "Cards · 2.6 miles · Free" */
export function metaLine(ctx, item) {
  const parts = [CATEGORY_WORDS[item.category] ?? "Place"];
  if (item.place) parts.push(friendlyDistance(distanceMiles(ctx.data.profile.home, item.place)));
  parts.push(COST_WORDS[item.cost] ?? item.costNote ?? item.cost ?? "");
  if (isRegular(ctx, item)) parts.push("Your regular");
  return parts.filter(Boolean).join(" · ");
}

/** "www.example.com/page" becomes "example.com", for the info box. */
function shortWebsite(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** The six place actions, same order everywhere. */
export function placeActions(ctx, item) {
  const place = item.place;
  const saved = ctx.state.favorites.includes(item.id);
  const regular = isRegular(ctx, item);
  return [
    {
      label: "Add to Calendar",
      icon: "calendar-add",
      action: "calendar",
      id: item.id,
      primary: true,
    },
    place
      ? {
          label: "Directions",
          icon: "directions",
          href: directionsUrl(place, ctx.state.settings.mapApp),
          external: true,
        }
      : { label: "Directions", icon: "directions", disabled: true },
    place?.phone
      ? { label: "Call", icon: "phone", href: `tel:${place.phone}` }
      : { label: "No phone", icon: "phone", disabled: true },
    { label: saved ? "Saved" : "Save", icon: "star", action: "save", id: item.id, on: saved },
    place?.website
      ? { label: "Website", icon: "website", href: place.website, external: true }
      : { label: "No website", icon: "website", disabled: true },
    regular
      ? wentToday(ctx, item.id)
        ? { label: "Counted today", icon: "went-today", disabled: true, on: true }
        : { label: "I went today", icon: "went-today", action: "went", id: item.id }
      : { label: "Not for me", icon: "not-for-me", action: "not-for-me", id: item.id },
  ];
}

/** True when an outing for this place is already logged today. */
export function wentToday(ctx, id) {
  const today = localStamp(now()).slice(0, 10);
  return ctx.state.outings.some(
    (outing) =>
      outing.activityId === id && outing.at.slice(0, 10) === today && outing.logged === "regular",
  );
}

function infoBox(ctx, item) {
  const place = item.place;
  if (!place) return "";
  const rows = [
    ["map", place.address],
    ["sun", hoursLine(item, now())],
    ["phone", place.phone ? formatPhone(place.phone) : "No phone listed"],
  ];
  if (place.website) rows.push(["website", shortWebsite(place.website)]);
  return `
    <ul class="info-box" aria-label="Details">
      ${rows.map(([name, text]) => `<li>${icon(name)}<span>${escapeHtml(text)}</span></li>`).join("")}
    </ul>`;
}

/**
 * One place's card.
 * @param opts.photo   true on the Ideas screen: a picture area at the top
 *                     (a placeholder until real photos are added)
 * @param opts.label   a small line above the name ("Something new" ...)
 */
export function placeCard(ctx, item, { photo = false, label = "", headingTag = "h2" } = {}) {
  const heading = `<${headingTag} class="place-name">${escapeHtml(item.title)}</${headingTag}>`;
  const top = photo
    ? `<div class="place-photo" aria-hidden="true">${sunsetArt()}</div>
       ${label ? `<p class="place-label">${escapeHtml(label)}</p>` : ""}
       <p class="place-meta">${escapeHtml(metaLine(ctx, item))}</p>${heading}`
    : `<div class="place-head">
         <span class="place-icon">${icon(item.category)}</span>
         <div>
           ${label ? `<p class="place-label">${escapeHtml(label)}</p>` : ""}
           <p class="place-meta">${escapeHtml(metaLine(ctx, item))}</p>${heading}
         </div>
       </div>`;
  return `
    <article class="place-card">
      ${top}
      <p class="place-blurb">${escapeHtml(item.blurb)}</p>
      ${infoBox(ctx, item)}
      ${actionBar(placeActions(ctx, item), "Things you can do")}
    </article>`;
}

/** Placeholder picture: desert hills at sunset, in the brand colors. */
function sunsetArt() {
  return `<svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMax slice">
    <rect width="400" height="170" fill="#e8a33d"/><circle cx="292" cy="70" r="34" fill="#fbf4e6"/>
    <path d="M0 120 60 94 110 105 170 68 230 88 290 80 340 102 400 90V170H0z" fill="#b5481a"/>
    <path d="M0 143 80 126 160 139 250 119 330 133 400 122V170H0z" fill="#1d6b73"/></svg>`;
}

// ---------- The pop-over ----------

// What the pop-over is showing. Kept here so a redraw keeps it open.
let pop = null; // { id, view: "place" | "calendar" | "remove", planId, day, block, opener }

/** Open a place's card in the pop-over. */
export function openPlace(
  ctx,
  id,
  { planId = null, day = null, block = null, view = "place" } = {},
) {
  pop = { id, view, planId, day, block, opener: document.activeElement };
  if (view === "calendar") setCalendarDefaults(day, block);
  drawPopover(ctx);
}

export function closePopover() {
  const host = document.getElementById("popover");
  if (!host) return;
  host.hidden = true;
  host.innerHTML = "";
  document.body.classList.remove("has-popover");
  const opener = pop?.opener;
  pop = null;
  if (opener?.isConnected) opener.focus({ preventScroll: true });
}

function setCalendarDefaults(day, block) {
  const current = now();
  let date = day ? fromKey(day) : current;
  let chosen = block;
  if (!chosen) {
    // Today: the next part of the day that isn't over yet; else tomorrow morning.
    const next = BLOCKS.find((entry) => current.getHours() < entry.endHour);
    if (!day && !next) date = addDays(current, 1);
    chosen = (!day && next?.id) || "morning";
  }
  pop.day = dateKey(date);
  pop.block = chosen;
}

function calendarView(item) {
  const today = now();
  const days = Array.from({ length: 14 }, (_, offset) => addDays(today, offset))
    .map(
      (date) => `
      <button class="chip" type="button" data-pop-day="${dateKey(date)}"
              aria-pressed="${dateKey(date) === pop.day}">${escapeHtml(dayLabel(date))}</button>`,
    )
    .join("");
  const blocks = BLOCKS.map(
    (block) => `
      <button class="block-choice" type="button" data-pop-block="${block.id}"
              aria-pressed="${block.id === pop.block}">${block.label}</button>`,
  ).join("");
  return `
    <p class="place-label">Add to Calendar</p>
    <h2 class="place-name" id="popover-title">${escapeHtml(item.title)}</h2>
    <p class="pop-question">Which day?</p>
    ${chipScroller(days, "Which day")}
    <p class="pop-question">What time of day?</p>
    <div class="block-choices">${blocks}</div>
    <button class="big-button" type="button" data-pop-confirm>Add to Calendar</button>
    <p class="muted">Nothing here is a promise. You can take it off any time.</p>`;
}

function removeView(item) {
  return `
    <p class="place-label">Not for me</p>
    <h2 class="place-name" id="popover-title">Stop showing this one?</h2>
    <p>You've said "Not for me" to <strong>${escapeHtml(item.title)}</strong> three times.</p>
    <div class="two-buttons">
      <button class="big-button" type="button" data-pop-remove="yes">Remove it</button>
      <button class="big-button is-quiet" type="button" data-pop-remove="no">Keep it</button>
    </div>`;
}

function drawPopover(ctx) {
  const host = document.getElementById("popover");
  const item = pop && findItem(ctx, pop.id);
  if (!host || !item) return closePopover();
  let body;
  if (pop.view === "calendar") body = calendarView(item);
  else if (pop.view === "remove") body = removeView(item);
  else {
    body = placeCard(ctx, item, { headingTag: "h2" }).replace(
      'class="place-name"',
      'class="place-name" id="popover-title"',
    );
    if (pop.planId) {
      body += `<button class="text-button" type="button" data-pop-unplan>Take it off the Calendar</button>`;
    }
  }
  host.innerHTML = `
    <div class="popover-dim" data-pop-close></div>
    <div class="popover-panel" role="dialog" aria-modal="true" aria-labelledby="popover-title">
      <button class="popover-close" type="button" data-pop-close aria-label="Close">${icon("close")}</button>
      ${body}
    </div>`;
  host.hidden = false;
  document.body.classList.add("has-popover");
  bindPopover(ctx, host);
  host.querySelector(".popover-close").focus({ preventScroll: true });
}

function bindPopover(ctx, host) {
  host
    .querySelectorAll("[data-pop-close]")
    .forEach((element) => element.addEventListener("click", closePopover));
  bindPlaceActions(ctx, host);
  bindChipScrollers(host);
  host.querySelectorAll("[data-pop-day]").forEach((chip) =>
    chip.addEventListener("click", () => {
      pop.day = chip.dataset.popDay;
      host
        .querySelectorAll("[data-pop-day]")
        .forEach((other) => other.setAttribute("aria-pressed", String(other === chip)));
    }),
  );
  host.querySelectorAll("[data-pop-block]").forEach((choice) =>
    choice.addEventListener("click", () => {
      pop.block = choice.dataset.popBlock;
      host
        .querySelectorAll("[data-pop-block]")
        .forEach((other) => other.setAttribute("aria-pressed", String(other === choice)));
    }),
  );
  host.querySelector("[data-pop-confirm]")?.addEventListener("click", () => {
    addPlan(ctx.state, { activityId: pop.id, date: fromKey(pop.day), block: pop.block });
    const block = BLOCKS.find((entry) => entry.id === pop.block);
    finish(
      ctx,
      `Added to your Calendar: ${dayLabel(fromKey(pop.day))}, ${block.label.toLowerCase()}`,
    );
    playChime(ctx);
    closePopover();
  });
  host.querySelector("[data-pop-unplan]")?.addEventListener("click", () => {
    removePlan(ctx.state, pop.planId);
    finish(ctx, "Taken off your Calendar");
    closePopover();
  });
  host.querySelectorAll("[data-pop-remove]").forEach((button) =>
    button.addEventListener("click", () => {
      const id = pop.id;
      if (button.dataset.popRemove === "yes") {
        // Why keep a record instead of deleting: John can restore it from admin.
        ctx.state.retiredIdeas.push({ id, at: localStamp(now()) });
        ctx.state.favorites = ctx.state.favorites.filter((fav) => fav !== id);
        finish(ctx, "Removed. You won't see it again.");
      } else {
        ctx.state.ideaSkips[id] = 0;
        finish(ctx, "Kept. It'll come around again.");
      }
      closePopover();
    }),
  );
}

/** Save, show a short message, and redraw the screen behind without jumping. */
function finish(ctx, message) {
  ctx.saveState();
  if (message) showToast(message);
  const y = window.scrollY;
  ctx.rerender();
  window.scrollTo(0, y);
}

// ---------- Place actions (cards on screens and in the pop-over) ----------

/**
 * Wire the place actions and "open this place" taps inside root.
 * @param opts.afterNotForMe  called after a "Not for me" that didn't remove
 *                            the idea (the Ideas screen moves to the next one)
 */
export function bindPlaceActions(ctx, root, { afterNotForMe } = {}) {
  root.querySelectorAll("[data-open-place]").forEach((element) =>
    element.addEventListener("click", () =>
      openPlace(ctx, element.dataset.openPlace, {
        planId: element.dataset.planId || null,
        day: element.dataset.day || null,
        block: element.dataset.block || null,
      }),
    ),
  );

  root.querySelectorAll("[data-place-action]").forEach((button) =>
    button.addEventListener("click", () => {
      const id = button.dataset.placeId;
      const item = findItem(ctx, id);
      if (!item) return;
      const action = button.dataset.placeAction;
      const inPopover = Boolean(button.closest("#popover"));

      if (action === "calendar") {
        if (inPopover) {
          // Why keep pop.day/pop.block: opened from an open Calendar slot,
          // that day and time are already picked.
          pop.view = "calendar";
          setCalendarDefaults(pop.day, pop.block);
          return drawPopover(ctx);
        }
        return openPlace(ctx, id, { view: "calendar" });
      }

      if (action === "save") {
        const saved = ctx.state.favorites.includes(id);
        ctx.state.favorites = saved
          ? ctx.state.favorites.filter((fav) => fav !== id)
          : [...ctx.state.favorites, id];
        finish(ctx, saved ? "Taken out of Saved" : "Saved. Find it on the Map under Saved.");
        if (inPopover) drawPopover(ctx);
        return;
      }

      if (action === "went") {
        // Why checkedIn: true: he already knows he likes his regulars, so
        // Home doesn't ask "Had a good time?" after every gym visit.
        ctx.state.outings.push({
          activityId: id,
          at: localStamp(now()),
          checkedIn: true,
          logged: "regular",
        });
        playChime(ctx);
        finish(ctx, "Nice! That one counts.");
        if (inPopover) closePopover();
        return;
      }

      if (action === "not-for-me") {
        ctx.state.ideaSkips[id] = (ctx.state.ideaSkips[id] ?? 0) + 1;
        if (ctx.state.ideaSkips[id] >= SKIP_LIMIT) {
          ctx.saveState();
          if (inPopover) {
            pop.view = "remove";
            return drawPopover(ctx);
          }
          return openPlace(ctx, id, { view: "remove" });
        }
        afterNotForMe?.(id);
        finish(ctx, "Got it. We'll show it less.");
        if (inPopover) closePopover();
      }
    }),
  );
}

// Close the pop-over with the Escape key (keyboards, switch controls).
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && pop) closePopover();
});
