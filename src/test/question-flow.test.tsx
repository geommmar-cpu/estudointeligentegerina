import { fireEvent, render, screen, cleanup, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { Question } from '@/lib/study';

const mocks = vi.hoisted(() => ({ explain: vi.fn(), answer: vi.fn(), save: vi.fn(), update: vi.fn(), pdf: vi.fn(), read: vi.fn(), listHits: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@/lib/study.functions', () => ({ answerQuestion: mocks.answer, saveCards: mocks.save, updateQuestion: mocks.update, pdfLink: mocks.pdf, listFlashcardHits: mocks.listHits }));
vi.mock('@/lib/study-explanation.functions', () => ({ explainAttempt: mocks.explain }));
vi.mock('@/components/study/data', () => ({ useStudy: mocks.read }));
vi.mock('@/components/study/shell', () => ({
  PageHeading: ({ title, children }: { title: string; children?: ReactNode }) => <header><h1>{title}</h1>{children}</header>,
  SignInPrompt: () => null,
}));
vi.mock('@/lib/study-stream', () => ({ processStudy: vi.fn() }));
import { Questions } from '@/components/study/questions';

const first: Question = {
  id: 'q1', user_id: 'test-only', import_id: 'pdf-test', number: '2', page: 1,
  statement: 'Os modelos OSI e TCP/IP dividem as funções de comunicação em camadas distintas. O quantitativo de camadas dos modelos OSI e TCP/IP estendido são, respectivamente,',
  alternatives: [{ label: 'A', text: '5 e 7.' }, { label: 'B', text: '9 e 4.' }, { label: 'C', text: '7 e 5.' }],
  subject: 'TI', topic: 'Redes de Computadores', subtopic: 'Arquitetura TCP/IP', board: 'FGV', year: 2026,
  favorite: false, has_answer: true, fingerprint: '', created_at: '', difficulty: '', organization: '', position: '',
};
const second: Question = { ...first, id: 'q2', number: '3', statement: 'Assinale a afirmativa correta em relação à correspondência entre as camadas do Modelo OSI (7 camadas) e do Modelo TCP/IP (4 camadas).' };

function open(mode: 'bank' | 'exam' = 'bank') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><Questions mode={mode} /></QueryClientProvider>);
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.explain.mockResolvedValue({ explanation: 'O modelo OSI tem sete camadas; o TCP/IP estendido tem cinco. A alternativa A inverte as quantidades.', error: null });
  mocks.read.mockReturnValue({ user: { id: 'test-only' }, data: { questions: [first, second], cards: [], imports: [], attempts: [], notebook: [] } });
  mocks.answer.mockResolvedValue({ id: 'attempt-test', correct: true, answer: 'C', comment: null });
  mocks.listHits.mockResolvedValue({ hits: [{ id: 'q2', level: 'Direta', score: 90, reason: 'Cobra o conteúdo do flashcard.' }] });
});
afterEach(cleanup);

describe('Uma questão por vez', () => {
  it('permite marcar sem registrar resposta, confirma e só então avança à próxima', async () => {
    open();
    expect(screen.getByRole('button', { name: 'Responder' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'C 7 e 5.' }));
    expect(mocks.answer).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    await waitFor(() => expect(mocks.answer).toHaveBeenCalledWith({ data: { id: 'q1', selected: 'C' } }));
    fireEvent.click(await screen.findByRole('button', { name: 'Próxima questão' }));
    expect(screen.getByText(second.statement)).toBeInTheDocument();
    expect(screen.queryByText(first.statement)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Responder' })).toBeDisabled();
    expect(mocks.answer).toHaveBeenCalledTimes(1);
  });
  it('permite pular sem responder no banco, sem registrar tentativa', () => {
    open();
    expect(screen.getByRole('button', { name: /Anterior/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Pular questão' }));
    expect(screen.getByText(second.statement)).toBeInTheDocument();
    expect(mocks.answer).not.toHaveBeenCalled();
  });
  it('volta à questão anterior com a resposta já registrada, sem repetir a tentativa', async () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'C 7 e 5.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Próxima questão' }));
    expect(screen.getByText(second.statement)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Anterior/ }));
    expect(screen.getByText(first.statement)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Você acertou/);
    expect(mocks.answer).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Próxima questão' }));
    expect(screen.getByText(second.statement)).toBeInTheDocument();
    expect(mocks.answer).toHaveBeenCalledTimes(1);
  });
  it('não permite pular sem responder no simulado', () => {
    open('exam');
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar simulado' }));
    expect(screen.queryByRole('button', { name: 'Próxima questão' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pular questão' })).not.toBeInTheDocument();
  });
  it('navega pelas setas do teclado no banco de questões', () => {
    open();
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(screen.getByText(second.statement)).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    expect(screen.getByText(first.statement)).toBeInTheDocument();
    expect(mocks.answer).not.toHaveBeenCalled();
  });
  it('mostra questões já encontradas em buscas anteriores pelo histórico', async () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /Busca com flashcards/ }));
    fireEvent.click(screen.getByRole('button', { name: /Ver já encontradas/ }));
    await waitFor(() => expect(mocks.listHits).toHaveBeenCalled());
    expect(screen.getByText(second.statement)).toBeInTheDocument();
    expect(screen.getByText(/Direta · 90%/)).toBeInTheDocument();
    expect(mocks.answer).not.toHaveBeenCalled();
  });
  it('continua após uma sessão isolada quando outras questões compatíveis estão disponíveis', async () => {
    mocks.read.mockReturnValue({ user: { id: 'test-only' }, data: { questions: [first], cards: [], imports: [], attempts: [], notebook: [] } });
    open();
    fireEvent.click(screen.getByRole('button', { name: 'C 7 e 5.' }));
    mocks.read.mockReturnValue({ user: { id: 'test-only' }, data: { questions: [first, second], cards: [], imports: [], attempts: [], notebook: [] } });
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Próxima questão' }));
    expect(screen.getByText(second.statement)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Responder' })).toBeDisabled();
    expect(mocks.answer).toHaveBeenCalledTimes(1);
  });
  it('preserva a questão respondida quando um filtro de não respondidas muda após a correção', async () => {
    open();
    fireEvent.change(screen.getByLabelText('Situação'), { target: { value: 'unanswered' } });
    fireEvent.click(screen.getByRole('button', { name: 'C 7 e 5.' }));
    mocks.read.mockReturnValue({ user: { id: 'test-only' }, data: { questions: [first, second], cards: [], imports: [], attempts: [{ question_id: 'q1', correct: true }], notebook: [] } });
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    await screen.findByRole('button', { name: 'Próxima questão' });
    expect(screen.getByText(first.statement)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Próxima questão' }));
    expect(screen.getByText(second.statement)).toBeInTheDocument();
  });
});

describe('Comentários de soluções erradas', () => {
  it('gera explicação somente após uma tentativa errada e mantém uma única resposta registrada', async () => {
    mocks.answer.mockResolvedValue({ id: 'attempt-wrong', correct: false, answer: 'C', comment: null });
    open();
    fireEvent.click(screen.getByRole('button', { name: 'A 5 e 7.' }));
    expect(mocks.explain).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    await waitFor(() => expect(mocks.explain).toHaveBeenCalledWith({ data: { attemptId: 'attempt-wrong' } }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/O modelo OSI tem sete camadas/));
    expect(mocks.answer).toHaveBeenCalledTimes(1);
  });
  it('não chama IA para acertos ou questões sem gabarito', async () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'C 7 e 5.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Próxima questão' }));
    mocks.answer.mockResolvedValue({ id: 'attempt-no-key', correct: null, answer: null, comment: null });
    fireEvent.click(screen.getByRole('button', { name: 'A 5 e 7.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    await waitFor(() => expect(mocks.answer).toHaveBeenCalledTimes(2));
    expect(mocks.explain).not.toHaveBeenCalled();
  });
  it('permite avançar enquanto a IA comenta e ignora comentários atrasados', async () => {
    let finish: ((value: { explanation: string; error: null }) => void) | undefined;
    mocks.explain.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    mocks.answer.mockResolvedValue({ id: 'attempt-delayed', correct: false, answer: 'C', comment: null });
    open();
    fireEvent.click(screen.getByRole('button', { name: 'A 5 e 7.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    const next = await screen.findByRole('button', { name: 'Próxima questão' });
    await waitFor(() => expect(next).toBeEnabled());
    fireEvent.click(next);
    finish?.({ explanation: 'Comentário da questão anterior.', error: null });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Responder' })).toBeDisabled());
    expect(screen.getByText(second.statement)).toBeInTheDocument();
    expect(screen.queryByText('Comentário da questão anterior.')).not.toBeInTheDocument();
  });
  it('preserva a correção e o avanço quando a IA falha', async () => {
    mocks.answer.mockResolvedValue({ id: 'attempt-failed', correct: false, answer: 'C', comment: null });
    mocks.explain.mockRejectedValue(new Error('Indisponível'));
    open();
    fireEvent.click(screen.getByRole('button', { name: 'A 5 e 7.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    await screen.findByText(/Não foi possível gerar o comentário/);
    expect(mocks.answer).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Próxima questão' }));
    expect(screen.getByText(second.statement)).toBeInTheDocument();
  });
  it('pausa no erro do simulado para comentar e depois avança sem repetir a tentativa', async () => {
    mocks.answer.mockResolvedValue({ id: 'exam-wrong', correct: false, answer: 'C', comment: null });
    open('exam');
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar simulado' }));
    fireEvent.click(screen.getByRole('button', { name: 'A 5 e 7.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar e avançar' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/O modelo OSI tem sete camadas/));
    fireEvent.click(screen.getByRole('button', { name: 'Próxima questão' }));
    expect(screen.getByText(second.statement)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'A 5 e 7.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar e avançar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Concluir sessão' }));
    expect(screen.getByText('Resultado do simulado')).toBeInTheDocument();
    expect(mocks.answer).toHaveBeenCalledTimes(2);
  });
});

describe('Finalizar sessão', () => {
  it('finaliza antes do fim e mostra acertos, erros e percentual de acerto', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const third: Question = { ...first, id: 'q3', statement: 'Terceira questão de teste.' };
    mocks.read.mockReturnValue({ user: { id: 'test-only' }, data: { questions: [first, second, third], cards: [], imports: [], attempts: [], notebook: [] } });
    open();
    fireEvent.click(screen.getByRole('button', { name: 'C 7 e 5.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Próxima questão' }));
    mocks.answer.mockResolvedValueOnce({ id: 'attempt-2', correct: false, answer: 'C', comment: null });
    fireEvent.click(screen.getByRole('button', { name: 'A 5 e 7.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    await screen.findByRole('button', { name: 'Próxima questão' });
    fireEvent.click(screen.getByRole('button', { name: /Finalizar/ }));
    const summary = await screen.findByRole('region', { name: 'Resultado da sessão' });
    expect(summary).toHaveTextContent('50% de acerto');
    expect(summary).toHaveTextContent('1 acertos · 1 erros');
  });
});
