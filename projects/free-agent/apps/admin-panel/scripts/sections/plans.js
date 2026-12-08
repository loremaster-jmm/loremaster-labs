/*
  scripts/sections/plans.js
  What this file is: the Plans section, where John sets Cliff's schedule.
  What it does:
    - My Week: fixed plans with a day and a time ("Poker, Tuesday 9:00").
    - Loose: easy plans with a day (or any day) and a block of the day
      ("Gym, any morning").
    - Add or remove plans; any activity or idea can be used. An idea that
      gets a plan counts as one of Cliff's regulars on his phone.
    - Shows the ideas Cliff made regulars himself, for reference.
  Where it is saved: John's settings (shared.plan). Until the first save,
  the starting profile's plans are shown and used.
  Why Cliff doesn't edit plans himself: fewer screens for him to learn;
  he tells John (or Feedback) and John sets it here.
*/

import { escapeHtml } from "../../../cliff-app/scripts/ui.js";
import { DAY_KEYS, DAY_NAMES, BLOCKS, friendlyTime } from "../../../cliff-app/scripts/clock.js";
import { allIdeas, titleOf } from "../ideas-list.js";

/** The plans to show: John's saved ones, or the starting profile's. */
function currentPlan(ctx) {
  return (
    ctx.shared.plan ?? {
      myWeek: structuredClone(ctx.data.profile.myWeek),
      loose: structuredClone(ctx.data.profile.loose),
    }
  );
}

const dayName = (key) => (key === "any" ? "Any day" : DAY_NAMES[DAY_KEYS.indexOf(key)]);
const blockName = (id) => BLOCKS.find((block) => block.id === id)?.label ?? id;

function planRows(ctx, entries, kind) {
  const ideas = allIdeas(ctx);
  if (entries.length === 0) return `<p class="hint">Nothing here yet.</p>`;
  return `<ul class="plain-list">${entries
    .map((entry, index) => {
      const when =
        kind === "myWeek"
          ? `${dayName(entry.day)}, ${friendlyTime(entry.time)}`
          : `${dayName(entry.day)}, ${blockName(entry.block)}`;
      return `<li class="row">
        <span><b>${escapeHtml(titleOf(ctx, ideas, entry.activityId))}</b> · ${escapeHtml(when)}
          ${entry.note ? `<span class="hint"> · ${escapeHtml(entry.note)}</span>` : ""}</span>
        <button type="button" class="link-button" data-remove-plan="${kind}:${index}">Remove</button>
      </li>`;
    })
    .join("")}</ul>`;
}

function activityOptions(ctx) {
  const regulars = ctx.data.profile.activities.map(
    (item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.title)} (regular)</option>`,
  );
  const ideas = allIdeas(ctx)
    .filter((idea) => !idea.hidden && idea.place)
    .map((idea) => `<option value="${escapeHtml(idea.id)}">${escapeHtml(idea.title)}</option>`);
  return [...regulars, ...ideas].join("");
}

function dayOptions(withAny) {
  const days = DAY_KEYS.map(
    (key, index) => `<option value="${key}">${DAY_NAMES[index]}</option>`,
  ).join("");
  return withAny ? `<option value="any">Any day</option>${days}` : days;
}

function addForm(ctx) {
  return `
    <form class="stack" data-form="plan">
      <fieldset class="row wrap">
        <legend>Kind of plan</legend>
        <label class="inline"><input type="radio" name="kind" value="myWeek" checked> My Week (set day and time)</label>
        <label class="inline"><input type="radio" name="kind" value="loose"> Loose (easy, no commitment)</label>
      </fieldset>
      <label>Activity or idea <select name="activityId" required>${activityOptions(ctx)}</select></label>
      <label>Day <select name="day">${dayOptions(true)}</select></label>
      <label>Time (My Week) <input type="time" name="time" value="09:00"></label>
      <label>Part of the day (Loose)
        <select name="block">${BLOCKS.map((block) => `<option value="${block.id}">${block.label}</option>`).join("")}</select>
      </label>
      <label>Short note for Cliff (optional)
        <input name="note" maxlength="80" placeholder="For example: Early morning works best">
      </label>
      <p class="hint">My Week plans need a real day, not "Any day".</p>
      <button type="submit" class="button">Add plan</button>
    </form>`;
}

export function render(ctx) {
  const plan = currentPlan(ctx);
  const ideas = allIdeas(ctx);
  const cliffsRegulars = (ctx.state?.regulars ?? []).map((entry) =>
    escapeHtml(titleOf(ctx, ideas, entry.id)),
  );
  return `
    ${ctx.shared.plan ? "" : `<p class="hint">Showing the starting plans. Your first change saves them as yours.</p>`}
    <div class="columns">
      <section class="card"><h2>📅 My Week</h2>${planRows(ctx, plan.myWeek, "myWeek")}</section>
      <section class="card"><h2>🌤️ Loose</h2>${planRows(ctx, plan.loose, "loose")}</section>
      <section class="card"><h2>Ideas Cliff made regulars</h2>
        ${
          cliffsRegulars.length
            ? `<ul class="plain-list">${cliffsRegulars.map((title) => `<li>${title}</li>`).join("")}</ul>`
            : `<p class="hint">None yet. After a thumbs-up, his app offers "Make it a regular".</p>`
        }
      </section>
    </div>
    <section class="card"><h2>Add a plan</h2>${addForm(ctx)}</section>`;
}

export function bind(ctx, root) {
  const save = (plan, message) => {
    ctx.shared.plan = plan;
    ctx.saveShared(message);
  };

  root.querySelectorAll("[data-remove-plan]").forEach((button) =>
    button.addEventListener("click", () => {
      const [kind, index] = button.dataset.removePlan.split(":");
      const plan = currentPlan(ctx);
      plan[kind].splice(Number(index), 1);
      save(plan, "Plan removed");
    }),
  );

  root.querySelector("[data-form=plan]").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const kind = form.get("kind");
    const day = form.get("day");
    if (kind === "myWeek" && day === "any") {
      ctx.showSaved("Pick a day for a My Week plan.");
      return;
    }
    const entry = { day, activityId: form.get("activityId") };
    if (kind === "myWeek") entry.time = form.get("time") || "09:00";
    else entry.block = form.get("block");
    const note = String(form.get("note") ?? "").trim();
    if (note) entry.note = note;
    const plan = currentPlan(ctx);
    plan[kind].push(entry);
    save(plan, "Plan added. Cliff sees it next time he opens the app.");
  });
}
