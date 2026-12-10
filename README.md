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
  404.html              page for addresses that don't exist
  scripts/              repo tools (build-site.js gathers web files for hosting)
  worker/               small server program: routes /api/<project>/ calls, checks sign-in
  wrangler.jsonc        hosting settings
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

Hosting is connected to this repo. Every push to `main` deploys the live
site, and every pull request gets its own preview link in a comment.

- `wrangler.jsonc` holds the hosting settings.
- `scripts/build-site.js` copies only the web files (launcher, `shared/styles/`,
  each project's `apps/` and `data/`) into `dist/`, which is what goes online.
- `index.html` at the root is the launcher: the site's front page.
- `worker/index.js` runs for `/api/` addresses, handing each call to that
  project's `projects/<name>/worker/` code, and for the few pages listed in
  `run_worker_first` (launcher, admin and demo panels, Cliff's app front
  door) so Cliff can be sent to his own app. `worker/access.js` checks the
  login service's signed pass.
- Databases are listed in `wrangler.jsonc`; pull request previews get their
  own preview database so tests never touch real data. Free Agent has two:
  responses (Cliff's taps) and backups (weekly copies).
- A weekly schedule (`triggers` in `wrangler.jsonc`, Sundays 10:00 UTC)
  runs each project's weekly job through `scheduled()` in `worker/index.js`.
- Settings that hold emails or login details (`ACCESS_TEAM_DOMAIN`,
  `ACCESS_AUD`, `CLIFF_EMAILS`, `ADMIN_EMAILS`) live in the hosting
  dashboard, never in the repo. `keep_vars` stops deploys from wiping them.
- Feedback emails need a hosting **secret**, `RESEND_API_KEY` (the email
  service key); optional `FEEDBACK_EMAIL_TO` overrides who gets them (default:
  first address in `ADMIN_EMAILS`). Without the key, notes and summaries are
  still saved, just not emailed. Summaries use the `AI` binding in
  `wrangler.jsonc` (no key needed).
- Keys are never committed. The map key is a hosting build variable,
  `MAPBOX_TOKEN`, that `build-site.js` writes into the site copy. Without it
  the map screen shows its place list only.

Product names and how they map to our descriptive names are listed once, in
[CONVENTIONS.md](CONVENTIONS.md#glossary).

## Where to look next

| If you want to...                   | Read                                           |
| ----------------------------------- | ---------------------------------------------- |
| Understand naming and comment rules | [CONVENTIONS.md](CONVENTIONS.md)               |
| Know why something was decided      | [docs/03-decisions.md](docs/03-decisions.md)   |
| Start a new project                 | [docs/01-start-here.md](docs/01-start-here.md) |
| See what changed                    | [CHANGELOG.md](CHANGELOG.md)                   |
