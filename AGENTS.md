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

- Photo upload pickers share ImageEditor and context-based framing in image-editing.ts; one crop implementation keeps avatars, posts, offers and cards consistent.
- Media enables its lazy zoom viewer explicitly outside navigation and selection controls; expand actions must not replace card selection or offer navigation.

- App shell (dark header, mobile bottom bar, desktop top nav) lives in `src/routes/__root.tsx`; nav links come from `src/components/layout/nav-items.ts` so header and bottom bar never drift apart.
- Public catalogue reads (posts, offers, tips, cards, places) live as query options in `src/lib/api.ts`; user saves/likes/reports in `src/hooks/use-interactions.ts` — one place per concern.
- Shared card-filter matching lives in `src/lib/card-filters.ts` so Home and Discover apply identical multi-select logic.
- All card selection uses the shared CardPicker with bank-first search; publishing uses single selection while filters and My Cards use multiple selection to preserve existing data contracts.
- Image columns hold a full URL or `asset:<name>` resolved by `src/lib/media.ts`, so future portals can upload real photos without code changes.
- The database is shared with the separate Business and Super Admin portals: roles live in `user_roles` (admin/business/expert/user), businesses own offers/posts via `businesses.owner_id`, experts own tips via `experts.user_id`.
- Section-local PublisherStudio dialogs share previews and draft/edit controls; authenticated publishing functions enumerate permitted organizations and experts so private content is scoped separately from public feeds.
- Publisher destination choices and creation use authenticated destination functions with organization-role checks; privileged catalogue access includes draft-only places without exposing them in visitor filters, and normalized identity prevents duplicate custom places.
- Public catalogue queries and public read policies exclude drafts and is_example rows; imported starter content stays available to admins without being represented as live submissions.
- Publisher access provisions one organization per account; database triggers synchronize business/expert names and photos from profiles, and administrators grant permissions only, preventing independent publishing identities.
- My Cards renders saved card images separately from the shared bank-first selection dialog so the wallet remains visible when the dialog closes.
- Uploaded media lives in the private `media` bucket as `media:<path>` and renders through `src/components/shared/Media.tsx` signed links; public access is limited to approved, live content references, while upload owners retain access to their own files.
- Storage policies needing private organization fields use narrowly scoped boolean security-definer helpers in `public`; direct subqueries fail against column-restricted business grants and must not be repaired by exposing private fields.
- The app was imported from a Lovable project export; its database schema was recreated in this project's Lovable Cloud from the original migrations, so keep schema changes in new migrations rather than editing the imported ones.
