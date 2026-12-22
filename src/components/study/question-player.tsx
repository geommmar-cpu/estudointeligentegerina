import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, BookX, Check, FileText, Star, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Match, Question } from '@/lib/study';
import type { StudyVisual } from '@/lib/study-explanation';
import { ExplanationVisual } from './explanation-visual';
import { ExplanationComment } from './explanation-comment';

export type QuestionResult = { id: string; correct: boolean | null; answer: string | null; comment: string | null; explanation?: string | null; visual?: StudyVisual | null; explanationLoading?: boolean; explanationError?: string | null; explanationCached?: boolean };
type Props = {
  question: Question;
  position: number;
  total: number;
  chosen: string;
  result: QuestionResult | null;
  busy: boolean;
  exam: boolean;
  match: Match | undefined;
  onChoose: (label: string) => void;
  onAnswer: () => void;
  onNext: () => void;
  onPrevious?: (() => void) | undefined;
  onFavorite: () => void;
  onAddError: () => void;
  onRemoveError: (() => void) | undefined;
  onPdf: () => void;
};

export function QuestionPlayer({ question: q, position, total, chosen, result, busy, exam, match, onChoose, onAnswer, onNext, onPrevious, onFavorite, onAddError, onRemoveError, onPdf }: Props) {
  const alternatives = q.alternatives as { label: string; text: string }[];
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
      if (event.key === 'ArrowLeft' && onPrevious && position > 1 && !busy) { event.preventDefault(); onPrevious(); }
      if (event.key === 'ArrowRight' && !busy && (result || !exam) && position < total) { event.preventDefault(); onNext(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onPrevious, onNext, position, total, busy, result, exam]);
  return <div className="solve-layout" aria-label="Questão atual">
    <div className="player-top">
      <div className="player-count"><span className="player-number">{position}</span><span>de {total} questões</span></div>
      {match && <span className="chip good">{match.level} · {match.score}%</span>}
      <div className="player-progress" role="progressbar" aria-label="Progresso da sessão" aria-valuemin={0} aria-valuemax={total} aria-valuenow={position}><span style={{ width: `${Math.min(100, position / Math.max(1, total) * 100)}%` }} /></div>
    </div>
    <div className="question-header flex-wrap">
      <div className="question-metadata">
        <span className="chip">{q.board || 'Banca não informada'}</span>
        <span>{q.year ?? 'Ano não informado'}</span>
        <span>{q.subject} · {q.topic}</span>
        {!q.has_answer && <span className="chip warning">Sem gabarito</span>}
      </div>
      <div className="flex shrink-0">
        <Button size="icon" variant="ghost" title={q.favorite ? 'Remover favorito' : 'Favoritar questão'} onClick={onFavorite}><Star className={q.favorite ? 'fill-primary text-primary' : ''} /></Button>
        <Button size="icon" variant="ghost" title="Adicionar ao caderno de erros" onClick={onAddError}><BookX /></Button>
        {onRemoveError && <Button size="icon" variant="ghost" title="Remover do caderno de erros" onClick={onRemoveError}><Trash2 /></Button>}
        <Button size="icon" variant="ghost" title="Abrir PDF original" onClick={onPdf}><FileText /></Button>
      </div>
    </div>
    <div className="question-statement break-words">{q.statement}</div>
    <div className="alternatives" role="group" aria-label="Alternativas">
      {alternatives.map(a => {
        // Certo/Errado questions store label == text (e.g. "Certo"/"Certo"): show it once, no letter badge.
        const duplicated = a.label.trim().toLowerCase() === a.text.trim().toLowerCase();
        return <Button key={a.label} variant="outline" aria-pressed={chosen === a.label} disabled={!!result || busy}
          className={`alternative ${duplicated ? 'binary' : ''} ${chosen === a.label ? 'selected' : ''} ${result?.answer === a.label ? 'correct' : ''} ${result?.correct === false && chosen === a.label ? 'incorrect' : ''}`}
          onClick={() => onChoose(a.label)}>{!duplicated && <span className="letter">{a.label}</span>}<span className="min-w-0 whitespace-pre-wrap break-words">{a.text}</span></Button>;
      })}
    </div>
    {result && <div className={`answer-result readable-result ${result.correct === false ? 'wrong' : ''}`} role="status">
      <h3>{result.correct === true ? 'Você acertou!' : result.correct === false ? 'Ainda há algo para revisar.' : 'Resposta registrada · questão sem gabarito'}</h3>
      {result.answer && <p>Alternativa correta: <strong>{result.answer}</strong>{result.correct === false && <>. Você escolheu <strong>{chosen}</strong>. A questão foi mantida no seu caderno de erros.</>}</p>}
      {result.comment && <p><strong>Comentário do arquivo original:</strong> {result.comment}</p>}
      {result.correct === false && <div className="mt-4" aria-busy={result.explanationLoading}>
        <h3>Comentário da IA{result.explanationCached ? ' (salvo)' : ''}</h3>
        {result.explanationLoading ? <p className="text-muted-foreground">Preparando a explicação da solução...</p>
          : result.explanation ? <ExplanationComment text={result.explanation} visual={result.visual ?? null} />
          : <p className="text-muted-foreground">{result.explanationError || 'Comentário da IA indisponível.'}</p>}
        {!result.explanationLoading && result.explanation && result.visual && <ExplanationVisual visual={result.visual} />}
      </div>}
      {result.correct !== false && !result.comment && <p>Não há comentário disponível no arquivo original.</p>}
      {match && <p><strong>Relação com seus flashcards:</strong> {match.reason}</p>}
    </div>}
    <div className="solve-actions items-center">
      <Button variant="outline" disabled={!onPrevious || position <= 1 || busy} onClick={onPrevious}><ArrowLeft />Anterior</Button>
      <span className="text-xs text-muted-foreground">Questão {q.number || '—'} · página {q.page} · arquivo original preservado</span>
      {result ? <Button disabled={busy} onClick={onNext}>{position < total ? 'Próxima questão' : 'Concluir sessão'}<ArrowRight /></Button>
        : <div className="flex flex-wrap gap-2">
            <Button disabled={!chosen || busy} onClick={onAnswer}><Check />{busy ? 'Registrando...' : exam ? 'Registrar e avançar' : 'Responder'}</Button>
            {!exam && position < total && <Button variant="outline" disabled={busy} onClick={onNext}>Pular questão<ArrowRight /></Button>}
          </div>}
    </div>
  </div>;
}