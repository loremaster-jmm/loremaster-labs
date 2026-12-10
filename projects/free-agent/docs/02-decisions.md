<!--
  docs/02-decisions.md
  What this file is: decisions log for Free Agent. Newest at the bottom;
  entries are never deleted, only superseded by a later entry.
-->

# 02 · Decisions log

| #   | Date       | Decision                                                                    | Why                                                                                                      |
| --- | ---------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1   | 2026-12-07 | Two tools: `cliff-app` and `demo-panel` (admin panel later)                 | Group by tool; audiences split by which tool you open.                                                   |
| 2   | 2026-12-07 | Plain HTML/CSS/JS modules, hash navigation, no framework                    | No build step, readable by someone with light HTML/JS, loads fast on a phone.                            |
| 3   | 2026-12-07 | Cliff's taps saved on his phone for v0.1                                    | Lets the app work before hosting and the responses database exist. Moves to the database later.          |
| 4   | 2026-12-07 | Demo mode = same app with `?demo=`, separate storage shelf, frozen clock    | What John sees is exactly what Cliff gets, and demo data can never touch real data.                      |
| 5   | 2026-12-07 | Straight-line distance for now                                              | Needs no online service. Drive distances come with the Map screen.                                       |
| 6   | 2026-12-07 | Things to Do Now checks the place is open now **and** an hour from now      | Suggesting somewhere about to close is no help.                                                          |
| 7   | 2026-12-07 | Summer heat rule: June to September, 10 AM to 7 PM, no outdoor picks        | Phoenix summers; matches the brief's heat-aware suggestions.                                             |
| 8   | 2026-12-07 | Unverified hours show "Call ahead to check hours"                           | Honest until each place's hours are confirmed.                                                           |
| 9   | 2026-12-07 | Not-yet-built screens show "Coming soon" instead of hiding their buttons    | Cliff learns the Home layout once; nothing moves later.                                                  |
| 10  | 2026-12-07 | Ideas order: Draft Day picks first, then nearest; trips last                | Starts with what Cliff already said he liked.                                                            |
| 11  | 2026-12-07 | "Try it" means "I'm going" and logs an outing                               | Feeds the existing check-in, so trying something new gets a thumbs-up or down.                           |
| 12  | 2026-12-07 | Choosing "Keep it" on the remove prompt resets that idea's skip count       | It can come around again; he is asked again only after three more skips.                                 |
| 13  | 2026-12-07 | Removed ideas are kept as a retired list, never deleted                     | John can restore them from the admin panel.                                                              |
| 14  | 2026-12-07 | Map library loads only when the Map screen opens, pinned to version 3.35.2  | Keeps every other screen fast; a pinned version can't change under us.                                   |
| 15  | 2026-12-07 | A list of the same places sits under the map                                | Large print, works without signal, and is easier than tapping small pins.                                |
| 16  | 2026-12-07 | Map service key is set at deploy (`MAPBOX_TOKEN`), not kept in the repo     | GitHub blocks committed keys; the build writes it into `data/app-config.json` in the site copy.          |
| 17  | 2026-12-07 | Regulars are counted with "I went today" on Activities, with no check-in    | He already knows he likes his gym; asking "would you go again?" every visit would nag.                   |
| 18  | 2026-12-07 | Stats counts every logged outing (Try it + I went today)                    | One simple rule Cliff can trust: if he tapped it, it counts.                                             |
| 19  | 2026-12-07 | Feedback keeps Cliff's exact words, chip optional, words optional           | One tap is enough; John reads his own words in the admin panel.                                          |
| 20  | 2026-12-07 | Cliff's taps saved as one JSON object per person, plus 30 days of history   | New features need no database change; any moment in the last month can be restored.                      |
| 21  | 2026-12-07 | Phone copy is written first; the newer copy (phone or database) wins        | Works with no signal; a new phone picks up his taps after sign-in.                                       |
| 22  | 2026-12-07 | Roles come from email lists in the hosting dashboard (cliff, admin)         | Emails stay out of the repo; John can read Cliff's taps for the admin panel.                             |
| 23  | 2026-12-07 | John's settings are stored apart from Cliff's taps (`shared_data`)          | Cliff's phone and the admin panel never overwrite each other's saves.                                    |
| 24  | 2026-12-07 | Nudges show on Home as "Picked for you", with no name on them               | The card is about the idea; plans stay Cliff's own.                                                      |
| 25  | 2026-12-07 | "Skip the check-in next time" is a time stamp, not an on/off switch         | Each press skips exactly one launch and can't get stuck on.                                              |
| 26  | 2026-12-08 | Anyone on the Cliff list who opens another page is sent to his app home     | Cliff never lands on the launcher, admin panel or a demo, even from a wrong link. Admins are left alone. |
| 27  | 2026-12-08 | "Make it a regular?" is asked right after a thumbs-up, never elsewhere      | One tap at the natural moment; no new screen for Cliff to learn.                                         |
| 28  | 2026-12-08 | Monthly MVP pick only when he went to 2+ places, one question at a time     | Nothing to pick from otherwise; never stacks on top of a check-in.                                       |
| 29  | 2026-12-08 | Streaks count weeks with an outing, not days                                | "Got out this week" is friendly; a daily streak would feel like a chore.                                 |
| 30  | 2026-12-08 | Offline copy tries the internet first, then the saved copy                  | Updates show up right away; the saved copy is only a fallback.                                           |
| 31  | 2026-12-08 | No "quiet hours" option                                                     | The app never sends notifications, so there is nothing to quiet. Revisit if reminders are added.         |
| 32  | 2026-12-08 | Backups go to their own database, weekly, 12 of each kind kept              | Free, automatic, and a reset or mistake in the responses database can't reach them (John's pick).        |
| 33  | 2026-12-08 | Reset needs a copy, a choice, the typed word RESET and two presses          | Hard to do by accident; the server makes its own backup first anyway.                                    |
| 34  | 2026-12-08 | Reset and restore stamp a new "generation" that phones must match           | Stops an old phone copy from quietly undoing a reset or restore.                                         |
| 35  | 2026-12-08 | Weekly and monthly summaries live in the admin panel, read-only             | More data for John without asking Cliff for anything new.                                                |
| 36  | 2026-12-08 | John sets plans in the admin panel; Cliff doesn't edit plans on his phone   | Fewer screens for Cliff to learn; he says what he wants and John sets it.                                |
| 37  | 2026-12-08 | Cliff's cards, pop-overs and menus are identical everywhere                 | Change in navigation is Cliff's biggest hurdle (John's core rule). See 03-design-principles.md.          |
| 38  | 2026-12-08 | Every place opens one place card with six actions in a fixed order          | Learn it once, use it everywhere; missing actions show greyed out so nothing moves.                      |
| 39  | 2026-12-08 | "My Week" and "Loose" become one screen called "Calendar"                   | Clarity beats low-pressure wording here (John's call).                                                   |
| 40  | 2026-12-08 | Looks are skins: CSS tokens only, Game Day default, Classic kept            | Cliff can pick a look without anything moving; new looks cost one token block.                           |
| 41  | 2026-12-08 | Help is an "i" info tip that starts open, then collapses                    | Explains each screen once without nagging; John can reopen all tips.                                     |
| 42  | 2026-12-08 | Map list sorted nearest first; one finger scrolls, two move the map         | Cliff's request; the map never traps scrolling.                                                          |
| 43  | 2026-12-08 | Pop-overs open near the top of the screen with no big photo                 | Always fully in view; photos are a later, low-priority add.                                              |
| 44  | 2026-12-10 | Calendar has three views: Today, Week, Month (no 10-Day)                    | Fewer choices; 10-Day added little over Week (John, calendar studio).                                    |
| 45  | 2026-12-10 | The three view buttons sit at the top of every Calendar view, same order    | Consistency is key for Cliff (John's favorite part of the studio).                                       |
| 46  | 2026-12-10 | Today uses hanging labels with a thin line between labels and plans         | Studio option C2: calm, but clearly separated (John's pick).                                             |
| 47  | 2026-12-10 | Parts of the day show a 0/3 to 3/3 count, not clock hours                   | Plans are loose; how full a slot is matters more than its hours.                                         |
| 48  | 2026-12-10 | At most 3 plans per part of the day; views squeeze as they fill             | Not a setting. Rows tighten, tiles count, Month shows numbers; taps stay 48 px+.                         |
| 49  | 2026-12-10 | One "+ Add" button for any part of the day with room (3 picks)              | Same look and spot whether empty or partly full; picks use Things to Do Now rules.                       |
| 50  | 2026-12-10 | Month offers Grid (big day blocks, default) and Calendar; choice remembered | John wanted bigger day tiles; the familiar calendar stays one tap away.                                  |
| 51  | 2026-12-10 | "How did today go?" recap card replaces automatic outings from plans        | He taps what he made it to; skipped plans just aren't counted, no nagging.                               |
| 52  | 2026-12-10 | Unlimited notes on any day or plan, 500 characters each, with Tap to talk   | John: a talk button beside every big text box.                                                           |
| 53  | 2026-12-10 | John's plans glow gold until Cliff opens them once                          | Eye-catching without blinking forever; off when the phone asks for less motion.                          |
| 54  | 2026-12-10 | Plans can repeat every week; any-day plans (gym) don't shade Week/Month     | Repeat saves re-adding; standing any-day plans would make every day look busy.                           |
| 55  | 2026-12-10 | Drive minutes are stored per place, worked out once from home               | Works offline and costs nothing per tap; miles stay as the fallback.                                     |
| 56  | 2026-12-10 | Open-now badge only for checked hours                                       | An unchecked badge could send him to a closed door; those say Call ahead.                                |
| 57  | 2026-12-10 | Undo after changes instead of "Are you sure?"                               | Takes the fear out of a wrong tap without adding a step to every tap.                                    |
| 58  | 2026-12-10 | Sky colors on the Game Day masthead only                                    | A quiet touch of life; Classic stays calm; text contrast checked.                                        |
| 59  | 2026-12-10 | Weather from the free public forecast, cached an hour                       | No account or key; nothing depends on it, so offline just hides it.                                      |
| 60  | 2026-12-10 | Sports talk is one fixed list in the repo                                   | Accurate, checkable answers; John or Claude edit the file.                                               |
| 61  | 2026-12-10 | Quiet-week flag and view-only peek live on John's side                      | Cliff never sees a "you haven't gone out" message; peek saves nothing.                                   |
| 62  | 2026-12-10 | Map pins are icon pins in six kind colors; legend removed                   | The picture says what a place is, so Cliff has nothing to learn or remember.                             |
| 63  | 2026-12-10 | Map distance slider in drive minutes (5 to 40, default 20)                  | Minutes are what he actually feels; miles hid slow routes.                                               |
| 64  | 2026-12-10 | Map fits shown places, with a Back to home button                           | Drive time is not a circle; one big button undoes any pinch or pan.                                      |
| 65  | 2026-12-10 | "Open now" hides closed pins as well as rows                                | The map and the list always show the same places.                                                        |
| 66  | 2026-12-10 | Each feedback note is emailed to John once, from the server                 | Arrives even if he isn't checking the panel; the log stops repeats after offline saves.                  |
| 67  | 2026-12-10 | Email goes through the email service's free plan, not the hosting's own     | The hosting's own email needs a domain of ours; until then the free plan can mail the account owner.     |
| 68  | 2026-12-10 | Only notes over 1,000 characters get an AI summary, kept beside his words   | John's rule: short notes are quicker read as is; his exact words always stay the source of truth.        |
