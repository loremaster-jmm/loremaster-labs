/*
  scripts/components/icons.js
  What this file is: the app's small line icons (calendar, map pin, phone ...).
  What it does: adds one hidden set of icon drawings to the page, then
  icon("map") draws any of them by name.
  Why drawn icons, not emoji: they look the same on every phone, take the
  color of the text around them, and read as calm rather than cartoonish.
*/

// Each entry is the inside of a 24 x 24 drawing, stroked in the text color.
const PATHS = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
  calendar:
    '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  "calendar-add":
    '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>',
  regulars: '<circle cx="12" cy="12" r="8.5"/><path d="m8 12 3 3 5-6"/>',
  ideas:
    '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  map: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  feedback: '<path d="M4 5h16v11H9l-5 4z"/>',
  stats: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  mic: '<rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21.5M8.5 21.5h7"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
  directions: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/><path d="M9 14v-3h6M13 9l2 2-2 2"/>',
  phone:
    '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4l-5.5 2.9 1-6.2L3 9.7l6.2-.9z"/>',
  website:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3"/>',
  "not-for-me": '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
  "went-today": '<circle cx="12" cy="12" r="8.5"/><path d="m8 12 3 3 5-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  // Category icons for place cards
  cards:
    '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 8c-2 2.2-3.2 3.4-3.2 4.6a1.7 1.7 0 0 0 3.2.8 1.7 1.7 0 0 0 3.2-.8C15.2 11.4 14 10.2 12 8zM12 13.5V16"/>',
  food: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/>',
  reading: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 1h13"/>',
  fitness: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  culture: '<path d="M3 9 12 4l9 5M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18"/>',
  volunteer:
    '<path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.4-7.5 10-7.5 10z"/>',
  sports: '<circle cx="12" cy="12" r="8.5"/><path d="M4 9.5c5 1 11 1 16 0M4 14.5c5-1 11-1 16 0"/>',
};
// Categories that share a drawing
const ALIASES = {
  games: "sports",
  learning: "reading",
  outdoors: "sun",
  events: "star",
  trips: "map",
};

/** Add the icon set to the page once (call at start). */
export function installIcons() {
  if (document.getElementById("fa-icons")) return;
  const symbols = Object.entries(PATHS)
    .map(([name, inner]) => `<symbol id="fa-i-${name}" viewBox="0 0 24 24">${inner}</symbol>`)
    .join("");
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<svg id="fa-icons" width="0" height="0" style="position:absolute" aria-hidden="true">${symbols}</svg>`,
  );
}

/** One icon by name, for example icon("map"). Decorative: screen readers skip it. */
export function icon(name, className = "icon") {
  const id = PATHS[name] ? name : (ALIASES[name] ?? "map");
  return `<svg class="${className}" aria-hidden="true" focusable="false"><use href="#fa-i-${id}"/></svg>`;
}
