import { useQuery } from '@tanstack/react-query';
import { apiRequest } from './client';

export interface OrganizationMatch {
  id: number;
  name: string;
}

/** A contact or deal, with its organization's name, or null when it has none. */
export interface RecordMatch {
  id: number;
  name: string;
  organizationName: string | null;
}

/** Up to five of each type, sorted by name from A to Z. */
export interface SearchResults {
  organizations: OrganizationMatch[];
  contacts: RecordMatch[];
  deals: RecordMatch[];
}

/** The longest text the backend searches for. */
export const SEARCH_MAX_LENGTH = 100;

/** Finds the organizations, contacts and deals whose name contains the text, in any case. */
export function searchRecords(text: string): Promise<SearchResults> {
  return apiRequest<SearchResults>(
    'GET',
    `/search?q=${encodeURIComponent(text)}`,
  );
}

/** The results for text that is already trimmed. Blank text sends no request. */
export const useSearch = (text: string) =>
  useQuery({
    queryKey: ['search', text],
    queryFn: () => searchRecords(text),
    enabled: text !== '',
  });
