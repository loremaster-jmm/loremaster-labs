/*
  scripts/screens/activities.js
  What this file is: the Activities screen (Cliff's regulars).
  What it does: one card per regular activity with:
    - "I went today": logs an outing so it counts on the Stats screen
    - Directions, Call and a star for favorites
    - For ideas he made regulars: a small "Not a regular anymore" link
      that sends it back to the Ideas list
  Why "I went today" lives here: regulars like the gym never pass through
  the Ideas screen, so this is the one-tap way to count them.
*/

import { now, localStamp } from "../clock.js";
import { distanceMiles, friendlyDistance, hoursLine, directionsUrl } from "../places.js";
import { escapeHtml, backButton, showToast, ratingLine, formatPhone, playChime } from "../ui.js";
import { isCliffsRegular } from "../regulars.js";

/** True when an outing for this activity is already logged today. */
function wentToday(ctx, id) {
  const today = localStamp(now()).slice(0, 10);
  return ctx.state.outings.some(
    (outing) => outing.activityId === id && outing.at.slice(0, 10) === today,
  );
}

function activityCard(ctx, item) {
  const starred = ctx.state.favorites.includes(item.id);
  const done = wentToday(ctx, item.id);
  const { place } = item;
  const facts = [];
  if (place) {
    const miles = distanceMiles(ctx.data.profile.home, place);
    facts.push(`📍 ${friendlyDistance(miles)} · ${place.address}`);
    facts.push(`🕘 ${hoursLine(item, now())}`);
    if (place.phone) facts.push(`📞 ${formatPhone(place.phone)}`);
  }
  // Why only when rated: "Not rated yet" on his own gym reads like a nag.
  const rating = ratingLine(ctx, item.id);
  if (rating !== "Not rated yet") facts.push(rating);

  return `
    <article class="card activity-card">
      <h2 class="pick-title">${starred ? '<span aria-label="Favorite">★</span> ' : ""}${escapeHtml(item.title)}</h2>
      <p class="pick-blurb">${escapeHtml(item.blurb)}</p>
      <ul class="idea-facts">${facts.map((fact) => `<li>${escapeHtml(fact)}</li>`).join("")}</ul>
      <button class="action-button action-primary went-button" type="button"
              data-went="${escapeHtml(item.id)}" ${done ? "disabled" : ""}>
        ${done ? "Counted for today ✓" : "✅ I went today"}
      </button>
      <div class="idea-actions">
        ${
          place
            ? `<a class="action-button action-secondary" target="_blank" rel="noopener"
                  href="${directionsUrl(place, ctx.state.settings.mapApp)}">Directions</a>`
            : ""
        }
        ${place?.phone ? `<a class="action-button action-secondary" href="tel:${escapeHtml(place.phone)}">Call</a>` : ""}
        <button class="action-button action-quiet" type="button" data-star="${escapeHtml(item.id)}">
          ${starred ? "★ Favorite" : "☆ Add to favorites"}
        </button>
      </div>
      ${
        isCliffsRegular(ctx.state, item.id)
          ? `<button class="text-button" type="button" data-drop="${escapeHtml(item.id)}">Not a regular anymore</button>`
          : ""
      }
    </article>`;
}

export function render(ctx) {
  const regulars = ctx.data.profile.activities;
  const cards = regulars.length
    ? regulars.map((item) => activityCard(ctx, item)).join("")
    : `<p class="card empty-note">No regulars yet. Ideas you love can become regulars.</p>`;
  return `
    ${backButton()}
    <h1 class="screen-title"><span aria-hidden="true">🏅</span> Activities</h1>
    <p class="screen-subtitle">Your regulars. Tap "I went today" so it counts.</p>
    ${cards}
    <a class="action-button action-secondary" href="#ideas">💡 Find something new</a>`;
}

export function bind(ctx, root) {
  root.querySelectorAll("[data-went]").forEach((button) => {
    button.addEventListener("click", () => {
      // Why checkedIn: true: he already knows he likes his regulars, so Home
      // doesn't ask "Had a good time?" after every gym visit.
      ctx.state.outings.push({
        activityId: button.dataset.went,
        at: localStamp(now()),
        checkedIn: true,
        logged: "regular",
      });
      ctx.saveState();
      playChime(ctx);
      showToast("Nice! That one counts. 💪");
      ctx.rerender();
    });
  });

  root.querySelectorAll("[data-star]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.star;
      const starred = ctx.state.favorites.includes(id);
      ctx.state.favorites = starred
        ? ctx.state.favorites.filter((fav) => fav !== id)
        : [...ctx.state.favorites, id];
      ctx.saveState();
      showToast(starred ? "Removed from favorites" : "⭐ Added to favorites");
      ctx.rerender();
    });
  });

  root.querySelectorAll("[data-drop]").forEach((button) => {
    button.addEventListener("click", () => {
      ctx.state.regulars = ctx.state.regulars.filter((entry) => entry.id !== button.dataset.drop);
      ctx.refreshRegulars();
      ctx.saveState();
      showToast("Moved back to Ideas");
      ctx.rerender();
    });
  });
}
