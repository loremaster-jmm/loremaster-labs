/*
  scripts/sections/feedback.js
  What this file is: the Feedback section.
  What it shows: every note Cliff sent, newest first, with his chip and his
  exact words. Notes over 1,000 characters also show an AI summary beside
  his words, and each note says whether John was emailed.
  Tools: "Make summary" / "Remake" per long note, "Copy" (summary + words as
  Markdown), and "Download all as Markdown" to drop into a project as a source.
  Why the server's log is fetched here, not at panel load: only this
  section needs it, and the rest of the panel shouldn't wait for it.
*/

import { escapeHtml } from "../../../cliff-app/scripts/ui.js";
import { FEEDBACK_CHIPS } from "../../../cliff-app/scripts/screens/feedback.js";

// Must match SUMMARY_MIN_CHARS in projects/free-agent/worker/feedback-mail.js
const SUMMARY_MIN_CHARS = 1000;

// The server's log, keyed by note time + words; loaded once per visit.
const log = { loaded: false, loading: false, failed: false, byNote: new Map(), busy: null };

const logKey = (note) => `${note.at}|${(note.text ?? "").trim()}`;

async function loadLog(ctx) {
  if (log.loaded || log.loading) return;
  log.loading = true;
  try {
    const rows = await ctx.backend.feedbackLog();
    log.byNote = new Map(rows.map((row) => [logKey(row), row]));
    log.failed = false;
  } catch (error) {
    console.error(error);
    log.failed = true;
  }
  log.loaded = true;
  log.loading = false;
  ctx.rerender();
}

function chipFor(note) {
  return FEEDBACK_CHIPS.find((entry) => entry.id === note.chip) ?? null;
}

function dayLabel(at) {
  return new Date(at).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** One note as Markdown: the shape used by Copy and Download. */
function noteMarkdown(note, row) {
  const chip = chipFor(note);
  const lines = [`## Feedback from Cliff, ${note.at}`, ""];
  lines.push(`Quick pick: ${chip ? `${chip.icon} ${chip.label}` : "none"}`, "");
  if (row?.summary) lines.push("### Summary (AI, check against his words)", "", row.summary, "");
  lines.push("### His exact words", "", note.text ? note.text : "_(no words)_", "");
  return lines.join("\n");
}

/** Light Markdown (bold + bullets) for showing a summary on screen. */
function summaryHtml(markdown) {
  return escapeHtml(markdown)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/^\s*[-*] (.*)$/gm, "• $1")
    .replace(/\n/g, "<br>");
}

function emailLine(row) {
  if (!log.loaded) return "";
  if (!row) return `<span class="hint">Sent before email was set up</span>`;
  if (row.emailedAt) return `<span class="hint">✉️ Emailed</span>`;
  return `<span class="hint">✉️ Not emailed${row.emailError ? `: ${escapeHtml(row.emailError)}` : ""}</span>`;
}

function summaryBlock(note, row, index) {
  if ((note.text ?? "").trim().length <= SUMMARY_MIN_CHARS) return "";
  if (!log.loaded) return `<p class="hint">Loading summary…</p>`;
  const busy = log.busy === index;
  const button = (label) =>
    `<button type="button" class="link-button" data-summarize="${index}" ${busy ? "disabled" : ""}>
       ${busy ? "Working…" : label}</button>`;
  if (!row?.summary) {
    return `
      <div class="feedback-summary">
        <p class="hint">No summary yet${row?.summaryError ? ` (${escapeHtml(row.summaryError)})` : ""}.</p>
        ${button("Make summary")}
      </div>`;
  }
  return `
    <div class="feedback-summary">
      <p class="hint"><strong>Summary</strong> (AI, check against his words)</p>
      <div>${summaryHtml(row.summary)}</div>
      ${button("Remake")}
    </div>`;
}

export function render(ctx) {
  const notes = (ctx.state?.feedback ?? []).map((note, index) => ({ note, index })).reverse();
  if (notes.length === 0) {
    return `<section class="card"><h2>No feedback yet</h2><p class="hint">Notes from his Feedback screen show up here, word for word. You're emailed each one; notes over ${SUMMARY_MIN_CHARS.toLocaleString()} characters also get a summary.</p></section>`;
  }
  queueMicrotask(() => loadLog(ctx));
  const rows = notes
    .map(({ note, index }) => {
      const chip = chipFor(note);
      const row = log.byNote.get(logKey(note));
      const length = (note.text ?? "").trim().length;
      return `
        <li class="card feedback-note">
          <p class="hint">${escapeHtml(dayLabel(note.at))} ${emailLine(row)}</p>
          ${chip ? `<p class="chip">${chip.icon} ${escapeHtml(chip.label)}</p>` : ""}
          ${summaryBlock(note, row, index)}
          ${note.text ? `<blockquote>${escapeHtml(note.text)}</blockquote><p class="hint">${length.toLocaleString()} characters</p>` : ""}
          <button type="button" class="link-button" data-copy="${index}">Copy as Markdown</button>
        </li>`;
    })
    .join("");
  return `
    <section class="card">
      <p>You're emailed each note. Notes over ${SUMMARY_MIN_CHARS.toLocaleString()} characters also get an AI summary, kept beside his exact words.</p>
      ${log.failed ? `<p class="hint">Couldn't load summaries and email status. Showing his words only.</p>` : ""}
      <button type="button" class="button secondary" data-download-md>Download all as Markdown</button>
    </section>
    <ul class="plain-list">${rows}</ul>`;
}

export function bind(ctx, root) {
  const notes = ctx.state?.feedback ?? [];
  const rowFor = (note) => log.byNote.get(logKey(note));

  root.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const note = notes[Number(button.dataset.copy)];
      try {
        await navigator.clipboard.writeText(noteMarkdown(note, rowFor(note)));
        ctx.showSaved("Copied ✓");
      } catch {
        ctx.showSaved("Couldn't copy. Try Download instead.");
      }
    });
  });

  root.querySelector("[data-download-md]")?.addEventListener("click", () => {
    const body = [...notes]
      .reverse()
      .map((note) => noteMarkdown(note, rowFor(note)))
      .join("\n---\n\n");
    const file = `# Free Agent: Cliff's feedback\n\nDownloaded ${new Date().toISOString()}\n\n${body}`;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([file], { type: "text/markdown" }));
    link.download = `free-agent-feedback-${new Date().toISOString().slice(0, 10)}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  root.querySelectorAll("[data-summarize]").forEach((button) => {
    button.addEventListener("click", async () => {
      const index = Number(button.dataset.summarize);
      const note = notes[index];
      log.busy = index;
      ctx.rerender();
      try {
        const result = await ctx.backend.summarizeNote(note);
        const row = rowFor(note) ?? { at: note.at, text: note.text };
        log.byNote.set(logKey(note), { ...row, summary: result.summary, summaryError: null });
        ctx.showSaved(ctx.backend.isDemo ? "Demo: canned summary" : "Summary saved ✓");
      } catch (error) {
        console.error(error);
        ctx.showSaved("Couldn't make the summary. Try again in a minute.");
      }
      log.busy = null;
      ctx.rerender();
    });
  });
}
