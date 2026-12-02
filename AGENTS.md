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

## Application architecture
- Keep each study section in its own TanStack route and share a study shell; navigation must retain real URLs.
- Store all user materials in owner-scoped Cloud tables and a private PDF bucket; never persist study data in browser storage.
- Run PDF splitting, extraction, embedding and semantic reranking in an authenticated streaming server route; this keeps secrets private and reports durable progress.
- Persist separately extracted PDF answer tables and join by the original question number after all pages are read; cross-page keys and annulled questions must never become guessed answers.
- Keep answer keys outside readable question rows and grade through an authenticated database function; correctness and error-notebook insertion are atomic and attempts are append-only.
- Store full 3072-dimensional embeddings with a half-vector HNSW index; chunk long inputs conservatively using UTF-8 byte tokens so no material is discarded.
- Keep semantic-search projection and coverage validation in study-relevance and SDK inference in study-search.server; raw front/back and full question content plus grounded coverage evidence prevent catalog labels or inferred concepts from expanding retrieval results.
- Share QuestionPlayer between filtered results and active sessions; render one question at a time while leaving grading and append-only attempts in existing authenticated functions.
- Generate mistake explanations in a separate authenticated server function only after verifying the owner's incorrect attempt; read hidden keys server-side, preserve grading on AI failures, and ignore late explanations after navigation.
- Render optional explanation diagrams from validated data grounded in the explanation text as accessible SVG, never model-authored markup or remote images; invalid or ungrounded visuals must not discard a valid explanation.
- Format explanation headings and inline emphasis in a shared presentation component using safe React text nodes; preserve the supplied explanation and keep highlighting independent of grading and AI inference.
