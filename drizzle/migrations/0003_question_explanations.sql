CREATE TABLE public.question_explanations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  chosen text NOT NULL,
  explanation text NOT NULL,
  visual jsonb,
  source_attempt_id uuid REFERENCES public.attempts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (question_id, chosen)
);

GRANT SELECT, INSERT, UPDATE ON public.question_explanations TO authenticated;
GRANT ALL ON public.question_explanations TO service_role;
ALTER TABLE public.question_explanations ENABLE ROW LEVEL SECURITY;

CREATE POLICY own_explanations_select ON public.question_explanations TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY own_explanations_insert ON public.question_explanations FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.questions q WHERE q.id = question_id AND q.user_id = auth.uid()));
CREATE POLICY own_explanations_update ON public.question_explanations FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE INDEX explanations_owner ON public.question_explanations(user_id);
