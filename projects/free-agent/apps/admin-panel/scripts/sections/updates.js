/*
  scripts/sections/updates.js
  What this file is: the Updates section, for What's new notes.
  What it does:
    - Shows every note Cliff can see, newest first, and whether he has
      dismissed it.
    - John writes a new note (title + a few short lines). It appears as the
      What's new card on Cliff's Home the next time he opens the app.
    - John can edit or delete his own notes. Built-in notes (shipped with
      each update) can be reworded too: the edit replaces them.
  Why a starting draft: each update's built-in note is a ready-made draft,
  so John only has to tweak the wording.
*/

import { escapeHtml } from "../../../cliff-app/scripts/ui.js";

let editingId = null;

/** John's notes first, then built-in notes he hasn't replaced. */
function allNotes(ctx) {
  const mine = ctx.shared.whatsNew.map((note) => ({ ...note, mine: true }));
  const replaced = new Set(mine.map((note) => note.replaces ?? note.id));
  const builtIn = ctx.data.whatsNew.filter((note) => !replaced.has(note.id));
  return [...mine, ...builtIn];
}

function noteForm(note = null) {
  return `
    <form class="stack" data-form="note" data-id="${escapeHtml(note?.id ?? "")}">
      <label>Title <input name="title" required maxlength="60" value="${escapeHtml(note?.title ?? "")}"></label>
      <label>Lines (one per line, keep them short)
        <textarea name="body" rows="4" required>${escapeHtml((note?.body ?? []).join("\n"))}</textarea>
      </label>
      <div class="row">
        <button type="submit" class="button">${note ? "Save note" : "Publish note"}</button>
        ${note ? `<button type="button" class="link-button" data-cancel>Cancel</button>` : ""}
      </div>
    </form>`;
}

export function render(ctx) {
  const seen = ctx.state?.seenWhatsNew ?? [];
  const rows = allNotes(ctx)
    .map(
      (note) => `
      <li class="card">
        <div class="row">
          <span><b>${escapeHtml(note.title)}</b>
            <span class="badge">${note.mine ? "Yours" : "Built-in"}</span>
            <span class="badge">${seen.includes(note.id) ? "Cliff dismissed it" : "Not dismissed yet"}</span></span>
          <span class="row">
            <button type="button" class="link-button" data-edit-note="${escapeHtml(note.id)}">Edit</button>
            ${note.mine ? `<button type="button" class="link-button" data-delete-note="${escapeHtml(note.id)}">Delete</button>` : ""}
          </span>
        </div>
        ${
          editingId === note.id
            ? noteForm(note)
            : `<ul>${note.body.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>`
        }
      </li>`,
    )
    .join("");
  return `
    <section class="card">
      <h2>✏️ New What's new note</h2>
      <p class="hint">Shows as the What's new card on Cliff's Home next time he opens the app.</p>
      ${editingId ? "" : noteForm()}
    </section>
    <ul class="plain-list">${rows}</ul>`;
}

export function bind(ctx, root) {
  const { shared } = ctx;

  root.querySelector('[data-form="note"]')?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const editId = event.target.dataset.id;
    const content = {
      title: form.get("title").trim(),
      body: form
        .get("body")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      date: new Date().toISOString().slice(0, 10),
    };
    const existing = shared.whatsNew.find((note) => note.id === editId);
    if (existing) {
      Object.assign(existing, content);
    } else {
      // A new note, or John's rewording of a built-in one. Why a fresh id:
      // a new id means Cliff sees the card again, even if he dismissed it.
      shared.whatsNew.unshift({
        id: `note-${Date.now()}`,
        ...(editId ? { replaces: editId } : {}),
        ...content,
      });
    }
    editingId = null;
    ctx.saveShared("Note saved. Cliff sees it next launch.");
  });

  root.querySelector("[data-cancel]")?.addEventListener("click", () => {
    editingId = null;
    ctx.rerender();
  });

  root.querySelectorAll("[data-edit-note]").forEach((button) =>
    button.addEventListener("click", () => {
      editingId = button.dataset.editNote;
      ctx.rerender();
    }),
  );

  root.querySelectorAll("[data-delete-note]").forEach((button) =>
    button.addEventListener("click", () => {
      shared.whatsNew = shared.whatsNew.filter((note) => note.id !== button.dataset.deleteNote);
      ctx.saveShared("Note deleted");
    }),
  );
}
