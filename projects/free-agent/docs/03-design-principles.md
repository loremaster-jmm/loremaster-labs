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
- Lists of places are sorted **nearest first** (Cliff's request).
- Rows of chips are plain rounded bubbles with floating ‹ › arrows instead of
  a scroll bar; an arrow hides at the end of the row.
- Tap targets are at least 48 px; nothing depends on swiping or long presses.

## Calendar

- Ideas move to the Calendar with one button: Add to Calendar → pick a day →
  pick a time of day (Morning, Midday, Afternoon, Evening) → done.
- Tapping Today on Home opens the Calendar.
- Empty blocks offer "Find something", which suggests one idea for that slot.
- When a planned day passes, the check-in asks how it went, with "I didn't go"
  as a no-fault answer.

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
