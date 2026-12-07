/*
  scripts/ui.js
  What this file is: small building blocks shared by every screen.
  What it does: safely inserts text into HTML, and draws the pieces that
  repeat across screens (back button, pinned Things to Do Now bar).
*/

/**
 * Make text safe to put inside HTML.
 * Why: names and notes come from data files; escaping stops a stray "<"
 * from breaking the page (or worse).
 */
export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Big "back to Home" button at the top of every inner screen. */
export function backButton() {
  return `<a class="back-button" href="#home"><span aria-hidden="true">‹</span> Home</a>`;
}

/**
 * The Things to Do Now button, pinned to the bottom of every schedule screen
 * (Home, My Week, Loose). Why pinned: help is always one tap away.
 */
export function thingsToDoNowBar() {
  return `
    <nav class="pinned-bar" aria-label="Quick help">
      <a class="pinned-bar-button" href="#now">
        <span aria-hidden="true">☀️</span> Things to Do Now
      </a>
    </nav>`;
}

/** Find an activity or idea by id across both lists. */
export function findItem(ctx, id) {
  return (
    ctx.data.profile.activities.find((item) => item.id === id) ??
    ctx.data.ideas.find((item) => item.id === id)
  );
}

/** Show a short message at the bottom of the screen for a few seconds. */
export function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.hidden = true;
  }, 3000);
}
