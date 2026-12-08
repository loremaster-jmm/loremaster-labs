<!--
  CHANGELOG.md
  What this file is: Free Agent releases, newest first.
  Format: Keep a Changelog (https://keepachangelog.com).
-->

# Changelog

## [Unreleased]

### Added

- Admin panel, Summary tab: weekly (Monday to Sunday) and monthly reports
  with outings and the change from the period before, places and thumbs,
  first visits, days out and time of day, new regulars, removed ideas, his
  MVP pick, his feedback word for word, and "Worth a look" notes. Step back
  through earlier periods; "Copy as text" for pasting into a chat.
- Admin panel, Plans tab: set Cliff's My Week (day and time) and Loose
  (day or any day, part of the day) plans from any activity or idea.
  Saved in John's settings as `plan`; Cliff's app follows it once the
  Cliff-app update with regulars is live.
- Backups: a separate backups database, an automatic weekly copy (Sundays
  3 AM Phoenix), Back up now, download any copy, and restore from the list
  or from a downloaded file. Every restore and reset backs up first.
- Start over (reset) in Tools: download a copy, choose taps and/or
  settings, type RESET, then press twice. The server checks the word too.
- Cliff's phone follows a reset or restore: a new `generation` stamp makes
  the database copy win on next launch; an open app reloads on a 409.
- Ideas screen: one featured idea at a time with Try it / Save / Skip,
  rotating through the whole idea bank (Draft Day picks first, then nearest).
  "Try it" logs an outing so Home asks the check-in later. Saved ideas list.
- On an idea's 3rd skip the app asks "Stop showing this one?". Removed ideas
  are kept in a retired list (for the admin panel) and never suggested again,
  including in Things to Do Now and the Loose tab.
- Demo panel: jump to Ideas, and force the remove-idea prompt.
- Map screen: a "radar" around home with pins for regulars (teal), new
  ideas (orange) and favorites (gold); distance slider (1 to 25 miles),
  category chips and a Favorites filter; tap a pin or list row for details,
  Directions, Call, Website, his rating, and a favorite star. A large-print
  list under the map works even when the map can't load.
- Activities screen: his regulars with "I went today" (counts toward Stats
  without asking the check-in), Directions, Call and a favorite star.
- Feedback screen: five quick-tap chips, optional words typed or spoken
  (mic button where the phone supports it), saved word for word for John.
- Stats screen: big "you got out N times this month" number with last
  month for comparison, this month's MVP, a scorecard per place with his
  thumbs, and trading-card milestone badges.
- Demo panel: jump to Activities, Feedback and Stats; Busy month scenario
  has a realistic month of outings.

- Responses database: once Cliff signs in, his taps are saved to his
  account as well as his phone (newer copy wins; unsent taps go up when
  signal returns). 30 days of save history for restores. Options shows
  where his taps are saved. Demo mode never touches the database.

- John's admin panel (`apps/admin-panel/`): Overview (outings, thumbs,
  saved, skipped and removed ideas), Feedback word for word, Ideas (edit,
  hide, add with address lookup, restore removed ones, nudge onto Home),
  Updates (write or reword What's new notes), Tools (skip the next
  check-in, download everything). Runs on fake data with `?demo=`.
- Home: a "Picked for you" card when an idea is nudged.

- Idea bank grew from 15 to 46 ideas: four nearby city senior centers,
  two libraries, the petroglyph preserve, more museums (art, science, fire,
  aquarium, butterflies, Taliesin West), a dinner theatre and a movie
  matinee, two volunteer roles (a hospital greeter, and AARP Tax-Aide for
  his office skills), markets and fairs, Lake Pleasant, a breakfast spot,
  and four trips (Tucson, Prescott and Jerome, Grand Canyon, San Diego).
  All places within 19 miles of home, located on the map service; hours
  are unverified, so the app says "Call ahead".

### Removed

- The "Coming soon" placeholder: every Home button now opens a real screen.

## [0.1.0] - 2026-12-07

### Added

- v0.1 of Cliff's app: Home (check-in, What's new card, Today split Morning /
  Afternoon, 2 x 3 button grid), My Week, Loose tab, Things to Do Now pinned on
  every schedule screen, Options (light / dark / match phone, text size, map
  app), What's new history.
- Starter idea bank: 15 local ideas within 25 miles, tagged for time of day,
  setting, cost and season.
- Demo panel with three fake scenarios (first week, busy month, summer heat).

## Roadmap

- Feedback screen (quick-tap chips + voice)
- Stats screen (monthly scorecard, badges)
- Admin panel, responses database, hosting
