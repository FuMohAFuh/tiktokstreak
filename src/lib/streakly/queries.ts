import { queryOptions } from '@tanstack/react-query';
import { getWorkspace } from './workspace.functions';
export const workspaceQuery=()=>queryOptions({queryKey:['workspace'],queryFn:()=>getWorkspace(),staleTime:15000,refetchInterval:30000,refetchOnWindowFocus:true});