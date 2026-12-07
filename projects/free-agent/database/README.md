# database

The responses database: where Cliff's taps are kept once he signs in.
The product behind it is listed in [CONVENTIONS.md](../../../CONVENTIONS.md#glossary).

| Name                           | What it is                                                  |
| ------------------------------ | ----------------------------------------------------------- |
| `free-agent-responses`         | The real database. Only the live site uses it.              |
| `free-agent-responses-preview` | A separate copy for pull request previews. Never real data. |

## Tables

| Table           | One row is                                    | Kept for |
| --------------- | --------------------------------------------- | -------- |
| `app_state`     | A person's latest saved taps (JSON)           | Always   |
| `state_history` | One earlier save, for restores and look-backs | 30 days  |
| `shared_data`   | John's admin-panel settings (JSON)            | Always   |

## Changing the layout

Never edit a migration that has run. Add the next numbered file in
`migrations/` (for example `0002_add_nudges.sql`), then apply it to both
databases:

```sh
npx wrangler d1 migrations apply free-agent-responses --remote
npx wrangler d1 migrations apply free-agent-responses-preview --remote --preview
```
