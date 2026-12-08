/*
  scripts/regulars.js
  What this file is: turns ideas Cliff loves into regulars, and applies the
  plans John sets for him.
  What it does:
    - An idea Cliff made a regular moves from the Ideas list to his
      Activities (and the map shows it as a regular, in teal).
    - An idea John put on My Week or the Loose tab counts as a regular too.
    - John's plans (from the admin panel) replace the starting profile's
      My Week and Loose lists, once he has saved any.
  Why keep the original lists: so a regular Cliff drops goes straight back
  into the Ideas rotation without reloading the app.
*/

const base = new WeakMap();

/** Ids of every idea that should count as a regular right now. */
export function promotedIds(state, plan) {
  const fromCliff = state.regulars.map((entry) => entry.id);
  const fromPlans = [...plan.myWeek, ...plan.loose].map((entry) => entry.activityId);
  return new Set([...fromCliff, ...fromPlans]);
}

/**
 * Rebuild data.profile.activities and data.ideas from the original lists.
 * Call once at start and again whenever Cliff adds or drops a regular.
 */
export function applyRegulars(data, state, shared) {
  if (!base.has(data)) {
    base.set(data, {
      activities: data.profile.activities,
      ideas: data.ideas,
      myWeek: data.profile.myWeek,
      loose: data.profile.loose,
    });
  }
  const original = base.get(data);
  // Why "plan ?? profile": until John saves a plan, the starting profile rules.
  const plan = shared?.plan ?? { myWeek: original.myWeek, loose: original.loose };
  const promoted = promotedIds(state, plan);
  const baseIds = new Set(original.activities.map((item) => item.id));

  data.profile.myWeek = plan.myWeek;
  data.profile.loose = plan.loose;
  data.profile.activities = [
    ...original.activities,
    ...original.ideas.filter((idea) => promoted.has(idea.id) && !baseIds.has(idea.id)),
  ];
  data.ideas = original.ideas.filter((idea) => !promoted.has(idea.id));
}

/** True if Cliff himself made this idea a regular (so he can undo it). */
export function isCliffsRegular(state, id) {
  return state.regulars.some((entry) => entry.id === id);
}
