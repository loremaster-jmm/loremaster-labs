<!--
  data/README.md
  What this file is: guide to Free Agent's hand-edited data files.
  Why a separate folder: data changes often and code rarely; editing these
  files never risks breaking the app.
-->

# Data

| File                          | What it holds                                         | Who edits it  |
| ----------------------------- | ----------------------------------------------------- | ------------- |
| `idea-bank.json`              | Local ideas the app can suggest                       | John + Claude |
| `cliff-starting-profile.json` | Home area, radius, Cliff's real activities and plans  | John + Claude |
| `app-config.json`             | Map library version, map styles (key added at deploy) | John + Claude |
| `whats-new.json`              | Update notes, newest first                            | John + Claude |
| `demo-scenarios.json`         | FAKE stories for the demo panel only                  | Claude        |
| `sports-talk.json`            | Sports questions for Home's "Sports talk of the day"  | John + Claude |

## Idea fields

| Field           | Meaning                                                                                             | Example                                         |
| --------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `id`            | Unique kebab-case name; never reuse or change once published                                        | `"juniper-library"`                             |
| `title`         | What Cliff reads, large print                                                                       | `"Juniper Library: large print and audiobooks"` |
| `blurb`         | One friendly sentence                                                                               |                                                 |
| `category`      | cards, sports, learning, food, games, volunteer, culture, outdoors, events, reading, trips, fitness |                                                 |
| `social`        | `"group"` (meets people) or `"solo-ok"`                                                             |                                                 |
| `setting`       | `"indoor"` or `"outdoor"` (outdoor is hidden in summer heat)                                        |                                                 |
| `bestTimes`     | Any of `morning`, `midday`, `afternoon`, `evening`; empty = never "now"                             | `["morning"]`                                   |
| `cost`          | `"free"`, `"$"` (under $15), `"$$"` (more)                                                          |                                                 |
| `costNote`      | Optional detail                                                                                     | `"Membership per term"`                         |
| `seasonMonths`  | Optional; only suggested in these months (1 = January)                                              | `[11, 12, 1]`                                   |
| `fromDraftDay`  | Optional; Cliff picked it in the Draft Day quiz                                                     | `true`                                          |
| `place`         | `name`, `address`, `lat`, `lng`, optional `phone`, `website`, `driveMinutes`; `null` for trips      |                                                 |
| `hours`         | Per day `["HH:MM", "HH:MM"]` with keys `sun` to `sat`; missing day = closed; `null` = any time      |                                                 |
| `hoursVerified` | `false` shows "Call ahead to check hours"                                                           |                                                 |

Places were located with the map service on 2026-12-07. On 2026-12-08 Claude
checked every place's phone, website and hours against its official site or
listing (city pages, museum sites, park pages). Places still marked
`hoursVerified: false` run by class, show or event times, or had no published
hours, so the app tells Cliff to call ahead.

Libraries: Cliff only uses the Juniper branch. Other libraries belong in the
bank only as a specific event with a date and time.

## Plans (in the starting profile)

- `myWeek`: fixed plans: `{ "day": "wed", "activityId": "...", "time": "09:30" }`
- `loose`: easy plans: `{ "day": "any", "block": "morning", "activityId": "...", "note": "..." }`

## Drive times

`place.driveMinutes` is the typical drive from Cliff's home, in minutes. Claude
worked these out on 2026-12-10 with the map service's drive-time matrix
(typical traffic, not live). The Phoenix Zoo's point snapped to a back road,
so it uses the garden next door (34 min). A new place without `driveMinutes`
shows miles instead; ask Claude to fill it in when adding places.

## Sports talk

`sports-talk.json` holds `items`: `{ "q": "question", "a": "answer" }`. Home
shows one a day, in order, starting over at the end. Keep answers short and
checkable; add Arizona teams' history and classic moments he'd remember.
