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

- **No secrets in the browser.** Provider keys and webhook URLs are read only inside server
  functions via `process.env`; never use `VITE_` for them, never persist or log them client-side.
  Why: the user requires that API keys are never exposed in the browser.
- **One chat adapter seam.** UI and store talk only to `ChatAdapter` (`src/services/types.ts`);
  the active adapter is chosen in `getChatAdapter()` (`src/services/chat-service.ts`).
  Why: swapping the mock for the real server-backed adapter must not touch screens.
- **Integration status is declared, not assumed.** Each service file exports its
  `IntegrationStatus`; set `connected` only after a real server-side check exists.
  Why: the UI must never claim a connection that was not validated.
- **Local state lives in `src/store/jarvis-store.ts`** (useSyncExternalStore + localStorage,
  zod-validated on load); it stores conversations and preferences only.
  Why: SSR-safe hydration and a single place to later swap for a synced backend.
- **Styling uses the tokens and `hud-*` utilities in `src/styles.css`**; the app is dark-only.
  Why: keeps the HUD look consistent.
- **PWA is manifest-only** (no service worker). Why: installability was requested, offline was not.
- **Private screens live under `src/routes/_authenticated/`**, gated client-side (`ssr: false`,
  `supabase.auth.getUser()` in `route.tsx`); `/auth` is the only public route and `AppShell`
  renders only inside the gate. Why: the Supabase session lives in the browser, not on the server.
- **Server functions that touch private data use `requireSupabaseAuth`**; the bearer comes from
  `attachSupabaseAuth` (`src/lib/auth-attacher.ts`) in `src/start.ts`. Never pass tokens as `data`.
  Why: the route gate protects screens only, not the RPC endpoints.
- **One auth listener** (`onAuthStateChange` in `__root.tsx`); sign-out goes through
  `useSignOut()`. Why: extra listeners thrash the router and cache.
