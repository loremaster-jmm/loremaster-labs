/*
  scripts/sections/feedback.js
  What this file is: the Feedback section.
  What it shows: every note Cliff sent, newest first, with his chip and his
  exact words.
*/

import { escapeHtml } from "../../../cliff-app/scripts/ui.js";
import { FEEDBACK_CHIPS } from "../../../cliff-app/scripts/screens/feedback.js";

export function render(ctx) {
  const notes = [...(ctx.state?.feedback ?? [])].reverse();
  if (notes.length === 0) {
    return `<section class="card"><h2>No feedback yet</h2><p class="hint">Notes from his Feedback screen show up here, word for word.</p></section>`;
  }
  const rows = notes
    .map((note) => {
      const chip = FEEDBACK_CHIPS.find((entry) => entry.id === note.chip);
      const day = new Date(note.at).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
      return `
        <li class="card feedback-note">
          <p class="hint">${escapeHtml(day)}</p>
          ${chip ? `<p class="chip">${chip.icon} ${escapeHtml(chip.label)}</p>` : ""}
          ${note.text ? `<blockquote>${escapeHtml(note.text)}</blockquote>` : ""}
        </li>`;
    })
    .join("");
  return `<ul class="plain-list">${rows}</ul>`;
}
