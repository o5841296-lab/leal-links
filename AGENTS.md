<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## REF LINKS decisions
- Customers sign up with Google (Lovable broker) or e-mail + password; their `accounts` row is created lazily by `getMe` with `login` = e-mail — so the ban check runs before any account exists. Legacy code accounts keep synthetic `<login>@lealinks.app` e-mails and sign in by typing the login alone.
- The site lists groups only: every listing read/write filters or sets `kind = 'grupo'`; old channel rows stay in the table but are never shown — the user removed channels without deleting data.
- Group and VIP limits come from `PLAN_RULES` through `groupLimit` / `canCreateGroup` / `showsAsVip`, counted from real listings; the `*_limit` / `*_used` columns on `accounts` are legacy and not a source of truth.
- Sign-in UI is one component, `AuthPanel`; the shell context lives in `components/leal/leal-context.ts` — avoids a circular import with `AppShell`.
- All app tables are service-role only; every read/write goes through `src/lib/leal.functions.ts` — keeps plan/VIP/ban rules server-side.
- Plan rules live in `src/lib/plans.ts` (tested in src/test/plans.test.ts); "infinito" must never appear in customer-facing lists.
- Photos are stored as resized JPEG data URLs on the row — the workspace blocks public storage buckets.
- The owner is one auth user whose email is derived from the `OWNER_CODE` secret (`ownerEmail`), created lazily by `ensureOwner`, which also strips admin from everyone else; `OWNER_INITIAL_PASSWORD` and `OWNER_RECOVERY_CODE` are secrets too — owner credentials never live in code and no customer login can become admin.
- Release codes (`release_codes`, REF-XXXX-XXXX) are single-use: redeeming claims the row with an update filtered on `status = active`, and no function ever sets a code back to active after use — two customers can never share one code.
- Every password field uses `PasswordInput` (show/hide eye) — the user wants the eye everywhere.
