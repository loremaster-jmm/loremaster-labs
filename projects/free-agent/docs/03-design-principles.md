<!--
  docs/03-design-principles.md
  What this file is: the design rules for Cliff's app, as a living document.
  Where they came from: John's review of the look studio prototypes
  (Clubhouse / Morning Light / Sunday Edition / Game Day, 2026-12-08) and
  Cliff's first hands-on feedback.
  How to use it: read before changing anything Cliff sees. Add a rule when
  feedback settles a question; log the "why" in 02-decisions.md too.
-->

# 03 · Design principles

## The core rule: Cliff's app never surprises him

Change in navigation or function is Cliff's biggest hurdle. So everything he
taps behaves the same way everywhere:

- **One place card.** Every place, wherever it appears (map pin, map list,
  Ideas, Regulars, Things to Do Now, Calendar, Stats, "Picked for you"), opens
  the same card in the same pop-over. Code: `scripts/components/place-card.js`.
- **One action bar, one order.** The card's buttons are always, left to right,
  top to bottom:
  1. Add to Calendar (the main action, filled)
  2. Directions
  3. Call (greyed out as "No phone" when there isn't one; never removed)
  4. Save / Saved
  5. Website (greyed out when there isn't one)
  6. "Not for me" on an idea, "I went today" on a regular

  Buttons never move or disappear; a missing one is shown disabled so the
  others stay put.

- **One way out.** Every pop-over has the same big, high-contrast round X in
  the top right corner. Tapping the dark background or pressing Escape also
  closes it.
- **The same nav block.** Home's six tiles (Calendar, Regulars, Ideas, Map,
  Feedback, Stats) use the same tile style as the card's action bar, just
  bigger. Every inner screen has a Home button in the same spot in its header.
- **Things to Do Now** is pinned to the bottom of every main screen.

John's side (admin and demo panels) can change freely; Cliff's side cannot.
When adding a feature, reuse these pieces before inventing a new one.

## Place card layout

- Opens near the **top** of the screen, wherever Cliff tapped, so it is never
  half off the bottom.
- No large photo: a small category icon, the name, one-line details, a short
  description.
- An **info box** groups address, hours, phone and website on separate rows
  with icons, even though the buttons repeat them. It's what he reads; the
  buttons are what he taps.

## Small helpers (ideas studio, 2026-12-10)

- **Drive minutes first.** Places say "11 min drive"; miles only when the
  minutes aren't known yet. Lists sort by drive time.
- **Open badge.** Green outline "Open till 8 PM", orange "Closes at 1 PM"
  (under an hour left), grey dashed "Opens Mon 9 AM". Only for checked
  hours; unchecked places keep "Call ahead" in the info box.
- **Undo, not "Are you sure?".** A change made from a place card or
  pop-over shows a message with an Undo button for 8 seconds. Nothing asks
  for confirmation before a normal tap.
- **Sort chips** sit right above a list, as plain bubbles. Nearest is
  always the default and comes back each time the app opens.
- **Extras live below the six Home buttons** (Picked for you, road trip,
  sports talk), so getting around never needs scrolling past them.
- **Nothing nags.** Sports talk, weather and the trip card are just there;
  the "Quiet week" flag is only on John's side.

## Large print and plain words

- Big, bold type (serif headlines, plain sans body). Text size in Options
  scales everything.
- Plain names over clever ones when clarity is at stake: "Calendar", not
  "My Week" (John's call, 2026-12-08). Keep the low-pressure tone elsewhere:
  "Nothing here is a promise. You can take it off any time."
- No emoji in buttons or labels; simple line icons instead. Badges on Stats
  are the one playful exception.
- Examples in demos and mockups say they are examples. Only the gym is a real
  current activity.

## Help text: the "i" info tip

- Each screen that needs explaining gets one info box: a title, a few short
  bulleted steps, ending with "Tap to close".
- It starts open. Once closed it shrinks to a small "i" bubble that reopens it.
- John can reopen every tip on Cliff's phone from admin panel → Tools →
  "Reset info tips".

## Scrolling and touch

- The map sits at the top of its screen and never traps scrolling: one finger
  scrolls the page, two fingers move the map. A "Bigger map" button gives
  more room.
- Map pins are **icon pins**: a white picture of the kind of place on that
  kind's color. The same icon and color mark the kind chips and the list
  rows, so there is no legend to learn. A round house button ("Back to
  home") sits top-left of the map, across from "Bigger map".
- The Map's distance slider is in **drive minutes**, not miles, and the map
  fits whatever is listed. "Open now" hides closed places from the list and
  the pins.
- Lists of places are sorted **nearest first** (Cliff's request).
- Rows of chips are plain rounded bubbles with floating ‹ › arrows instead of
  a scroll bar; an arrow hides at the end of the row.
- Tap targets are at least 48 px; nothing depends on swiping or long presses.

## Calendar

Designed with John in the calendar studio (2026-12-10).

- **Three views, one place.** Today, Week and Month buttons sit at the top of
  every Calendar view, always in that order. The Calendar always opens on
  Today; tapping Today on Home opens it too.
- **Today** uses hanging labels: Morning, Midday, Afternoon, Evening on the
  left, a thin line, plans on the right. Labels show how full a part of the
  day is (0/3 to 3/3), never clock hours.
- **One "+ Add" button.** Any part of the day with room (and not over yet)
  shows the same dashed "+ Add" in the same spot, empty or partly full. It
  opens three picks for that time, using Things to Do Now's rules, at least
  one of them new.
- **Three per slot, and views squeeze.** A part of the day holds at most 3
  plans. This is not a setting:
  - Today: 2 plans = tighter rows; 3 = one line each, the count says 3/3;
    7 or more in a day = empty parts shrink to a thin "Open".
  - Week tiles: up to 3 names; 4 to 6 = thinner bars, 3 names, "+N more"
    and a count; 7 or more = a dot per plan in each part of the day.
  - Month: up to 3 dots; 4 or more = an orange number (Calendar style) or a
    solid teal block (Grid style).
  - Taps never shrink below 48 px, and nothing hides without a count.
  - Add to Calendar greys out a full part of the day ("Full, 3/3"); the
    buttons stay in place.
- **Week** is seven big day tiles, two across. **Month** is "Grid" (big
  plain day blocks, six across, sized to fit between the view buttons and
  Things to Do Now; the default) or "Calendar" (weeks in rows). The choice
  is remembered. Any-day plans like the gym don't shade Week or Month.
- **Notes** go anywhere: any number on a day or a plan, 500 characters each,
  always with the big Tap to talk button. Rule: every big text box Cliff
  sees gets the Tap to talk button (`components/talk-button.js`).
- **"How did today go?"** Once a part of today is over, a recap card lists
  its plans; Cliff taps what he made it to, and that is what Stats counts.
  Skipped plans are simply not counted: no "missed", no nagging. "Done"
  tucks it into one line he can reopen.
- **John's plans** have a gold dot, and a gentle gold glow with "From John"
  until Cliff opens them once (no motion if his phone asks for less).

## Skins (looks)

- One set of screens, several looks. A skin only changes colors, fonts,
  corners and borders (CSS tokens in `styles/skins.css`, picked by
  `data-skin` on the page). Markup and behavior never change per skin.
- **Game Day** is the default: Sunday Edition's bold layout and navigation,
  with the Arizona sunset palette and a trading-card sports feel.
- **Classic** is the softer original look, in Options → Look.
- Light and dark both have to pass WCAG AA contrast. Add a new skin by adding
  a token block; if it needs new markup, it isn't a skin.

## Later (low priority)

- A real photo or logo per place, refreshed now and then. It must stay small
  so the card layout above doesn't change.
