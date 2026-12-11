import { describe, expect, it } from 'vitest';
import { studyContent, questionContent, studyRetrievalText, coveredMatches, lexicalCandidateIds, type CoveredMatch } from '@/lib/study-relevance';

const card = { id: 'card-1', front: 'Como funciona o handshake TCP?', back: 'A conexão é estabelecida em três etapas: SYN, SYN-ACK e ACK.' };
const question = { id: 'q-1', statement: 'Sobre a conexão TCP, assinale a sequência de estabelecimento.', alternatives: [{ label: 'A', text: 'SYN, SYN-ACK e ACK.' }, { label: 'B', text: 'ACK e FIN.' }] };
const match: CoveredMatch = { id: question.id, level: 'Direta', score: 95, reason: 'Cobra o estabelecimento da conexão estudado no card.', coverage: 'covered', unsupportedConcepts: [], evidence: [{ cardId: card.id, cardExcerpt: 'três etapas: SYN, SYN-ACK e ACK.', questionExcerpt: 'SYN, SYN-ACK e ACK.' }] };

describe('Busca restrita aos conhecimentos dos flashcards', () => {
  it('ignora TI / Redes de Computadores / Arquitetura TCP/IP na recuperação e avaliação', () => {
    const labeled = { ...card, subject: 'TI', topic: 'Redes de Computadores', subtopic: 'Arquitetura TCP/IP', analysis: { related: ['IPv6', 'Subnetting'] } };
    expect(studyContent(labeled)).toEqual(card);
    expect(studyRetrievalText(labeled)).toBe(`${card.front}\n${card.back}`);
  });
  it('compara enunciado E alternativas sem enviar os rótulos de catálogo', () => {
    const labeled = { ...question, subject: 'TI', topic: 'Arquitetura TCP/IP' };
    expect(questionContent(labeled)).toEqual(question);
    expect(coveredMatches([match], [card], [question], 'Direta', 75)).toHaveLength(1);
  });
  it('rejeita conhecimento ainda não estudado mesmo com score 100 e nível Contextual', () => {
    expect(coveredMatches([{ ...match, score: 100, unsupportedConcepts: ['Subnetting'] }], [card], [question], 'Contextual', 0)).toEqual([]);
  });
  it('rejeita questões parcialmente cobertas mesmo quando uma parte cobra handshake TCP', () => {
    expect(coveredMatches([{ ...match, coverage: 'partial' }], [card], [question], 'Contextual', 0)).toEqual([]);
  });
  it('rótulo de matéria não serve como evidência do conteúdo estudado', () => {
    expect(coveredMatches([{ ...match, evidence: [{ cardId: card.id, cardExcerpt: 'Arquitetura TCP/IP', questionExcerpt: 'TCP' }] }], [card], [question], 'Contextual', 0)).toEqual([]);
  });
  it('não aceita a palavra TCP isolada como evidência mesmo quando existe nos dois textos', () => {
    expect(coveredMatches([{ ...match, evidence: [{ cardId: card.id, cardExcerpt: 'TCP', questionExcerpt: 'TCP' }] }], [card], [question], 'Contextual', 0)).toEqual([]);
  });
  it('exige trechos reais da questão e do flashcard, sem aceitar evidências inventadas', () => {
    expect(coveredMatches([{ ...match, evidence: [{ cardId: card.id, cardExcerpt: 'SYN', questionExcerpt: 'Subnetting' }] }], [card], [question], 'Contextual', 0)).toEqual([]);
    expect(coveredMatches([{ ...match, evidence: [] }], [card], [question], 'Contextual', 0)).toEqual([]);
  });
});

describe('Busca lexical complementar (candidatas por termos)', () => {
  const controlCard = { id: 'card-2', front: 'Controle preventivo', back: 'Atua antes da execução para evitar erros e desvios.' };
  const relevant = { id: 'q-control', statement: 'Acerca das funções administrativas, julgue o item.', alternatives: [{ label: 'Certo', text: 'Certo' }, { label: 'Errado', text: 'Errado' }, { label: 'X', text: 'O controle preventivo atua antes da execução para evitar desvios.' }] };
  const relevantStatement = { id: 'q-control-2', statement: 'O controle preventivo evita erros antes da execução do processo administrativo.', alternatives: [{ label: 'Certo', text: 'Certo' }, { label: 'Errado', text: 'Errado' }] };
  const irrelevant = { id: 'q-other', statement: 'A respeito de orçamento público e créditos adicionais, assinale a opção correta.', alternatives: [{ label: 'A', text: 'Empenho e liquidação.' }, { label: 'B', text: 'Dotação e suplementação.' }] };

  it('encontra questões pelos termos do flashcard no enunciado e nas alternativas', () => {
    const ids = lexicalCandidateIds([controlCard], [irrelevant, relevant, relevantStatement]);
    expect(ids).toContain('q-control');
    expect(ids).toContain('q-control-2');
    expect(ids).not.toContain('q-other');
  });
  it('ignora palavras de ligação e respeita o limite ordenando pela maior sobreposição', () => {
    expect(lexicalCandidateIds([{ id: 'card-3', front: 'de para com', back: 'o a e' }], [relevantStatement])).toEqual([]);
    const limited = lexicalCandidateIds([controlCard], [relevant, relevantStatement], 1);
    expect(limited).toHaveLength(1);
    expect(limited[0]).toBe(oneOfHighestOverlap());
  });
  function oneOfHighestOverlap() {
    return lexicalCandidateIds([controlCard], [relevant, relevantStatement])[0];
  }
});