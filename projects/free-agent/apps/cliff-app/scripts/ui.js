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

/** Cliff's latest thumbs-up or thumbs-down for a place, in words. */
export function ratingLine(ctx, id) {
  const latest = ctx.state.ratings
    .filter((rating) => rating.activityId === id)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  if (!latest) return "Not rated yet";
  return latest.liked ? "👍 You'd go again" : "👎 Not for you";
}

/** "+16029385688" becomes "(602) 938-5688". */
export function formatPhone(phone) {
  const digits = phone.replace(/\D/g, "").slice(-10);
  return digits.length === 10
    ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
    : phone;
}

// ---------- Sounds ----------
// Why made in code, not a sound file: nothing extra to download, and it
// works offline. Two soft notes, well under a second.
let audio = null;

/** A short, gentle chime for a win ("I went today", a new regular). */
export function playChime(ctx) {
  if (!ctx.state.settings.sounds) return;
  try {
    audio ??= new AudioContext();
    const start = audio.currentTime;
    [659.25, 987.77].forEach((frequency, index) => {
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = "sine";
      tone.frequency.value = frequency;
      const at = start + index * 0.12;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.15, at + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.5);
    });
  } catch {
    // Some phones block sound until the first tap; a missed chime is fine.
  }
}
