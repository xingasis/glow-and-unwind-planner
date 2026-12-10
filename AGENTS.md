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

## Project rules
- App is a single mobile-first route (`/`) composed from `src/components/evening/*`; pure logic (schedule, market open, storage, hints, sound) lives in `src/lib/evening/*` so it stays unit-testable.
- User data stays in localStorage only (key versioned in storage.ts); never send private records to third parties.
- US market open is derived via Intl `America/New_York`; holidays are not verified and the UI must say so.
- Soundscapes are WebAudio-synthesised (no audio files, no melodies) to stay light and copyright-free.
- PWA is manifest-only for now; add an app-shell service worker only via the guarded vite-plugin-pwa approach.
- i18n: Chinese is the source language; English is applied by `LangLayer` translating rendered text via `src/lib/evening/i18n.ts` (dictionary + patterns). Add an English entry there for every new Chinese UI string — keeps components untouched and Chinese copy authoritative.
- Controlled affirmation input values use the active language and the shared translation dictionary explicitly; switching language must not rewrite saved source records because DOM text translation cannot translate input values.
- Starter-library revisions migrate once by an edition marker, retaining edited records and selections and never restoring previously deleted entries on later loads.
- Daily books use a separate versioned localStorage library of extracted text and progress; import PDF.js and EPUB parsing only on upload, never execute book markup, and exclude original book text from UI translation so private sources remain intact and parsing stays out of SSR.
