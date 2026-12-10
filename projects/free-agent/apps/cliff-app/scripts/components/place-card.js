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
      pop-over, so every step looks the same. So do the Calendar's pieces:
      a plan's notes (under its card), a day's notes, and the 3 picks
      behind "+ Add".
  Why one card for everything: Cliff's biggest hurdle is things changing
  shape. One card, one set of buttons, one way to close it.
*/

import { now, localStamp, addDays, BLOCKS } from "../clock.js";
import { driveLine, hoursLine, directionsUrl, openBadgeHtml } from "../places.js";
import { escapeHtml, findItem, showToast, formatPhone, playChime } from "../ui.js";
import {
  addPlan,
  removePlan,
  skipOneDay,
  dayLabel,
  dateKey,
  fromKey,
  notesFor,
  addNote,
  removeNote,
  NOTE_MAX,
} from "../calendar.js";
import { planFor, slotCounts, MAX_PER_SLOT } from "../schedule.js";
import { picksForSlot, REASON_LABELS } from "../suggest.js";
import { talkButton, bindTalk, stopTalk } from "./talk-button.js";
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

/** "Cards · 11 min drive · Free" */
export function metaLine(ctx, item) {
  const parts = [CATEGORY_WORDS[item.category] ?? "Place"];
  if (item.place) parts.push(driveLine(ctx.data.profile.home, item));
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
      ${openBadgeHtml(item, now())}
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
// view: "place" | "calendar" | "remove" | "picks" | "day-notes"
// entryKey: set when opened from a Calendar plan (its notes show under the card)
let pop = null; // { id, view, planId, day, block, entryKey, repeat, opener }

/** Open a place's card in the pop-over. */
export function openPlace(
  ctx,
  id,
  {
    planId = null,
    day = null,
    block = null,
    view = "place",
    entryKey = null,
    fromJohn = false,
  } = {},
) {
  pop = { id, view, planId, day, block, entryKey, repeat: false, opener: document.activeElement };
  if (view === "calendar") setCalendarDefaults(ctx, day, block);
  // John's plans glow gold until Cliff has opened them once.
  if (fromJohn && entryKey && !ctx.state.seenJohnPlans?.[entryKey]) {
    ctx.state.seenJohnPlans = { ...ctx.state.seenJohnPlans, [entryKey]: true };
    finish(ctx);
  }
  drawPopover(ctx);
}

/** The 3 picks behind a Calendar slot's "+ Add". */
export function openPicks(ctx, day, block) {
  pop = { id: null, view: "picks", day, block, opener: document.activeElement };
  drawPopover(ctx);
}

/** All the notes for one day, with a box to add another. */
export function openDayNotes(ctx, day) {
  pop = { id: null, view: "day-notes", day, opener: document.activeElement };
  drawPopover(ctx);
}

export function closePopover() {
  stopTalk();
  const host = document.getElementById("popover");
  if (!host) return;
  host.hidden = true;
  host.innerHTML = "";
  document.body.classList.remove("has-popover");
  const opener = pop?.opener;
  pop = null;
  if (opener?.isConnected) opener.focus({ preventScroll: true });
}

function setCalendarDefaults(ctx, day, block) {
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
  pickOpenBlock(ctx);
}

/** If the chosen part of the day is full, move to the first one with room. */
function pickOpenBlock(ctx) {
  const counts = slotCounts(ctx, fromKey(pop.day));
  if (pop.block && (counts[pop.block] ?? 0) < MAX_PER_SLOT) return;
  pop.block = BLOCKS.find((entry) => (counts[entry.id] ?? 0) < MAX_PER_SLOT)?.id ?? null;
}

function calendarView(ctx, item) {
  const today = now();
  const days = Array.from({ length: 14 }, (_, offset) => addDays(today, offset))
    .map(
      (date) => `
      <button class="chip" type="button" data-pop-day="${dateKey(date)}"
              aria-pressed="${dateKey(date) === pop.day}">${escapeHtml(dayLabel(date))}</button>`,
    )
    .join("");
  // A full part of the day (3 of 3) stays in place but greyed out, so the
  // buttons never move (John's rule) and Cliff never hits a dead end.
  const counts = slotCounts(ctx, fromKey(pop.day));
  const blocks = BLOCKS.map((block) => {
    const full = (counts[block.id] ?? 0) >= MAX_PER_SLOT;
    return `
      <button class="block-choice" type="button" data-pop-block="${block.id}"
              aria-pressed="${block.id === pop.block}" ${full ? "disabled" : ""}>
        ${block.label}${full ? `<small>Full, ${MAX_PER_SLOT}/${MAX_PER_SLOT}</small>` : ""}
      </button>`;
  }).join("");
  return `
    <p class="place-label">Add to Calendar</p>
    <h2 class="place-name" id="popover-title">${escapeHtml(item.title)}</h2>
    <p class="pop-question">Which day?</p>
    ${chipScroller(days, "Which day")}
    <p class="pop-question">What time of day?</p>
    <div class="block-choices">${blocks}</div>
    <button class="repeat-toggle" type="button" data-pop-repeat aria-pressed="${pop.repeat}">
      <span class="repeat-box" aria-hidden="true">${pop.repeat ? icon("regulars") : ""}</span>
      Every week on this day
    </button>
    ${
      pop.block
        ? `<button class="big-button" type="button" data-pop-confirm>Add to Calendar</button>`
        : `<p class="pop-full">That day is full. Pick another day.</p>`
    }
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

/** A list of notes, each with a small "Delete", then the talk button and a box. */
function notesBlock(notes, title) {
  const list = notes.length
    ? notes
        .map(
          (note) => `
        <div class="note">
          <p>${escapeHtml(note.text)}</p>
          <button class="text-button note-delete" type="button" data-note-delete="${escapeHtml(note.id)}">Delete</button>
        </div>`,
        )
        .join("")
    : `<p class="muted">No notes yet.</p>`;
  return `
    <section class="notes-block" aria-label="${escapeHtml(title)}">
      <p class="pop-question">${escapeHtml(title)}</p>
      ${list}
      ${talkButton()}
      <textarea class="note-text" id="note-text" rows="3" maxlength="${NOTE_MAX}"
                placeholder="Or type a note here"></textarea>
      <button class="big-button is-quiet" type="button" data-note-save>Save note</button>
    </section>`;
}

function picksView(ctx) {
  const date = fromKey(pop.day);
  const block = BLOCKS.find((entry) => entry.id === pop.block);
  const planned = planFor(ctx, date);
  const count = planned.filter((entry) => entry.block === block.id).length;
  const picks = picksForSlot({
    ...ctx.data,
    activities: ctx.data.profile.activities,
    state: ctx.state,
    date,
    block,
    skipIds: planned.map((entry) => entry.item.id),
  });
  const rows = picks.length
    ? picks
        .map(
          (pick) => `
        <div class="pick-row">
          <button class="list-row" type="button" data-pick-open="${escapeHtml(pick.item.id)}">
            <span><small>${escapeHtml(REASON_LABELS[pick.reason])}</small><b>${escapeHtml(pick.item.title)}</b></span>
            ${icon("next")}
          </button>
          <button class="pick-add" type="button" data-pick-add="${escapeHtml(pick.item.id)}">Add to ${escapeHtml(block.label)}</button>
        </div>`,
        )
        .join("")
    : `<p class="muted">Nothing nearby fits this time. Try Ideas or the Map.</p>`;
  return `
    <p class="place-label">${escapeHtml(dayLabel(date))} · ${count}/${MAX_PER_SLOT}</p>
    <h2 class="place-name" id="popover-title">Add to ${escapeHtml(block.label)}</h2>
    <p class="muted">Three picks for this time. Tap a name to see the place first.</p>
    ${rows}`;
}

function dayNotesView() {
  const date = fromKey(pop.day);
  return `
    <p class="place-label">${escapeHtml(dayLabel(date))}</p>
    <h2 class="place-name" id="popover-title">Notes for this day</h2>
    ${notesBlock(notesFor(lastCtx.state, pop.day), "Your notes")}`;
}

// Why remembered: dayNotesView needs the state, and drawPopover always has it.
let lastCtx = null;

function drawPopover(ctx) {
  lastCtx = ctx;
  const host = document.getElementById("popover");
  if (!host || !pop) return closePopover();
  const item = pop.id ? findItem(ctx, pop.id) : null;
  if (!item && !["picks", "day-notes"].includes(pop.view)) return closePopover();
  let body;
  if (pop.view === "picks") body = picksView(ctx);
  else if (pop.view === "day-notes") body = dayNotesView();
  else if (pop.view === "calendar") body = calendarView(ctx, item);
  else if (pop.view === "remove") body = removeView(item);
  else {
    body = placeCard(ctx, item, { headingTag: "h2" }).replace(
      'class="place-name"',
      'class="place-name" id="popover-title"',
    );
    if (pop.entryKey && pop.day) {
      body += notesBlock(notesFor(ctx.state, pop.day, pop.entryKey), "My notes for this plan");
    }
    if (pop.planId) {
      const plan = ctx.state.planned.find((entry) => entry.id === pop.planId);
      body += plan?.repeat
        ? `<button class="text-button" type="button" data-pop-skip-day>Take off just this day</button>
           <button class="text-button" type="button" data-pop-unplan>Stop repeating it</button>`
        : `<button class="text-button" type="button" data-pop-unplan>Take it off the Calendar</button>`;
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
      // Why redraw: which parts of the day are full depends on the day.
      pickOpenBlock(ctx);
      const row = host.querySelector(".chip-row");
      const x = row?.scrollLeft ?? 0;
      drawPopover(ctx);
      const again = host.querySelector(".chip-row");
      if (again) again.scrollLeft = x;
    }),
  );
  host.querySelector("[data-pop-repeat]")?.addEventListener("click", () => {
    pop.repeat = !pop.repeat;
    drawPopover(ctx);
  });
  host.querySelectorAll("[data-pop-block]").forEach((choice) =>
    choice.addEventListener("click", () => {
      pop.block = choice.dataset.popBlock;
      host
        .querySelectorAll("[data-pop-block]")
        .forEach((other) => other.setAttribute("aria-pressed", String(other === choice)));
    }),
  );
  host.querySelector("[data-pop-confirm]")?.addEventListener("click", () => {
    addPlan(ctx.state, {
      activityId: pop.id,
      date: fromKey(pop.day),
      block: pop.block,
      repeat: pop.repeat ? "weekly" : null,
    });
    const block = BLOCKS.find((entry) => entry.id === pop.block);
    finish(
      ctx,
      `Added to your Calendar: ${dayLabel(fromKey(pop.day))}, ${block.label.toLowerCase()}`,
    );
    playChime(ctx);
    closePopover();
  });
  host.querySelector("[data-pop-skip-day]")?.addEventListener("click", () => {
    skipOneDay(ctx.state, pop.planId, pop.day);
    finish(ctx, "Taken off for this day only");
    closePopover();
  });
  // ---- "+ Add" picks ----
  host.querySelectorAll("[data-pick-open]").forEach((button) =>
    button.addEventListener("click", () => {
      pop = { ...pop, id: button.dataset.pickOpen, view: "place", entryKey: null, planId: null };
      drawPopover(ctx);
    }),
  );
  host.querySelectorAll("[data-pick-add]").forEach((button) =>
    button.addEventListener("click", () => {
      addPlan(ctx.state, {
        activityId: button.dataset.pickAdd,
        date: fromKey(pop.day),
        block: pop.block,
      });
      const block = BLOCKS.find((entry) => entry.id === pop.block);
      finish(
        ctx,
        `Added to your Calendar: ${dayLabel(fromKey(pop.day))}, ${block.label.toLowerCase()}`,
      );
      playChime(ctx);
      closePopover();
    }),
  );
  // ---- Notes (a plan's, or the whole day's) ----
  const noteBox = host.querySelector("#note-text");
  bindTalk(host.querySelector("[data-talk]"), noteBox);
  host.querySelector("[data-note-save]")?.addEventListener("click", () => {
    stopTalk();
    const saved = addNote(ctx.state, {
      key: pop.day,
      entryKey: pop.view === "day-notes" ? null : pop.entryKey,
      text: noteBox.value,
    });
    if (!saved) return showToast("Say or type a note first.");
    finish(ctx, "Note saved");
    drawPopover(ctx);
  });
  host.querySelectorAll("[data-note-delete]").forEach((button) =>
    button.addEventListener("click", () => {
      removeNote(ctx.state, button.dataset.noteDelete);
      finish(ctx, "Note deleted");
      drawPopover(ctx);
    }),
  );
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

/**
 * Save, show a short message, and redraw the screen behind without jumping.
 * Every message here follows a change, so it comes with an Undo button.
 */
function finish(ctx, message) {
  ctx.saveState();
  const before = ctx.beforeLastSave;
  if (message) showToast(message, { undo: () => ctx.restoreState(before) });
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
        entryKey: element.dataset.entryKey || null,
        fromJohn: element.dataset.fromJohn === "true",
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
          setCalendarDefaults(ctx, pop.day, pop.block);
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
