import { useQuery } from '@tanstack/react-query';
import { useSession } from './shell';
import { studyQuery,emptyStudy } from '@/lib/study-query';
export function useStudy(){const {user,ready}=useSession();const query=useQuery({...studyQuery,enabled:!!user&&ready});return {...query,data:query.data??emptyStudy,user};}
