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

- AI calls go through `askJson` in `src/lib/ai.server.ts` (Lovable AI Gateway, streamed, strict JSON schema from the zod schemas in `src/lib/schemas.ts`); why: one place for model, guard prompt and error mapping.
- AI results are stored as JSON columns and re-parsed with the same zod schemas on read (`src/lib/queries.ts`); why: stored shape and UI stay in sync.
- Writes that need AI are server functions in `src/lib/career.functions.ts` behind `requireSupabaseAuth`; plain reads and simple updates use the browser client under row-level security; why: keeps the key server-side without duplicating read endpoints.
- PDF text is extracted in the browser (`src/lib/pdf-text.ts`, dynamic import of pdfjs-dist); why: the server runtime cannot run native PDF tools.
- Numeric rules (match score, progress) are pure functions in `src/lib/scoring.ts` with tests in `src/test/`; why: scores must not depend on model output arithmetic.
- Job match: the AI classifies each job skill by requirement, evidence level, competency and area (`JobMatchAI`, prompt in `src/lib/match-prompt.server.ts`); `cleanMatchSkills` removes duplicates; score, coverage, evidence quality and every table come from `matchBreakdown`, which scores each competency once; `JobMatchStored` upgrades older saved rows on read; why: related skills are not double-counted and no two numbers on the page can disagree.
- Signed-in navigation lives only in `src/routes/_authenticated/route.tsx`: one `NavLinks` list rendered in the sidebar (icon-only from `md`, full from `lg`) and in the mobile drawer; why: one source for links across screen sizes.
- Interview feedback: the AI returns the four rubric scores (`InterviewFeedbackAI`); the overall score is computed by `computeInterviewScore`; saved feedback (`InterviewFeedback`) keeps optional legacy fields so older rows still parse; why: no model arithmetic, no broken history.
