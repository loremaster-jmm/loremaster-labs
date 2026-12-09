/*
  scripts/screens/feedback.js
  What this file is: the Feedback screen.
  What it does: Cliff picks one quick chip ("It's working", "Too much" ...),
  can add his own words by talking (the big mic button) or typing, then taps
  Send. Notes are kept for John's admin panel, word for word.
  Why chips first: one tap is enough. Words are a bonus, never required.
*/

import { now, localStamp } from "../clock.js";
import { escapeHtml, masthead, showToast } from "../ui.js";
import { icon } from "../components/icons.js";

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
// Two ways to talk, behind one big button:
// 1. The browser's own speech-to-text (Chrome on Android, Safari on iPhone).
// 2. Fallback: open the keyboard so Cliff can tap its microphone key. Used
//    when the browser has no speech-to-text, or the phone blocks it (common
//    when the app is opened from a home-screen icon on an iPhone).
const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
let listener = null;
// Why remembered: once the phone says no, keep using the keyboard way
// instead of failing again on every tap.
let useKeyboard = !Recognition;

const TALK_IDLE = { icon: "mic", label: "Tap to talk", hint: "Say it in your own words" };
const TALK_ON = { icon: "stop", label: "Listening", hint: "Talk now. Tap here when you're done." };
const TALK_KEYBOARD = {
  icon: "mic",
  label: "Tap to talk",
  hint: "Then tap the mic on your keyboard",
};

function talkFace(button, face) {
  button.querySelector(".talk-icon").innerHTML = icon(face.icon);
  button.querySelector(".talk-label").textContent = face.label;
  button.querySelector(".talk-hint").textContent = face.hint;
}

/** Fallback: put the cursor in the box so the phone keyboard (and its mic key) opens. */
function openKeyboard(textarea, message) {
  textarea.focus();
  textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  if (message) showToast(message);
}

/**
 * Joins what was heard into one string.
 * Why the "startsWith" check: some Android phones repeat everything said so
 * far in each new piece; keeping only the longest stops doubled words.
 */
function heardText(results) {
  let text = "";
  for (const result of Array.from(results)) {
    const piece = result[0].transcript.trim();
    if (!piece) continue;
    if (piece.toLowerCase().startsWith(text.toLowerCase())) text = piece;
    else text = `${text} ${piece}`;
  }
  return text.trim();
}

function startListening(textarea, button, onChange) {
  if (useKeyboard) {
    openKeyboard(textarea);
    return;
  }
  const before = textarea.value.trim() ? `${textarea.value.trim()} ` : "";
  listener = new Recognition();
  listener.lang = "en-US";
  listener.interimResults = true;
  // Why continuous: Cliff can pause to think without being cut off.
  listener.continuous = true;
  listener.addEventListener("result", (event) => {
    textarea.value = before + heardText(event.results);
    onChange();
  });
  listener.addEventListener("end", () => stopListening(button));
  listener.addEventListener("error", (event) => {
    stopListening(button);
    if (event.error === "no-speech") {
      showToast("Didn't hear anything. Tap to try again.");
    } else if (event.error === "aborted") {
      // He tapped stop or left the screen: nothing to say.
    } else {
      // not-allowed, service-not-allowed, network, audio-capture ...
      useKeyboard = true;
      talkFace(button, TALK_KEYBOARD);
      openKeyboard(textarea, "Tap the microphone on your keyboard to talk.");
    }
  });
  try {
    listener.start();
  } catch {
    listener = null;
    useKeyboard = true;
    talkFace(button, TALK_KEYBOARD);
    openKeyboard(textarea, "Tap the microphone on your keyboard to talk.");
    return;
  }
  button.setAttribute("aria-pressed", "true");
  talkFace(button, TALK_ON);
}

function stopListening(button) {
  const active = listener;
  listener = null;
  active?.stop();
  if (button?.isConnected) {
    button.setAttribute("aria-pressed", "false");
    talkFace(button, useKeyboard ? TALK_KEYBOARD : TALK_IDLE);
  }
}

// Leaving the screen turns the microphone off.
addEventListener("hashchange", () => listener && stopListening(null));

function talkButton() {
  const face = useKeyboard ? TALK_KEYBOARD : TALK_IDLE;
  return `
    <button class="talk-button" type="button" data-talk aria-pressed="false">
      <span class="talk-icon" aria-hidden="true">${icon(face.icon)}</span>
      <span class="talk-words">
        <span class="talk-label">${face.label}</span>
        <span class="talk-hint">${face.hint}</span>
      </span>
    </button>`;
}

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

  const onHeard = () => {
    draft.text = textarea.value;
    refreshSend();
  };
  root.querySelector("[data-talk]").addEventListener("click", (event) => {
    const button = event.currentTarget;
    if (listener) stopListening(button);
    else startListening(textarea, button, onHeard);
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
    showToast("Thanks! Your note was sent.");
    location.hash = "#home";
  });
}
