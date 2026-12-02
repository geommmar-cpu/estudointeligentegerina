import { createFileRoute } from '@tanstack/react-router';
import { Questions } from '@/components/study/questions';
import { pageMeta } from '@/lib/study';
export const Route=createFileRoute('/simulados')({head:()=>pageMeta('Simulados','Crie simulados com questões da sua própria biblioteca.'),component:()=> <Questions mode="exam"/>});
