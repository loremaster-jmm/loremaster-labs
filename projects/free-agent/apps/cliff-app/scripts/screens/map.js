/*
  scripts/screens/map.js
  What this file is: the Map screen, a "radar" centered on Cliff's home.
  What it does:
    - Shows his regular places (teal), new ideas (orange) and favorites
      (gold star) as pins within a chosen distance of home.
    - A distance slider (1 to 25 miles), category chips and a Favorites
      filter narrow what's shown.
    - Tapping a pin (or a row in the list below the map) opens a card with
      details, Directions, Call, Website, his rating, and a star.
  The map itself comes from the map service (product name in CONVENTIONS.md)
  and loads only when this screen opens. If it can't load (no signal), the
  list below the map still works.
*/

import { now } from "../clock.js";
import { distanceMiles, friendlyDistance, hoursLine, directionsUrl } from "../places.js";
import { escapeHtml, backButton, findItem, showToast } from "../ui.js";

// ---------- Filters (kept while the app is open) ----------
const filters = { miles: 10, group: "all", favoritesOnly: false };
let selectedId = null;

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
  return allPlaces(ctx)
    .map((place) => ({ ...place, miles: distanceMiles(home, place.item.place) }))
    .filter((place) => place.miles <= filters.miles)
    .filter((place) => !group.categories || group.categories.includes(place.item.category))
    .filter((place) => !filters.favoritesOnly || ctx.state.favorites.includes(place.item.id))
    .sort((a, b) => a.miles - b.miles);
}

function pinKind(ctx, place) {
  return ctx.state.favorites.includes(place.item.id) ? "favorite" : place.kind;
}

// ---------- Pieces of the screen ----------

function controls(ctx) {
  const chips = GROUPS.map(
    (group) => `
      <button class="day-chip" type="button" data-group="${group.id}"
              aria-pressed="${filters.group === group.id}">${group.label}</button>`,
  ).join("");
  return `
    <label class="map-slider">
      <span>Within <strong id="miles-label">${filters.miles}</strong> miles of home</span>
      <input type="range" min="1" max="${ctx.data.profile.radiusMiles}" step="1"
             value="${filters.miles}" id="miles-input" aria-describedby="miles-label">
    </label>
    <div class="day-chips" role="group" aria-label="Kinds of places">
      <button class="day-chip" type="button" data-favorites aria-pressed="${filters.favoritesOnly}">⭐ Favorites</button>
      ${chips}
    </div>`;
}

function legend() {
  return `
    <p class="map-legend" aria-hidden="true">
      <span><i style="background:${PIN_COLORS.regular}"></i>Your regulars</span>
      <span><i style="background:${PIN_COLORS.idea}"></i>New ideas</span>
      <span><i style="background:${PIN_COLORS.favorite}"></i>Favorites</span>
    </p>`;
}

function ratingLine(ctx, id) {
  const latest = ctx.state.ratings
    .filter((rating) => rating.activityId === id)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  if (!latest) return "Not rated yet";
  return latest.liked ? "👍 You'd go again" : "👎 Not for you";
}

function placeCard(ctx, place) {
  const { item } = place;
  const starred = ctx.state.favorites.includes(item.id);
  const phone = item.place.phone;
  return `
    <article class="card place-card" aria-live="polite">
      <p class="reason-label">${place.kind === "regular" ? "Your regular" : "✨ New idea"}</p>
      <h2 class="pick-title">${escapeHtml(item.title)}</h2>
      <p class="pick-blurb">${escapeHtml(item.blurb)}</p>
      <ul class="idea-facts">
        <li>📍 ${friendlyDistance(place.miles)} · ${escapeHtml(item.place.address)}</li>
        <li>🕘 ${escapeHtml(hoursLine(item, now()))}</li>
        <li>${ratingLine(ctx, item.id)}</li>
        ${phone ? `<li>📞 ${escapeHtml(formatPhone(phone))}</li>` : ""}
      </ul>
      <div class="idea-actions">
        <a class="action-button action-primary idea-try" target="_blank" rel="noopener"
           href="${directionsUrl(item.place, ctx.state.settings.mapApp)}">Directions</a>
        ${phone ? `<a class="action-button action-secondary" href="tel:${escapeHtml(phone)}">Call</a>` : ""}
        ${
          item.place.website
            ? `<a class="action-button action-secondary" target="_blank" rel="noopener"
                  href="${escapeHtml(item.place.website)}">Website</a>`
            : ""
        }
        <button class="action-button action-quiet" type="button" data-star="${escapeHtml(item.id)}">
          ${starred ? "★ Favorite" : "☆ Add to favorites"}
        </button>
      </div>
    </article>`;
}

/** "+16029385688" becomes "(602) 938-5688". */
function formatPhone(phone) {
  const digits = phone.replace(/\D/g, "").slice(-10);
  return digits.length === 10
    ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
    : phone;
}

function placeList(ctx, places) {
  if (places.length === 0) {
    return `<p class="card empty-note">Nothing matches. Try a bigger distance or "All".</p>`;
  }
  return `
    <h2 class="saved-title">${places.length} ${places.length === 1 ? "place" : "places"}</h2>
    <ul class="place-list">
      ${places
        .map(
          (place) => `
        <li>
          <button class="place-row" type="button" data-place="${escapeHtml(place.item.id)}"
                  aria-pressed="${selectedId === place.item.id}">
            <i class="place-dot" style="background:${PIN_COLORS[pinKind(ctx, place)]}"></i>
            <span class="place-row-title">${escapeHtml(place.item.title)}</span>
            <span class="muted">${friendlyDistance(place.miles)}</span>
          </button>
        </li>`,
        )
        .join("")}
    </ul>`;
}

// ---------- Screen ----------

export function render(ctx) {
  const places = visiblePlaces(ctx);
  const selected = places.find((place) => place.item.id === selectedId);
  return `
    ${backButton()}
    <h1 class="screen-title">Map</h1>
    ${controls(ctx)}
    <div id="map" class="map-box" role="img" aria-label="Map of places near home">
      <p class="map-loading muted">Loading map…</p>
    </div>
    ${legend()}
    ${selected ? placeCard(ctx, selected) : `<p class="muted map-hint">Tap a pin or a place below for details.</p>`}
    ${placeList(ctx, places)}`;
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
  root.querySelector("[data-favorites]").addEventListener("click", () => {
    filters.favoritesOnly = !filters.favoritesOnly;
    rerenderKeepingScroll();
  });
  root.querySelectorAll("[data-place]").forEach((row) =>
    row.addEventListener("click", () => {
      selectedId = row.dataset.place;
      ctx.rerender();
      root.querySelector(".place-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }),
  );
  root.querySelector("[data-star]")?.addEventListener("click", (event) => {
    const id = event.currentTarget.dataset.star;
    const starred = ctx.state.favorites.includes(id);
    ctx.state.favorites = starred
      ? ctx.state.favorites.filter((fav) => fav !== id)
      : [...ctx.state.favorites, id];
    ctx.saveState();
    showToast(starred ? "Removed from favorites" : `⭐ ${findItem(ctx, id).title} is a favorite`);
    rerenderKeepingScroll();
  });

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
      // Why no rotate/tilt: one-finger panning only, nothing to get lost in
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      cooperativeGestures: false,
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
    homePin.textContent = "🏠";
    new mapboxgl.Marker({ element: homePin }).setLngLat(home).addTo(map);

    // Place pins
    places.forEach((place) => {
      const kind = pinKind(ctx, place);
      const pin = pinElement(PIN_COLORS[kind], place.item.title);
      if (place.item.id === selectedId) pin.classList.add("is-selected");
      pin.addEventListener("click", () => {
        selectedId = place.item.id;
        const y = window.scrollY;
        ctx.rerender();
        window.scrollTo(0, y);
      });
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
