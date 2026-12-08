<!--
  README.md
  What this file is: technical overview of Free Agent.
  Plain-English version: TLDR.md.
-->

# Free Agent

A large-print phone web app that helps Cliff fill his retirement with good
reasons to leave the house. Each day it shows what's on, asks one quick
question about how an outing went, and offers three good things to do right
now. John gets a private demo panel today, and an admin panel later.

> Plain-English version: [TLDR.md](TLDR.md) · Full design: [docs/01-design-brief.md](docs/01-design-brief.md) · Design rules: [docs/03-design-principles.md](docs/03-design-principles.md)

## Tools in this project

| Folder              | What it is                                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------------------------------- |
| `apps/cliff-app/`   | Cliff's app: Home, Calendar, Things to Do Now, Ideas, Map, Regulars, Feedback, Stats, Options, What's new. |
| `apps/demo-panel/`  | John's sandbox: the real app in a phone frame, on fake data, with controls.                                |
| `apps/admin-panel/` | John's admin panel: Overview, Feedback, Ideas (edit, add, restore, nudge), Updates, Tools.                 |
| `worker/api.js`     | The API that saves Cliff's taps to the responses database.                                                 |
| `database/`         | Database layout (numbered migrations) and how to change it.                                                |

## Run it locally

The apps are plain HTML, CSS and JavaScript modules: no build step. They load
their data with `fetch`, so they need to be served over http (opening the
file directly will not work). From the **repo root**:

```bash
npx serve .          # or: python3 -m http.server 8000
```

Then open:

- Cliff's app: `http://localhost:3000/projects/free-agent/apps/cliff-app/`
- Demo panel: `http://localhost:3000/projects/free-agent/apps/demo-panel/`

Why from the repo root: both apps use the shared brand colors in
`shared/styles/brand-tokens.css`.

## How the app is put together

```text
apps/cliff-app/
  index.html                 the one page; screens are drawn into <main id="screen">
  manifest.webmanifest       name and icon when saved to the phone's home screen
  styles/app.css             layout and look (colors come from shared brand tokens)
  images/                    logo and app icon
  scripts/
    main.js                  start-up, demo mode, screen switching (#home, #now ...)
    clock.js                 the current time (frozen in demo mode), day blocks
    store.js                 saves taps on the phone, in separate "cliff" and "demo" shelves
    sync.js                  copies Cliff's taps to and from the responses database
    shared.js                applies John's admin-panel settings (idea edits, nudges, notes)
    state-defaults.js        the shape of Cliff's saved taps, shared with the admin panel
    data.js                  loads the files in data/
    places.js                distance from home, opening hours, directions links
    schedule.js              what is planned on a given day
    suggest.js               the rules behind Things to Do Now
    ui.js                    shared pieces: back button, pinned bar, toast
    screens/                 one file per screen
```

Navigation uses the address hash (`#home`, `#my-week`, `#loose`, `#now`, `#ideas`, `#map`,
`#activities`, `#feedback`, `#stats`, `#options`, `#whats-new`), so the phone's back button works naturally.

## Data

| Where                                | What                                                        |
| ------------------------------------ | ----------------------------------------------------------- |
| `data/idea-bank.json`                | Tagged local ideas (see [data/README.md](data/README.md))   |
| `data/cliff-starting-profile.json`   | Home area, radius, his real activities and plans            |
| `data/app-config.json`               | Map library version and styles (key added at deploy)        |
| `data/whats-new.json`                | Update notes shown on Home                                  |
| `data/demo-scenarios.json`           | Fake stories for the demo panel only                        |
| Phone storage (`free-agent:cliff:*`) | Cliff's taps for now; moves to the responses database later |

## Demo mode

Adding `?demo=<scenario>` to the app address switches to demo mode:
fake scenario data, a frozen clock, a "DEMO" banner, and a separate storage
shelf (`free-agent:demo:*`) that is wiped on every load. Extra options:
`now=2027-07-14T14:00`, `theme=light|dark|match`, `text=large|extra-large`,
`trigger=check-in|whats-new|first-launch|remove-prompt`. The demo panel builds these for you.

## Not yet

Taps save to the phone and, once Cliff is signed in, to the responses
database (see [database/README.md](database/README.md) and
`worker/api.js`). John's admin panel reads them and saves its own
settings separately, so the two never overwrite each other. See the roadmap in
[CHANGELOG.md](CHANGELOG.md).
