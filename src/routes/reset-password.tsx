import { createFileRoute } from '@tanstack/react-router';
import { ResetPassword } from '@/components/study/auth';
import { pageMeta } from '@/lib/study';
export const Route=createFileRoute('/reset-password')({head:()=>pageMeta('Redefinir senha','Crie uma nova senha para sua conta Estuda Inteligente.'),component:()=> <ResetPassword/>});
