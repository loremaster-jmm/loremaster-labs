# database

The responses database: where Cliff's taps are kept once he signs in.
The product behind it is listed in [CONVENTIONS.md](../../../CONVENTIONS.md#glossary).

| Name                           | What it is                                                  |
| ------------------------------ | ----------------------------------------------------------- |
| `free-agent-responses`         | The real database. Only the live site uses it.              |
| `free-agent-responses-preview` | A separate copy for pull request previews. Never real data. |
| `free-agent-backups`           | Weekly copies of Cliff's taps and John's settings.          |
| `free-agent-backups-preview`   | Backups for pull request previews. Never real data.         |

## Tables

| Table           | One row is                                    | Kept for |
| --------------- | --------------------------------------------- | -------- |
| `app_state`     | A person's latest saved taps (JSON)           | Always   |
| `state_history` | One earlier save, for restores and look-backs | 30 days  |
| `shared_data`   | John's admin-panel settings (JSON)            | Always   |

In the backups database:

| Table     | One row is                                                     | Kept for               |
| --------- | -------------------------------------------------------------- | ---------------------- |
| `backups` | A copy of Cliff's latest taps and John's settings, with reason | Newest 12 of each kind |

Reasons are `weekly`, `manual`, `before-reset` and `before-restore`. Twelve
weekly copies cover about three months.

## Backups and restores, in order of how often you'd use them

1. **Admin panel, Tools, Backups.** Weekly copies are made automatically
   (Sundays 3 AM Phoenix). Back up now, download any copy, or restore one.
   Restoring from a downloaded file works too, including a "Download
   everything" file. Every restore and reset makes a backup first.
2. **Restore points.** The responses database itself can be rewound to any
   minute in the last 30 days (product name in CONVENTIONS.md). Use this
   only if the admin panel can't fix it:

   ```sh
   npx wrangler d1 time-travel info free-agent-responses
   npx wrangler d1 time-travel restore free-agent-responses --timestamp=2027-02-01T12:00:00Z
   ```

## How Cliff's phone follows a reset or restore

A reset or restore stamps Cliff's taps with a new `generation`. On its next
launch his phone sees a different stamp and takes the database's copy (it
keeps its old copy aside on the phone as `before-reset`). A phone that was
open during the reset gets a 409 on its next save and reloads.

## Changing the layout

Never edit a migration that has run. Add the next numbered file in
`migrations/` (for example `0002_add_nudges.sql`), then apply it to both
databases:

```sh
npx wrangler d1 migrations apply free-agent-responses --remote
npx wrangler d1 migrations apply free-agent-responses-preview --remote --preview
```

The backups database has its own migrations folder, `backups-migrations/`.
