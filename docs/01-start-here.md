<!--
  docs/01-start-here.md
  What this file is: orientation for the repo and how to start a new project.
-->

# 01 · Start here

## The three-second tour

- Building something? Open its folder in `projects/`.
- Reusing something? Check `shared/` first.
- Starting something? Copy `templates/project-starter/`.

## Starting a new project

1. Copy `templates/project-starter/` to `projects/<project-name>/`
   (kebab-case, for example `projects/recipe-box/`).
2. Fill in the project's `README.md` and `TLDR.md`. Delete any section that
   does not apply rather than leaving it empty.
3. Add the project to the table in the root `README.md`.
4. Record the first big choices in the project's `docs/01-decisions.md`.
5. Open a pull request (see [02-workflow.md](02-workflow.md)).

## What a project folder looks like

```text
projects/<project-name>/
  README.md        technical overview for developers
  TLDR.md          plain-English one-pager
  CHANGELOG.md     releases for this project
  docs/            numbered pages: decisions, specs, guides
  apps/            one folder per tool (for example cliff-app/, admin-panel/)
  data/            hand-edited data files, kept apart from code
```
