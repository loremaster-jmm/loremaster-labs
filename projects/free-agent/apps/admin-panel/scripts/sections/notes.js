/*
  scripts/sections/notes.js
  What this file is: the Notes section: Cliff's Calendar notes.
  What it shows: every note he wrote on a day or on a plan (typed or said
  with Tap to talk), newest first, with the day it's for and the plan it's
  on. Before this they only showed up in the export.
  Read-only: Cliff's notes are his. They change only on his phone.
*/

import { escapeHtml } from "../../../cliff-app/scripts/ui.js";
import { allIdeas, titleOf } from "../ideas-list.js";

/**
 * What a note is attached to, in words.
 * Plan keys: a plan Cliff added is its plan id; John's plans are
 * "fixed:<activityId>:..." or "loose:<activityId>:..." (see schedule.js).
 */
function attachedTo(ctx, ideas, note) {
  if (!note.entryKey) return "Day note";
  const [kind, activityId] = note.entryKey.split(":");
  if ((kind === "fixed" || kind === "loose") && activityId) {
    return `${titleOf(ctx, ideas, activityId)} (your plan)`;
  }
  const plan = (ctx.state.planned ?? []).find((entry) => entry.id === note.entryKey);
  return plan ? titleOf(ctx, ideas, plan.activityId) : "A plan he has since taken off";
}

function dayWords(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function render(ctx) {
  const notes = [...(ctx.state?.calendarNotes ?? [])].sort((a, b) =>
    (b.at ?? "").localeCompare(a.at ?? ""),
  );
  if (notes.length === 0) {
    return `<section class="card"><h2>No Calendar notes yet</h2>
      <p class="hint">Notes Cliff writes or says on a day or a plan show up here, word for word.</p></section>`;
  }
  const ideas = allIdeas(ctx);
  const rows = notes
    .map(
      (note) => `
      <li class="card feedback-note">
        <p class="hint">For ${escapeHtml(dayWords(note.date))} · ${escapeHtml(attachedTo(ctx, ideas, note))}</p>
        <blockquote>${escapeHtml(note.text)}</blockquote>
      </li>`,
    )
    .join("");
  return `
    <p class="hint">${notes.length} ${notes.length === 1 ? "note" : "notes"}, newest first.</p>
    <ul class="plain-list">${rows}</ul>`;
}
