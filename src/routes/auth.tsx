import { createFileRoute } from '@tanstack/react-router';
import { Auth } from '@/components/study/auth';
import { pageMeta } from '@/lib/study';
export const Route=createFileRoute('/auth')({head:()=>pageMeta('Minha conta','Acesse sua conta no Estuda Inteligente.'),component:()=> <Auth/>});
