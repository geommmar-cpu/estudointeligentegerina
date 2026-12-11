import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GeminiApiError,
  geminiDocumentPart,
  callGeminiStructured,
  getGeminiModel,
} from '@/lib/ai/gemini.server';
import {
  EmbeddingProviderMissingError,
  embedStudyTexts,
} from '@/lib/ai/study-embeddings.server';
import { explainMistake } from '@/lib/study-explanation.server';
import { rankStudyQuestions } from '@/lib/study-search.server';
import { z } from 'zod';

const fetchMock = vi.fn<typeof fetch>();

function geminiResponse(text: string, finishReason = 'STOP') {
  return new Response(
    JSON.stringify({
      candidates: [{ finishReason, content: { parts: [{ text }] } }],
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('GEMINI_API_KEY', 'gemini-test-key');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('Adaptador Gemini', () => {
  it('normaliza PDFs em base64 removendo prefixo data URI', () => {
    expect(geminiDocumentPart('data:application/pdf;base64,JVBERi0x')).toEqual({
      type: 'document',
      source: {
        type: 'base64',
        media_type: 'application/pdf',
        data: 'JVBERi0x',
      },
    });
  });

  it('usa modelos padrão gemini-3.5-flash/lite e permite override por tarefa', () => {
    expect(getGeminiModel('extraction')).toBe('gemini-3.5-flash');
    expect(getGeminiModel('explanation')).toBe('gemini-3.1-flash-lite');
    vi.stubEnv('GEMINI_EXPLANATION_MODEL', 'gemini-2.5-pro');
    expect(getGeminiModel('explanation')).toBe('gemini-2.5-pro');
  });

  it('comenta erro via generateContent com x-goog-api-key e JSON estruturado', async () => {
    fetchMock.mockResolvedValueOnce(
      geminiResponse(JSON.stringify({ explanation: 'Gabarito B.', visual: null })),
    );

    const result = await explainMistake({
      statement: 'Quantas camadas tem o modelo OSI?',
      alternatives: [
        { label: 'a', text: 'Quatro.' },
        { label: 'b', text: 'Sete.' },
      ],
      chosen: 'a',
      answer: 'b',
      originalComment: null,
    });

    expect(result).toEqual({ explanation: 'Gabarito B.', visual: null });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('models/gemini-3.1-flash-lite:generateContent');
    expect(init?.headers).toMatchObject({ 'x-goog-api-key': 'gemini-test-key' });
    const body = JSON.parse(String(init?.body));
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(body.generationConfig.responseSchema).toBeDefined();
    expect(JSON.stringify(body.generationConfig.responseSchema)).not.toContain('additionalProperties');
    expect(body.systemInstruction.parts[0].text).toContain('professor de concursos');
  });

  it('não repete chamada de comentário em erro 429 quando maxRetries=0', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'rate limit' } }), {
        status: 429,
        headers: { 'Retry-After': '5' },
      }),
    );

    await expect(
      explainMistake({
        statement: 'Enunciado',
        alternatives: [
          { label: 'a', text: 'A' },
          { label: 'b', text: 'B' },
        ],
        chosen: 'a',
        answer: 'b',
        originalComment: null,
      }),
    ).rejects.toBeInstanceOf(GeminiApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('classifica questões com Gemini e respeita Retry-After quando retry é seguro', async () => {
    vi.useFakeTimers();
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: 'rate limit' } }), {
          status: 429,
          headers: { 'Retry-After': '1' },
        }),
      )
      .mockResolvedValueOnce(geminiResponse(JSON.stringify({ matches: [] })));

    const promise = rankStudyQuestions(
      [{ id: 'c1', front: 'TCP', back: 'Handshake de três vias' }],
      [{ id: 'q1', statement: 'Sobre TCP', alternatives: [{ label: 'a', text: 'Syn' }] }],
      {},
    );
    await vi.advanceTimersByTimeAsync(1000);
    const ranked = await promise;
    vi.useRealTimers();

    expect(ranked).toEqual({ matches: [] });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('rejeita saída incompleta (MAX_TOKENS) sem aceitar JSON parcial', async () => {
    fetchMock.mockResolvedValueOnce(geminiResponse('{"ok":true}', 'MAX_TOKENS'));

    await expect(
      callGeminiStructured({
        schema: z.object({ ok: z.boolean() }),
        jsonSchema: {
          type: 'object',
          additionalProperties: false,
          required: ['ok'],
          properties: { ok: { type: 'boolean' } },
        },
        model: 'gemini-2.5-flash',
        system: 'sys',
        messages: [{ role: 'user', content: 'hi' }],
      }),
    ).rejects.toThrow('incompleta');
  });

  it('exige GEMINI_API_KEY para chamadas estruturadas', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    await expect(
      callGeminiStructured({
        schema: z.object({ ok: z.boolean() }),
        jsonSchema: { type: 'object' },
        model: 'gemini-2.5-flash',
        system: 'sys',
        messages: [{ role: 'user', content: 'hi' }],
      }),
    ).rejects.toThrow('GEMINI_API_KEY');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('Embeddings Gemini (3072 dimensões)', () => {
  it('informa erro claro quando GEMINI_API_KEY não está configurada', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    await expect(embedStudyTexts(['Texto de estudo'])).rejects.toBeInstanceOf(
      EmbeddingProviderMissingError,
    );
  });

  it('gera vetores de 3072 dimensões via Gemini', async () => {
    const vector = Array.from({ length: 3072 }, (_, i) => i * 0.0001);
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ embeddings: [{ values: vector }] }), { status: 200 }),
    );

    const result = await embedStudyTexts(['Handshake de três vias do TCP'], { purpose: 'query' });
    expect(result).toHaveLength(1);
    expect(result[0]).toHaveLength(3072);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('gemini-embedding-001:batchEmbedContents');
    expect(init?.headers).toMatchObject({ 'x-goog-api-key': 'gemini-test-key' });
    const body = JSON.parse(String(init?.body));
    expect(body.requests[0].outputDimensionality).toBe(3072);
    expect(body.requests[0].taskType).toBe('RETRIEVAL_QUERY');
  });
});
