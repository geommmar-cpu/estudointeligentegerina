import { createFileRoute } from '@tanstack/react-router';
import { Imports } from '@/components/study/imports';
import { pageMeta } from '@/lib/study';
export const Route=createFileRoute('/importar')({head:()=>pageMeta('Importar PDFs','Importe e revise questões dos seus PDFs do TEC Concursos.'),component:()=> <Imports/>});
