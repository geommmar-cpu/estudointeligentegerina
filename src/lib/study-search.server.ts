import { generateEmbeddings, streamResponse, type CallOptions } from '@lovable.dev/ai-gateway';
import { chunkDocument } from './ai/embeddings.server';
import { coverageSchema, relevanceInstructions, studyRetrievalText, type StudyContent, type QuestionContent } from './study-relevance';

const tokenizer = { encode: (text: string) => Array.from(new TextEncoder().encode(text)) };

export async function embedStudyContent(cards: StudyContent[], options: CallOptions) {
  // Embed each original card separately; no generated neighboring concepts or catalog metadata.
  const chunks = cards.flatMap(card => chunkDocument(studyRetrievalText(card), tokenizer, 6000, 100));
  const vectors: number[][] = [];
  for (let from = 0; from < chunks.length; from += 50) {
    const batch = chunks.slice(from, from + 50);
    const result = await generateEmbeddings({ model: 'google/gemini-embedding-2', input: batch }, options);
    const ordered = new Map<number, number[]>();
    for (const item of result.data) {
      if (!Number.isInteger(item.index) || item.index < 0 || item.index >= batch.length || ordered.has(item.index) ||
        !Array.isArray(item.embedding) || item.embedding.length !== 3072 || !item.embedding.every(Number.isFinite)) {
        throw new Error('Vetor semântico inválido.');
      }
      ordered.set(item.index, item.embedding);
    }
    for (let index = 0; index < batch.length; index++) {
      const vector = ordered.get(index);
      if (!vector) throw new Error('Vetor semântico ausente.');
      vectors.push(vector);
    }
  }
  return vectors;
}

const schema = {
  type: 'object', additionalProperties: false, required: ['matches'],
  properties: { matches: { type: 'array', items: {
    type: 'object', additionalProperties: false,
    required: ['id', 'level', 'score', 'reason', 'coverage', 'unsupportedConcepts', 'evidence'],
    properties: {
      id: { type: 'string' }, level: { type: 'string', enum: ['Direta', 'Relacionada', 'Contextual', 'Sem relação'] },
      score: { type: 'number' }, reason: { type: 'string' },
      coverage: { type: 'string', enum: ['covered', 'partial', 'not-covered'] },
      unsupportedConcepts: { type: 'array', items: { type: 'string' } },
      evidence: { type: 'array', items: {
        type: 'object', additionalProperties: false, required: ['cardId', 'cardExcerpt', 'questionExcerpt'],
        properties: { cardId: { type: 'string' }, cardExcerpt: { type: 'string' }, questionExcerpt: { type: 'string' } },
      } },
    },
  } } },
};

export async function rankStudyQuestions(cards: StudyContent[], questions: QuestionContent[], options: CallOptions) {
  const stream = await streamResponse({
    model: 'openai/gpt-6.1-sol', instructions: relevanceInstructions,
    input: [{ role: 'user', content: JSON.stringify({ flashcards: cards, questions }) }],
    text: { format: { type: 'json_schema', name: 'study_coverage', strict: true, schema } },
    reasoning: { effort: 'low', summary: 'auto' }, include: ['reasoning.encrypted_content'],
  }, options); // SDK default: bounded retries only when replay is safe, honoring Retry-After.
  let output = '';
  let completed = false;
  for await (const event of stream) {
    if (event.type === 'response.output_text.delta') output += event.delta;
    if (event.type === 'response.refusal.done') throw new Error('A IA não pôde avaliar estas questões. Seu conteúdo foi preservado.');
    if (event.type === 'response.incomplete') throw new Error('A avaliação das questões ficou incompleta.');
    if (event.type === 'response.completed') completed = true;
  }
  if (!completed) throw new Error('A avaliação das questões não foi concluída.');
  return coverageSchema.parse(JSON.parse(output));
}