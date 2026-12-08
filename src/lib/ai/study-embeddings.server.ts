import { generateEmbeddings, type CallOptions } from '@lovable.dev/ai-gateway';

const EXPECTED_DIMENSIONS = 3072;
const MAX_BATCH_ITEMS = 50;
const MAX_INPUT_BYTE_TOKENS = 7000;

const byteLength = (text: string) => new TextEncoder().encode(text).length;

export class EmbeddingProviderError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly retryAfter?: number,
  ) {
    super(message);
    this.name = 'EmbeddingProviderError';
  }
}

export class EmbeddingProviderMissingError extends EmbeddingProviderError {
  constructor() {
    super(
      'A Anthropic/Claude não gera vetores (embeddings) de 3072 dimensões. Configure GEMINI_API_KEY ou OPENAI_API_KEY no servidor para indexar questões e buscar por flashcards.',
      400,
    );
    this.name = 'EmbeddingProviderMissingError';
  }
}

function validateVectors(vectors: unknown[], expectedCount: number): number[][] {
  if (vectors.length !== expectedCount) {
    throw new EmbeddingProviderError('Quantidade de vetores semânticos divergente.', 422);
  }
  return vectors.map((vector) => {
    if (
      !Array.isArray(vector) ||
      vector.length !== EXPECTED_DIMENSIONS ||
      !vector.every((value) => typeof value === 'number' && Number.isFinite(value))
    ) {
      throw new EmbeddingProviderError('Vetor semântico inválido.', 422);
    }
    return vector;
  });
}

function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

async function sleepWithSignal(ms: number, signal?: AbortSignal | undefined): Promise<void> {
  if (signal?.aborted) {
    throw signal.reason ?? new DOMException('Aborted', 'AbortError');
  }
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  signal?: AbortSignal | undefined,
  maxRetries = 2,
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { ...init, ...(signal ? { signal } : {}) });
    const retryable = response.status === 429 || response.status >= 500;
    if (response.ok || !retryable || attempt >= maxRetries) return response;
    const retryAfter = parseRetryAfter(response.headers.get('Retry-After'));
    await response.body?.cancel();
    const waitSeconds = Math.min(30, retryAfter ?? 2 ** (attempt + 1));
    await sleepWithSignal(waitSeconds * 1000, signal);
  }
}

async function embedWithGemini(
  batch: string[],
  apiKey: string,
  purpose: 'document' | 'query',
  signal?: AbortSignal | undefined,
): Promise<number[][]> {
  const model = process.env['GEMINI_EMBEDDING_MODEL']?.trim() || 'gemini-embedding-001';
  const taskType = purpose === 'query' ? 'RETRIEVAL_QUERY' : 'RETRIEVAL_DOCUMENT';
  const response = await fetchWithRetry(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:batchEmbedContents`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        requests: batch.map((text) => ({
          model: `models/${model}`,
          content: { parts: [{ text }] },
          taskType,
          outputDimensionality: EXPECTED_DIMENSIONS,
        })),
      }),
    },
    signal,
  );
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new EmbeddingProviderError(
      payload.error?.message || 'Não foi possível criar os vetores com Gemini.',
      response.status,
      parseRetryAfter(response.headers.get('Retry-After')),
    );
  }
  const result = (await response.json()) as { embeddings?: Array<{ values?: unknown[] }> };
  return validateVectors(
    (result.embeddings ?? []).map((item) => item.values),
    batch.length,
  );
}

async function embedWithOpenAI(
  batch: string[],
  apiKey: string,
  signal?: AbortSignal | undefined,
): Promise<number[][]> {
  const model = process.env['OPENAI_EMBEDDING_MODEL']?.trim() || 'text-embedding-3-large';
  const response = await fetchWithRetry(
    'https://api.openai.com/v1/embeddings',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        input: batch,
        dimensions: EXPECTED_DIMENSIONS,
      }),
    },
    signal,
  );
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new EmbeddingProviderError(
      payload.error?.message || 'Não foi possível criar os vetores com OpenAI.',
      response.status,
      parseRetryAfter(response.headers.get('Retry-After')),
    );
  }
  const result = (await response.json()) as {
    data?: Array<{ index: number; embedding: unknown[] }>;
  };
  const ordered = batch.map((_, index) => result.data?.find((item) => item.index === index)?.embedding);
  return validateVectors(ordered, batch.length);
}

async function embedWithLovableGateway(
  batch: string[],
  options?: CallOptions | undefined,
): Promise<number[][]> {
  const result = await generateEmbeddings(
    { model: 'google/gemini-embedding-2', input: batch },
    options,
  );
  const ordered = batch.map((_, index) => result.data.find((item) => item.index === index)?.embedding);
  return validateVectors(ordered, batch.length);
}

export async function embedStudyTexts(
  texts: string[],
  options?: {
    purpose?: 'document' | 'query' | undefined;
    signal?: AbortSignal | undefined;
    gatewayOptions?: CallOptions | undefined;
  },
): Promise<number[][]> {
  for (const text of texts) {
    if (!text.trim() || byteLength(text) > MAX_INPUT_BYTE_TOKENS) {
      throw new EmbeddingProviderError('Trecho inválido para busca', 400);
    }
  }

  const geminiKey = process.env['GEMINI_API_KEY']?.trim();
  const openAiKey = process.env['OPENAI_API_KEY']?.trim();
  const lovableKey = process.env['LOVABLE_API_KEY']?.trim();

  if (!geminiKey && !openAiKey && !lovableKey) {
    throw new EmbeddingProviderMissingError();
  }

  const purpose = options?.purpose ?? 'document';
  const vectors: number[][] = [];
  for (let from = 0; from < texts.length; from += MAX_BATCH_ITEMS) {
    const batch = texts.slice(from, from + MAX_BATCH_ITEMS);
    if (geminiKey) {
      vectors.push(...(await embedWithGemini(batch, geminiKey, purpose, options?.signal)));
    } else if (openAiKey) {
      vectors.push(...(await embedWithOpenAI(batch, openAiKey, options?.signal)));
    } else {
      vectors.push(...(await embedWithLovableGateway(batch, options?.gatewayOptions)));
    }
  }
  return vectors;
}
