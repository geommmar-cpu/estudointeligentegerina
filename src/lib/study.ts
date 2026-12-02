import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
export type Card = Database['public']['Tables']['flashcards']['Row'];
export type Question = Database['public']['Tables']['questions']['Row'];
export type ImportRow = Database['public']['Tables']['pdf_imports']['Row'];
export type Attempt = Database['public']['Tables']['attempts']['Row'];
export const draftSchema = z.object({statement:z.string(),alternatives:z.array(z.object({label:z.string(),text:z.string()})),answer:z.string().nullable(),comment:z.string().nullable(),subject:z.string(),topic:z.string(),subtopic:z.string(),board:z.string(),year:z.number().nullable(),organization:z.string(),position:z.string(),difficulty:z.string(),number:z.string(),page:z.number()});
export type Draft = z.infer<typeof draftSchema>;
export const pdfAnswerKeySchema=z.object({number:z.string(),answer:z.string().nullable(),annulled:z.boolean(),page:z.number()});
export type PdfAnswerKey=z.infer<typeof pdfAnswerKeySchema>;
export const extractionSchema = z.object({questions:z.array(draftSchema),answerKeys:z.array(pdfAnswerKeySchema),rejected:z.number()});
export function associatePdfAnswerKeys(drafts:Draft[],keys:PdfAnswerKey[]):Draft[]{
 const normalize=(value:string)=>value.trim().replace(/\)$/, '').replace(/^0+(?=\d)/,'');
 return drafts.map(original=>{
  // PDFs de Certo/Errado não imprimem letras; use o próprio texto como rótulo, sem inferir respostas.
  const d={...original,alternatives:original.alternatives.map(a=>!a.label.trim()&&/^(Certo|Errado)$/i.test(a.text.trim())?{...a,label:a.text.trim()}:a)};
  const matches=keys.filter(k=>normalize(k.number)===normalize(d.number));
  const unique=new Map(matches.map(k=>[`${k.answer?.trim().toUpperCase()??''}:${k.annulled}`,k]));
  if(unique.size!==1)return d;
  const key=Array.from(unique.values())[0];if(!key)return d;
  if(key.annulled)return {...d,answer:null,comment:[d.comment,`Questão anulada no gabarito original (página ${key.page}).`].filter(Boolean).join('\n')};
  if(!key.answer)return d;
  const alternative=d.alternatives.find(a=>a.label.trim().toUpperCase()===key.answer?.trim().toUpperCase());
  return alternative?{...d,answer:alternative.label}:d;
 });
}
export const classificationSchema = z.object({matches:z.array(z.object({id:z.string(),level:z.enum(['Direta','Relacionada','Contextual','Sem relação']),score:z.number(),reason:z.string()}))});
export type Match = z.infer<typeof classificationSchema>['matches'][number];
export const cardAnalysisSchema = z.object({cards:z.array(z.object({id:z.string(),concept:z.string(),topic:z.string(),subtopic:z.string(),keywords:z.array(z.string()),synonyms:z.array(z.string()),related:z.array(z.string()),applications:z.array(z.string()),examApproaches:z.array(z.string())}))});
export const cardInputSchema=z.object({id:z.string().uuid().optional(),front:z.string().trim().min(1).max(30000),back:z.string().trim().min(1).max(30000),subject:z.string().trim().min(1).max(200),topic:z.string().max(200),subtopic:z.string().max(200),collection:z.string().trim().min(1).max(200)});
export function acceptedMatch(match:Match,min:'Direta'|'Relacionada'|'Contextual',score:number){ const levels={Direta:3,Relacionada:2,Contextual:1,'Sem relação':0}; return levels[match.level]>=levels[min] && match.score>=score; }
export function validDraft(d:Draft){return !!d.statement.trim() && d.alternatives.length>=2 && new Set(d.alternatives.map(a=>a.label)).size===d.alternatives.length && (d.answer===null || d.alternatives.some(a=>a.label===d.answer));}
export function computeStats(questions:Question[],attempts:Attempt[]){ const graded=attempts.filter(a=>a.correct!==null);const correct=graded.filter(a=>a.correct).length;return {total:questions.length,resolved:new Set(attempts.map(a=>a.question_id)).size,correct,wrong:graded.length-correct,rate:graded.length?Math.round(correct/graded.length*100):0}; }
export async function fingerprint(statement:string,alternatives:Draft['alternatives']){ const content=JSON.stringify([statement.replace(/\s+/g,' ').trim(),alternatives.map(a=>[a.label,a.text.replace(/\s+/g,' ').trim()])]);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(content)))).map(b=>b.toString(16).padStart(2,'0')).join(''); }
export function pageMeta(title:string,description:string){return {meta:[{title:`${title} · Estuda Inteligente`},{name:'description',content:description},{property:'og:title',content:`${title} · Estuda Inteligente`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};}
