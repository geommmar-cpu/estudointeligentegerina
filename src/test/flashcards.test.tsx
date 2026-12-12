import { fireEvent, render, screen, cleanup, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { Card } from '@/lib/study';

const mocks = vi.hoisted(() => ({ save: vi.fn(), remove: vi.fn(), read: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@/lib/study.functions', () => ({ saveCards: mocks.save, deleteCard: mocks.remove }));
vi.mock('@/components/study/data', () => ({ useStudy: mocks.read }));
vi.mock('@/components/study/shell', () => ({
  PageHeading: ({ title, children }: { title: string; children?: ReactNode }) => <header><h1>{title}</h1>{children}</header>,
  SignInPrompt: () => null,
}));
import { Flashcards } from '@/components/study/flashcards';

const card: Card = {
  id: 'card-1', user_id: 'test-only',
  front: 'Barramento: o que acontece ao adicionar mais nós?', back: 'Mais colisões',
  subject: 'TI - Redes', topic: 'Topologias', subtopic: '', collection: 'Busca rápida',
  analysis: null, created_at: '',
};

function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><Flashcards /></QueryClientProvider>);
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.read.mockReturnValue({ user: { id: 'test-only' }, data: { cards: [card], questions: [], imports: [], attempts: [], notebook: [] } });
  mocks.save.mockResolvedValue({ saved: 2, ids: ['a', 'b'] });
});
afterEach(cleanup);

describe('Flashcards: frente oculta a resposta', () => {
  it('mostra só a pergunta e revela a resposta somente no botão', () => {
    open();
    expect(screen.getByText(card.front)).toBeInTheDocument();
    expect(screen.getByText('Pergunta')).toBeInTheDocument();
    expect(screen.queryByText(card.back)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ver resposta/ }));
    expect(screen.getByText(card.back)).toBeInTheDocument();
    expect(screen.getByText('Resposta')).toBeInTheDocument();
    expect(screen.queryByText(card.front)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ver frente/ }));
    expect(screen.getByText(card.front)).toBeInTheDocument();
    expect(screen.queryByText(card.back)).not.toBeInTheDocument();
  });
  it('colar vários separa frente e verso por → ou |', async () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /Colar vários/ }));
    fireEvent.change(screen.getByLabelText('Flashcards'), { target: { value: 'P1 → R1\n- P2 | R2' } });
    fireEvent.change(screen.getByLabelText('Matéria', { selector: 'input' }), { target: { value: 'TI - Redes' } });
    fireEvent.submit(screen.getByLabelText('Flashcards').closest('form')!);
    await waitFor(() => expect(mocks.save).toHaveBeenCalled());
    expect(mocks.save).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({ front: 'P1', back: 'R1' }),
        expect.objectContaining({ front: 'P2', back: 'R2' }),
      ]),
    });
  });
});
