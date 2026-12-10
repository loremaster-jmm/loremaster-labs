<!--
  CONVENTIONS.md
  What this file is: the rulebook for naming, structure and comments, plus the
  glossary of special terms and product names used anywhere in this repo.
  Rule of thumb: if two people could name or format something differently,
  the answer belongs here.
-->

# Conventions

These rules apply to every project in the repo. Industry standards come first;
John's preferences fill in wherever the standards leave a choice.

## 1. Naming

| Thing                    | Rule                                        | Example                            |
| ------------------------ | ------------------------------------------- | ---------------------------------- |
| Files and folders        | kebab-case (lowercase, words joined by `-`) | `idea-bank.json`, `admin-panel/`   |
| Number prefixes          | Only inside `docs/` folders, two digits     | `docs/01-start-here.md`            |
| Top-level markdown files | UPPERCASE by long-standing convention       | `README.md`, `CHANGELOG.md`        |
| JavaScript variables     | camelCase                                   | `todayItems`                       |
| JavaScript constants     | UPPER_SNAKE_CASE for fixed config values    | `HOME_RADIUS_MILES`                |
| CSS classes              | kebab-case, prefixed by the component       | `.today-card`, `.today-card-title` |
| CSS custom properties    | `--` plus kebab-case, grouped by purpose    | `--color-teal`, `--space-md`       |
| Data keys (JSON)         | camelCase, so JS can use them directly      | `"timeOfDay": "morning"`           |
| Branches                 | short kebab-case description                | `add-ideas-screen`                 |

**Why uppercase top-level docs?** GitHub, editors and every developer expect
`README.md`, `CHANGELOG.md` and friends in capitals. Breaking that habit would
cost more clarity than it gains.

**Descriptive names over product names.** Code, folders and docs say what a
thing _does_ (`responses-database`), not which product provides it. Product
names appear only in the [glossary](#glossary) below, so swapping a provider
later means editing one table.

## 2. Folder structure

- **Group by tool.** A project's `apps/<tool>/` folder holds everything that
  tool needs: HTML, CSS, JavaScript and images.
- **Split audiences in the launcher, not in folders.** Cliff's app and John's
  admin panel are separate tools; a small launcher page decides who sees what.
- **Data lives apart from code.** Hand-edited data (like an idea bank) goes in
  the project's `data/` folder. Anything a user creates goes in the database.
- **Shared before duplicated.** If two projects need the same thing, move it
  to `shared/`.

Every project starts from [templates/project-starter/](templates/project-starter/).

## 3. Comments

Every file gets three layers of comments. Example in HTML:

```html
<!--
  index.html
  What this file is: Cliff's home screen.
  What it does: shows today's plan, one check-in question and six big buttons.
-->

<!-- Today: large-print snapshot split into Morning and Afternoon -->
<section class="today-card">
  <!-- Why: two columns instead of a timeline, because times are loose and
       Cliff thinks in "morning" and "afternoon", not in hours. -->
  ...
</section>
```

1. **File header** at the very top: the file's name, what it is, what it does.
2. **Section notes**: one line above each logical section.
3. **"Why" notes** on anything a newcomer might change by mistake.

Comment syntax by language: HTML `<!-- -->`, CSS `/* */`, JavaScript `//` for
one line and `/** */` for function descriptions, Markdown uses an HTML comment
for its header. JSON cannot hold comments, so each JSON file is described in its folder's `README.md` instead.

## 4. Formatting

Formatting is automatic, so nobody argues about it.

- [Prettier](https://prettier.io/) formats HTML, CSS, JS, JSON and Markdown
  (`npm run format`). Settings live in `.prettierrc.json`.
- [ESLint](https://eslint.org/) catches JavaScript mistakes (`npm run lint`).
  Settings live in `eslint.config.js`.
- `.editorconfig` keeps every editor on 2-space indents and Unix line endings.

## 5. Docs every project keeps

| File           | Audience            | Purpose                                  |
| -------------- | ------------------- | ---------------------------------------- |
| `README.md`    | Developers          | How it works, how to run it              |
| `TLDR.md`      | Everyone else       | The gist, with personality and a diagram |
| `CHANGELOG.md` | Everyone            | What changed in each release             |
| `docs/NN-*.md` | Whoever needs depth | Decisions, guides, specs, in order       |

## Glossary

### Product names

This is the **only** place product names appear. Everywhere else uses the
descriptive name on the left.

| Descriptive name (used in code and docs) | Product                    | What it does for us                              |
| ---------------------------------------- | -------------------------- | ------------------------------------------------ |
| hosting                                  | Cloudflare Pages / Workers | Serves the apps and runs small server functions  |
| responses database                       | Cloudflare D1 (SQLite)     | Stores every tap Cliff makes                     |
| backups database                         | Cloudflare D1 (SQLite)     | Weekly copies, kept apart from the responses     |
| restore points (30 days)                 | Cloudflare D1 Time Travel  | Rewind a database to any minute, last 30 days    |
| hosting schedule                         | Cloudflare Cron Triggers   | Runs the weekly backup (Sundays 3 AM Phoenix)    |
| login service                            | Cloudflare Access          | Sign-in in front of the site (free tier)         |
| AI service                               | Cloudflare Workers AI      | Summarizes Cliff's long feedback notes (free)    |
| email service                            | Resend (free plan)         | Emails John each feedback note                   |
| map service                              | Mapbox                     | In-app map, address lookup, drive distances      |
| weather service                          | National Weather Service   | Free forecast for Cliff's home (api.weather.gov) |
| code home                                | GitHub                     | Stores code, history and pull requests           |
| design tool                              | Canva                      | Logo and brand artwork                           |

### Terms

| Term              | Meaning                                                                                         |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| monorepo          | One repository that holds many projects.                                                        |
| pull request (PR) | A proposed change that John reviews before it becomes part of `main`.                           |
| `main`            | The official, reviewed version of the code.                                                     |
| branch            | A working copy of the code where a change is made before it is reviewed.                        |
| kebab-case        | `words-joined-by-dashes`, all lowercase.                                                        |
| camelCase         | `wordsJoinedLikeThis`, first word lowercase.                                                    |
| design tokens     | Named values for colors, spacing and type (`--color-teal`) so the look is changed in one place. |
| idea bank         | Free Agent's tagged list of local activities it can suggest.                                    |
| check-in          | Free Agent's one-question card: "Had a good time? Would you go again?"                          |
| Things to Do Now  | Free Agent's button that offers exactly three suggestions for right now.                        |
| Calendar          | Free Agent's screen for the next two weeks in roomy blocks (replaced My Week and Loose).        |
| place card        | Free Agent's one card for any place: info box plus action bar, opened in the same pop-over.     |
| action bar        | The fixed row of six action tiles on every place card, always in the same order.                |
| info tip          | The "i" help box on a Cliff screen: open at first, then a small bubble he can reopen.           |
| skin              | A look Cliff can pick in Options; only colors, fonts and corners change, never the screens.     |
| demo mode         | A sandbox with fake data, so features can be shown without touching Cliff's real data.          |
