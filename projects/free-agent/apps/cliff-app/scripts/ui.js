/*
  scripts/ui.js
  What this file is: small building blocks shared by every screen.
  What it does: safely inserts text into HTML, and draws the pieces that
  repeat across screens (the masthead at the top, the pinned Things to Do
  Now bar at the bottom).
*/

import { icon } from "./components/icons.js";
import { now } from "./clock.js";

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

/**
 * The masthead: the framed title band at the top of every screen.
 * Inner screens get a big "Home" button in it; Home gets the logo instead.
 * Why one helper: the top of every screen looks and works the same way.
 */
/**
 * Which sky the masthead shows: sunrise, midday, sunset or night.
 * Why: a quiet bit of life that matches the real sky. Colors live in
 * styles/skins.css (Game Day only); every sky keeps the text readable.
 */
export function skyOf(date) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 16) return "midday";
  if (hour >= 16 && hour < 20) return "evening";
  return "night";
}

export function masthead({ title, subtitle = "", home = false, date = now() }) {
  const shortDate = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const left = home
    ? `<span class="masthead-brand"><img src="images/app-icon.png" alt="" width="32" height="32">Free Agent</span>`
    : `<a class="masthead-home" href="#home">${icon("back")}Home</a>`;
  return `
    <header class="masthead" data-sky="${skyOf(date)}">
      <div class="masthead-bar">${left}<span class="masthead-date">${escapeHtml(shortDate)}</span></div>
      <h1 class="masthead-title">${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="masthead-subtitle">${escapeHtml(subtitle)}</p>` : ""}
    </header>`;
}

/**
 * The Things to Do Now bar, pinned to the bottom of the screens Cliff
 * plans from (Home, Calendar, Ideas, Map, Stats ...).
 * Why pinned: help is always one tap away.
 */
export function thingsToDoNowBar() {
  return `
    <nav class="pinned-bar" aria-label="Quick help">
      <a class="pinned-bar-button" href="#now">${icon("sun")}Things to Do Now</a>
    </nav>`;
}

/** Find an activity or idea by id across both lists. */
export function findItem(ctx, id) {
  return (
    ctx.data.profile.activities.find((item) => item.id === id) ??
    ctx.data.ideas.find((item) => item.id === id)
  );
}

// Why 8 seconds with Undo: long enough to read and reach the button,
// short enough that it doesn't sit over the Things to Do Now bar.
const TOAST_MS = 3000;
const UNDO_TOAST_MS = 8000;

/**
 * Show a short message at the bottom of the screen for a few seconds.
 * @param opts.undo  optional function; adds an "Undo" button that calls it.
 *                   Why: takes the fear out of a wrong tap without asking
 *                   "Are you sure?" before every change.
 */
export function showToast(message, { undo = null } = {}) {
  const toast = document.getElementById("toast");
  toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
  if (undo) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "toast-undo";
    button.textContent = "Undo";
    button.addEventListener("click", () => {
      clearTimeout(showToast.timer);
      toast.hidden = true;
      undo();
      showToast("Put back. Nothing changed.");
    });
    toast.append(button);
  }
  toast.classList.toggle("has-undo", Boolean(undo));
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(
    () => {
      toast.hidden = true;
    },
    undo ? UNDO_TOAST_MS : TOAST_MS,
  );
}

/** Cliff's latest thumbs-up or thumbs-down for a place, in words. */
export function ratingLine(ctx, id) {
  const latest = ctx.state.ratings
    .filter((rating) => rating.activityId === id)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  if (!latest) return "Not rated yet";
  return latest.liked ? "You'd go again" : "Not for you";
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
