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
- All app data (works, chats, settings incl. the user's OpenRouter key) lives in browser localStorage via `src/lib/store.ts` (useSyncExternalStore); no backend — the user explicitly chose local-only storage.
- Character replies stream from OpenRouter directly in the browser with the user's own key (`src/lib/openrouter.ts`); the user explicitly chose OpenRouter over the Lovable AI gateway.
- Built-in avatars are saved as `preset:<key>` (resolved in `src/lib/avatars.ts`) so stored data survives asset hash changes.
- Chat surface uses AI Elements (`src/components/ai-elements`); the chat room route hides the bottom nav to make room for the composer.
- Profile images are always stored as Base64 data URLs (AI portraits from keyless Pollinations `image.pollinations.ai/prompt/...` are fetched and converted; uploads are downscaled via canvas) so cards never depend on a remote URL staying up.
- Official works live only in code (`src/lib/official.ts`), are merged into state on load and filtered out before persisting, so every device sees them and they can't be edited or deleted; sample works are seeded once and stay user-deletable.
- Chats are keyed by their own chat id (several per character); `/chat/$workId?session=<chatId>` opens one, no session opens the most recent; old one-chat-per-work storage is migrated on load.
- Create/edit form state (including image tab and appearance text) lives in one draft autosaved via `src/lib/draft.ts` and flushed on page hide, because phones may discard the tab while the photo picker is open.
