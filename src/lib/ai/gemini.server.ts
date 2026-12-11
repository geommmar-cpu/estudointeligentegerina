import { z } from 'zod';

export const DEFAULT_GEMINI_MODELS = {
  extraction: 'gemini-3.5-flash',
  search: 'gemini-3.5-flash',
  explanation: 'gemini-3.1-flash-lite',
} as const;

export type GeminiTask = keyof typeof DEFAULT_GEMINI_MODELS;
export type GeminiEffort = 'low' | 'medium' | 'high';

export type GeminiContentPart =
  | { type: 'text'; text: string }
  | {
      type: 'document';
      source: { type: 'base64'; media_type: 'application/pdf'; data: string };
    };

export type GeminiMessage = {
  role: 'user' | 'assistant';
  content: string | GeminiContentPart[];
};

export class GeminiApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly retryAfter?: number,
  ) {
    super(message);
    this.name = 'GeminiApiError';
  }

  get isAccessError(): boolean {
    return [400, 401, 402, 403, 404].includes(this.status);
  }
}

export function hasGeminiApiKey(): boolean {
  return Boolean(process.env['GEMINI_API_KEY']?.trim());
}

export function getGeminiModel(task: GeminiTask): string {
  const taskEnvKey =
    task === 'extraction'
      ? 'GEMINI_EXTRACTION_MODEL'
      : task === 'search'
        ? 'GEMINI_SEARCH_MODEL'
        : 'GEMINI_EXPLANATION_MODEL';
  return (
    process.env[taskEnvKey]?.trim() ||
    process.env['GEMINI_MODEL']?.trim() ||
    DEFAULT_GEMINI_MODELS[task]
  );
}

export function geminiDocumentPart(base64: string): GeminiContentPart {
  const normalized = base64.replace(/^data:application\/pdf;base64,/, '').trim();
  if (!normalized) {
    throw new GeminiApiError('Conteúdo do PDF vazio.', 400);
  }
  return {
    type: 'document',
    source: { type: 'base64', media_type: 'application/pdf', data: normalized },
  };
}

function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds > 0) return seconds;
  const dateMs = Date.parse(header);
  if (Number.isFinite(dateMs)) {
    const delta = (dateMs - Date.now()) / 1000;
    return delta > 0 ? delta : undefined;
  }
  return undefined;
}

function sleepWithSignal(ms: number, signal?: AbortSignal | undefined): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
  }
  return new Promise((resolve, reject) => {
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

type GeminiResponseBody = {
  candidates?: Array<{
    finishReason?: string;
    content?: { parts?: Array<{ text?: string }> };
  }>;
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
};

type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };

/** Gemini's responseSchema rejects `additionalProperties` (and similar JSON-Schema-only keys). */
function sanitizeGeminiSchema(schema: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === 'additionalProperties') continue;
    if (Array.isArray(value)) {
      cleaned[key] = value.map((item) =>
        item && typeof item === 'object' && !Array.isArray(item)
          ? sanitizeGeminiSchema(item as Record<string, unknown>)
          : item,
      );
    } else if (value && typeof value === 'object') {
      cleaned[key] = sanitizeGeminiSchema(value as Record<string, unknown>);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

function toGeminiParts(message: GeminiMessage): GeminiPart[] {
  if (typeof message.content === 'string') return [{ text: message.content }];
  return message.content.flatMap((part): GeminiPart[] =>
    part.type === 'text'
      ? [{ text: part.text }]
      : [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: part.source.data,
            },
          },
        ],
  );
}

export async function callGeminiStructured<S extends z.ZodTypeAny>(params: {
  schema: S;
  jsonSchema: Record<string, unknown>;
  model: string;
  system: string;
  messages: GeminiMessage[];
  maxTokens?: number | undefined;
  effort?: GeminiEffort | undefined;
  signal?: AbortSignal | undefined;
  maxRetries?: number | undefined;
}): Promise<z.output<S>> {
  const apiKey = process.env['GEMINI_API_KEY']?.trim();
  if (!apiKey) {
    throw new GeminiApiError('A chave GEMINI_API_KEY não está configurada no servidor.', 401);
  }

  const maxRetries = params.maxRetries ?? 0;
  const maxTokens = params.maxTokens ?? 4096;
  const thinkingBudget =
    params.effort === 'low' ? 512 : params.effort === 'medium' ? 2048 : params.effort === 'high' ? 8192 : undefined;

  for (let attempt = 0; ; attempt++) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${params.model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'x-goog-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: params.system }] },
          contents: params.messages.map((message) => ({
            role: message.role === 'assistant' ? 'model' : 'user',
            parts: toGeminiParts(message),
          })),
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: sanitizeGeminiSchema(params.jsonSchema),
            maxOutputTokens: maxTokens,
            ...(thinkingBudget !== undefined ? { thinkingConfig: { thinkingBudget } } : {}),
          },
        }),
        ...(params.signal ? { signal: params.signal } : {}),
      },
    );

    const retryAfter = parseRetryAfter(response.headers.get('Retry-After'));

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as GeminiResponseBody;
      const message =
        payload.error?.message || `Falha na API do Gemini (${response.status})`;
      const retryable = response.status === 429 || response.status >= 500;
      if (retryable && attempt < maxRetries) {
        const waitSeconds = Math.min(30, retryAfter ?? 2 ** (attempt + 1));
        await sleepWithSignal(waitSeconds * 1000, params.signal);
        continue;
      }
      throw new GeminiApiError(message, response.status, retryAfter);
    }

    const result = (await response.json()) as GeminiResponseBody;
    if (result.promptFeedback?.blockReason) {
      throw new GeminiApiError('O Gemini recusou gerar a saída para esta solicitação.', 422);
    }
    const candidate = result.candidates?.[0];
    if (candidate?.finishReason === 'SAFETY' || candidate?.finishReason === 'RECITATION') {
      throw new GeminiApiError('O Gemini recusou gerar a saída para esta solicitação.', 422);
    }
    if (candidate?.finishReason === 'MAX_TOKENS') {
      throw new GeminiApiError('A resposta do Gemini ficou incompleta.', 422);
    }

    const rawText = (candidate?.content?.parts ?? [])
      .map((part) => part.text ?? '')
      .join('');

    if (!rawText.trim()) {
      throw new GeminiApiError('O Gemini não retornou conteúdo estruturado.', 422);
    }

    try {
      return params.schema.parse(JSON.parse(rawText));
    } catch (error) {
      if (error instanceof GeminiApiError) throw error;
      throw new GeminiApiError(
        error instanceof Error ? error.message : 'O Gemini não retornou dados válidos.',
        422,
      );
    }
  }
}
