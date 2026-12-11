import { callGeminiStructured, getGeminiModel } from './ai/gemini.server';
import { chunkDocument } from './ai/embeddings.server';
import { embedStudyTexts } from './ai/study-embeddings.server';
import {
  coverageSchema,
  relevanceInstructions,
  studyRetrievalText,
  type StudyContent,
  type QuestionContent,
} from './study-relevance';

const tokenizer = { encode: (text: string) => Array.from(new TextEncoder().encode(text)) };

export async function embedStudyContent(cards: StudyContent[], options: { signal?: AbortSignal | undefined }) {
  // Embed each original card separately; no generated neighboring concepts or catalog metadata.
  const chunks = cards.flatMap((card) => chunkDocument(studyRetrievalText(card), tokenizer, 6000, 100));
  return embedStudyTexts(chunks, {
    purpose: 'query',
    signal: options.signal,
  });
}

const coverageJsonSchema: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['matches'],
  properties: {
    matches: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'id',
          'level',
          'score',
          'reason',
          'coverage',
          'unsupportedConcepts',
          'evidence',
        ],
        properties: {
          id: { type: 'string' },
          level: { type: 'string', enum: ['Direta', 'Relacionada', 'Contextual', 'Sem relação'] },
          score: { type: 'number' },
          reason: { type: 'string' },
          coverage: { type: 'string', enum: ['covered', 'partial', 'not-covered'] },
          unsupportedConcepts: { type: 'array', items: { type: 'string' } },
          evidence: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['cardId', 'cardExcerpt', 'questionExcerpt'],
              properties: {
                cardId: { type: 'string' },
                cardExcerpt: { type: 'string' },
                questionExcerpt: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
};

export async function rankStudyQuestions(
  cards: StudyContent[],
  questions: QuestionContent[],
  options: { signal?: AbortSignal | undefined },
) {
  return callGeminiStructured({
    schema: coverageSchema,
    jsonSchema: coverageJsonSchema,
    model: getGeminiModel('search'),
    system: relevanceInstructions,
    messages: [{ role: 'user', content: JSON.stringify({ flashcards: cards, questions }) }],
    maxTokens: 16384,
    effort: 'low',
    signal: options.signal,
    maxRetries: 2,
  });
}
