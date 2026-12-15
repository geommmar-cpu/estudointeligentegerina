CREATE TABLE public.flashcard_search_hits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  level text NOT NULL CHECK (level IN ('Direta', 'Relacionada', 'Contextual')),
  score integer NOT NULL DEFAULT 0,
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, question_id)
);

GRANT SELECT, INSERT, UPDATE ON public.flashcard_search_hits TO authenticated;
GRANT ALL ON public.flashcard_search_hits TO service_role;
ALTER TABLE public.flashcard_search_hits ENABLE ROW LEVEL SECURITY;

CREATE POLICY own_search_hits_select ON public.flashcard_search_hits TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY own_search_hits_insert ON public.flashcard_search_hits FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.questions q WHERE q.id = question_id AND q.user_id = auth.uid()));
CREATE POLICY own_search_hits_update ON public.flashcard_search_hits FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE INDEX search_hits_owner ON public.flashcard_search_hits(user_id);
CREATE INDEX search_hits_created ON public.flashcard_search_hits(user_id, created_at DESC);
