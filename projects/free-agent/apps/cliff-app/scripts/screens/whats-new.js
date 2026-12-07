/*
  scripts/screens/whats-new.js
  What this file is: the full list of What's new notes, newest first.
  Why: the Home card is dismissible; this lets Cliff reread past notes.
*/

import { escapeHtml, backButton } from "../ui.js";

export function render(ctx) {
  const notes = ctx.data.whatsNew
    .map(
      (note) => `
      <li class="card">
        <p class="muted">${escapeHtml(new Date(`${note.date}T12:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }))}</p>
        <h2>${escapeHtml(note.title)}</h2>
        <ul class="bullets">${note.body.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>
      </li>`,
    )
    .join("");
  return `
    ${backButton()}
    <h1 class="screen-title">What's new</h1>
    <ol class="notes-list">${notes}</ol>`;
}
