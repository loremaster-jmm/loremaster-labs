<!--
  CHANGELOG.md
  What this file is: Free Agent releases, newest first.
  Format: Keep a Changelog (https://keepachangelog.com).
-->

# Changelog

## [Unreleased]

### Added

- Small upgrades John picked in the ideas studio (2026-12-10):
  - Drive minutes ("11 min drive") on every place, worked out once from
    home with the map service (`place.driveMinutes` in the idea bank).
  - "Open till 8 PM" / "Closes at 1 PM" / "Opens Mon 9 AM" badge on place
    cards, Things to Do Now and the Map list (only for checked hours).
  - Map list sort chips: Nearest (default), Open now, Newest, A to Z.
  - One small line under the Map list's sort chips: "Drive times are
    typical estimates from home."
- Map overhaul John picked in the map studio (2026-12-10):
  - Icon pins: each pin shows a picture of the kind of place (cards, food,
    learn & see, active, helping out, events) on its kind's color. The
    kind chips and list rows use the same icons; the color legend is gone.
  - The distance slider is in drive minutes ("Within 20 min drive of
    home", 5 to 40) instead of miles.
  - A round "Back to home" button on the map puts it back around home.
  - The map fits home plus every shown place instead of a fixed circle.
  - "Open now" hides closed places from the pins as well as the list.
  - Undo: every change made from a place card or pop-over shows an Undo
    button for 8 seconds; so does moving a regular back to Ideas.
  - Game Day masthead sky follows the time of day (sunrise, midday,
    sunset, night). Classic is unchanged.
  - Weather line on Home's Today card and the Calendar's Today, with one
    short tip (heat, rain, chilly morning, nice day). Quietly hidden offline.
  - Sports talk of the day on Home (data/sports-talk.json, 40 questions),
    answer behind a tap.
  - Road trip countdown on Home when a trip is on the Calendar in the next
    60 days, with an 8-item packing list he can tick off.
  - Admin: Notes tab (all of Cliff's Calendar notes), "See what Cliff sees"
    (his app, view only, `?peek=1`), and a "Quiet week" flag after 7 days
    with no outings.

- Calendar overhaul (designed with John in the calendar studio, 2026-12-10):
  - Three views with the same buttons always on top: Today, Week, Month.
    The Calendar always opens on Today.
  - Today: hanging labels (Morning, Midday, Afternoon, Evening) with a thin
    line between labels and plans, and a 0/3 to 3/3 count instead of hours.
    Any part of the day with room shows one "+ Add" button with three picks
    that fit that time (same rules as Things to Do Now, at least one new).
  - At most 3 plans per part of the day. Busy days squeeze automatically:
    tighter rows, counts on Week tiles, numbers on the Month calendar.
  - Week: seven big day tiles. Month: "Grid" (big day blocks sized to fill
    the screen, the default) or "Calendar" (weeks in rows); remembered.
  - Notes: any number on a whole day or on one plan (500 characters each),
    with the big Tap to talk button.
  - "How did today go?": once a part of today is over, he taps what he made
    it to. That is what Stats counts; skipped plans just aren't counted.
  - Plans can repeat every week ("Every week on this day").
  - John's plans glow gold (gently) until Cliff opens them once.
  - Add to Calendar greys out a full part of the day ("Full, 3/3").
- Feedback emails: each note Cliff sends (chip and/or words) is emailed to
  John with his exact words. Sent by the server after his phone's save, so
  he never waits; each note is emailed once (new `feedback_log` table,
  migration 0003). Needs the `RESEND_API_KEY` hosting secret.
- Feedback summaries: notes over 1,000 characters get a short AI summary
  (Gist / What he likes / Problems / Requests and ideas / Mood), stored
  beside his exact words and included in the email.
- Admin Feedback section: summary box, email status, "Make summary" /
  "Remake", "Copy as Markdown" per note and "Download all as Markdown"
  (a ready-made project source). The "Download everything" export now
  includes the feedback log. Demo "busy month" has a long note to try it.

### Changed

- Calendar plans no longer turn into outings on their own; the recap card
  records them instead.
- The Tap to talk button moved into its own component
  (`scripts/components/talk-button.js`), shared by Feedback and notes.

- Feedback: the small Talk button is now a big, full-width "Tap to talk"
  button with a microphone icon (Home tile style), filled while listening.
  It keeps listening through pauses until he taps it again. If the phone has
  no speech-to-text or blocks it (common on iPhone home-screen apps), the
  same button opens the keyboard and says to tap its mic key.

## [0.4.0] - 2026-12-08

### Added

- New look for Cliff's app, "Game Day": bold big type, a header with a Home
  button on every screen, the Arizona sunset palette and a trading-card feel.
  The old look stays available as "Classic" in Options → Look (skins only
  change colors, fonts and corners; see docs/03-design-principles.md).
- Calendar screen: the next two weeks in Morning / Midday / Afternoon /
  Evening blocks. "Add to Calendar" on any place picks a day and a time of
  day; empty blocks offer "Find something". Tapping Today on Home opens it.
  Past plans turn into check-ins, with "I didn't go" as an answer.
- One place card for every place (map pins, lists, Ideas, Regulars, Stats,
  Things to Do Now, "Picked for you"), opened in the same pop-over near the
  top of the screen with a big X. It has an info box (address, hours,
  phone, website) and the same six actions in the same order everywhere.
- "i" info tips on Home, Calendar, Ideas and Map: open at first, then a
  small bubble. Admin panel → Tools → "Reset info tips" reopens them all.
- Admin Overview lists what's on Cliff's Calendar.
- design principles doc (docs/03-design-principles.md), a living page.
- What's new note v0-4 for Cliff.

### Changed

- "My Week" and "Loose" are now one screen called Calendar; "Activities" is
  now "Regulars". Old links (#my-week, #loose) still open the Calendar.
- Map: one finger scrolls the page, two fingers move the map; "Bigger map"
  button; the list is sorted nearest first and every row opens the card.
- Ideas: Try / Save / Skip replaced by the standard action bar ("Not for me"
  replaces Skip; still asks to remove after the third time).
- Saved ideas and favorites are now one "Saved" list.
- Category chips scroll with ‹ › arrows instead of a scroll bar.
- Emoji removed from buttons and labels (line icons instead); Stats badges
  keep theirs.
- Offline copy version bumped so phones drop old files.

### Removed

- My Week and Loose screen files (replaced by Calendar).

## [0.3.0] - 2026-12-08

### Added

- Cliff always lands on his own app: if someone on the Cliff list opens the
  launcher, the admin panel, the demo panel or a demo link, they go straight
  to the real Free Agent home screen. People on the admin list are not
  affected.
- "Make it a regular": after a thumbs-up on a new idea, Home asks "Make it
  one of your regulars?" (one tap). Regulars move from Ideas to Activities
  and show in teal on the map; "Not a regular anymore" sends one back.
  Plans John sets for an idea also make it a regular (see regulars.js).
- Monthly MVP pick: early in a month, when nothing else is being asked,
  Home asks which place he enjoyed most last month (up to 4 choices, or
  Skip). Only asked if he went to at least two different places.
- Stats streak: "N weeks in a row" with at least one outing, plus two new
  cards: Hot Streak (4 weeks) and Iron Man (12 weeks).
- Options: "Suggest places within" 5, 10, 15 or 25 miles, and Sounds on/off
  (a soft two-note chime on "I went today" and a new regular).
- Works offline: the app keeps a copy of its files on the phone (sw.js),
  always trying the internet first so updates still show right away.
- What's new note v0-3 for Cliff.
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

### Changed

- Idea bank checked place by place against official sites: phones, websites
  and hours filled in or corrected (30 of 38 places now have confirmed hours;
  the rest run by class, show or event times and say "call ahead"). Fixes
  include a dead art museum web address, the diner's phone number, the food
  bank's volunteer center address and the senior center poker times.

### Removed

- Cholla and Foothills library ideas: Cliff only uses the Juniper branch.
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
