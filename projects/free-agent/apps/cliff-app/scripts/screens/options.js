/*
  scripts/screens/options.js
  What this file is: Cliff's short Options screen.
  What it does: lets him pick the look (Game Day or Classic), light or dark
  (or match his phone), text size,
  which map app opens for directions, how far suggestions may be, and
  whether the app plays a little chime. A line at the bottom says where
  his taps are saved (his account, or this phone only).
*/

import { masthead } from "../ui.js";
import { syncStatus } from "../sync.js";

const SAVED_WHERE = {
  synced: "Your taps are saved to your account.",
  pending: "Saving to your account…",
  "phone-only": "Your taps are saved on this phone.",
};

const CHOICES = [
  {
    // Why only colors and lettering change: every look has the same
    // screens and buttons in the same places (see docs/03-design-principles.md).
    key: "skin",
    title: "Look",
    options: [
      { value: "game-day", label: "Game Day (bold, big type)" },
      { value: "classic", label: "Classic (the first look)" },
    ],
  },
  {
    key: "theme",
    title: "Appearance",
    options: [
      { value: "match", label: "Match phone" },
      { value: "light", label: "Light" },
      { value: "dark", label: "Dark" },
    ],
  },
  {
    key: "textSize",
    title: "Text size",
    options: [
      { value: "large", label: "Large" },
      { value: "extra-large", label: "Extra large" },
    ],
  },
  {
    key: "mapApp",
    title: "Directions open in",
    options: [
      { value: "google", label: "Google Maps" },
      { value: "apple", label: "Apple Maps" },
    ],
  },
  {
    key: "distanceMiles",
    title: "Suggest places within",
    // Why a few fixed choices, not a slider: big targets, easy to tap.
    options: [
      { value: 5, label: "5 miles" },
      { value: 10, label: "10 miles" },
      { value: 15, label: "15 miles" },
      { value: 25, label: "25 miles" },
    ],
  },
  {
    key: "sounds",
    title: "Sounds",
    options: [
      { value: true, label: "On (a little chime for wins)" },
      { value: false, label: "Off" },
    ],
  },
];

/** Radio buttons give back text; turn it back into a number or true/false. */
function settingValue(choice, text) {
  return choice.options.find((option) => String(option.value) === text)?.value ?? text;
}

export function render(ctx) {
  const groups = CHOICES.map(
    (choice) => `
    <fieldset class="card option-group">
      <legend class="option-title">${choice.title}</legend>
      ${choice.options
        .map(
          (option) => `
        <label class="option-row">
          <input type="radio" name="${choice.key}" value="${option.value}"
                 ${ctx.state.settings[choice.key] === option.value ? "checked" : ""}>
          <span>${option.label}</span>
        </label>`,
        )
        .join("")}
    </fieldset>`,
  ).join("");
  return `
    ${masthead({ title: "Options", subtitle: "Make the app work your way" })}
    ${groups}
    <p class="muted saved-where">${ctx.isDemo ? "Demo: nothing is saved for real." : SAVED_WHERE[syncStatus()]}</p>`;
}

export function bind(ctx, root) {
  root.querySelectorAll("input[type=radio]").forEach((input) => {
    input.addEventListener("change", () => {
      const choice = CHOICES.find((entry) => entry.key === input.name);
      ctx.state.settings[input.name] = settingValue(choice, input.value);
      ctx.saveState();
      ctx.applySettings();
    });
  });
}
