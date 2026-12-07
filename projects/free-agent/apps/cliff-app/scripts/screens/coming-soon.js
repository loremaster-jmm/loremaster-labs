/*
  scripts/screens/coming-soon.js
  What this file is: a friendly placeholder for screens that arrive in later
  updates (Activities, Ideas, Map, Feedback, Stats).
  Why a placeholder instead of hiding the buttons: Cliff learns the Home
  layout once; buttons never move when the real screens arrive.
*/

import { escapeHtml, backButton } from "../ui.js";

const UPCOMING = {
  activities: {
    title: "Activities",
    icon: "🏅",
    text: "Your regulars, with directions and a star for favorites.",
  },
  ideas: {
    title: "Ideas",
    icon: "💡",
    text: "One new thing to try at a time. Try it, save it, or skip it.",
  },
  map: { title: "Map", icon: "🗺️", text: "Everything nearby on a map, centered on home." },
  feedback: {
    title: "Feedback",
    icon: "💬",
    text: "Tell us what's working, in a tap or in your own words.",
  },
  stats: {
    title: "Stats",
    icon: "📊",
    text: "Your season scorecard: how often you got out and what you liked.",
  },
};

export function render(_ctx, screenId) {
  const screen = UPCOMING[screenId];
  return `
    ${backButton()}
    <h1 class="screen-title"><span aria-hidden="true">${screen.icon}</span> ${escapeHtml(screen.title)}</h1>
    <section class="card empty-note">
      <p><strong>Coming soon.</strong></p>
      <p>${escapeHtml(screen.text)}</p>
    </section>`;
}

export const COMING_SOON_IDS = Object.keys(UPCOMING);
