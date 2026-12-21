# Estuda Inteligente

- [x] Estruturar dados privados e armazenamento de PDFs.
- [x] Criar acessos e interface com indicadores reais.
- [x] Cadastrar e importar flashcards.
- [x] Importar PDFs, extrair e revisar questões.
- [x] Associar questões aos flashcards com busca vetorial e classificação semântica.
- [x] Resolver, registrar histórico e manter caderno de erros.
- [x] Criar filtros, simulados e gráficos de desempenho.
- [x] Validar 49 questões do PDF real Caderno de Estudo - TCP/IP: 48 gabaritos conferidos e questão 33 anulada; leitura em quatro trechos com contexto entre páginas.
- [x] Verificar fluxo integrado autenticado com a conta real: upload, importação, biblioteca, filtros e abertura de questão conferidos sem criar conta temporária.
- [ ] Retomar os dois cadernos de Aprendizado Supervisionado somente depois dos novos PDFs, conforme escolha do usuário; faltam 347 questões, sem tentativa automática ativa.
- [x] Guardar o novo caderno de Português FGV na biblioteca e extrair todas as 61 páginas: 200 questões com gabaritos impressos.
- [x] Importar o caderno de Português FGV: 200 questões com gabaritos e busca prontas.
- [x] Executar onze testes de integridade/rotas e verificar chamadas reais de extração, análise, classificação e embeddings.
- [x] Restringir busca ao conteúdo de frente/verso e enunciados/alternativas, rejeitando conhecimentos não estudados; validar testes e IA com questões reais do PDF, sem persistir dados de teste.

- [x] Exibir uma questão por vez com alternativas, resposta e avanço para a próxima; 21 testes e conferência visual em computador/celular com dados isolados, sem gravar tentativas.
- [x] Continuar sessões isoladas pelas próximas questões disponíveis nos mesmos filtros e resultados, sem repetir questões ou ampliar o estudo.
- [x] Comentar automaticamente com IA a solução de respostas erradas, preservando gabarito, histórico e avanço; 35 testes passando e explicação real conferida com a questão 3823384 do PDF original, sem salvar tentativas de teste.
- [x] Incluir mnemônicos e esquemas visuais quando úteis, mantendo comentários curtos; 39 testes passando e esquema real da questão 3871442 conferido isoladamente em computador/celular, sem gravar tentativas.
- [x] Melhorar a leitura dos comentários com blocos, negrito e grifos coloridos; apresentação isolada conferida em computador/celular e 39 testes passando, sem alterar soluções.
- [x] Importar o caderno de Topologias de Redes: 46 questões com busca pronta, 44 gabaritos e as questões 1 e 32 anuladas; questão 22 separada por depender de diagrama. Filtros e abertura conferidos sem registrar tentativas; Aprendizado Supervisionado mantido para depois.
- [x] Importar lote de 15/12 do Caderno 04 (Kanban Métricas - 3, Mapeamento de processos, Melhoria de processos, MS Project, Nova Gestão Pública e - 2, Objetivos/desafios da gestão de pessoas, PMBOK, Scrum Fundamentos e - 2): 1.000 questões com gabaritos, 0 duplicadas e 0 rejeitadas; PDFs no bucket `study-pdfs`.
- [x] Importar lote de 17/12 (Scrum Fundamentos - 3, TDD, XP - Extreme Programming, Estrutura de dados e - 2, Backup e - 2): 796 questões com gabaritos (799 no parse, 3 repetidas dentro do próprio Scrum - 3 deduplicadas), 0 duplicadas de outros PDFs e 0 rejeitadas; Q211 da Estrutura de dados - 2 recuperada por extração visual (alternativas em imagem, gabarito E); PDFs no bucket `study-pdfs`.
- [x] Importar lote de 18/12 do Caderno 12 (Estrutura de dados - 3 e - 4, Microsoft SQL Server - 2, Modelagem multidimensional e - 2, MongoDB, Normalização): 745 questões com gabaritos (746 no parse, Q388/Q389 repetidas dentro da Estrutura de dados - 3 deduplicadas), 0 duplicadas de outros PDFs e 0 rejeitadas; Q272, Q330, Q567 e Q93 recuperadas por extração visual; o Microsoft SQL Server enviado no lote é idêntico ao importado em 11/12 (200/200 questões repetidas) e não foi importado de novo; PDFs no bucket `study-pdfs`.
- [x] Importar lote de 21/12 do Caderno 12 (PL/SQL, SGBDs relacionais - 2/-3/-4, Transações): 751 questões novas com gabaritos (116+154+198+183+100), 245 duplicadas de cadernos anteriores (SGBDs relacionais 1-200 já estava no SQL Server de 11/12, 195 idênticas + 4 removidas por duplicidade semântica; primeiras 46 do SGBDs - 2 já estavam no SQL Server - 2 de 18/12) e 4 rejeitadas por dependerem de diagrama não transcrito (Q72 IDEF1X, Q428/Q433 Texto I workflow/Petri, Q757 esquema TPC); alternativas em imagem recuperadas por transcrição visual (PL/SQL Q44, SGBDs -2 Q373/Q383, SGBDs -3 Q413/Q450) e contextos de figura transcritos nos enunciados (PL/SQL Q16/Q19, SGBDs -2 Q335, SGBDs -3 Q435/Q441/Q445/Q596, SGBDs -4 Q701); PDFs no bucket `study-pdfs`.
- [ ] Embeddings pendentes por cota diária do Gemini (1.000/dia no free tier): 810 questões sem vetor em 21/12 (751 do lote de 21/12, importadas sem vetor no padrão anterior, + 59 do backlog de Normalização/MongoDB); cota esgotada em 21/12 (retorno em ~21h), retomar em 22/12 com `node .backfill-fast.mjs`.
