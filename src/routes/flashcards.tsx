import { createFileRoute } from '@tanstack/react-router';
import { Flashcards } from '@/components/study/flashcards';
import { pageMeta } from '@/lib/study';
export const Route=createFileRoute('/flashcards')({head:()=>pageMeta('Meus flashcards','Cadastre e organize seus flashcards por matéria e assunto.'),component:()=> <Flashcards/>});
