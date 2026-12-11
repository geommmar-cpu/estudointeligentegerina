<!-- STACK:BEGIN -->
> [!IMPORTANT]
> This project no longer uses Lovable. Stack: **Supabase** (database, auth,
> storage), **Vercel** (hosting/deploy), **GitHub** (repo; push to `main`
> triggers the Vercel production deploy). Avoid rewriting published git
> history — force pushing, or rebasing/amending/squashing commits that are
> already pushed.
>
> - **Database.** Schema lives in `drizzle/migrations/` and is applied to the
>   user's own Supabase project directly. `drizzle/schema.ts` stays empty.
> - **AI.** All model calls go to Google Gemini server-side (`GEMINI_API_KEY`
>   only in server env, never in browser code or `VITE_*` variables).
> - **Secrets.** Managed in the Vercel dashboard / Supabase. Never commit
>   secret values; `.env.example` documents names only.
<!-- STACK:END -->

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
