# Estuda Inteligente

Plataforma pessoal de estudos para concursos públicos, em React 19 + TypeScript, TanStack Start/Router/Query, Tailwind CSS v4, Supabase (autenticação, PostgreSQL com pgvector e Storage privado) e IA do Google Gemini (extração, busca, explicações e embeddings). Os cadernos já implementados, as garantias de gabarito e a lista de funcionalidades estão em `roadmap.md`; as regras de arquitetura e segurança estão em `AGENTS.md`.

## O que já está no código

- Rotas reais em português: `/`, `/flashcards`, `/importar`, `/questoes`, `/caderno`, `/simulados`, `/desempenho`, `/auth`, `/reset-password` e `/api/study`.
- Flashcards privados por usuário, sem persistência de material de estudo no navegador.
- Importação autenticada de PDF com streaming NDJSON, revisão manual, extração de gabarito separada, questões anuladas, retomada, deduplicação, progresso e vetores de 3072 dimensões.
- Busca semântica restrita ao conteúdo estudado, com evidência verificável e correção no servidor.
- Uma questão por vez, tentativas append-only, caderno de erros, favoritos, PDF original na página, simulados e comentários de IA após resposta errada confirmada.
- Migrações versionadas em `drizzle/migrations/`; `drizzle/schema.ts` é intencionalmente vazio e não deve ser usado para gerar migração destrutiva.
- 41 testes automatizados em `src/test/`, build de produção e verificação TypeScript.

Isto **não** significa que a migração está concluída em um ambiente novo. Código, testes e build são verificáveis localmente; banco, autenticação, bucket, chaves, IA, backup/restauração e execução em produção dependem de configuração real e conferência. Veja **Pendências reais** abaixo.

## Requisitos

- Bun recomendado, usando `bun.lock`. Este ambiente tem Node.js 24; como Bun não está no PATH, `npx --yes bun ...` também funciona.
- PostgreSQL com extensão `vector`, Supabase Auth e Storage compatíveis; ou Lovable Cloud conectado.
- Projeto Lovable Cloud / Supabase com migrações aplicadas e bucket privado `study-pdfs`.
- Chave pública **publishable** do Supabase; nunca chave `service_role` no navegador.
- `GEMINI_API_KEY` somente no servidor para todos os recursos de IA (extração de PDF, ranking semântico, explicações e embeddings de 3072 dimensões); não coloque segredo em `.env` versionado.

## Instalação local

```sh
bun install --frozen-lockfile
cp .env.example .env
```

No Windows PowerShell, use `Copy-Item .env.example .env`. Preencha `.env` com valores reais somente no seu ambiente. `.env`, `.env.*` (exceto `.env.example`), logs, builds, PDFs privados, contas e segredos não devem ser versionados.

Sem Bun instalado globalmente, os comandos podem ser executados com `npx --yes bun`, por exemplo `npx --yes bun install --frozen-lockfile`. Não altere `bun.lock` para contornar falha de instalação.

## Variáveis

Veja `.env.example`. Resumo:

| Variável                                               | Onde                    | Necessária                                                       | Uso                                                             |
| ------------------------------------------------------ | ----------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------- |
| `VITE_SUPABASE_URL`                                    | público/browser         | sim, ou `SUPABASE_URL` no servidor                               | URL do projeto Supabase                                         |
| `VITE_SUPABASE_PUBLISHABLE_KEY`                        | público/browser         | sim, ou `SUPABASE_PUBLISHABLE_KEY` no servidor                   | chave publishable, nunca service role                           |
| `VITE_SUPABASE_PROJECT_ID`                             | público/browser         | opcional                                                         | identificador quando o provedor exigir                          |
| `SUPABASE_URL`                                         | servidor                | sim                                                              | servidor Supabase e funções protegidas                          |
| `SUPABASE_PUBLISHABLE_KEY`                             | servidor                | sim                                                              | cliente servidor sob permissões do usuário                      |
| `SUPABASE_SERVICE_ROLE_KEY`                            | servidor                | sim neste código para leitura server-only de `question_keys`     | cliente privilegiado; nunca `VITE_*`, nunca browser, nunca logs |
| `GEMINI_API_KEY`                                       | servidor                | sim para `/api/study`, extração, busca, embeddings e explicações | Google Gemini (modelos `GEMINI_*_MODEL` opcionais)              |
| `LOVABLE_DB_MIGRATION_URL`                             | servidor/local migração | só para Drizzle em banco próprio                                 | não usar em produção sem backup e autorização                   |
| `LOVABLE_CRON_SECRET` / `LOVABLE_CRON_SECRET_PREVIOUS` | servidor                | opcional quando usar `authenticateCronRequest`                   | segredo Bearer para cron                                        |

`VITE_*` são embutidas no build público. Segredos privados não podem usar prefixo `VITE_`. `drizzle.config.ts` lê `LOVABLE_DB_MIGRATION_URL`; não é variável necessária para rodar o app.

## Banco e Storage

1. Faça backup validado antes de qualquer migração em dado existente. **Não reaplique migrações no banco atual do Lovable Cloud.**
2. Em banco novo independente, aplique em ordem:
   - `drizzle/migrations/0000_study_platform.sql`
   - `drizzle/migrations/0001_secure_question_import_keys.sql`
   - `drizzle/migrations/0002_preserve_separate_pdf_answer_keys.sql`
3. Confirme `CREATE EXTENSION vector` em `extensions`, tabelas, RLS, funções `answer_study_question`, `store_study_key`, `match_study_questions`, grants e `halfvec` HNSW. Não edite `drizzle/` manualmente; alterações de schema devem ir pela infraestrutura responsável.
4. Crie bucket privado `study-pdfs`; arquivos ficam sob `<user_id>/...`, com políticas por proprietário. URLs de PDF são temporárias. Limite atual de arquivo: 50 MB.
5. Em Lovable Cloud, peça ao provedor que aplique schema/bucket/segredos. `SUPABASE_SERVICE_ROLE_KEY` e `LOVABLE_DB_MIGRATION_URL` não são exportáveis pelo Lovable Cloud; não invente credenciais nem contorne RLS. Se não houver acesso necessário, mantenha operação no app hospedado ou use backend independente autorizado.
6. Configure retorno de login local/produção. Cadastro anônimo e confirmação automática de e-mail não são habilitados por este código. Google/Lovable só aparecem quando provedores estão configurados.

## Executar

```sh
bun run dev
```

Abra a URL impressa pelo Vite no terminal; não assuma porta fixa. Sem Supabase válido, a aplicação pode abrir mas autenticação, dados e `/api/study` falham. `/api/study` exige Bearer token de sessão, origem compatível, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` e `GEMINI_API_KEY`.

Fluxo mínimo após configurar: entrar, criar flashcard, importar PDF, revisar, confirmar, buscar, responder, ver correção e, em resposta errada com gabarito, gerar comentário. Não use conta real para testes destrutivos; não crie tentativas de teste em produção.

## Verificação

```sh
bun run test --maxWorkers=2
bunx tsc --noEmit
bun run build
```

Scripts também existem como `bun run test`, `bun run lint`, `bun run format`, `bun run preview`. O projeto atualmente tem formatação Prettier inconsistente no código herdado: `bun run lint` pode falhar por `prettier/prettier` mesmo quando testes e TypeScript passam. `bun run format` reformata o repositório; revise antes de aplicar. A verificação de migração exige, além de testes, aplicar migrações em banco isolado, testar duas contas, gabaritos ocultos, PDFs, retomada, percentual, IA lenta/falha, privacidade e restauração; ver `ROTEIRO_ANTIGRAVITY.md`.

## Produção

Build gera `.output`; target atual é **Cloudflare Worker / Nitro `cloudflare-module`**, não necessariamente servidor Node convencional. Use o deploy da plataforma ou `npx nitro deploy --prebuilt` conforme ambiente. Não adicione compressão no app; hospedagem comprime. Não exponha `node:*`, `client.server`, `study-processing.server` ou chaves no bundle. Confirme variáveis no ambiente do Worker e teste produção no target escolhido. `vite preview` local não substitui teste do Worker.

## Pendências reais

Código marcado no roadmap como concluído não valida dados reais neste pacote. Ainda é necessário:

- credenciais reais, projeto Supabase/Lovable conectado, bucket e schema confirmados;
- `GEMINI_API_KEY` válida e modelos Gemini realmente disponíveis para a chave, sem inventar nomes/dimensões;
- backup validado e restauração isolada de tabelas, vetores, gabaritos, PDFs, contas e storage antes de apontar produção;
- verificação manual login/recuperação, isolamento entre dois usuários, PDF real, questão entre páginas, gabarito no final, questão anulada, retomada sem duplicatas, falha de IA, acessibilidade mobile/desktop e ausência de segredo no bundle;
- testes/produção no target escolhido; deploy não é executado por este pacote;
- Aprendizado Supervisionado permanece adiado por decisão do usuário (`roadmap.md`, itens pendentes); não retomar automaticamente nem inventar totais.

O caderno Topologias de Redes e outros números em `roadmap.md` vêm de execução anterior em ambiente conectado; não são prova de restauração neste ambiente.
