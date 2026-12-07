/*
  scripts/ideas-list.js
  What this file is: the idea list as John sees it.
  What it does: combines the idea bank file, the regular activities, John's
  edits and his added ideas into one list, and looks up names by id.
*/

/** Every idea with John's edits applied (hidden ones included, marked). */
export function allIdeas(ctx) {
  const { ideaEdits, addedIdeas } = ctx.shared;
  const fromBank = ctx.data.ideas.map((idea) => ({
    ...idea,
    ...(ideaEdits[idea.id] ?? {}),
    source: "bank",
  }));
  return [...fromBank, ...addedIdeas.map((idea) => ({ ...idea, source: "added" }))];
}

/** A readable name for any id: idea, regular activity, or the id itself. */
export function titleOf(ctx, ideas, id) {
  return (
    ideas.find((idea) => idea.id === id)?.title ??
    ctx.data.profile.activities.find((item) => item.id === id)?.title ??
    id
  );
}
