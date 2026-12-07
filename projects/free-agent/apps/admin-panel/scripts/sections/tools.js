/*
  scripts/sections/tools.js
  What this file is: the Tools section.
  What it does:
    - "Skip the check-in next time": Cliff's next launch won't ask "Had a
      good time?" (handy after a busy day, or before showing the app off).
    - Download everything: Cliff's taps, 30 days of history and John's
      settings in one file John keeps.
    - Links to Cliff's app and the demo panel.
*/

import { escapeHtml } from "../../../cliff-app/scripts/ui.js";

function downloadJson(data, fileName) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(link.href);
}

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
      <h2>💾 Download everything</h2>
      <p class="hint">One file with Cliff's taps, the last 30 days of history and your settings. Keep it somewhere safe; a weekly download is plenty.</p>
      <button type="button" class="button" data-export>Download</button>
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

export function bind(ctx, root) {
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

  root.querySelector("[data-export]").addEventListener("click", async () => {
    const data = await ctx.backend.exportAll();
    downloadJson(data, `free-agent-export-${new Date().toISOString().slice(0, 10)}.json`);
  });
}
