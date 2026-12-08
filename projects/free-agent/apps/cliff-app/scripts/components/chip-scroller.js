/*
  scripts/components/chip-scroller.js
  What this file is: a row of round "chips" (days, filters) that slides
  sideways, with ‹ and › buttons at the ends.
  What it does: hides the thin scrollbar and shows a round arrow button on
  any side that has more chips to see. Tapping an arrow slides the row.
  Why: a scrollbar is easy to miss and looks messy; the arrows tell Cliff
  "there's more this way" and give him something big to tap.
*/

import { icon } from "./icons.js";

/**
 * @param {string} chipsHtml  the chip buttons, already drawn by the screen
 * @param {string} label      what a screen reader announces for the row
 */
export function chipScroller(chipsHtml, label) {
  return `
    <div class="chip-scroller">
      <button class="chip-arrow is-left" type="button" data-chip-scroll="-1" aria-label="Show earlier" hidden>${icon("back")}</button>
      <div class="chip-row" role="group" aria-label="${label}">${chipsHtml}</div>
      <button class="chip-arrow is-right" type="button" data-chip-scroll="1" aria-label="Show more">${icon("next")}</button>
    </div>`;
}

/** Wire every chip scroller on the screen. Call from a screen's bind(). */
export function bindChipScrollers(root) {
  root.querySelectorAll(".chip-scroller").forEach((scroller) => {
    const row = scroller.querySelector(".chip-row");
    const left = scroller.querySelector(".is-left");
    const right = scroller.querySelector(".is-right");
    const update = () => {
      left.hidden = row.scrollLeft < 4;
      right.hidden = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
    };
    // Why: keep the chosen chip in view after a redraw (e.g. Saturday picked).
    const chosen = row.querySelector('[aria-pressed="true"]');
    if (chosen && chosen.offsetLeft + chosen.offsetWidth > row.clientWidth) {
      row.scrollLeft = chosen.offsetLeft - 48;
    }
    row.addEventListener("scroll", update, { passive: true });
    scroller.querySelectorAll("[data-chip-scroll]").forEach((arrow) =>
      arrow.addEventListener("click", () => {
        row.scrollBy({
          left: Number(arrow.dataset.chipScroll) * row.clientWidth * 0.7,
          behavior: "smooth",
        });
      }),
    );
    update();
  });
}
