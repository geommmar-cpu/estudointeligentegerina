import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const query = { select: vi.fn(), eq: vi.fn(), single: vi.fn(), maybeSingle: vi.fn(), upsert: vi.fn() };
  const db = { from: vi.fn() };
  const admin = { from: vi.fn() };
  return { query, db, admin, explain: vi.fn(), handler: async (_args: unknown): Promise<unknown> => { throw new Error('Handler not registered'); } };
});
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => ({ middleware: () => ({ inputValidator: () => ({ handler: (fn: (args: unknown) => Promise<unknown>) => { mocks.handler = fn; return fn; } }) }) }) }));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: mocks.admin }));
vi.mock('@/lib/study-explanation.server', () => ({ explainMistake: mocks.explain }));
import { explainAttempt } from '@/lib/study-explanation.functions';

function call() {
  // The mock captures the server handler without bypassing real permission checks inside it.
  expect(explainAttempt).toBeDefined();
  return mocks.handler({ data: { attemptId: 'attempt-owner' }, context: { userId: 'owner', supabase: mocks.db } });
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.db.from.mockReturnValue(mocks.query);
  mocks.admin.from.mockReturnValue(mocks.query);
  mocks.query.select.mockReturnValue(mocks.query);
  mocks.query.eq.mockReturnValue(mocks.query);
  mocks.query.maybeSingle.mockResolvedValue({ data: null, error: null });
  mocks.explain.mockResolvedValue({ explanation: 'Explicação confirmada.', visual: null });
});
describe('Acesso ao comentário de uma tentativa', () => {
  it('rejeita tentativa não pertencente ao usuário antes de acessar gabarito ou IA', async () => {
    mocks.query.single.mockResolvedValueOnce({ data: null, error: { message: 'not found' } });
    await expect(call()).rejects.toThrow();
    expect(mocks.query.eq).toHaveBeenCalledWith('id', 'attempt-owner');
    expect(mocks.query.eq).toHaveBeenCalledWith('user_id', 'owner');
    expect(mocks.admin.from).not.toHaveBeenCalled();
    expect(mocks.explain).not.toHaveBeenCalled();
  });
  it.each([true, null])('rejeita tentativa sem erro confirmado (%s)', async correct => {
    mocks.query.single.mockResolvedValueOnce({ data: { question_id: 'question-owner', chosen: 'a', correct }, error: null });
    await expect(call()).rejects.toThrow();
    expect(mocks.admin.from).not.toHaveBeenCalled();
    expect(mocks.explain).not.toHaveBeenCalled();
  });
  it('usa gabarito privado somente após verificar tentativa e questão do dono', async () => {
    mocks.query.single.mockResolvedValueOnce({ data: { question_id: 'question-owner', chosen: 'a', correct: false }, error: null })
      .mockResolvedValueOnce({ data: { statement: 'Quantas camadas tem o OSI?', alternatives: [{ label: 'a', text: 'Quatro' }, { label: 'b', text: 'Sete' }] }, error: null })
      .mockResolvedValueOnce({ data: { answer: 'b', comment: null }, error: null });
    expect(await call()).toEqual({ explanation: 'Explicação confirmada.', visual: null, error: null, cached: false });
    expect(mocks.query.eq).toHaveBeenCalledWith('question_id', 'question-owner');
    expect(mocks.explain).toHaveBeenCalledWith({ statement: 'Quantas camadas tem o OSI?', alternatives: [{ label: 'a', text: 'Quatro' }, { label: 'b', text: 'Sete' }], chosen: 'a', answer: 'b', originalComment: null });
    expect(mocks.admin.from).toHaveBeenCalledWith('question_explanations');
    expect(mocks.query.upsert).toHaveBeenCalledWith(expect.objectContaining({ question_id: 'question-owner', chosen: 'a', user_id: 'owner', explanation: 'Explicação confirmada.', visual: null, source_attempt_id: 'attempt-owner' }), { onConflict: 'question_id,chosen' });
  });
  it('reaproveita explicação salva sem chamar a IA nem ler o gabarito', async () => {
    const visual = { kind: 'sequence', title: 'Passos', items: [{ label: 'SYN', detail: 'início' }, { label: 'ACK', detail: 'confirma' }] };
    mocks.query.single.mockResolvedValueOnce({ data: { question_id: 'question-owner', chosen: 'a', correct: false }, error: null })
      .mockResolvedValueOnce({ data: { statement: 'Quantas camadas tem o OSI?', alternatives: [{ label: 'a', text: 'Quatro' }, { label: 'b', text: 'Sete' }] }, error: null });
    mocks.query.maybeSingle.mockResolvedValueOnce({ data: { explanation: 'Explicação salva.', visual }, error: null });
    expect(await call()).toEqual({ explanation: 'Explicação salva.', visual, error: null, cached: true });
    expect(mocks.query.eq).toHaveBeenCalledWith('chosen', 'a');
    expect(mocks.explain).not.toHaveBeenCalled();
    expect(mocks.admin.from).not.toHaveBeenCalledWith('question_keys');
    expect(mocks.query.upsert).not.toHaveBeenCalled();
  });
  it('gera mesmo se a leitura do cache falhar (tabela ainda não migrada)', async () => {
    mocks.query.single.mockResolvedValueOnce({ data: { question_id: 'question-owner', chosen: 'a', correct: false }, error: null })
      .mockResolvedValueOnce({ data: { statement: 'Quantas camadas tem o OSI?', alternatives: [{ label: 'a', text: 'Quatro' }, { label: 'b', text: 'Sete' }] }, error: null })
      .mockResolvedValueOnce({ data: { answer: 'b', comment: null }, error: null });
    mocks.query.maybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'relation "question_explanations" does not exist' } });
    expect(await call()).toEqual({ explanation: 'Explicação confirmada.', visual: null, error: null, cached: false });
    expect(mocks.explain).toHaveBeenCalledTimes(1);
  });
});