# Estuda Inteligente — roteiro completo para o Antigravity

## Como usar

1. Baixe e extraia `Estuda_Inteligente_codigo.zip` em uma pasta nova no computador.
2. Abra essa pasta no Antigravity.
3. Cole na conversa da IA o conteúdo a partir de **INÍCIO DO PEDIDO** abaixo. Se preferir, anexe este arquivo e peça: “Execute este roteiro, usando o código da pasta como referência”.
4. Não apague o projeto atual nem desconecte seus serviços antes de testar a nova versão.

**O ZIP contém o código, os testes e as migrações SQL — não contém seus dados de estudo, PDFs armazenados, contas, senhas ou chaves privadas. Não é um backup completo dos estudos.** Os dados continuam no serviço atual enquanto ele for mantido. Para um banco novo, é necessário exportar e restaurar esses dados separadamente.

Este roteiro permite começar um projeto independente, mas não transforma configurações ausentes em um sistema funcionando. A IA do Antigravity deve indicar exatamente o que depende de você e não declarar a migração concluída sem uma restauração conferida.

---

# INÍCIO DO PEDIDO

Você vai reconstruir e preparar a migração do meu aplicativo **Estuda Inteligente**, uma plataforma pessoal de estudos para concursos públicos. Quero desenvolver no Antigravity e ter uma experiência rápida, sem perder meus materiais ou histórico.

O código existente está nesta pasta. Ele é a referência completa de funcionalidades, segurança e comportamento. Não comece com uma página promocional ou um painel fictício. Entregue o aplicativo utilizável.

## 1. Objetivo e limites

- Leia primeiro os arquivos existentes, as migrações SQL, os testes e `AGENTS.md`.
- Crie a versão independente em uma pasta nova; não sobrescreva a única cópia do projeto original.
- Preserve o aplicativo atual até concluir os testes e a conferência dos dados.
- Não prometa que o ZIP contém banco de dados ou PDFs: ele contém somente código e definições.
- Não invente números de questões ou alegue que uma importação está completa com base em mensagens antigas. Consulte os dados restaurados para os totais reais.
- Não execute alterações, importações, limpeza ou testes destrutivos no ambiente de estudo em produção.
- Respeite as regras do repositório original, inclusive o bloco gerenciado de `AGENTS.md`. Se uma reconstrução independente exigir outra infraestrutura, implemente-a na nova pasta, com documentação própria; não altere silenciosamente os arquivos gerenciados do original.
- Não amplie o escopo com gamificação, pagamentos, redes sociais ou conteúdos fictícios.

## 2. Decisão sobre os dados: resolver antes de migrar

Explique e separe estes dois caminhos:

### A. Continuar com os dados no Lovable Cloud

Os dados permanecem no serviço existente. Não reaplique as migrações nele. Não considere que ter uma chave pública basta para executar todas as funções locais: há funções protegidas, configuração de login e operações privilegiadas que dependem do ambiente hospedado.

As chaves privadas administradas pelo Lovable Cloud, incluindo a credencial privilegiada de banco, não estão disponíveis para exportação. Não peça que eu procure essa credencial no painel, não fabrique uma e não tente contornar as políticas de acesso.

Pode ser necessário manter operações protegidas no aplicativo hospedado e implementar uma integração explicitamente autorizada. As funções atuais do TanStack e a verificação de origem não são uma API externa genérica: não presuma que podem ser chamadas diretamente de outro domínio. Se esse caminho não estiver viável, indique a limitação e mantenha o original intacto.

### B. Criar um backend independente

Recomende primeiro manter o Lovable Cloud para reduzir o risco. Se eu realmente quiser independência completa, prepare um banco e armazenamento sob meu controle e uma restauração separada. Peça apenas as informações que não puder descobrir pelo código.

**Antes de apontar o aplicativo ao banco novo, exija um backup validado.** Um novo banco não conterá meus estudos automaticamente. A exportação de tabelas não inclui, necessariamente, arquivos do armazenamento nem usuários de autenticação.

Inventário mínimo da transferência:

- Flashcards completos e suas análises.
- Questões, alternativas, metadados, IDs, origem, página e favoritos.
- Gabaritos e comentários privados, separados das questões.
- Vetores semânticos e vínculo com cada questão.
- Importações, rascunhos, tabelas de gabarito extraídas, contadores, estado e erro.
- Todas as tentativas, sem perder suas datas, escolhas e resultados.
- Caderno de erros.
- Estado de acesso à IA.
- Todos os PDFs originais e os caminhos privados de armazenamento.
- Plano de acesso às contas: não presuma exportação de senhas ou sessões. Se os usuários tiverem de redefinir a senha, avise antes.

Gabaritos privados exigem exportação autorizada; não reduza as políticas de segurança nem exponha as chaves ao navegador para conseguir a cópia. Se alguma categoria não puder ser exportada pelos recursos disponíveis, pare essa etapa e informe o que falta.

Preserve UUIDs quando possível. Se IDs de usuários mudarem, crie um mapeamento consistente e atualize todas as referências e prefixos dos PDFs. Restaure tabelas respeitando dependências. Confira contagens, chaves estrangeiras, conteúdo amostral e hashes dos PDFs antes da troca.

## 3. Base técnica

Use a base atual, evitando uma reescrita gratuita:

- React 19, TypeScript estrito e TanStack Start v1.
- TanStack Router para URLs reais; não substituir por React Router nem uma troca manual de telas.
- TanStack Query para dados e invalidação após alterações.
- Tailwind CSS v4 e componentes de interface existentes.
- Zod para entradas e resultados estruturados.
- PostgreSQL com extensão vetorial, autenticação e armazenamento privado compatíveis com os contratos existentes.
- `pdf-lib` para manipulação de PDF; extração fiel/OCR quando necessário.
- Vitest e Testing Library para testes.

As versões exatas estão em `package.json` e `bun.lock`, não em descrições antigas. Use Bun para reproduzir as dependências; avalie a compatibilidade de runtime e hospedagem antes de alterar configuração.

O aplicativo original usa um alvo Cloudflare Worker e uma configuração Vite administrada pelo Lovable. Não suponha que o resultado de build é um servidor Node convencional. Se o novo ambiente for Node ou outro alvo, adapte o build de forma explícita e teste também o modo de produção.

Não exponha código exclusivamente de servidor no navegador. Mantenha imports de clientes privilegiados dentro de handlers autorizados. Não use uma chave administrativa para consultas comuns de usuário.

## 4. Identidade e aparência

- Nome: **Estuda Inteligente**.
- Toda a interface em português do Brasil.
- Visual moderno, profissional, legível, fundo claro e azul-escuro como cor principal.
- Verde para acertos e vermelho para erros, acompanhados de texto/ícones para acessibilidade.
- Textos em Plus Jakarta Sans; títulos em Space Grotesk.
- Preserve os tokens e componentes existentes; não espalhe cores fixas nos arquivos de telas.
- Menu lateral no computador e navegação apropriada no celular.
- Sem excesso de degradês, cartões dentro de cartões, efeitos decorativos ou animações que atrapalhem estudar.
- Alternativas fáceis de selecionar, com contraste e área de toque adequados.
- Comentários com blocos claros, negrito e grifos moderados de bom contraste.
- Não substitua o conteúdo das questões por imagens decorativas.

## 5. Telas e URLs

Preserve estas seções em rotas próprias, compartilhando o mesmo shell:

- `/`: visão geral com indicadores reais.
- `/flashcards`: cadastrar, editar, excluir e organizar flashcards.
- `/importar`: PDFs, leitura, revisão, confirmação e progresso por caderno.
- `/questoes`: filtros, busca por flashcards e resolução de uma questão por vez.
- `/caderno`: revisão das questões erradas.
- `/simulados`: sessões com filtros e quantidade definida.
- `/desempenho`: indicadores e evolução com dados reais.
- `/auth`: acesso à conta.
- `/reset-password`: redefinição de senha.

Cada tela deve ter título e descrição próprios para compartilhamento. Não criar rotas inexistentes nos menus. Preserve estados de carregamento, ausência de dados, erro, sessão expirada e operações em andamento.

## 6. Autenticação e privacidade

- Acesso por e-mail/senha; Google e Lovable só quando os respectivos provedores estiverem configurados e disponíveis no ambiente novo.
- Não habilitar cadastro anônimo nem confirmação automática de e-mail sem autorização.
- Materiais pertencem ao usuário autenticado. Nenhum usuário pode ler ou alterar o material de outro.
- Autorização no servidor e no banco; não confiar apenas em esconder botões.
- PDFs em bucket privado, acesso por URL temporária e autorização do proprietário.
- Não guardar questões, flashcards, gabaritos, PDFs ou histórico em localStorage/IndexedDB como substituto do banco. A persistência segura da sessão de login é uma preocupação separada.
- Manter proteção contra requisições indevidas de outras origens.
- Não colocar chaves privadas em `.env` versionado, em variáveis `VITE_*`, em logs, no navegador ou no ZIP.
- Não compartilhar sessão ou cache entre usuários ou requisições SSR.

## 7. Estrutura de dados e regras

Use as migrações em `drizzle/migrations/` e os tipos existentes como referência. `drizzle/schema.ts` está vazio e não representa o esquema completo: não gere uma migração destrutiva a partir dele.

Tabelas principais:

- `flashcards`: frente, verso, classificação, coleção e análise opcional.
- `pdf_imports`: arquivo, caminho, andamento, rascunhos e gabaritos extraídos.
- `questions`: enunciado, alternativas, origem, página, metadados, favorito, fingerprint e indicação de existência de gabarito — sem expor o gabarito no carregamento normal.
- `question_keys`: resposta e comentário privados.
- `question_vectors`: trechos, vetores e relação com a questão.
- `attempts`: registros imutáveis das respostas dadas.
- `error_notebook`: relação usuário/questão errada.
- `ai_access_state`: pausa e motivo da indisponibilidade da IA.

Funções importantes incluem `answer_study_question`, `store_study_key` e `match_study_questions`. Revise suas assinaturas e permissões nas migrações antes de implementar adaptadores.

Em um banco novo, configure políticas por proprietário e permissões explícitas. Não reaplique SQL no banco original e não faça mudanças em esquemas administrados pelo provedor.

## 8. Flashcards e busca precisa

Na tela de questões, quero colar os flashcards na hora e buscar as questões que realmente cobram aquele conteúdo.

- Entrada de um flashcard por linha, opcionalmente `frente | verso`.
- Salvar no banco e permitir organização posterior.
- Comparar frente e verso com **enunciado e alternativas completos**.
- Não aceitar uma questão só porque sua matéria, assunto ou categoria tem o mesmo nome.
- Rejeitar correspondências sustentadas por palavra isolada.
- Rejeitar questões que exigem conceitos não cobertos pelos flashcards.
- Recuperação vetorial gera candidatos; classificação semântica fundamentada decide o que pode aparecer.
- Exigir evidência textual verificável e cobertura real do conhecimento estudado.
- Preservar nível mínimo de relação, pontuação mínima e quantidade solicitada.
- Se não houver correspondência válida, mostrar resultado vazio, nunca preencher com questões genéricas.
- No original, os padrões são relação “Relacionada”, relevância 75% e 10 questões; a quantidade aceita fica entre 1 e 100.

Mantenha a validação em `study-relevance.ts` separada da inferência em `study-search.server.ts` e os testes de cobertura. Não use rótulos inferidos para expandir o conjunto aceito.

## 9. Importação de PDFs

- Somente PDFs fornecidos pelo estudante; sem scraping ou acesso automático ao TEC.
- Preservar arquivo original, enunciados, alternativas e pontuação.
- Limite atual de arquivo: 50 MB. Validar também no armazenamento novo.
- Ler o PDF inteiro, com contexto suficiente para questões quebradas entre páginas.
- Extrair tabelas de gabaritos separadamente e associar pelo número original depois de ler todas as páginas.
- Não resolver uma questão para inventar gabarito ausente.
- Questões anuladas permanecem sem alternativa correta e devem ser identificadas como anuladas.
- Gabaritos conflitantes ou ambíguos exigem revisão, não escolha arbitrária.
- Alternativas Certo/Errado podem usar esses textos como rótulos quando não há letras impressas.
- Deduplicação por conteúdo normalizado e fingerprint.
- Revisão manual antes da confirmação.
- Se imagem, gráfico ou tabela indispensável não puder ser preservado, sinalizar ou separar a questão; não criar uma reconstrução inventada.
- Permitir abrir o PDF original na página da questão.
- Progresso por caderno: importadas, total conhecido e percentual; não inventar denominador quando o total ainda não estiver confirmado.
- Persistir progresso para retomada após interrupção, sem duplicar questões ou inflar contadores.
- Não marcar como completo um PDF com etapas obrigatórias pendentes.

O fluxo original é autenticado e usa streaming NDJSON em `/api/study`, com ações `extract`, `commit`, `search` e `resume`. Preserve os contratos ou atualize ambos os lados com testes.

Não retome automaticamente importações antigas de Aprendizado Supervisionado: ficaram adiadas por decisão do usuário. Mostre as pendências reais restauradas e aguarde autorização.

## 10. Resolver e corrigir

- **Uma questão por vez**, não uma lista de questões abertas.
- Selecionar alternativa, confirmar resposta, ver resultado e passar para a próxima.
- Mostrar posição e quantidade da sessão sem deslocar o layout.
- Nunca revelar gabarito antes da confirmação.
- Correção feita no servidor/banco; tentativa append-only.
- Registro da resposta e entrada no caderno de erros devem ser atômicos.
- IA não decide se a resposta está certa: a fonte é o gabarito confirmado.
- Questões sem gabarito/anuladas não contam como acerto nem erro.
- Favoritos e acesso ao PDF original.
- Botão **Finalizar** disponível em toda questão de uma sessão ativa, inclusive uma sessão filtrada longa.
- Finalização antecipada mantém todas as respostas já enviadas.
- Resumo com acertos, erros, não corrigidas e percentual de acerto.
- Percentual = acertos / (acertos + erros) × 100; excluir respostas sem gabarito. Exemplo de teste: 3 acertos, 1 erro e 2 sem gabarito devem resultar em 75%, e não 50%.
- Navegação nunca amplia uma busca por flashcards para questões fora da seleção aceita.
- Remover do caderno de erros apenas por ação do usuário ou regra de revisão expressamente configurada por ele; um novo acerto não apaga o histórico automaticamente.

## 11. Comentários da IA quando eu errar

Gerar comentário somente depois de verificar uma tentativa errada do proprietário. Ler o gabarito privado exclusivamente no servidor.

Formato curto e didático, aproximadamente 60–120 palavras quando suficiente:

1. **Resposta certa**: alternativa e motivo em uma ou duas frases simples.
2. **Onde você se confundiu**: contraste entre a escolha e o conceito correto, sem julgamento.
3. **Para fixar**: frase curta de memorização; mnemônico quando realmente ajudar.

- Não inventar fontes, citações ou fundamentos ausentes.
- Destacar conceitos importantes com negrito e grifos sem poluir o texto.
- Esquemas visuais apenas quando ajudarem; dados validados e fundamentados no comentário.
- Renderizar SVG acessível a partir de dados controlados, não HTML/SVG escrito livremente pelo modelo nem imagem remota arbitrária.
- Um visual inválido deve ser descartado sem descartar uma explicação válida.
- Se a IA falhar, a resposta continua corrigida e salva, e o usuário pode continuar estudando.
- Não bloquear “Próxima” enquanto o comentário é gerado. Ignorar comentários que cheguem atrasados para uma questão que já saiu da tela.

## 12. IA mais rápida sem comprometer a precisão

Trocar de editor não aumenta automaticamente o limite do serviço de IA. Não reutilize nomes de modelos do gateway como se fossem nomes válidos nas APIs diretas.

O código original usa gateway do Lovable para extração, vetores, classificação e explicações. Na versão independente, se eu autorizar outra IA:

- Pergunte qual provedor e configure a chave somente em segredo de servidor.
- Verifique os modelos realmente disponíveis na conta; não invente modelo ou dimensão.
- Separe adaptadores de extração, embeddings, classificação e comentários.
- Preserve saídas estruturadas e validação Zod.
- Use modelos rápidos apropriados à tarefa e concorrência limitada ao que o provedor suporta.
- Reaproveite vetores e resultados apenas quando conteúdo, modelo e configuração forem os mesmos e o cache estiver isolado por usuário.
- Evite analisar a biblioteca inteira em toda busca: recuperação de candidatos seguida de validação precisa.
- Respostas, filtros comuns, favoritos, histórico e correção não dependem da IA.
- Mostre andamento e erros compreensíveis; não deixe um botão girando indefinidamente.
- Em 429, respeite `Retry-After` quando presente, com espera limitada e novas tentativas somente quando repetir for seguro.
- Nunca repetir submissões de respostas automaticamente sem uma estratégia de idempotência que impeça tentativas duplicadas.
- Nunca entrar em loop infinito nem esconder limitação de saldo/permissão.
- Em bloqueio no meio da busca, resultados parciais só podem incluir questões já validadas, informando que a busca ficou incompleta.

**Vetores:** o banco atual armazena vetores completos de 3072 dimensões com índice HNSW em half-vector. Modelos diferentes, mesmo com 3072 dimensões, não produzem vetores comparáveis. Se trocar o modelo, reindexe todas as questões com progresso e mantenha os vetores antigos até a transição terminar; não misture espaços semânticos.

Conteúdos longos devem ser divididos de forma conservadora, sem truncar ou descartar material. Preserve a fonte íntegra para a validação semântica.

## 13. Configuração local

O ZIP exclui `.env`, credenciais privadas, dependências instaladas, caches, saída de build e metadados internos da plataforma. Os clientes e tipos gerados que são código necessário foram preservados como referência.

Crie um `.env.example` sem valores reais, documentando quais variáveis são públicas e quais são somente de servidor. Antes disso, confira todas as referências no código.

Nomes de configuração encontrados no original, citados apenas como identificadores técnicos:

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_PROJECT_ID`: configuração pública do cliente, quando aplicável.
- `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`: cliente de servidor sob as permissões do usuário.
- `SUPABASE_SERVICE_ROLE_KEY`: dependência privilegiada do original; **não é exportável do Lovable Cloud**. Não tratar como requisito que o usuário pode obter do serviço atual.
- `LOVABLE_API_KEY`: gateway original; não vem no pacote.
- `LOVABLE_DB_MIGRATION_URL`: configuração de migração administrada do original; não vem no pacote.

Esses nomes não são credenciais e não autorizam acesso. No ambiente novo, configure equivalentes reais apenas para recursos sob meu controle. Se a credencial privilegiada não existir, redesign autorizado de servidor ou novo backend é necessário — nunca desativar autorização.

Passos iniciais, depois de conferir ambiente e configuração:

```sh
bun install --frozen-lockfile
bun run dev
```

Se a instalação falhar, diagnostique a versão do Bun e os requisitos antes de alterar o lockfile. Não prometa que executar esses dois comandos configura banco, login, armazenamento ou IA.

Configure URLs de retorno do login para o domínio local e o domínio de produção autorizados. Provedores sociais não devem apontar diretamente para rotas protegidas sem concluir a sessão.

## 14. Referências para reconstruir

Leia estes módulos e preserve suas responsabilidades:

- `src/routes/` e `src/router.tsx`: URLs e navegação.
- `src/routes/__root.tsx` e `src/components/study/shell.tsx`: layout e sessão.
- `src/components/study/questions.tsx` e `question-player.tsx`: filtros, sessões e resolução.
- `src/components/study/imports.tsx`: biblioteca e revisão de PDFs.
- `src/components/study/flashcards.tsx`: cadastro de cartões.
- `src/components/study/dashboard.tsx`: indicadores reais.
- `src/components/study/explanation-comment.tsx` e `explanation-visual.tsx`: comentários legíveis.
- `src/lib/study.ts`: schemas, associação de gabaritos, validação e estatísticas.
- `src/lib/study.functions.ts`: operações autorizadas.
- `src/lib/study-processing.server.ts`: extração, confirmação e busca com progresso.
- `src/lib/study-search.server.ts` e `study-relevance.ts`: inferência e cobertura fundamentada.
- `src/lib/study-explanation.functions.ts`, `study-explanation.server.ts` e `study-explanation.ts`: autorização e comentários.
- `src/lib/study-stream.ts`: consumo do streaming.
- `src/start.ts`: proteção e envio da sessão às funções.
- `src/integrations/`: contratos atuais de autenticação e banco.
- `src/styles.css`: tokens, fontes e aparência.
- `drizzle/migrations/`: definições SQL versionadas; não são backup de dados nem necessariamente inventário de todas as configurações de autenticação/armazenamento.
- `src/test/`: testes de integridade, rotas, fluxo e explicações.

## 15. Verificação obrigatória

Execute os testes existentes e adicione testes para qualquer regra alterada. Use até dois workers:

```sh
bun run test --maxWorkers=2
```

No novo projeto, confira build e execução de produção no alvo escolhido. Não aceite apenas a tela inicial abrindo.

Valide em ambiente isolado:

1. Login e recuperação de acesso.
2. Separação de dados entre dois usuários.
3. Flashcard criado, editado e lido novamente.
4. Busca que aceita questão realmente coberta e rejeita questão com o mesmo assunto mas conceito não estudado.
5. PDF com questão dividida entre páginas, gabarito no final e questão anulada.
6. Retomada de importação sem duplicatas e com contador correto.
7. Gabarito ausente do carregamento normal e disponível só após resposta autorizada.
8. Resposta correta, errada e sem gabarito, com tentativas preservadas.
9. Finalização antecipada e cálculo de percentual.
10. Falha/lentidão da IA sem perder correção nem impedir navegação.
11. Favorito, caderno de erros e PDF original na página certa.
12. Layout legível em celular e computador.
13. Nenhuma chave privada no bundle do navegador ou logs.
14. Restauração: tabelas e PDFs conferidos contra o backup, preservando relações e origem.

Não escreva tentativas de teste na minha conta real. Use dados isolados; testes de restauração em produção devem ser somente de leitura e autorizados.

## 16. Entrega e sequência de execução

Trabalhe em etapas curtas:

1. Inventário do código e das dependências externas.
2. Decisão de continuidade do backend versus transferência para ambiente próprio.
3. Backup validado, se houver transferência de dados.
4. Aplicativo local com login e leitura funcionando.
5. Adaptadores de IA e tratamento de limites, se autorizados.
6. Importação, busca precisa e resolução com comentários.
7. Testes de regras, privacidade, desempenho e produção.
8. Conferência da restauração antes de trocar o acesso principal.

Entregue o código, instruções locais, `.env.example` sem segredos, testes, documentação de implantação e lista de pendências reais. Informe o que foi testado e o que depende de credenciais, backup ou autorização.

**Não diga “migrado sem perder nada” enquanto código, dados, PDFs e acesso às contas não tiverem sido conferidos. Comece agora lendo a pasta e fazendo o inventário; só me pergunte o que realmente depende de mim.**

# FIM DO PEDIDO
