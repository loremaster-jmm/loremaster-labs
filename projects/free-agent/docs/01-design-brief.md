<!--
  docs/01-design-brief.md
  What this file is: the condensed design brief for Free Agent.
  Source of truth: the living "Free Agent: Design Brief" doc
  (https://claude.ai/artifact/Smjggwr98b7opPVh9oidCs). When they differ, the
  living doc wins and this page gets updated.
-->

# 01 · Design brief (summary)

## Who it's for

- **Cliff** (69, retiring at 70): lives near 35th Ave and Bell Rd, Phoenix.
  Excellent health. Loves talking sports, politics and travel; plays cards.
  Prefers mornings, the same crew each week, sitting and talking. Wants to be
  out about three days a week. Tech-averse beyond his phone.
- **John** runs it behind the scenes.

**What Cliff does today:** the gym at EoS Fitness (29th Ave and Bell, about a
mile). Everything else in the idea bank is an idea, not a habit, until he
actually goes.

## Goals

1. Two to three reasons a week to leave the house, with people outside the family.
2. Effortless: one thumb, large print, one decision at a time.
3. Learn what he enjoys from his taps, not guesses.
4. Stay within budget and about 25 miles of home.

## The loop

Cliff taps → taps are saved → John's admin panel → monthly review with
Claude → small update with a What's new note.

## Screens

| Screen           | Summary                                                                                  | Status |
| ---------------- | ---------------------------------------------------------------------------------------- | ------ |
| Home             | Check-in first, Today (Morning / Later today) opens Calendar, 2 x 3 tiles, links         | v0.4   |
| Calendar         | Next two weeks in Morning / Midday / Afternoon / Evening blocks; replaces My Week, Loose | v0.4   |
| Things to Do Now | Exactly three picks: favorite, liked, new; open now, time of day, distance, heat         | v0.1   |
| Regulars         | His regulars as place cards; "I went today" counts a visit                               | v0.4   |
| Ideas            | One idea at a time as a place card; ask to remove after 3rd "Not for me"                 | v0.4   |
| Map              | Radar around home, 25 mi, filters; list nearest first; pins open the place card          | v0.4   |
| Feedback         | Quick-tap chips + speech to text                                                         | v0.2   |
| Stats            | Headline number, monthly scorecard, badges                                               | v0.2   |
| What's new       | Dismissible card, reopen from Home link                                                  | v0.1   |

Design rules for all of these (one place card, fixed action order, info
tips, skins): [03-design-principles.md](03-design-principles.md).

## Check-in rules

"Had a good time? Would you go again?" with 👍 Yes / 👎 No / Skip for now.
Skipped on first launch and when John turns on "suppress on next startup".

## Brand

Logo F2 (gold-framed signing-day card, sun in sunglasses, saguaro), icon L
(FA banner on teal). Arizona sunset palette: orange, teal, sand, gold. Calm,
classy, a little playful. Large, high-contrast type; light and dark both pass
WCAG AA.
