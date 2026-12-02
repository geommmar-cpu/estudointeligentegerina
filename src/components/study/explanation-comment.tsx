import { CheckCircle2, CircleAlert, Lightbulb } from 'lucide-react';
import type { ReactNode } from 'react';
import type { StudyVisual } from '@/lib/study-explanation';

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const headings = /(?:Resposta certa|Onde você se confundiu|Para fixar)\s*:/giu;
const stopwords = new Set(['Resposta', 'Onde', 'Para', 'Você', 'No', 'Na', 'Os', 'As', 'Ao', 'Uma', 'Isso', 'Neste', 'Nesta', 'Por', 'Não', 'Com', 'Quando', 'Essa', 'Esse', 'Aqui', 'Portanto']);

function importantTerms(text: string, visual: StudyVisual | null | undefined) {
  const terms = new Set(visual?.items.flatMap(item => [item.label, ...item.label.split(/[,;+]/).map(part => part.trim())]) ?? []);
  for (const word of text.match(/\p{Lu}[\p{L}-]{2,}/gu) ?? []) {
    if (!stopwords.has(word) && Array.from(text.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${escape(word)}(?![\\p{L}\\p{N}])`, 'giu'))).length >= 2) terms.add(word);
  }
  for (const word of text.match(/(?<![\p{L}\p{N}])(?:[A-Z]{2,}(?:\/[A-Z]{2,})?|IPv[46]|\d+(?:\s*[–−-]\s*\d+)*)(?![\p{L}\p{N}])/gu) ?? []) terms.add(word);
  return [...terms].filter(term => term.length > 0).sort((a, b) => b.length - a.length).slice(0, 30);
}

function highlighted(text: string, terms: string[]): ReactNode {
  if (!terms.length) return text;
  const expression = new RegExp(`(?<![\\p{L}\\p{N}])(?:${terms.map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(expression)) {
    nodes.push(text.slice(cursor, match.index));
    nodes.push(<mark className="comment-highlight" key={match.index}><strong>{match[0]}</strong></mark>);
    cursor = match.index + match[0].length;
  }
  nodes.push(text.slice(cursor));
  return nodes;
}

export function ExplanationComment({ text, visual }: { text: string; visual?: StudyVisual | null }) {
  const terms = importantTerms(text, visual);
  const matches = [...text.matchAll(headings)];
  const prelude = text.slice(0, matches[0]?.index ?? text.length).trim();
  return <div className="explanation-comment">
    {prelude && <div className="comment-section comment-section-answer"><p>{highlighted(prelude, terms)}</p></div>}
    {matches.map((match, index) => {
      const title = match[0].replace(/\s*:$/, '');
      const body = text.slice(match.index + match[0].length, matches[index + 1]?.index ?? text.length).trim();
      const kind = title.toLocaleLowerCase('pt-BR').startsWith('resposta') ? 'answer' : title.toLocaleLowerCase('pt-BR').startsWith('onde') ? 'review' : 'memory';
      const Icon = kind === 'answer' ? CheckCircle2 : kind === 'review' ? CircleAlert : Lightbulb;
      return <section key={match.index} className={`comment-section comment-section-${kind}`} aria-label={title}>
        <h4 className="comment-section-title"><Icon size={19} aria-hidden="true" /><span>{title}</span></h4>
        {body.split(/\n\s*\n/).map((paragraph, i) => <p key={i}>{highlighted(paragraph, terms)}</p>)}
      </section>;
    })}
  </div>;
}