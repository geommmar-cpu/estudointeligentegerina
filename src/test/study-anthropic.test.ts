import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AnthropicApiError,
  anthropicDocumentPart,
  callAnthropicStructured,
} from '@/lib/ai/anthropic.server';
import {
  EmbeddingProviderMissingError,
  embedStudyTexts,
} from '@/lib/ai/study-embeddings.server';
import { explainMistake } from '@/lib/study-explanation.server';
import { rankStudyQuestions } from '@/lib/study-search.server';
import { z } from 'zod';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('ANTHROPIC_API_KEY', 'sk-ant-test-key');
  vi.stubEnv('GEMINI_API_KEY', '');
  vi.stubEnv('OPENAI_API_KEY', '');
  vi.stubEnv('LOVABLE_API_KEY', '');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('Adaptador Anthropic Claude', () => {
  it('normaliza PDFs em base64 removendo prefixo data URI', () => {
    expect(anthropicDocumentPart('data:application/pdf;base64,JVBERi0x')).toEqual({
      type: 'document',
      source: {
        type: 'base64',
        media_type: 'application/pdf',
        data: 'JVBERi0x',
      },
    });
  });

  it('usa x-api-key, output_config e não envia parâmetros de sampling removidos', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          stop_reason: 'end_turn',
          content: [{ type: 'text', text: JSON.stringify({ explanation: 'Gabarito B.', visual: null }) }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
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
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(init?.headers).toMatchObject({
      'x-api-key': 'sk-ant-test-key',
      'anthropic-version': '2023-06-01',
    });
    const body = JSON.parse(String(init?.body));
    expect(body.temperature).toBeUndefined();
    expect(body.top_p).toBeUndefined();
    expect(body.top_k).toBeUndefined();
    expect(body.output_config.effort).toBe('low');
    expect(body.output_config.format.type).toBe('json_schema');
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
    ).rejects.toBeInstanceOf(AnthropicApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('classifica questões com Claude e respeita Retry-After quando retry é seguro', async () => {
    vi.useFakeTimers();
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: 'rate limit' } }), {
          status: 429,
          headers: { 'Retry-After': '1' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            stop_reason: 'end_turn',
            content: [{ type: 'text', text: JSON.stringify({ matches: [] }) }],
          }),
          { status: 200 },
        ),
      );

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

  it('rejeita saída incompleta ou recusada sem aceitar JSON parcial', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          stop_reason: 'max_tokens',
          content: [{ type: 'text', text: '{"ok":true}' }],
        }),
        { status: 200 },
      ),
    );

    await expect(
      callAnthropicStructured({
        schema: z.object({ ok: z.boolean() }),
        jsonSchema: {
          type: 'object',
          additionalProperties: false,
          required: ['ok'],
          properties: { ok: { type: 'boolean' } },
        },
        model: 'claude-haiku-5-5',
        system: 'sys',
        messages: [{ role: 'user', content: 'hi' }],
      }),
    ).rejects.toThrow('incompleta');
  });
});

describe('Adaptador de embeddings (3072 dimensões)', () => {
  it('informa erro claro quando nenhum provedor de embeddings está configurado', async () => {
    await expect(embedStudyTexts(['Texto de estudo'])).rejects.toBeInstanceOf(
      EmbeddingProviderMissingError,
    );
  });

  it('gera vetores de 3072 dimensões via Gemini quando GEMINI_API_KEY está configurada', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'gemini-test-key');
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
