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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- The navigation tree (sub-hubs and their screens) lives in `src/lib/hubs.ts`; routes and the hub view render from it, so add or rename screens there. Why: one source of truth for the hub-and-spoke map.
- The accent color is the `data-accent` attribute on `<html>`, which re-points `--primary` in `src/styles.css`; glow and highlight styles derive from `--primary` only. Why: one switch recolors the whole app.
- Game and accent choices come from `useAppSettings()` (`src/components/app-settings.tsx`). Why: shared top-bar state for every screen.
- The card collection is saved in the browser's localStorage through `useCollection()` (`src/hooks/use-collection.ts`); its rules are pure functions in `src/lib/collection.ts`, tested in `src/test/collection.test.ts`. Why: the user chose device storage, and screens must not read storage directly.
- A hub screen with real content gets its own route file `src/routes/hub.<hubId>.<pageId>.tsx`, which takes over from the "Coming Soon" route for that path. Why: placeholders stay the default until a screen is built.
