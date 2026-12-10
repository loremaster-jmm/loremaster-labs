/*
  scripts/components/weather-line.js
  What this file is: the one-line weather on Home's Today card and the
  Calendar's Today view: "Sunny, 61° now. High 72°."
  What it does:
    - weatherLine() draws an empty, hidden line; bindWeather() fills it in
      once the forecast arrives, so the screen never waits on the weather.
    - Adds one short tip when it matters: heat ("Hot today: indoor ideas
      first"), rain, or a chilly morning.
  Where the forecast comes from: the weather service's free public forecast
  for Cliff's home (no account or key). Product name and address are in
  CONVENTIONS.md.
  Why it's quiet on failure: no signal or a slow service just means no
  weather line. Nothing else on the screen depends on it.
*/

import { now } from "../clock.js";
import { escapeHtml } from "../ui.js";
import { icon } from "./icons.js";

const SERVICE = "https://api.weather.gov";
// Why cache: the forecast changes slowly; one fetch an hour is plenty.
const FRESH_MS = 60 * 60 * 1000;
const CACHE_KEY = "free-agent:weather";

// Tips: the first one that matches is shown.
const HOT_F = 100;
const CHILLY_F = 45;
const RAIN_CHANCE = 50;

/** The placeholder line. It stays hidden until there's weather to show. */
export function weatherLine() {
  return `<p class="weather-line" data-weather hidden></p>`;
}

/** Fill in every weather line inside root (does nothing if there are none). */
export async function bindWeather(ctx, root) {
  const lines = root.querySelectorAll("[data-weather]");
  if (!lines.length) return;
  try {
    const weather = await loadWeather(ctx.data.profile.home);
    if (!weather) return;
    const html = `${icon("sun")}<span><b>${escapeHtml(weather.summary)}</b>${
      weather.tip ? `<small>${escapeHtml(weather.tip)}</small>` : ""
    }</span>`;
    lines.forEach((line) => {
      if (!line.isConnected) return; // Cliff already moved on
      line.innerHTML = html;
      line.hidden = false;
    });
  } catch (error) {
    console.warn("Weather not available", error);
  }
}

// ---------- Getting the forecast ----------

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
  } catch {
    return null;
  }
}

function writeCache(value) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(value));
  } catch {
    // A full phone just means we fetch again next time.
  }
}

async function getJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/geo+json" } });
  if (!response.ok) throw new Error(`Weather service said ${response.status}`);
  return response.json();
}

/**
 * The weather for home: { summary, tip }, from cache when it's fresh.
 * Two steps: the service first says which forecast covers home (kept for
 * good, it never changes), then gives that forecast.
 */
async function loadWeather(home) {
  const cache = readCache() ?? {};
  const place = `${home.lat.toFixed(4)},${home.lng.toFixed(4)}`;
  if (cache.place === place && cache.weather && Date.now() - cache.at < FRESH_MS) {
    return cache.weather;
  }
  let links = cache.place === place ? cache.links : null;
  if (!links) {
    const point = await getJson(`${SERVICE}/points/${place}`);
    links = {
      daily: point.properties.forecast,
      hourly: point.properties.forecastHourly,
    };
  }
  const [daily, hourly] = await Promise.all([getJson(links.daily), getJson(links.hourly)]);
  const weather = describe(daily.properties.periods, hourly.properties.periods);
  writeCache({ place, links, weather, at: Date.now() });
  return weather;
}

/** Turn the forecast into one plain line and maybe a tip. */
function describe(dailyPeriods, hourlyPeriods) {
  const current = hourlyPeriods[0];
  const date = now();
  // Today's daytime period gives the high; after dark, show tonight's low.
  const today = dailyPeriods.find((period) => period.isDaytime);
  const first = dailyPeriods[0];
  const later = first.isDaytime
    ? `High ${today.temperature}°.`
    : `Low tonight ${first.temperature}°.`;
  const summary = `${current.shortForecast}, ${current.temperature}° now. ${later}`;

  const rain = Math.max(
    ...hourlyPeriods.slice(0, 12).map((period) => period.probabilityOfPrecipitation?.value ?? 0),
  );
  let tip = "";
  if (first.isDaytime && today.temperature >= HOT_F) {
    tip = `Hot today: ${today.temperature}°. Indoor plans are the way to go.`;
  } else if (rain >= RAIN_CHANCE) {
    tip = "Good chance of rain in the next few hours.";
  } else if (date.getHours() < 11 && current.temperature <= CHILLY_F) {
    tip = "Chilly morning. Bring a jacket.";
  } else if (first.isDaytime && today.temperature >= 60 && today.temperature <= 85) {
    tip = "Nice day to get out.";
  }
  return { summary, tip };
}
