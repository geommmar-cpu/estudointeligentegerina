import { createFileRoute } from '@tanstack/react-router';
export const Route=createFileRoute('/api/study')({server:{handlers:{POST:async({request})=>{const {handleProcessing}=await import('@/lib/study-processing.server');return handleProcessing(request);}}}});
