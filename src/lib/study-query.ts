import { queryOptions } from '@tanstack/react-query';
import { loadStudy } from './study.functions';
export const studyQuery=queryOptions({queryKey:['study'],queryFn:()=>loadStudy(),staleTime:30000});
export const emptyStudy={cards:[],questions:[],imports:[],attempts:[],notebook:[]};
export type StudyData=Awaited<ReturnType<typeof loadStudy>>;
