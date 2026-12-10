/*
  scripts/screens/map.js
  What this file is: the Map screen, a "radar" centered on Cliff's home.
  What it does:
    - Shows his regular places (teal), new ideas (orange) and saved places
      (gold) as pins within a chosen distance of home.
    - A distance slider (1 to 25 miles) and a sliding row of chips (Saved,
      kinds of places) narrow what's shown.
    - Below the map: every place, closest first, with its drive time and an
      "Open till 8 PM" badge. Sort chips switch the order: Nearest,
      Open now, Newest, A to Z (Cliff asked for nearest to farthest
      "or anything of that nature").
    - Tapping a pin or a row opens the same place card pop-over as
      everywhere else.
    - The map is short and doesn't move with a one-finger swipe, so
      scrolling down to the list is easy. "Bigger map" makes it taller;
      two fingers move it.
  The map itself comes from the map service (product name in CONVENTIONS.md)
  and loads only when this screen opens. If it can't load (no signal), the
  list below the map still works.
*/

import { distanceMiles, travelScore, openBadgeHtml } from "../places.js";
import { now } from "../clock.js";
import { escapeHtml, masthead, thingsToDoNowBar } from "../ui.js";
import { bindPlaceActions, openPlace } from "../components/place-card.js";
import { chipScroller, bindChipScrollers } from "../components/chip-scroller.js";
import { infoTip, bindInfoTips } from "../components/info-tip.js";
import { icon } from "../components/icons.js";

// ---------- Filters (kept while the app is open) ----------
const filters = { miles: 10, group: "all", favoritesOnly: false, sort: "nearest" };

// How the list under the map can be ordered. Nearest is always the default.
const SORTS = [
  { id: "nearest", label: "Nearest", title: "Closest first" },
  { id: "open", label: "Open now", title: "Open right now, closest first" },
  { id: "newest", label: "Newest", title: "Newest ideas first" },
  { id: "az", label: "A to Z", title: "A to Z" },
];
let bigMap = false;

// Category groups shown as chips. Why groups: ten categories is too many buttons.
const GROUPS = [
  { id: "all", label: "All" },
  { id: "social", label: "Cards & games", categories: ["cards", "games"] },
  { id: "food", label: "Food", categories: ["food"] },
  { id: "learn", label: "Learn & see", categories: ["learning", "culture", "reading"] },
  { id: "active", label: "Active", categories: ["sports", "fitness", "outdoors"] },
  { id: "give", label: "Helping out", categories: ["volunteer"] },
  { id: "events", label: "Events", categories: ["events"] },
];

const PIN_COLORS = { regular: "#1d6b73", idea: "#b5481a", favorite: "#e8a33d" };

// ---------- Which places show ----------

/** Every place Cliff could go, tagged as a regular activity or a new idea. */
function allPlaces(ctx) {
  const retired = ctx.state.retiredIdeas.map((entry) => entry.id);
  const regulars = ctx.data.profile.activities.map((item) => ({ item, kind: "regular" }));
  const ideas = ctx.data.ideas
    .filter((item) => !retired.includes(item.id))
    .map((item) => ({ item, kind: "idea" }));
  return [...regulars, ...ideas].filter(({ item }) => item.place);
}

function visiblePlaces(ctx) {
  const home = ctx.data.profile.home;
  const group = GROUPS.find((entry) => entry.id === filters.group);
  const places = allPlaces(ctx)
    .map((place, order) => ({
      ...place,
      order,
      miles: distanceMiles(home, place.item.place),
      score: travelScore(home, place.item),
    }))
    .filter((place) => place.miles <= filters.miles)
    .filter((place) => !group.categories || group.categories.includes(place.item.category))
    .filter((place) => !filters.favoritesOnly || ctx.state.favorites.includes(place.item.id));
  return sortPlaces(places);
}

/** Order the list by the chosen sort chip. The map pins don't change. */
function sortPlaces(places) {
  const nearest = (a, b) => a.score - b.score;
  if (filters.sort === "open") {
    // Why only open ones: "Open now" answers "where can I go right now?".
    // Places with unchecked hours drop out; Nearest still lists them.
    const date = now();
    return places
      .filter((place) => /is-(open|soon)/.test(openBadgeHtml(place.item, date)))
      .sort(nearest);
  }
  // Why bank order for "newest": new ideas are added to the end of the bank.
  if (filters.sort === "newest") return places.sort((a, b) => b.order - a.order);
  if (filters.sort === "az") return places.sort((a, b) => a.item.title.localeCompare(b.item.title));
  return places.sort(nearest);
}

function pinKind(ctx, place) {
  return ctx.state.favorites.includes(place.item.id) ? "favorite" : place.kind;
}

// ---------- Pieces of the screen ----------

function controls(ctx) {
  const chips = GROUPS.map(
    (group) => `
      <button class="chip" type="button" data-group="${group.id}"
              aria-pressed="${filters.group === group.id}">${group.label}</button>`,
  ).join("");
  return `
    <label class="map-slider">
      <span>Within <strong id="miles-label">${filters.miles}</strong> miles of home</span>
      <input type="range" min="1" max="${ctx.data.profile.radiusMiles}" step="1"
             value="${filters.miles}" id="miles-input" aria-describedby="miles-label">
    </label>
    ${chipScroller(
      `<button class="chip" type="button" data-favorites aria-pressed="${filters.favoritesOnly}">Saved</button>${chips}`,
      "Kinds of places",
    )}`;
}

function legend() {
  return `
    <p class="map-legend" aria-hidden="true">
      <span><i style="background:${PIN_COLORS.regular}"></i>Your regulars</span>
      <span><i style="background:${PIN_COLORS.idea}"></i>New ideas</span>
      <span><i style="background:${PIN_COLORS.favorite}"></i>Saved</span>
    </p>`;
}

function sortChips() {
  const chips = SORTS.map(
    (sort) => `
      <button class="chip" type="button" data-sort="${sort.id}"
              aria-pressed="${filters.sort === sort.id}">${sort.label}</button>`,
  ).join("");
  return chipScroller(chips, "Sort the list");
}

/** "4 min" / "12 mi": short, so the place name gets the room. */
function shortTravel(place) {
  const minutes = place.item.place.driveMinutes;
  return minutes ? `${minutes} min` : `${place.miles.toFixed(place.miles < 10 ? 1 : 0)} mi`;
}

/** The open/closed badge under a row's name; nothing when hours aren't checked. */
function badgeLine(item, date) {
  const badge = openBadgeHtml(item, date);
  return badge ? `<small>${badge}</small>` : "";
}

function placeList(ctx, places) {
  const sort = SORTS.find((entry) => entry.id === filters.sort);
  const heading = `
    <h2 class="section-title">${sort.title} <span class="muted">${places.length} ${places.length === 1 ? "place" : "places"}</span></h2>
    ${sortChips()}
    <p class="estimate-note muted">Drive times are typical estimates from home.</p>`;
  if (places.length === 0) {
    const hint =
      filters.sort === "open"
        ? "Nothing we know is open right now. Try Nearest."
        : 'Nothing matches. Try a bigger distance or "All".';
    return `${heading}<p class="card empty-note">${hint}</p>`;
  }
  const date = now();
  return `
    ${heading}
    <div class="list">
      ${places
        .map(
          (place) => `
        <button class="list-row" type="button" data-open-place="${escapeHtml(place.item.id)}">
          <i class="place-dot" style="background:${PIN_COLORS[pinKind(ctx, place)]}"></i>
          <span><b>${escapeHtml(place.item.title)}</b>
            ${badgeLine(place.item, date)}</span>
          <span class="list-distance">${shortTravel(place)}</span>
          ${icon("next")}
        </button>`,
        )
        .join("")}
    </div>`;
}

// ---------- Screen ----------

export function render(ctx) {
  const places = visiblePlaces(ctx);
  return `
    ${masthead({ title: "Places near home", subtitle: "Closest first" })}
    ${controls(ctx)}
    <div class="map-frame${bigMap ? " is-big" : ""}">
      <div id="map" class="map-box" role="img" aria-label="Map of places near home">
        <p class="map-loading muted">Loading map…</p>
      </div>
      <button class="map-size" type="button" data-map-size>${bigMap ? "Smaller map" : "Bigger map"}</button>
    </div>
    ${legend()}
    ${infoTip(ctx, "map", "Using the map", [
      "Tap a dot to see that place.",
      "Or scroll down: the list has the same places, closest first.",
      "Tap Open now, Newest or A to Z above the list to change the order.",
      "Bigger map makes the map taller. Use two fingers to move it.",
    ])}
    ${placeList(ctx, places)}
    ${thingsToDoNowBar()}`;
}

export function bind(ctx, root) {
  const rerenderKeepingScroll = () => {
    const y = window.scrollY;
    ctx.rerender();
    window.scrollTo(0, y);
  };

  // Distance slider: update the label while dragging, redraw on release
  const slider = root.querySelector("#miles-input");
  slider.addEventListener("input", () => {
    root.querySelector("#miles-label").textContent = slider.value;
  });
  slider.addEventListener("change", () => {
    filters.miles = Number(slider.value);
    rerenderKeepingScroll();
  });

  root.querySelectorAll("[data-group]").forEach((chip) =>
    chip.addEventListener("click", () => {
      filters.group = chip.dataset.group;
      rerenderKeepingScroll();
    }),
  );
  root.querySelectorAll("[data-sort]").forEach((chip) =>
    chip.addEventListener("click", () => {
      filters.sort = chip.dataset.sort;
      rerenderKeepingScroll();
    }),
  );
  root.querySelector("[data-favorites]").addEventListener("click", () => {
    filters.favoritesOnly = !filters.favoritesOnly;
    rerenderKeepingScroll();
  });
  root.querySelector("[data-map-size]").addEventListener("click", () => {
    bigMap = !bigMap;
    rerenderKeepingScroll();
  });
  bindChipScrollers(root);
  bindInfoTips(ctx, root);
  bindPlaceActions(ctx, root);

  drawMap(ctx, root.querySelector("#map"), visiblePlaces(ctx));
}

// ---------- The map itself ----------

/** Load the map library once, on first visit to this screen. */
let libraryPromise = null;
function loadMapLibrary(version) {
  if (window.mapboxgl) return Promise.resolve(window.mapboxgl);
  libraryPromise ??= new Promise((resolve, reject) => {
    const base = `https://api.mapbox.com/mapbox-gl-js/v${version}/mapbox-gl`;
    const css = Object.assign(document.createElement("link"), {
      rel: "stylesheet",
      href: `${base}.css`,
    });
    const script = Object.assign(document.createElement("script"), { src: `${base}.js` });
    script.onload = () => resolve(window.mapboxgl);
    script.onerror = () => {
      libraryPromise = null; // Why: let the next visit try again (signal may be back)
      reject(new Error("Map library failed to load"));
    };
    document.head.append(css, script);
  });
  return libraryPromise;
}

/** A circle around home as map shape points. Why: draws the "radar" ring. */
function ringAround(center, miles) {
  const points = [];
  const latRadius = miles / 69;
  const lngRadius = miles / (69 * Math.cos((center.lat * Math.PI) / 180));
  for (let step = 0; step <= 64; step += 1) {
    const angle = (step / 64) * 2 * Math.PI;
    points.push([
      center.lng + lngRadius * Math.cos(angle),
      center.lat + latRadius * Math.sin(angle),
    ]);
  }
  return { type: "Feature", geometry: { type: "Polygon", coordinates: [points] } };
}

function isDark() {
  const forced = document.documentElement.dataset.theme;
  return forced ? forced === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
}

function pinElement(color, label) {
  const pin = document.createElement("button");
  pin.type = "button";
  pin.className = "map-pin";
  pin.style.background = color;
  pin.setAttribute("aria-label", label);
  return pin;
}

async function drawMap(ctx, container, places) {
  const { config, profile } = ctx.data;
  try {
    // Why check first: the key is added at deploy time, so a local copy may not have one
    if (!config.mapboxToken) throw new Error("No map key set (MAPBOX_TOKEN at deploy)");
    const mapboxgl = await loadMapLibrary(config.mapLibraryVersion);
    if (!container.isConnected) return; // Cliff already left the screen
    mapboxgl.accessToken = config.mapboxToken;
    container.innerHTML = "";

    const home = [profile.home.lng, profile.home.lat];
    const ring = ringAround(profile.home, filters.miles);
    const map = new mapboxgl.Map({
      container,
      style: isDark() ? config.mapStyleDark : config.mapStyleLight,
      center: home,
      zoom: 10,
      // Why no rotate/tilt: nothing to get lost in.
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      // Why: one finger scrolls the PAGE, two fingers move the map. Before
      // this, swiping on the map trapped Cliff above the list.
      cooperativeGestures: true,
    });
    map.touchZoomRotate.disableRotation();

    // Fit the radar ring on screen
    const lngs = ring.geometry.coordinates[0].map((point) => point[0]);
    const lats = ring.geometry.coordinates[0].map((point) => point[1]);
    map.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: 16, animate: false },
    );

    map.on("load", () => {
      map.addSource("radar", { type: "geojson", data: ring });
      map.addLayer({
        id: "radar-fill",
        type: "fill",
        source: "radar",
        paint: { "fill-color": "#1d6b73", "fill-opacity": 0.06 },
      });
      map.addLayer({
        id: "radar-line",
        type: "line",
        source: "radar",
        paint: { "line-color": "#1d6b73", "line-width": 2, "line-dasharray": [2, 2] },
      });
    });

    // Home marker
    const homePin = document.createElement("div");
    homePin.className = "map-home";
    homePin.innerHTML = icon("home");
    new mapboxgl.Marker({ element: homePin }).setLngLat(home).addTo(map);

    // Place pins
    places.forEach((place) => {
      const kind = pinKind(ctx, place);
      const pin = pinElement(PIN_COLORS[kind], place.item.title);
      pin.addEventListener("click", () => openPlace(ctx, place.item.id));
      new mapboxgl.Marker({ element: pin })
        .setLngLat([place.item.place.lng, place.item.place.lat])
        .addTo(map);
    });
  } catch (error) {
    // Why a quiet message: the list below still has every place.
    console.warn(error);
    container.innerHTML = `<p class="map-loading muted">The map couldn't load right now. The list below has every place.</p>`;
  }
}
