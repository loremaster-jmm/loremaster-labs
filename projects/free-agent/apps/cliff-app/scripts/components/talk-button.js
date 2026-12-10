/*
  scripts/components/talk-button.js
  What this file is: the big "Tap to talk" button, used beside every big
  text box Cliff sees (Feedback, Calendar notes).
  What it does: turns his speech into text in the box next to it. Tap once
  to start, tap again (or pause long enough) to stop.
  Why one component: John's rule is that any big text box gets the same
  talk button, so it must look and work the same everywhere.
*/

import { showToast } from "../ui.js";
import { icon } from "./icons.js";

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

export function talkButton() {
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

/**
 * Wire a talk button to its text box.
 * @param button    the [data-talk] button from talkButton()
 * @param textarea  the box the words go into
 * @param onChange  called whenever new words land in the box
 */
export function bindTalk(button, textarea, onChange = () => {}) {
  if (!button || !textarea) return;
  button.addEventListener("click", () => {
    if (listener) stopListening(button);
    else startListening(textarea, button, onChange);
  });
}

/** Turn the microphone off (for example before saving or closing). */
export function stopTalk() {
  if (listener) stopListening(null);
}
