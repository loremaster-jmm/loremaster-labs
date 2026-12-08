/*
  scripts/components/action-bar.js
  What this file is: the action bar, the one block of big square buttons
  Cliff uses everywhere.
  What it does: draws up to six buttons in rows of three, each an icon over
  a short label. Home uses it to get around; every place card uses it for
  the same six place actions, in the same order.
  Why one component: Cliff's biggest hurdle is things moving around. The
  same block, in the same spot, doing the same jobs, is easy to learn once.
*/

import { escapeHtml } from "../ui.js";
import { icon } from "./icons.js";

/**
 * @param {Array<{label, icon, href?, external?, action?, id?, primary?, on?, disabled?}>} items
 *   href: a link (Directions, Call, a screen). action + id: a button that
 *   place-card.js handles (data-place-action / data-place-id).
 * @param {string} label  what a screen reader announces for the whole block
 */
export function actionBar(items, label) {
  const buttons = items
    .map((item) => {
      const classes = ["action-tile", item.primary ? "is-primary" : "", item.on ? "is-on" : ""]
        .filter(Boolean)
        .join(" ");
      const inside = `${icon(item.icon)}<span>${escapeHtml(item.label)}</span>`;
      if (item.disabled) {
        return `<span class="${classes}" aria-disabled="true">${inside}</span>`;
      }
      if (item.href) {
        const outside = item.external ? ' target="_blank" rel="noopener"' : "";
        return `<a class="${classes}" href="${escapeHtml(item.href)}"${outside}>${inside}</a>`;
      }
      return `<button class="${classes}" type="button" data-place-action="${item.action}"
                data-place-id="${escapeHtml(item.id ?? "")}" aria-pressed="${item.on ? "true" : "false"}">${inside}</button>`;
    })
    .join("");
  return `<nav class="action-bar" aria-label="${escapeHtml(label)}">${buttons}</nav>`;
}
