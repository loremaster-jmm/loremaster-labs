<!--
  TLDR.md
  What this file is: the plain-English, slightly cheeky one-pager for this repo.
  Who it is for: anyone who wants the gist without reading code.
  Technical version: see README.md.
-->

# TL;DR

**This is John's workshop.** Every project he cooks up with Claude lives here,
on its own shelf, with the same labels on every jar.

## What's in here?

- **projects/** — the actual stuff. Right now that's one thing:
  **Free Agent**, a phone app that helps Cliff (John's dad) fill his retirement
  with good reasons to leave the house. Think of it as a friendly scout who
  knows every card game, class and breakfast spot within 25 miles.
- **shared/** — the junk drawer, but organized. Colors, styles and bits of code
  more than one project uses.
- **templates/** — a blank project, ready to copy. Saves arguing about folder
  names ever again.
- **docs/** — the "why did we do it that way?" pages, numbered so you can read
  them in order.

## How does Free Agent actually work?

```mermaid
flowchart LR
    C["🧢 Cliff<br/>taps a thumbs-up<br/>(that's the whole job)"]
    A["📱 Free Agent app<br/>remembers what he liked<br/>and suggests what's next"]
    J["🧑‍💼 John<br/>peeks at the dashboard"]
    K["🤖 Claude<br/>helps tune the ideas"]
    C -- "👍 / 👎, Try / Skip" --> A
    A -- "monthly scorecard" --> J
    J <-- "monthly review" --> K
    K -- "fresh ideas + small updates" --> A
    A -- "3 good things to do right now" --> C
```

In words: Cliff taps. The app learns. Once a month John and Claude look at the
scorecard, swap stale ideas for new ones, and ship a small update. Cliff never
fills out a form, never makes an account, and never reads a manual.

## House rules (the short version)

1. **Names are lowercase with dashes.** `idea-bank.json`, not `IdeaBank_FINAL2.json`.
2. **Every file says what it is** in a comment at the top.
3. **Nothing goes live without John's OK.** Every change is a pull request he reviews.
4. **Cliff's data stays separate from the code**, so an update can never wipe his history.

The long version is in [CONVENTIONS.md](CONVENTIONS.md), for the brave.
