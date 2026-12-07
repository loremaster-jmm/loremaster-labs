/*
  scripts/screens/options.js
  What this file is: Cliff's short Options screen.
  What it does: lets him pick light or dark (or match his phone), text size,
  and which map app opens for directions. A line at the bottom says where
  his taps are saved (his account, or this phone only).
*/

import { backButton } from "../ui.js";
import { syncStatus } from "../sync.js";

const SAVED_WHERE = {
  synced: "✓ Your taps are saved to your account.",
  pending: "Saving to your account…",
  "phone-only": "Your taps are saved on this phone.",
};

const CHOICES = [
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
];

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
    ${backButton()}
    <h1 class="screen-title">Options</h1>
    ${groups}
    <p class="muted saved-where">${ctx.isDemo ? "Demo: nothing is saved for real." : SAVED_WHERE[syncStatus()]}</p>`;
}

export function bind(ctx, root) {
  root.querySelectorAll("input[type=radio]").forEach((input) => {
    input.addEventListener("change", () => {
      ctx.state.settings[input.name] = input.value;
      ctx.saveState();
      ctx.applySettings();
    });
  });
}
