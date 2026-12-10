/*
  scripts/screens/feedback.js
  What this file is: the Feedback screen.
  What it does: Cliff picks one quick chip ("It's working", "Too much" ...),
  can add his own words by talking (the big mic button, components/talk-button.js)
  or typing, then taps Send. Notes are kept for John's admin panel, word for word.
  Why chips first: one tap is enough. Words are a bonus, never required.
*/

import { now, localStamp } from "../clock.js";
import { escapeHtml, masthead, showToast } from "../ui.js";
import { talkButton, bindTalk, stopTalk } from "../components/talk-button.js";

// ---------- The quick chips ----------
// Why these five: they map to what John changes month to month
// (keep going, fewer plans, more plans, fix a bug, try an idea).
export const FEEDBACK_CHIPS = [
  { id: "working", icon: "👍", label: "It's working" },
  { id: "too-much", icon: "😮‍💨", label: "Too much" },
  { id: "not-enough", icon: "🙂", label: "Not enough" },
  { id: "something-wrong", icon: "🛠️", label: "Something's wrong" },
  { id: "idea", icon: "💡", label: "I have an idea" },
];

// What Cliff has picked so far on this visit (cleared after Send).
const draft = { chip: null, text: "" };

// ---------- Screen ----------

function chipButtons() {
  return FEEDBACK_CHIPS.map(
    (chip) => `
      <button class="feedback-chip" type="button" data-chip="${chip.id}"
              aria-pressed="${draft.chip === chip.id}">
        ${escapeHtml(chip.label)}
      </button>`,
  ).join("");
}

function lastSent(ctx) {
  const latest = ctx.state.feedback.at(-1);
  if (!latest) return "";
  const chip = FEEDBACK_CHIPS.find((entry) => entry.id === latest.chip);
  const day = new Date(latest.at).toLocaleDateString("en-US", { month: "long", day: "numeric" });
  return `<p class="muted feedback-last">Last note sent ${escapeHtml(day)}${chip ? `: ${escapeHtml(chip.label)}` : ""}</p>`;
}

export function render(ctx) {
  return `
    ${masthead({ title: "Feedback", subtitle: "Tell us how it's going" })}
    <p class="screen-subtitle">How's it going? One tap is plenty.</p>
    <section class="card" aria-labelledby="feedback-pick">
      <h2 id="feedback-pick" class="saved-title">Pick one</h2>
      <div class="feedback-chips">${chipButtons()}</div>
    </section>
    <section class="card" aria-labelledby="feedback-words">
      <h2 id="feedback-words" class="saved-title">Want to say more? <span class="muted">(optional)</span></h2>
      ${talkButton()}
      <textarea id="feedback-text" class="feedback-text" rows="4"
                placeholder="Or type here">${escapeHtml(draft.text)}</textarea>
    </section>
    <button class="action-button action-primary send-button" type="button" data-send
            ${draft.chip || draft.text.trim() ? "" : "disabled"}>Send</button>
    ${lastSent(ctx)}`;
}

export function bind(ctx, root) {
  const textarea = root.querySelector("#feedback-text");
  const sendButton = root.querySelector("[data-send]");
  const refreshSend = () => {
    sendButton.disabled = !draft.chip && !draft.text.trim();
  };

  root.querySelectorAll("[data-chip]").forEach((button) => {
    button.addEventListener("click", () => {
      // Tapping the picked chip again un-picks it
      draft.chip = draft.chip === button.dataset.chip ? null : button.dataset.chip;
      root.querySelectorAll("[data-chip]").forEach((chip) => {
        chip.setAttribute("aria-pressed", String(chip.dataset.chip === draft.chip));
      });
      refreshSend();
    });
  });

  textarea.addEventListener("input", () => {
    draft.text = textarea.value;
    refreshSend();
  });

  bindTalk(root.querySelector("[data-talk]"), textarea, () => {
    draft.text = textarea.value;
    refreshSend();
  });

  sendButton.addEventListener("click", () => {
    stopTalk();
    ctx.state.feedback.push({
      chip: draft.chip,
      text: draft.text.trim(),
      at: localStamp(now()),
    });
    draft.chip = null;
    draft.text = "";
    ctx.saveState();
    showToast("Thanks! Your note was sent.");
    location.hash = "#home";
  });
}
