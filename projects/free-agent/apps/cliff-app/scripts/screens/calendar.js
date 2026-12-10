/*
  scripts/screens/calendar.js
  What this file is: the Calendar screen (it replaced "My Week" and the
  "Loose" tab). Designed in the calendar studio with John, December 2026.
  What it does:
    1. Three view buttons, always at the top in the same order:
       Today, Week, Month. The Calendar always opens on Today.
    2. Today (or any day he taps): the four parts of the day as hanging
       labels with a thin line between labels and plans. Each label shows
       how full it is (0/3 to 3/3) instead of clock hours. Any part with
       room has one "+ Add" button (3 picks that fit that time).
       On top: the day's notes, and for today, "How did today go?".
    3. Week: seven big day tiles, starting today.
    4. Month: "Grid" (big plain day blocks, six across, sized to fill the screen, the
       default) or "Calendar" (weeks in rows). The choice is remembered.
  Busy days squeeze themselves (never a setting): see the "Busy rules"
  notes below and docs/03-design-principles.md.
  Tapping any plan opens the same place card pop-over as everywhere else,
  with that plan's notes under it.
*/

import { now, addDays, BLOCKS, friendlyTime, blockOf, DAY_NAMES } from "../clock.js";
import { planFor, MAX_PER_SLOT } from "../schedule.js";
import {
  dayLabel,
  dateKey,
  fromKey,
  notesFor,
  isBlockOver,
  wentOuting,
  toggleWent,
} from "../calendar.js";
import { escapeHtml, masthead, thingsToDoNowBar, playChime } from "../ui.js";
import { bindPlaceActions, openPicks, openDayNotes, isRegular } from "../components/place-card.js";
import { weatherLine, bindWeather } from "../components/weather-line.js";
import { infoTip, bindInfoTips } from "../components/info-tip.js";
import { icon } from "../components/icons.js";

// ---------- What is showing ----------
let view = "today"; // "today" | "week" | "month"
let shownDay = null; // a "2026-12-12" key when he tapped another day; null = today
let monthStep = 0; // 0 = this month, 1 = next month ...

/** Called by main.js whenever Cliff arrives at the Calendar: always start on Today. */
export function onEnter() {
  view = "today";
  shownDay = null;
  monthStep = 0;
}

const VIEWS = [
  { id: "today", label: "Today" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
];
const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// A day with this many plans squeezes its empty parts to one thin line.
const PACKED_DAY = 7;

function viewButtons() {
  const onToday = view === "today" && !shownDay;
  return `
    <div class="view-switch" role="group" aria-label="Calendar view">
      ${VIEWS.map(
        (entry) => `
        <button type="button" data-view="${entry.id}"
                aria-pressed="${entry.id === "today" ? onToday : view === entry.id}">${entry.label}</button>`,
      ).join("")}
    </div>`;
}

// ---------- One plan row ----------

/** Dot color: gold for John's plans, teal for his regulars, orange for ideas he added. */
function dotKind(ctx, entry) {
  if (entry.fromJohn) return "john";
  return isRegular(ctx, entry.item) ? "regular" : "idea";
}

function planRow(ctx, entry, date, squeeze) {
  const key = dateKey(date);
  const glowing = entry.fromJohn && !ctx.state.seenJohnPlans?.[entry.key];
  const noteCount = notesFor(ctx.state, key, entry.key).length;
  const details = [
    entry.time ? friendlyTime(entry.time) : "",
    entry.repeat === "weekly" ? "Every week" : "",
    noteCount ? `${noteCount} ${noteCount === 1 ? "note" : "notes"}` : "",
  ].filter(Boolean);
  return `
    <button class="list-row cal-row is-squeeze-${squeeze}${glowing ? " is-glowing" : ""}" type="button"
            data-open-place="${escapeHtml(entry.item.id)}" data-plan-id="${escapeHtml(entry.planId ?? "")}"
            data-day="${key}" data-block="${entry.block}" data-entry-key="${escapeHtml(entry.key)}"
            data-from-john="${entry.fromJohn}">
      <span class="cal-dot is-${dotKind(ctx, entry)}" aria-hidden="true"></span>
      <span><b>${escapeHtml(entry.item.title)}${glowing ? `<span class="from-john">From John</span>` : ""}</b>
        ${details.length ? `<small>${escapeHtml(details.join(" · "))}</small>` : ""}</span>
      ${icon("next")}
    </button>`;
}

// ---------- A day (Today, or one he tapped) ----------

/*
  Busy rules for a day:
  - 2 plans in a part of the day: tighter rows (is-squeeze-2).
  - 3 plans: one line each (is-squeeze-3), the label says 3/3, no "+ Add".
  - 7 or more in the day: empty parts shrink to one thin "Open" line.
  Rows never drop below the 48 px tap size.
*/
function daySlots(ctx, date) {
  const entries = planFor(ctx, date);
  const packed = entries.length >= PACKED_DAY;
  const isToday = dateKey(date) === dateKey(now());
  const currentBlock = blockOf(now());
  return BLOCKS.map((block) => {
    const here = entries.filter((entry) => entry.block === block.id);
    const count = here.length;
    const over = isBlockOver(date, block.id);
    const isNow = isToday && block.id === currentBlock;
    const add =
      count < MAX_PER_SLOT && !over
        ? `<button class="add-button" type="button" data-add="${dateKey(date)}|${block.id}">+ Add</button>`
        : "";
    const empty = count
      ? ""
      : `<p class="slot-empty${packed ? " is-thin" : ""}">${over ? "Nothing planned" : "Open"}</p>`;
    return `
      <section class="day-slot${isNow ? " is-now" : ""}" aria-label="${block.label}, ${count} of ${MAX_PER_SLOT}">
        <h3 class="day-slot-label">${block.label}
          <small>${isNow ? "Now · " : ""}<span class="slot-count${count >= MAX_PER_SLOT ? " is-full" : ""}">${count}/${MAX_PER_SLOT}</span></small>
        </h3>
        <div class="day-slot-plans">
          ${here.map((entry) => planRow(ctx, entry, date, Math.min(count, 3))).join("")}
          ${empty}${add}
        </div>
      </section>`;
  }).join("");
}

function dayNotesBar(ctx, date) {
  const notes = notesFor(ctx.state, dateKey(date));
  const latest = notes.at(-1);
  return `
    <button class="day-notes-bar" type="button" data-day-notes="${dateKey(date)}">
      <span class="day-notes-icon" aria-hidden="true">${icon("mic")}</span>
      <span><b>${notes.length ? `Notes for this day (${notes.length})` : "Add a note for this day"}</b>
        <small>${latest ? escapeHtml(latest.text) : "Tap to talk or type"}</small></span>
    </button>`;
}

/*
  "How did today go?" (the recap card). Shows once a part of today with a
  plan in it is over. He taps whatever he made it to; that counts on Stats.
  Anything he doesn't tap is simply not counted: no "missed", no nagging.
  "Done" tucks it into one line he can reopen.
*/
function recapCard(ctx, date) {
  const key = dateKey(date);
  const done = planFor(ctx, date).filter((entry) => isBlockOver(date, entry.block));
  if (!done.length) return "";
  const went = done.filter((entry) => entry.logged || wentOuting(ctx.state, key, entry.key));
  if (ctx.state.recapDone?.[key]) {
    return `
      <button class="recap-line" type="button" data-recap-open="${key}">
        ${icon("regulars")}<span>Today: got out ${went.length} ${went.length === 1 ? "time" : "times"}. <u>Change</u></span>
      </button>`;
  }
  return `
    <section class="recap-card" aria-label="How did today go?">
      <h2 class="recap-title">How did today go?</h2>
      <p class="muted">Tap what you made it to. It counts toward your Stats.</p>
      ${done
        .map((entry) => {
          const on = went.includes(entry);
          return `
        <button class="recap-choice" type="button" data-recap="${escapeHtml(entry.key)}"
                aria-pressed="${on}" ${entry.logged ? "disabled" : ""}>
          <span class="recap-tick" aria-hidden="true">${on ? icon("regulars") : ""}</span>
          <span><b>${escapeHtml(entry.item.title)}</b>
            <small>${on ? "Got out!" : BLOCKS.find((block) => block.id === entry.block).label}</small></span>
        </button>`;
        })
        .join("")}
      <button class="text-button recap-done" type="button" data-recap-done="${key}">Done</button>
    </section>`;
}

function dayView(ctx) {
  const date = shownDay ? fromKey(shownDay) : now();
  const isToday = dateKey(date) === dateKey(now());
  const longDate = `${DAY_NAMES[date.getDay()]}, ${date.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`;
  return `
    ${isToday ? "" : `<button class="chip back-to-today" type="button" data-view="today">${icon("back")}Back to today</button>`}
    <h2 class="day-title">${isToday ? "Today" : escapeHtml(dayLabel(date))}<small>${escapeHtml(longDate)}</small></h2>
    ${isToday ? weatherLine() : ""}
    ${dayNotesBar(ctx, date)}
    ${isToday ? recapCard(ctx, date) : ""}
    <div class="day-slots">${daySlots(ctx, date)}</div>`;
}

// ---------- Week: seven big tiles ----------

/*
  Busy rules for a day tile:
  - up to 3 plans: a bar with each name;
  - 4 to 6: thinner bars, 3 names, "+N more", and a count in the corner;
  - 7 or more: one row per part of the day with a dot for each plan.
*/
/** Plans that make a day "busy" on Week and Month (standing any-day plans left out). */
function datedPlans(ctx, date) {
  return planFor(ctx, date).filter((entry) => !entry.everyDay);
}

function dayTile(ctx, date) {
  const entries = datedPlans(ctx, date);
  const count = entries.length;
  const isToday = dateKey(date) === dateKey(now());
  const bar = (entry) =>
    `<span class="tile-bar is-${dotKind(ctx, entry)}">${escapeHtml(entry.item.title)}</span>`;
  let body;
  if (!count) body = `<span class="tile-free">Wide open</span>`;
  else if (count <= 3) body = entries.map(bar).join("");
  else if (count <= 6)
    body =
      entries.slice(0, 3).map(bar).join("") + `<span class="tile-more">+${count - 3} more</span>`;
  else {
    body = BLOCKS.map((block) => {
      const dots = entries
        .filter((entry) => entry.block === block.id)
        .map((entry) => `<i class="cal-dot is-${dotKind(ctx, entry)}"></i>`)
        .join("");
      return `<span class="tile-slot"><b>${block.label.slice(0, 3)}</b>${dots || "·"}</span>`;
    }).join("");
  }
  const glowing = entries.some((entry) => entry.fromJohn && !ctx.state.seenJohnPlans?.[entry.key]);
  return `
    <button class="day-tile${isToday ? " is-today" : ""}${count > 3 ? " is-busy" : ""}${glowing ? " is-glowing" : ""}"
            type="button" data-day-open="${dateKey(date)}"
            aria-label="${escapeHtml(dayLabel(date))}, ${count} planned">
      <span class="tile-head"><b>${date.getDate()}</b><span>${isToday ? "Today" : SHORT_DAYS[date.getDay()]}</span>
        ${count > 3 ? `<span class="tile-count">${count}</span>` : ""}</span>
      ${body}
    </button>`;
}

function weekView(ctx) {
  const today = now();
  return `
    <h2 class="day-title">This week<small>Tap a day to see it</small></h2>
    <div class="week-tiles">${Array.from({ length: 7 }, (_, offset) => dayTile(ctx, addDays(today, offset))).join("")}</div>
    ${legend()}`;
}

function legend() {
  return `
    <p class="cal-legend">
      <span><i class="cal-dot is-regular"></i>Regular</span>
      <span><i class="cal-dot is-idea"></i>Idea you added</span>
      <span><i class="cal-dot is-john"></i>From John</span>
    </p>`;
}

// ---------- Month: Grid (default) or Calendar ----------

function monthStart() {
  const today = now();
  return new Date(today.getFullYear(), today.getMonth() + monthStep, 1, 12);
}

function monthStyleSwitch(style) {
  return `
    <div class="month-style" role="group" aria-label="Month style">
      <button type="button" data-month-style="grid" aria-pressed="${style === "grid"}">Grid</button>
      <button type="button" data-month-style="calendar" aria-pressed="${style === "calendar"}">Calendar</button>
    </div>`;
}

function monthHead(first) {
  return `
    <div class="month-head">
      <button class="month-step" type="button" data-month-step="-1" aria-label="Earlier month" ${monthStep <= 0 ? "disabled" : ""}>${icon("back")}</button>
      <h2>${first.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2>
      <button class="month-step" type="button" data-month-step="1" aria-label="Next month" ${monthStep >= 2 ? "disabled" : ""}>${icon("next")}</button>
    </div>`;
}

/** Grid: just the days, six across, big numbers; shaded when something is planned. */
function monthGrid(ctx, first) {
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const todayKey = dateKey(now());
  const cells = Array.from({ length: days }, (_, index) => {
    const date = new Date(first.getFullYear(), first.getMonth(), index + 1, 12);
    const key = dateKey(date);
    const count = datedPlans(ctx, date).length;
    const shade = count >= 4 ? " is-lots" : count ? " is-planned" : "";
    return `
      <button class="grid-day${shade}${key === todayKey ? " is-today" : ""}${key < todayKey ? " is-past" : ""}"
              type="button" data-day-open="${key}"
              aria-label="${escapeHtml(date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }))}, ${count} planned">
        <b>${index + 1}</b><small>${SHORT_DAYS[date.getDay()]}</small>
      </button>`;
  }).join("");
  return `
    <div class="month-grid" data-fit-grid>${cells}</div>
    <p class="cal-legend">
      <span><i class="grid-swatch is-planned"></i>Something planned</span>
      <span><i class="grid-swatch"></i>Free</span>
      <span><i class="grid-swatch is-lots"></i>4 or more</span>
    </p>`;
}

/** Calendar: weeks in rows; dots for up to 3 plans, a number for 4 or more. */
function monthCalendar(ctx, first) {
  const start = addDays(first, -first.getDay());
  const todayKey = dateKey(now());
  const cells = [];
  for (let index = 0; index < 42; index += 1) {
    const date = addDays(start, index);
    if (index >= 35 && date.getMonth() !== first.getMonth()) break;
    const entries = datedPlans(ctx, date);
    const key = dateKey(date);
    const marks =
      entries.length >= 4
        ? `<span class="cal-count">${entries.length}</span>`
        : `<span class="cal-dots">${entries.map((entry) => `<i class="cal-dot is-${dotKind(ctx, entry)}"></i>`).join("")}</span>`;
    cells.push(`
      <button class="cal-day${date.getMonth() !== first.getMonth() ? " is-other" : ""}${key === todayKey ? " is-today" : ""}"
              type="button" data-day-open="${key}" aria-label="${escapeHtml(date.toLocaleDateString("en-US", { month: "long", day: "numeric" }))}, ${entries.length} planned">
        ${date.getDate()}${marks}
      </button>`);
  }
  return `
    <div class="month-calendar">
      ${SHORT_DAYS.map((name) => `<span class="cal-weekday">${name[0]}</span>`).join("")}
      ${cells.join("")}
    </div>
    ${legend()}`;
}

function monthView(ctx) {
  const style = ctx.state.settings.monthStyle === "calendar" ? "calendar" : "grid";
  const first = monthStart();
  return `
    ${monthHead(first)}
    ${style === "grid" ? monthGrid(ctx, first) : monthCalendar(ctx, first)}
    ${monthStyleSwitch(style)}`;
}

// ---------- Screen ----------

export function render(ctx) {
  const body = view === "week" ? weekView(ctx) : view === "month" ? monthView(ctx) : dayView(ctx);
  return `
    ${masthead({ title: "Calendar", subtitle: "Nothing here is a promise" })}
    ${viewButtons()}
    ${body}
    ${infoTip(ctx, "calendar", "How your Calendar works", [
      "Today, Week and Month are always at the top.",
      "Each part of the day holds up to 3 plans. 1/3 means one is planned.",
      "Tap + Add for three ideas that fit that time.",
      "Tap any plan to see the place or add a note.",
    ])}
    ${thingsToDoNowBar()}`;
}

/** Redraw without jumping (or jump to the top when the view changes). */
function redraw(ctx, toTop = false) {
  const y = window.scrollY;
  ctx.rerender();
  window.scrollTo(0, toTop ? 0 : y);
}

/** Grid style: size the day blocks so the whole month fits above the pinned bar. */
function fitGrid(root) {
  const grid = root.querySelector("[data-fit-grid]");
  if (!grid) return;
  const bar = document.querySelector(".pinned-bar")?.offsetHeight ?? 64;
  // Room for the legend and the Grid | Calendar switch under the grid
  const below = [...grid.parentElement.children]
    .slice([...grid.parentElement.children].indexOf(grid) + 1)
    .filter((element) => element.matches(".cal-legend, .month-style"))
    .reduce((sum, element) => sum + element.offsetHeight + 8, 0);
  const top = grid.getBoundingClientRect().top + window.scrollY;
  const room = window.innerHeight - top - bar - below - 16;
  const rows = Math.ceil(grid.children.length / 6);
  // Why a floor of 48 px a row: on a short screen it scrolls instead of shrinking past tap size.
  grid.style.gridAutoRows = `${Math.max(48, Math.floor((room - (rows - 1) * 6) / rows))}px`;
}

export function bind(ctx, root) {
  bindInfoTips(ctx, root);
  bindWeather(ctx, root);
  bindPlaceActions(ctx, root);
  fitGrid(root);

  root.querySelectorAll("[data-view]").forEach((button) =>
    button.addEventListener("click", () => {
      view = button.dataset.view;
      shownDay = null;
      monthStep = 0;
      redraw(ctx, true);
    }),
  );
  root.querySelectorAll("[data-day-open]").forEach((button) =>
    button.addEventListener("click", () => {
      view = "today";
      shownDay = button.dataset.dayOpen === dateKey(now()) ? null : button.dataset.dayOpen;
      redraw(ctx, true);
    }),
  );
  root.querySelectorAll("[data-add]").forEach((button) =>
    button.addEventListener("click", () => {
      const [day, block] = button.dataset.add.split("|");
      openPicks(ctx, day, block);
    }),
  );
  root
    .querySelector("[data-day-notes]")
    ?.addEventListener("click", (event) => openDayNotes(ctx, event.currentTarget.dataset.dayNotes));
  root.querySelectorAll("[data-recap]").forEach((button) =>
    button.addEventListener("click", () => {
      const key = dateKey(now());
      const entry = planFor(ctx, now()).find((plan) => plan.key === button.dataset.recap);
      if (!entry) return;
      const went = toggleWent(ctx.state, {
        key,
        entryKey: entry.key,
        activityId: entry.item.id,
        block: entry.block,
        // His John-set regulars don't ask "Had a good time?"; new plans do.
        asksLater: entry.kind === "planned" && !isRegular(ctx, entry.item),
      });
      if (went) playChime(ctx);
      ctx.saveState();
      redraw(ctx);
    }),
  );
  root.querySelector("[data-recap-done]")?.addEventListener("click", (event) => {
    ctx.state.recapDone = { ...ctx.state.recapDone, [event.currentTarget.dataset.recapDone]: true };
    ctx.saveState();
    redraw(ctx);
  });
  root.querySelector("[data-recap-open]")?.addEventListener("click", (event) => {
    const rest = { ...ctx.state.recapDone };
    delete rest[event.currentTarget.dataset.recapOpen];
    ctx.state.recapDone = rest;
    ctx.saveState();
    redraw(ctx);
  });
  root.querySelectorAll("[data-month-style]").forEach((button) =>
    button.addEventListener("click", () => {
      ctx.state.settings.monthStyle = button.dataset.monthStyle;
      ctx.saveState();
      redraw(ctx);
    }),
  );
  root.querySelectorAll("[data-month-step]").forEach((button) =>
    button.addEventListener("click", () => {
      monthStep = Math.max(0, Math.min(2, monthStep + Number(button.dataset.monthStep)));
      redraw(ctx);
    }),
  );
}
