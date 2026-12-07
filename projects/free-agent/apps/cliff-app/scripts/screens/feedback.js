/*
  scripts/screens/feedback.js
  What this file is: the Feedback screen.
  What it does: Cliff picks one quick chip ("It's working", "Too much" ...),
  can add his own words by typing or by talking (the mic button), then taps
  Send. Notes are kept for John's admin panel, word for word.
  Why chips first: one tap is enough. Words are a bonus, never required.
*/

import { now, localStamp } from "../clock.js";
import { escapeHtml, backButton, showToast } from "../ui.js";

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

// ---------- Talking instead of typing ----------
// Why optional: not every phone browser offers speech-to-text. When it is
// missing, the keyboard's own microphone key still works.
const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
let listener = null;

function startListening(textarea, button) {
  listener = new Recognition();
  listener.lang = "en-US";
  listener.interimResults = true;
  const before = textarea.value ? `${textarea.value.trim()} ` : "";
  listener.addEventListener("result", (event) => {
    const words = Array.from(event.results)
      .map((result) => result[0].transcript)
      .join("");
    textarea.value = before + words;
    draft.text = textarea.value;
  });
  listener.addEventListener("end", () => stopListening(button));
  listener.addEventListener("error", () => {
    stopListening(button);
    showToast("Couldn't hear that. Try again, or type it.");
  });
  listener.start();
  button.setAttribute("aria-pressed", "true");
  button.textContent = "⏹ Stop";
}

function stopListening(button) {
  listener?.stop();
  listener = null;
  if (button.isConnected) {
    button.setAttribute("aria-pressed", "false");
    button.textContent = "🎤 Talk";
  }
}

// ---------- Screen ----------

function chipButtons() {
  return FEEDBACK_CHIPS.map(
    (chip) => `
      <button class="feedback-chip" type="button" data-chip="${chip.id}"
              aria-pressed="${draft.chip === chip.id}">
        <span aria-hidden="true">${chip.icon}</span> ${escapeHtml(chip.label)}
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
    ${backButton()}
    <h1 class="screen-title"><span aria-hidden="true">💬</span> Feedback</h1>
    <p class="screen-subtitle">How's it going? One tap is plenty.</p>
    <section class="card" aria-labelledby="feedback-pick">
      <h2 id="feedback-pick" class="saved-title">Pick one</h2>
      <div class="feedback-chips">${chipButtons()}</div>
    </section>
    <section class="card" aria-labelledby="feedback-words">
      <h2 id="feedback-words" class="saved-title">Want to say more? <span class="muted">(optional)</span></h2>
      <textarea id="feedback-text" class="feedback-text" rows="4"
                placeholder="Type here, or tap Talk and say it.">${escapeHtml(draft.text)}</textarea>
      ${
        Recognition
          ? `<button class="action-button action-secondary" type="button" data-talk aria-pressed="false">🎤 Talk</button>`
          : `<p class="muted">Tip: tap the 🎤 on your keyboard to talk instead of type.</p>`
      }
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

  root.querySelector("[data-talk]")?.addEventListener("click", (event) => {
    const button = event.currentTarget;
    if (listener) stopListening(button);
    else startListening(textarea, button);
  });

  sendButton.addEventListener("click", () => {
    if (listener) stopListening(root.querySelector("[data-talk]"));
    ctx.state.feedback.push({
      chip: draft.chip,
      text: draft.text.trim(),
      at: localStamp(now()),
    });
    draft.chip = null;
    draft.text = "";
    ctx.saveState();
    showToast("Thanks! Your note was sent. 🙌");
    location.hash = "#home";
  });
}
