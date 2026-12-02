import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/study/dashboard';
import { pageMeta } from '@/lib/study';
export const Route=createFileRoute('/')({head:()=>pageMeta('Visão geral','Acompanhe sua preparação para concursos, seus flashcards e seu desempenho.'),component:()=> <Dashboard/>});
