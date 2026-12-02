import { useId } from 'react';
import type { StudyVisual } from '@/lib/study-explanation';

function lines(text: string, limit: number) {
  const result: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && `${line} ${word}`.length > limit) { result.push(line); line = ''; }
    // Split exceptionally long words so SVG text cannot escape its column.
    if (word.length > limit) {
      if (line) { result.push(line); line = ''; }
      for (let from = 0; from < word.length; from += limit) result.push(word.slice(from, from + limit));
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) result.push(line);
  return result;
}

export function ExplanationVisual({ visual }: { visual: StudyVisual }) {
  const titleId = useId();
  let offset = 8;
  const rows = visual.items.map(item => {
    const label = lines(item.label, 15);
    const detail = lines(item.detail, 17);
    const height = Math.max(label.length, detail.length) * 23 + 28;
    const row = { label, detail, height, y: offset };
    offset += height + (visual.kind === 'sequence' ? 28 : 12);
    return row;
  });
  return <figure className="mt-5 max-w-sm text-foreground">
    <figcaption className="mb-3 text-sm font-semibold break-words">{visual.title}</figcaption>
    <svg role="img" aria-labelledby={titleId} viewBox={`0 0 360 ${offset}`} className="block w-full h-auto">
      <title id={titleId}>{`${visual.title}: ${visual.items.map(item => `${item.label}: ${item.detail}`).join('; ')}`}</title>
      {rows.map((row, index) => <g key={index}>
        <rect x="1" y={row.y} width="358" height={row.height} rx="6" className="fill-background stroke-border" />
        <rect x="1" y={row.y + 6} width="4" height={row.height - 12} rx="2" className="fill-primary" />
        <line x1="170" x2="170" y1={row.y + 12} y2={row.y + row.height - 12} className="stroke-border" />
        <text x="16" y={row.y + 26} fontSize="18" fontWeight="600" className="fill-primary">
          {row.label.map((line, i) => <tspan key={i} x="16" dy={i ? 23 : 0}>{line}</tspan>)}
        </text>
        <text x="185" y={row.y + 26} fontSize="17" className="fill-foreground">
          {row.detail.map((line, i) => <tspan key={i} x="185" dy={i ? 23 : 0}>{line}</tspan>)}
        </text>
        {visual.kind === 'sequence' && index < rows.length - 1 && <path d={`M180 ${row.y + row.height + 3} v18 m-5 -5 l5 5 l5 -5`} fill="none" strokeWidth="2" className="stroke-primary" />}
      </g>)}
    </svg>
  </figure>;
}