/*
  scripts/data.js
  What this file is: loads the data files the app runs on.
  What it does: fetches the idea bank, Cliff's starting profile, the
  What's new notes and the sports questions from the project's data/
  folder. In demo mode it also applies a fake scenario on top (extra
  activities, a fake week).
  Why data is fetched, not written into the code: John and Claude can edit
  the idea bank without touching any app code.
*/

const DATA_FOLDER = "../../data";

async function loadJson(fileName) {
  const response = await fetch(`${DATA_FOLDER}/${fileName}`);
  if (!response.ok) throw new Error(`Could not load ${fileName} (${response.status})`);
  return response.json();
}

/**
 * Load everything the app needs.
 * @param {string|null} demoScenarioId  a key from demo-scenarios.json, or null for real use
 * @returns {Promise<{ideas, profile, whatsNew, scenario}>}
 */
export async function loadAppData(demoScenarioId) {
  const [ideaBank, profile, whatsNew, config, sportsTalk] = await Promise.all([
    loadJson("idea-bank.json"),
    loadJson("cliff-starting-profile.json"),
    loadJson("whats-new.json"),
    loadJson("app-config.json"),
    // Why the fallback: a missing quiz file should never stop the app.
    loadJson("sports-talk.json").catch(() => ({ items: [] })),
  ]);

  let ideas = ideaBank.ideas;
  let activities = profile.activities;
  let myWeek = profile.myWeek;
  let scenario = null;

  // ---------- Demo scenario overlay ----------
  // Why: the demo shows "what if Cliff had been using it for a month" without
  // inventing any real data. Nothing here is saved to Cliff's shelf.
  if (demoScenarioId) {
    const demo = await loadJson("demo-scenarios.json");
    scenario = demo.scenarios[demoScenarioId] ?? null;
    if (scenario) {
      const promotedIds = scenario.profile.activities ?? [];
      // An idea he "goes to regularly" in the scenario becomes an activity.
      activities = [...activities, ...ideas.filter((idea) => promotedIds.includes(idea.id))];
      ideas = ideas.filter((idea) => !promotedIds.includes(idea.id));
      myWeek = scenario.profile.myWeek ?? myWeek;
    }
  }

  return {
    ideas,
    profile: { ...profile, activities, myWeek },
    whatsNew: whatsNew.notes,
    config,
    sportsTalk: sportsTalk.items,
    scenario,
  };
}
