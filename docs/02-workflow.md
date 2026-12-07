<!--
  docs/02-workflow.md
  What this file is: how a change goes from idea to `main`.
-->

# 02 · Workflow

```mermaid
flowchart LR
    I[Idea or request] --> B[Branch]
    B --> W[Work + check]
    W --> P[Pull request]
    P --> R{John reviews}
    R -- changes needed --> W
    R -- approved --> M[John merges to main]
    M --> L[CHANGELOG line]
```

## Rules

1. **Never commit straight to `main`.** All work happens on a branch.
2. **One pull request, one purpose.** A PR that "adds the Ideas screen" should
   not also rename the map.
3. **Fill in the PR template.** It asks what changed, why, and how to check it.
4. **Run the checks before asking for review:** `npm run check`.
5. **Only John merges.** Claude opens PRs and fixes review comments, but never
   merges its own work.
6. **Anything that costs money or changes hosting settings** is called out in
   the PR description and waits for John's explicit OK.

## Commit messages

Short summary line in the imperative ("Add Loose tab", not "Added Loose tab"),
then a blank line and any detail worth keeping.

## Releases

Each project versions itself (`v0.1`, `v0.2` ...). When a PR completes a
release, the project's `CHANGELOG.md` moves items from **Unreleased** into a
dated version section.
