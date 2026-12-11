import { beforeEach, describe, expect, it, vi } from 'vitest';
import { explainMistake } from '@/lib/study-explanation.server';

const fetchMock = vi.fn<typeof fetch>();

function geminiResponse(text: string, finishReason = 'STOP') {
  return new Response(
    JSON.stringify({
      candidates: [{ finishReason, content: { parts: [{ text }] } }],
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

const input = { statement: 'Quantas camadas tem o modelo OSI?', alternatives: [{ label: 'a', text: 'Quatro.' }, { label: 'b', text: 'Sete.' }], chosen: 'a', answer: 'b', originalComment: null };

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('GEMINI_API_KEY', 'gemini-test-key');
});

describe('Comentário de um erro confirmado', () => {
  it('envia o enunciado, alternativas, escolha e gabarito confirmado para o Gemini', async () => {
    fetchMock.mockResolvedValueOnce(
      geminiResponse(JSON.stringify({ explanation: 'O modelo OSI possui sete camadas, não quatro.', visual: null })),
    );
    expect(await explainMistake(input)).toEqual({ explanation: 'O modelo OSI possui sete camadas, não quatro.', visual: null });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchMock.mock.calls[0]![1]?.body));
    expect(body.contents[0].parts[0].text).toBe(JSON.stringify(input));
  });

  it('rejeita uma resposta correta sem chamar IA', async () => {
    await expect(explainMistake({ ...input, chosen: 'b' })).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejeita gabarito que não corresponde às alternativas sem inventar solução', async () => {
    await expect(explainMistake({ ...input, answer: 'e' })).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('não aceita comentário de uma geração incompleta nem repete a chamada', async () => {
    fetchMock.mockResolvedValueOnce(geminiResponse('{"explanation":"Incompleto', 'MAX_TOKENS'));
    await expect(explainMistake(input)).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
