<!--
  README.md
  What this file is: the technical front door to the loremaster-labs monorepo.
  Who it is for: anyone who builds, reviews or deploys code here.
  Plain-English version: see TLDR.md.
-->

# loremaster-labs

One monorepo for every project John builds with Claude. Each project lives in
its own folder under `projects/`, shares a common set of conventions, and can
reuse code from `shared/`.

> Not a developer? Read [TLDR.md](TLDR.md) instead. It is shorter and funnier.

## Projects

| Project                            | What it is                                                                | Status         |
| ---------------------------------- | ------------------------------------------------------------------------- | -------------- |
| [free-agent](projects/free-agent/) | Large-print phone web app that helps Cliff plan a fun, social retirement. | v0.1 in review |

## Repo layout

```text
loremaster-labs/
  index.html            launcher: front page of the hosted site
  README.md             you are here (technical overview)
  TLDR.md               plain-English one-pager with a diagram
  CONVENTIONS.md        naming rules, comment style, glossary of terms
  CHANGELOG.md          what changed, release by release
  docs/                 repo-wide guides; numbered so they read in order
  shared/               code and styles reused by more than one project
  templates/            copy-paste starting point for a new project
  projects/             one folder per project (see the table above)
  .github/              pull request template
  package.json          dev tools only (formatting and linting)
  eslint.config.js      JavaScript checking rules
  .prettierrc.json      formatting rules (line width, quotes, commas)
  .editorconfig         whitespace rules for every editor
  .gitignore            files git never tracks (secrets, installed packages)
```

Every project folder follows the same shape. See
[templates/project-starter/](templates/project-starter/) for the starting point.

## Quick start

Requirements: [Node.js](https://nodejs.org/) 20 or newer (only for the
formatting and linting tools; the apps themselves need no build step).

```bash
npm install          # installs Prettier and ESLint, nothing else
npm run format       # rewrites files to the shared style
npm run lint         # checks JavaScript for mistakes
npm run check        # format check + lint, the same as a reviewer would run
```

## How changes happen

1. Work happens on a branch, never directly on `main`.
2. Every change opens a pull request using the
   [pull request template](.github/pull_request_template.md).
3. John reviews and merges. Nobody else merges.
4. Each merged change gets a line in [CHANGELOG.md](CHANGELOG.md).

The full workflow is in [docs/02-workflow.md](docs/02-workflow.md).

## Hosting

Apps are hosted on Cloudflare's free tier (static hosting, serverless functions
and a small database). Product names and how they map to our descriptive names
are listed once, in [CONVENTIONS.md](CONVENTIONS.md#glossary). Nothing is
deployed yet; deployment settings arrive with each project's first release.

## Where to look next

| If you want to...                   | Read                                           |
| ----------------------------------- | ---------------------------------------------- |
| Understand naming and comment rules | [CONVENTIONS.md](CONVENTIONS.md)               |
| Know why something was decided      | [docs/03-decisions.md](docs/03-decisions.md)   |
| Start a new project                 | [docs/01-start-here.md](docs/01-start-here.md) |
| See what changed                    | [CHANGELOG.md](CHANGELOG.md)                   |
