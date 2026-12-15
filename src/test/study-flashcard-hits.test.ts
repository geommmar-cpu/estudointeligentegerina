import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const query = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn() };
  const db = { from: vi.fn() };
  return { query, db, handler: async (_args: unknown): Promise<unknown> => { throw new Error('Handler not registered'); } };
});
vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => ({
    middleware: () => ({
      inputValidator: () => ({ handler: (fn: (args: unknown) => Promise<unknown>) => { mocks.handler = fn; return fn; } }),
      handler: (fn: (args: unknown) => Promise<unknown>) => { mocks.handler = fn; return fn; },
    }),
  }),
}));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
import { listFlashcardHits } from '@/lib/study.functions';

function call() {
  expect(listFlashcardHits).toBeDefined();
  return mocks.handler({ context: { userId: 'owner', supabase: mocks.db } });
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.db.from.mockReturnValue(mocks.query);
  mocks.query.select.mockReturnValue(mocks.query);
  mocks.query.eq.mockReturnValue(mocks.query);
  mocks.query.order.mockReturnValue(mocks.query);
});

describe('Histórico de questões encontradas por flashcards', () => {
  it('mapeia as linhas do dono para matches, das mais recentes às mais antigas', async () => {
    mocks.query.limit.mockResolvedValue({
      data: [
        { question_id: 'q-2', level: 'Direta', score: 90, reason: 'Cobra o conteúdo.' },
        { question_id: 'q-1', level: 'Relacionada', score: 80, reason: 'Aplica o conceito.' },
      ],
      error: null,
    });
    expect(await call()).toEqual({
      hits: [
        { id: 'q-2', level: 'Direta', score: 90, reason: 'Cobra o conteúdo.' },
        { id: 'q-1', level: 'Relacionada', score: 80, reason: 'Aplica o conceito.' },
      ],
    });
    expect(mocks.db.from).toHaveBeenCalledWith('flashcard_search_hits');
    expect(mocks.query.eq).toHaveBeenCalledWith('user_id', 'owner');
  });
  it('retorna lista vazia se a tabela ainda não foi migrada', async () => {
    mocks.query.limit.mockResolvedValue({ data: null, error: { message: 'relation "flashcard_search_hits" does not exist' } });
    expect(await call()).toEqual({ hits: [] });
  });
});
