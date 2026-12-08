import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock('@lovable.dev/ai-gateway', () => ({ streamResponse: mocks.stream }));
import { explainMistake } from '@/lib/study-explanation.server';

const input = { statement: 'Quantas camadas tem o modelo OSI?', alternatives: [{ label: 'a', text: 'Quatro.' }, { label: 'b', text: 'Sete.' }], chosen: 'a', answer: 'b', originalComment: null };
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('ANTHROPIC_API_KEY', '');
});
describe('Comentário de um erro confirmado', () => {
  it('envia o enunciado, alternativas, escolha e gabarito confirmado para a IA', async () => {
    mocks.stream.mockResolvedValue((async function* () {
      yield { type: 'response.output_text.delta', delta: JSON.stringify({ explanation: 'O modelo OSI possui sete camadas, não quatro.' }) };
      yield { type: 'response.completed' };
    })());
    expect(await explainMistake(input)).toEqual({ explanation: 'O modelo OSI possui sete camadas, não quatro.', visual: null });
    expect(mocks.stream).toHaveBeenCalledWith(expect.objectContaining({ input: [{ role: 'user', content: JSON.stringify(input) }] }), { maxRetries: 0 });
  });
  it('rejeita uma resposta correta sem chamar IA', async () => {
    await expect(explainMistake({ ...input, chosen: 'b' })).rejects.toThrow();
    expect(mocks.stream).not.toHaveBeenCalled();
  });
  it('rejeita gabarito que não corresponde às alternativas sem inventar solução', async () => {
    await expect(explainMistake({ ...input, answer: 'e' })).rejects.toThrow();
    expect(mocks.stream).not.toHaveBeenCalled();
  });
  it('não aceita comentário de uma geração incompleta nem repete a chamada', async () => {
    mocks.stream.mockResolvedValue((async function* () {
      yield { type: 'response.output_text.delta', delta: '{"explanation":"Incompleto' };
      yield { type: 'response.incomplete' };
    })());
    await expect(explainMistake(input)).rejects.toThrow();
    expect(mocks.stream).toHaveBeenCalledTimes(1);
  });
});