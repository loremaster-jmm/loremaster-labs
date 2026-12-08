/*
  scripts/sections/tools.js
  What this file is: the Tools section.
  What it does:
    - "Skip the check-in next time": Cliff's next launch won't ask "Had a
      good time?" (handy after a busy day, or before showing the app off).
    - Download everything: Cliff's taps, 30 days of history and John's
      settings in one file John keeps.
    - Backups: the automatic weekly copies (kept in their own database),
      "Back up now", download any copy, and put one back (restore), from
      the list or from a downloaded file.
    - Start over (reset): erases Cliff's taps and/or John's settings, behind
      four steps: download a copy, choose what to erase, type RESET, then
      press twice. The server makes its own backup first, every time.
    - Links to Cliff's app and the demo panel.
  After a restore or reset, Cliff's phone takes the new copy the next time
  he opens the app (see sync.js in the Cliff app).
*/

import { escapeHtml } from "../../../cliff-app/scripts/ui.js";

const REASON_NAMES = {
  weekly: "Weekly (automatic)",
  manual: "Made by you",
  "before-reset": "Before a reset",
  "before-restore": "Before a restore",
};

// What's open on this screen, kept between redraws.
const ui = {
  backups: null, // the list, once loaded
  restoreId: null, // backup waiting for its second "Restore" press
  file: null, // { name, data } a backup file John picked
  fileArmed: false,
  reset: { open: false, downloaded: false, taps: true, settings: false, typed: "", armed: false },
};

function downloadJson(data, fileName) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(link.href);
}

const today = () => new Date().toISOString().slice(0, 10);

function when(iso) {
  return new Date(iso).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// ---------- Pieces ----------

function backupList() {
  if (ui.backups === null) return `<p class="hint">Loading backups…</p>`;
  if (ui.backups.length === 0) {
    return `<p class="hint">No backups yet. The first weekly one is made on Sunday, or press Back up now.</p>`;
  }
  return `<ul class="plain-list">${ui.backups
    .map(
      (backup) => `<li class="row wrap">
        <span><b>${escapeHtml(when(backup.createdAt))}</b>
          <span class="badge">${escapeHtml(REASON_NAMES[backup.reason] ?? backup.reason)}</span>
          <span class="hint">${Math.max(1, Math.round(backup.bytes / 1024))} KB</span></span>
        <button type="button" class="link-button" data-download-backup="${backup.id}">Download</button>
        <button type="button" class="link-button" data-restore="${backup.id}">
          ${ui.restoreId === backup.id ? "Press again to restore this copy" : "Restore"}
        </button>
      </li>`,
    )
    .join("")}</ul>`;
}

function restoreFromFile() {
  const picked = ui.file
    ? `<p>File: <b>${escapeHtml(ui.file.name)}</b></p>
       <button type="button" class="button secondary" data-restore-file>
         ${ui.fileArmed ? "Press again to restore from this file" : "Restore from this file"}
       </button>`
    : "";
  return `
    <label>Restore from a downloaded file (a backup or a "Download everything" file)
      <input type="file" accept="application/json,.json" data-file>
    </label>
    ${picked}`;
}

function resetSteps(ctx) {
  const r = ui.reset;
  if (!r.open) {
    return `<button type="button" class="button secondary" data-reset-open>Start a reset…</button>`;
  }
  const ready = r.downloaded && (r.taps || r.settings) && r.typed === "RESET";
  return `
    <ol class="reset-steps">
      <li>
        <b>Keep a copy.</b> Download everything first, so you can put it back.
        <div><button type="button" class="button secondary" data-reset-download>
          ${r.downloaded ? "Downloaded ✓" : "Download a copy"}</button></div>
        <label class="inline"><input type="checkbox" data-reset-skip ${r.downloaded ? "checked" : ""}>
          I have a copy already (the server also makes its own backup before erasing)</label>
      </li>
      <li>
        <b>Choose what to erase.</b>
        <label class="inline"><input type="checkbox" data-reset-what="taps" ${r.taps ? "checked" : ""}>
          Cliff's taps: outings, ratings, feedback, saved and removed ideas, regulars</label>
        <label class="inline"><input type="checkbox" data-reset-what="settings" ${r.settings ? "checked" : ""}>
          Your settings: idea edits, added ideas, nudges, notes, plans</label>
      </li>
      <li>
        <b>Type RESET</b> to confirm.
        <input data-reset-typed value="${escapeHtml(r.typed)}" autocomplete="off" aria-label="Type RESET">
      </li>
      <li>
        <button type="button" class="button danger" data-reset-go ${ready ? "" : "disabled"}>
          ${r.armed ? "Last chance: press again to erase" : "Erase and start over"}</button>
        <button type="button" class="link-button" data-reset-cancel>Cancel</button>
      </li>
    </ol>
    <p class="hint">${escapeHtml(ctx.backend.isDemo ? "Demo: nothing is really erased." : "Cliff's phone starts fresh the next time he opens the app.")}</p>`;
}

// ---------- Screen ----------

export function render(ctx) {
  const pending =
    ctx.shared.suppressCheckInAt && ctx.shared.suppressCheckInAt !== ctx.state?.seenSuppressAt;
  return `
    <section class="card">
      <h2>🙊 Skip the check-in next time</h2>
      <p class="hint">Cliff's next launch won't ask about his last outing. It asks again after that.</p>
      <p>${pending ? "<b>On:</b> waiting for his next launch." : "Off."}</p>
      <button type="button" class="button" data-suppress>${pending ? "Turn off" : "Skip it next time"}</button>
    </section>
    <section class="card">
      <h2>ⓘ Reset info tips</h2>
      <p class="hint">Opens every "i" help tip in Cliff's app again (they shrink to a small "i" once he closes them). Applies on his next launch.</p>
      <p>${ctx.shared.resetTipsAt ? `Last reset: <b>${escapeHtml(when(ctx.shared.resetTipsAt))}</b>` : "Never reset."}</p>
      <button type="button" class="button" data-reset-tips>Reset info tips</button>
    </section>
    <section class="card">
      <h2>💾 Download everything</h2>
      <p class="hint">One file with Cliff's taps, the last 30 days of history and your settings. Keep it anywhere you like, such as Google Drive.</p>
      <button type="button" class="button" data-export>Download</button>
    </section>
    <section class="card">
      <h2>🗄️ Backups</h2>
      <p class="hint">A copy of Cliff's taps and your settings is saved every Sunday at 3 AM, in a separate backups database. The last 12 weekly copies are kept. One is also made before any restore or reset. Separately, the responses database can be rewound to any moment in the last 30 days (see the README).</p>
      <button type="button" class="button secondary" data-backup-now>Back up now</button>
      ${backupList()}
      ${restoreFromFile()}
      <p class="hint">Restoring replaces Cliff's current taps (and your settings, if the copy has them). The current data is backed up first, so a restore can be undone.</p>
    </section>
    <section class="card danger-zone">
      <h2>🧹 Start over</h2>
      <p class="hint">Erases data for a clean start. Use with care.</p>
      ${resetSteps(ctx)}
    </section>
    <section class="card">
      <h2>🔗 Shortcuts</h2>
      <ul class="plain-list">
        <li><a href="../cliff-app/">Cliff's app</a></li>
        <li><a href="../demo-panel/">Demo panel</a> (fake data)</li>
        <li><a href="?demo=busy-month#overview">This admin panel on fake data</a></li>
      </ul>
      <p class="hint">${escapeHtml(ctx.backend.isDemo ? "You're in demo mode." : "You're looking at Cliff's real data.")}</p>
    </section>`;
}

async function loadBackups(ctx) {
  try {
    ui.backups = await ctx.backend.listBackups();
  } catch (error) {
    console.error(error);
    ui.backups = [];
    ctx.showSaved("Couldn't load backups.");
  }
  ctx.rerender();
}

/** Run an action, show a message, and report any failure calmly. */
async function attempt(ctx, action, message) {
  try {
    await action();
    ctx.showSaved(ctx.backend.isDemo ? "Demo: nothing really changed" : message);
    return true;
  } catch (error) {
    console.error(error);
    ctx.showSaved("That didn't work. Check your connection and try again.");
    return false;
  }
}

export function bind(ctx, root) {
  if (ui.backups === null) loadBackups(ctx);

  root.querySelector("[data-suppress]").addEventListener("click", () => {
    const pending =
      ctx.shared.suppressCheckInAt && ctx.shared.suppressCheckInAt !== ctx.state?.seenSuppressAt;
    // Why a time stamp instead of on/off: each new stamp skips exactly one launch.
    ctx.shared.suppressCheckInAt = pending
      ? (ctx.state?.seenSuppressAt ?? null)
      : new Date().toISOString();
    ctx.saveShared(
      pending ? "Check-in back to normal" : "Done. His next launch skips the check-in.",
    );
  });

  root.querySelector("[data-reset-tips]").addEventListener("click", () => {
    // Why a time stamp: each new stamp reopens the tips exactly once.
    ctx.shared.resetTipsAt = new Date().toISOString();
    ctx.saveShared("Done. His info tips open again on his next launch.");
  });

  root.querySelector("[data-export]").addEventListener("click", async () => {
    const data = await ctx.backend.exportAll();
    downloadJson(data, `free-agent-export-${today()}.json`);
  });

  // ----- Backups -----
  root.querySelector("[data-backup-now]").addEventListener("click", async () => {
    const done = await attempt(ctx, () => ctx.backend.backupNow(), "Backup saved ✓");
    if (done) loadBackups(ctx);
  });

  root.querySelectorAll("[data-download-backup]").forEach((button) =>
    button.addEventListener("click", async () => {
      const backup = await ctx.backend.readBackup(button.dataset.downloadBackup);
      downloadJson(backup, `free-agent-backup-${backup.createdAt?.slice(0, 10) ?? today()}.json`);
    }),
  );

  root.querySelectorAll("[data-restore]").forEach((button) =>
    button.addEventListener("click", async () => {
      const id = Number(button.dataset.restore);
      // Why two presses: restoring replaces what's there now.
      if (ui.restoreId !== id) {
        ui.restoreId = id;
        return ctx.rerender();
      }
      ui.restoreId = null;
      const done = await attempt(
        ctx,
        () => ctx.backend.restore({ id }),
        "Restored. Cliff's phone picks it up next launch.",
      );
      if (done) {
        await ctx.reload();
        loadBackups(ctx);
      }
    }),
  );

  root.querySelector("[data-file]").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      ui.file = { name: file.name, data: JSON.parse(await file.text()) };
      ui.fileArmed = false;
    } catch {
      ui.file = null;
      ctx.showSaved("That file isn't a backup (not JSON).");
    }
    ctx.rerender();
  });

  root.querySelector("[data-restore-file]")?.addEventListener("click", async () => {
    if (!ui.fileArmed) {
      ui.fileArmed = true;
      return ctx.rerender();
    }
    const backup = ui.file.data;
    ui.file = null;
    ui.fileArmed = false;
    const done = await attempt(
      ctx,
      () => ctx.backend.restore({ backup }),
      "Restored from file. Cliff's phone picks it up next launch.",
    );
    if (done) {
      await ctx.reload();
      loadBackups(ctx);
    }
  });

  // ----- Reset (four steps, then two presses) -----
  const r = ui.reset;
  root.querySelector("[data-reset-open]")?.addEventListener("click", () => {
    Object.assign(r, { open: true, downloaded: false, typed: "", armed: false });
    ctx.rerender();
  });
  root.querySelector("[data-reset-cancel]")?.addEventListener("click", () => {
    Object.assign(r, { open: false, armed: false, typed: "" });
    ctx.rerender();
  });
  root.querySelector("[data-reset-download]")?.addEventListener("click", async () => {
    const data = await ctx.backend.exportAll();
    downloadJson(data, `free-agent-before-reset-${today()}.json`);
    r.downloaded = true;
    ctx.rerender();
  });
  root.querySelector("[data-reset-skip]")?.addEventListener("change", (event) => {
    r.downloaded = event.target.checked;
    r.armed = false;
    ctx.rerender();
  });
  root.querySelectorAll("[data-reset-what]").forEach((box) =>
    box.addEventListener("change", () => {
      r[box.dataset.resetWhat] = box.checked;
      r.armed = false;
      ctx.rerender();
    }),
  );
  const typed = root.querySelector("[data-reset-typed]");
  typed?.addEventListener("input", () => {
    r.typed = typed.value.trim();
    r.armed = false;
    // Why not redraw on every key: it would steal the typing cursor.
    root.querySelector("[data-reset-go]").disabled = !(
      r.downloaded &&
      (r.taps || r.settings) &&
      r.typed === "RESET"
    );
  });
  root.querySelector("[data-reset-go]")?.addEventListener("click", async () => {
    if (!r.armed) {
      r.armed = true;
      return ctx.rerender();
    }
    const { taps, settings } = r;
    Object.assign(r, { open: false, armed: false, typed: "" });
    const done = await attempt(
      ctx,
      () => ctx.backend.reset({ taps, settings }),
      "Erased. A backup was saved first, in case you need it.",
    );
    if (done) {
      await ctx.reload();
      loadBackups(ctx);
    }
  });
}
