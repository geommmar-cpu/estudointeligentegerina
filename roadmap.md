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
- [ ] Embeddings pendentes por cota diária do Gemini (1.000/dia no free tier): 1.493 questões sem vetor após o lote de 15/12 (986 do lote novo + 507 do backlog do Caderno 04); retomar com `node .backfill-fast.mjs` a cada janela diária — retomadas automáticas agendadas para 16/12 e 17/12 às 05:19.
