import { z } from 'zod';

export const studyVisualSchema = z.object({
  kind: z.enum(['sequence', 'comparison']),
  title: z.string().trim().min(1).max(100),
  items: z.array(z.object({ label: z.string().trim().min(1).max(60), detail: z.string().trim().min(1).max(120) })).min(2).max(8),
});
export type StudyVisual = z.infer<typeof studyVisualSchema>;
const normalize = (text: string) => text.normalize('NFKC').toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ').trim();
export const explanationSchema = z.object({
  explanation: z.string().trim().min(1).max(12000),
  // A malformed optional diagram must never discard a valid explanation.
  visual: studyVisualSchema.nullable().catch(null),
}).transform(comment => {
  const text = normalize(comment.explanation);
  const grounded = comment.visual?.items.every(item => text.includes(normalize(item.label)) && text.includes(normalize(item.detail)));
  return { ...comment, visual: grounded ? comment.visual : null };
});