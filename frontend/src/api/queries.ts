import {
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from './client';

export const queryKeys = {
  organizations: ['organizations'] as const,
  organization: (id: number) => ['organizations', id] as const,
  contacts: ['contacts'] as const,
  contact: (id: number) => ['contacts', id] as const,
  deals: ['deals'] as const,
  deal: (id: number) => ['deals', id] as const,
  pipeline: ['pipeline'] as const,
  dashboard: ['dashboard'] as const,
};

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 1, refetchOnWindowFocus: true, staleTime: 5_000 },
      mutations: { retry: false },
    },
  });
}

export const useOrganizations = () =>
  useQuery({
    queryKey: queryKeys.organizations,
    queryFn: api.organizations.list,
  });
export const useOrganization = (id: number) =>
  useQuery({
    queryKey: queryKeys.organization(id),
    queryFn: () => api.organizations.get(id),
  });
export const useContacts = () =>
  useQuery({ queryKey: queryKeys.contacts, queryFn: api.contacts.list });
export const useContact = (id: number) =>
  useQuery({
    queryKey: queryKeys.contact(id),
    queryFn: () => api.contacts.get(id),
  });
export const useDeals = () =>
  useQuery({ queryKey: queryKeys.deals, queryFn: api.deals.list });
export const useDeal = (id: number) =>
  useQuery({ queryKey: queryKeys.deal(id), queryFn: () => api.deals.get(id) });
export const usePipeline = () =>
  useQuery({ queryKey: queryKeys.pipeline, queryFn: api.pipeline.board });
export const useDashboard = () =>
  useQuery({ queryKey: queryKeys.dashboard, queryFn: api.dashboard.get });

/**
 * Runs a change and then refreshes every screen's data, so tables, timelines, the board and the dashboard
 * always match what is saved.
 */
export function useSaveMutation<TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>,
  { excludeQueryKey }: { excludeQueryKey?: readonly unknown[] } = {},
) {
  const queryClient = useQueryClient();
  const isExcluded = (queryKey: readonly unknown[]) =>
    excludeQueryKey?.length === queryKey.length &&
    excludeQueryKey.every((part, index) => part === queryKey[index]);
  return useMutation({
    mutationFn,
    onSuccess: () => {
      // Not awaited, so callers can close dialogs or leave a deleted record's page straight away.
      if (excludeQueryKey) {
        void queryClient.invalidateQueries({
          queryKey: excludeQueryKey,
          exact: true,
          refetchType: 'none',
        });
      }
      void queryClient.invalidateQueries({
        predicate: (query) => !isExcluded(query.queryKey),
      });
    },
  });
}
