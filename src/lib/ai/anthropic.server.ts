import { z } from 'zod';

const ANTHROPIC_MESSAGES_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';
const MAX_RETRY_WAIT_SECONDS = 30;

export const DEFAULT_ANTHROPIC_MODELS = {
  extraction: 'claude-sonnet-5-5',
  search: 'claude-sonnet-5-5',
  explanation: 'claude-haiku-5-5',
} as const;

export type AnthropicTask = keyof typeof DEFAULT_ANTHROPIC_MODELS;
export type AnthropicEffort = 'low' | 'medium' | 'high';

export type AnthropicContentPart =
  | { type: 'text'; text: string }
  | {
      type: 'document';
      source: { type: 'base64'; media_type: 'application/pdf'; data: string };
    };

export type AnthropicMessage = {
  role: 'user' | 'assistant';
  content: string | AnthropicContentPart[];
};

export class AnthropicApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly retryAfter?: number,
  ) {
    super(message);
    this.name = 'AnthropicApiError';
  }

  get isAccessError(): boolean {
    return [401, 402, 403, 404].includes(this.status);
  }
}

export function hasAnthropicApiKey(): boolean {
  return Boolean(process.env['ANTHROPIC_API_KEY']?.trim());
}

export function getAnthropicModel(task: AnthropicTask): string {
  const taskEnvKey =
    task === 'extraction'
      ? 'ANTHROPIC_EXTRACTION_MODEL'
      : task === 'search'
        ? 'ANTHROPIC_SEARCH_MODEL'
        : 'ANTHROPIC_EXPLANATION_MODEL';
  return (
    process.env[taskEnvKey]?.trim() ||
    process.env['ANTHROPIC_MODEL']?.trim() ||
    DEFAULT_ANTHROPIC_MODELS[task]
  );
}

export function anthropicDocumentPart(base64: string): AnthropicContentPart {
  const normalized = base64.replace(/^data:application\/pdf;base64,/, '').trim();
  if (!normalized) {
    throw new AnthropicApiError('Conteúdo do PDF vazio.', 400);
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

type AnthropicResponseBody = {
  content?: Array<{ type: string; text?: string }>;
  stop_reason?: string | null;
  error?: { type?: string; message?: string };
  message?: string;
};

export async function callAnthropicStructured<S extends z.ZodTypeAny>(params: {
  schema: S;
  jsonSchema: Record<string, unknown>;
  model: string;
  system: string;
  messages: AnthropicMessage[];
  maxTokens?: number | undefined;
  effort?: AnthropicEffort | undefined;
  signal?: AbortSignal | undefined;
  maxRetries?: number | undefined;
}): Promise<z.output<S>> {
  const apiKey = process.env['ANTHROPIC_API_KEY']?.trim();
  if (!apiKey) {
    throw new AnthropicApiError('A chave ANTHROPIC_API_KEY não está configurada no servidor.', 401);
  }

  const maxRetries = params.maxRetries ?? 0;
  const maxTokens = params.maxTokens ?? 4096;

  for (let attempt = 0; ; attempt++) {
    const response = await fetch(ANTHROPIC_MESSAGES_URL, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: params.model,
        max_tokens: maxTokens,
        system: params.system,
        messages: params.messages,
        output_config: {
          ...(params.effort ? { effort: params.effort } : {}),
          format: { type: 'json_schema', schema: params.jsonSchema },
        },
      }),
      ...(params.signal ? { signal: params.signal } : {}),
    });

    const retryAfter = parseRetryAfter(response.headers.get('Retry-After'));

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as AnthropicResponseBody;
      const message =
        payload.error?.message || payload.message || `Falha na API do Claude (${response.status})`;
      const retryable = response.status === 429 || response.status >= 500;
      if (retryable && attempt < maxRetries) {
        const waitSeconds = Math.min(MAX_RETRY_WAIT_SECONDS, retryAfter ?? 2 ** (attempt + 1));
        await sleepWithSignal(waitSeconds * 1000, params.signal);
        continue;
      }
      throw new AnthropicApiError(message, response.status, retryAfter);
    }

    const result = (await response.json()) as AnthropicResponseBody;
    if (result.stop_reason === 'refusal') {
      throw new AnthropicApiError('O Claude recusou gerar a saída para esta solicitação.', 422);
    }
    if (result.stop_reason === 'max_tokens' || result.stop_reason === 'pause_turn') {
      throw new AnthropicApiError('A resposta do Claude ficou incompleta.', 422);
    }

    const rawText = (result.content ?? [])
      .filter((block): block is { type: 'text'; text: string } => block.type === 'text' && typeof block.text === 'string')
      .map((block) => block.text)
      .join('');

    if (!rawText.trim()) {
      throw new AnthropicApiError('O Claude não retornou conteúdo estruturado.', 422);
    }

    try {
      return params.schema.parse(JSON.parse(rawText));
    } catch (error) {
      if (error instanceof AnthropicApiError) throw error;
      throw new AnthropicApiError(
        error instanceof Error ? error.message : 'O Claude não retornou dados válidos.',
        422,
      );
    }
  }
}
