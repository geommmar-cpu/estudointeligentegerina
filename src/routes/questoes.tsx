import { createFileRoute } from '@tanstack/react-router';
import { Questions } from '@/components/study/questions';
import { pageMeta } from '@/lib/study';
export const Route=createFileRoute('/questoes')({head:()=>pageMeta('Banco de questões','Encontre questões relacionadas aos conceitos dos seus flashcards.'),component:()=> <Questions/>});
