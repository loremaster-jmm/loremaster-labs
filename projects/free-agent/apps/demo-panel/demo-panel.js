/*
  demo-panel.js
  What this file is: the controls behind John's Demo panel.
  What it does: reads the scenario list, turns the form into an address
  like "../cliff-app/?demo=busy-month&now=...#calendar", and loads that
  address into the phone frame.
  Why an address and not shared code: the app in the frame is exactly the
  real app, just told to run in demo mode. What you see is what Cliff gets.
*/

const APP_PATH = "../cliff-app/index.html";
const SCENARIOS_PATH = "../../data/demo-scenarios.json";

const form = document.getElementById("controls");
const scenarioSelect = document.getElementById("scenario-select");
const scenarioDescription = document.getElementById("scenario-description");
const nowInput = document.getElementById("now-input");
const frame = document.getElementById("phone-frame");
const directLink = document.getElementById("direct-link");

let scenarios = {};
let trigger = "";
let screen = "home";

// ---------- Build the app address from the form ----------
function buildAppUrl() {
  const params = new URLSearchParams({
    demo: scenarioSelect.value,
    now: nowInput.value,
    theme: form.elements.theme.value,
    text: form.elements.text.value,
  });
  if (trigger) params.set("trigger", trigger);
  return `${APP_PATH}?${params}#${screen}`;
}

function refreshFrame() {
  const url = buildAppUrl();
  frame.src = url;
  directLink.href = url;
  document.querySelectorAll("[data-trigger]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.trigger === trigger));
  });
}

// ---------- Scenario picker ----------
function showScenario(id) {
  const scenario = scenarios[id];
  scenarioDescription.textContent = scenario.description;
  nowInput.value = scenario.now;
}

async function start() {
  const response = await fetch(SCENARIOS_PATH);
  scenarios = (await response.json()).scenarios;
  scenarioSelect.innerHTML = Object.entries(scenarios)
    .map(([id, scenario]) => `<option value="${id}">${scenario.label}</option>`)
    .join("");
  showScenario(scenarioSelect.value);
  refreshFrame();
}

// ---------- Wire up controls ----------
scenarioSelect.addEventListener("change", () => {
  showScenario(scenarioSelect.value);
  refreshFrame();
});
form.addEventListener("change", (event) => {
  if (event.target !== scenarioSelect) refreshFrame();
});
document.querySelectorAll("[data-trigger]").forEach((button) => {
  button.addEventListener("click", () => {
    trigger = button.dataset.trigger;
    // Why: the remove-idea prompt lives on Ideas; everything else shows on Home
    screen = trigger === "remove-prompt" ? "ideas" : "home";
    refreshFrame();
  });
});
document.querySelectorAll("[data-screen]").forEach((button) => {
  button.addEventListener("click", () => {
    screen = button.dataset.screen;
    refreshFrame();
  });
});
document.getElementById("reset-button").addEventListener("click", () => {
  trigger = "";
  screen = "home";
  showScenario(scenarioSelect.value);
  refreshFrame();
});

start();
