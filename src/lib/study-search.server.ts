import { streamResponse, type CallOptions } from '@lovable.dev/ai-gateway';
import { callAnthropicStructured, getAnthropicModel, hasAnthropicApiKey } from './ai/anthropic.server';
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

export async function embedStudyContent(cards: StudyContent[], options: CallOptions) {
  // Embed each original card separately; no generated neighboring concepts or catalog metadata.
  const chunks = cards.flatMap((card) => chunkDocument(studyRetrievalText(card), tokenizer, 6000, 100));
  return embedStudyTexts(chunks, {
    purpose: 'query',
    signal: options.signal,
    gatewayOptions: options,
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
  options: CallOptions,
) {
  if (hasAnthropicApiKey()) {
    return callAnthropicStructured({
      schema: coverageSchema,
      jsonSchema: coverageJsonSchema,
      model: getAnthropicModel('search'),
      system: relevanceInstructions,
      messages: [{ role: 'user', content: JSON.stringify({ flashcards: cards, questions }) }],
      maxTokens: 16384,
      effort: 'low',
      signal: options.signal,
      maxRetries: 2,
    });
  }

  const stream = await streamResponse(
    {
      model: 'openai/gpt-6.1-sol',
      instructions: relevanceInstructions,
      input: [{ role: 'user', content: JSON.stringify({ flashcards: cards, questions }) }],
      text: {
        format: {
          type: 'json_schema',
          name: 'study_coverage',
          strict: true,
          schema: coverageJsonSchema,
        },
      },
      reasoning: { effort: 'low', summary: 'auto' },
      include: ['reasoning.encrypted_content'],
    },
    options,
  ); // SDK default: bounded retries only when replay is safe, honoring Retry-After.
  let output = '';
  let completed = false;
  for await (const event of stream) {
    if (event.type === 'response.output_text.delta') output += event.delta;
    if (event.type === 'response.refusal.done') {
      throw new Error('A IA não pôde avaliar estas questões. Seu conteúdo foi preservado.');
    }
    if (event.type === 'response.incomplete') {
      throw new Error('A avaliação das questões ficou incompleta.');
    }
    if (event.type === 'response.completed') completed = true;
  }
  if (!completed) throw new Error('A avaliação das questões não foi concluída.');
  return coverageSchema.parse(JSON.parse(output));
}
