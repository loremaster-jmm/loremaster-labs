<!--
  docs/03-decisions.md
  What this file is: the repo-wide decisions log. Each entry records what was
  decided, when, and why, so nobody has to re-argue it later.
  Project-specific decisions live in each project's own docs/ folder.
  Newest entries go at the bottom; entries are never deleted, only superseded.
-->

# 03 · Decisions log

| #   | Date       | Decision                                                                  | Why                                                                                                                           |
| --- | ---------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 1   | 2026-12-07 | One monorepo, `loremaster-labs`, for all of John's Claude projects        | Shared conventions and code in one place; one place to look.                                                                  |
| 2   | 2026-12-07 | kebab-case names everywhere; number prefixes only in `docs/`              | Industry-standard for web files; numbers keep docs in reading order without cluttering code.                                  |
| 3   | 2026-12-07 | Top-level docs stay UPPERCASE (`README.md`, etc.)                         | Universal convention; tools and people look for these exact names.                                                            |
| 4   | 2026-12-07 | Group by tool (`apps/<tool>/`), audience split in the launcher            | Everything for a tool is in one folder; Cliff vs John is a routing choice, not a folder one.                                  |
| 5   | 2026-12-07 | Comments: file header + section notes + "why" notes                       | Readable by a professional and by someone with light HTML/JS experience.                                                      |
| 6   | 2026-12-07 | Product names only in the CONVENTIONS glossary                            | Code reads by purpose; swapping a provider means editing one table.                                                           |
| 7   | 2026-12-07 | Every change goes through a pull request; only John merges                | John stays in control of what ships.                                                                                          |
| 8   | 2026-12-07 | No build step for apps (plain HTML, CSS and JavaScript)                   | Nothing to compile or break; easy to read and to host for free.                                                               |
| 9   | 2026-12-07 | Prettier + ESLint for formatting and checks                               | The most common pair in web projects; removes style debates.                                                                  |
| 10  | 2026-12-07 | Host on Cloudflare's free tier first; custom domain later                 | Free, fast, no servers to maintain; domain can be added without code changes.                                                 |
| 11  | 2026-12-07 | Host as a static site; a deploy step copies only web files into `dist/`   | Docs, tooling and installed packages stay off the web; the copy changes nothing, so "no build step" still holds for the apps. |
| 12  | 2026-12-07 | One small server program (`worker/`) for the whole repo, only for `/api/` | Pages stay plain static files; each project adds its own API module without new hosting setup.                                |
| 13  | 2026-12-07 | Pull request previews use separate preview databases                      | A test build can never change real data.                                                                                      |
| 14  | 2026-12-07 | The API verifies the login service's signed pass itself                   | Never trust an email it hasn't checked; without login settings the API simply refuses.                                        |
