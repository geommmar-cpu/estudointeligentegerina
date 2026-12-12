import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { studyVisualSchema } from './study-explanation';

export const explainAttempt = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ attemptId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    // Authorize through the user's append-only attempt before reading a hidden key.
    const attempt = await context.supabase.from('attempts').select('question_id,chosen,correct').eq('id', data.attemptId).eq('user_id', context.userId).single();
    if (attempt.error || !attempt.data || attempt.data.correct !== false) throw new Error('Só é possível comentar uma resposta errada sua.');
    const question = await context.supabase.from('questions').select('statement,alternatives').eq('id', attempt.data.question_id).eq('user_id', context.userId).single();
    if (question.error || !question.data) throw new Error('Questão não encontrada.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    // Explicação já gerada para esta questão: reaproveita sem gastar tokens.
    // Erro de leitura (ex.: tabela ainda não migrada) apenas segue para gerar.
    const cached = await supabaseAdmin.from('question_explanations').select('explanation,visual').eq('question_id', attempt.data.question_id).eq('chosen', attempt.data.chosen).eq('user_id', context.userId).maybeSingle();
    if (!cached.error && typeof cached.data?.explanation === 'string' && cached.data.explanation.trim()) {
      const visual = studyVisualSchema.safeParse(cached.data.visual);
      return { explanation: cached.data.explanation, visual: visual.success ? visual.data : null, error: null, cached: true };
    }
    const access = await context.supabase.from('ai_access_state').select('blocked').eq('user_id', context.userId).maybeSingle();
    if (access.error) throw new Error('Não foi possível verificar o acesso à IA.');
    if (access.data?.blocked) return { explanation: null, visual: null, error: 'A IA está pausada. Sua resposta e o gabarito foram preservados.', cached: false };
    const key = await supabaseAdmin.from('question_keys').select('answer,comment').eq('question_id', attempt.data.question_id).eq('user_id', context.userId).single();
    if (key.error || !key.data?.answer) throw new Error('Não há gabarito confirmado para comentar.');
    const alternatives = z.array(z.object({ label: z.string(), text: z.string() })).parse(question.data.alternatives);
    const { explainMistake } = await import('./study-explanation.server');
    const { GeminiApiError } = await import('./ai/gemini.server');
    try {
      const comment = await explainMistake({ statement: question.data.statement, alternatives, chosen: attempt.data.chosen, answer: key.data.answer, originalComment: key.data.comment });
      try {
        await supabaseAdmin.from('question_explanations').upsert(
          { question_id: attempt.data.question_id, chosen: attempt.data.chosen, user_id: context.userId, explanation: comment.explanation, visual: comment.visual, source_attempt_id: data.attemptId, updated_at: new Date().toISOString() },
          { onConflict: 'question_id,chosen' },
        );
      } catch { /* cache é best-effort: a explicação gerada vale mesmo sem persistir */ }
      return { ...comment, error: null, cached: false };
    } catch (error) {
      const accessStatus =
        error instanceof GeminiApiError && error.isAccessError ? error.status : null;
      if (accessStatus !== null) {
        await context.supabase.from('ai_access_state').upsert({ user_id: context.userId, blocked: true, status: accessStatus, reason: 'Comentário de questão indisponível', updated_at: new Date().toISOString() });
      }
      return { explanation: null, visual: null, error: 'Não foi possível gerar o comentário da IA agora. Sua resposta e o gabarito foram preservados.', cached: false };
    }
  });