import { createFileRoute } from '@tanstack/react-router';
import { Questions } from '@/components/study/questions';
import { pageMeta } from '@/lib/study';
export const Route=createFileRoute('/caderno')({head:()=>pageMeta('Caderno de erros','Retome questões erradas e acompanhe suas tentativas de revisão.'),component:()=> <Questions mode="errors"/>});
