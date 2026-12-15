import type {
  Activity,
  ActivityInput,
  ApiErrorBody,
  Contact,
  ContactDeletion,
  ContactDetail,
  ContactInput,
  Dashboard,
  Deal,
  DealDeletion,
  DealDetail,
  DealInput,
  Organization,
  OrganizationDeletion,
  OrganizationDetail,
  OrganizationInput,
  PipelineBoard,
  Stage,
} from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;
  readonly blockingDeals: Deal[];

  constructor(status: number, body: Partial<ApiErrorBody> | undefined) {
    super(body?.message ?? 'Something went wrong. Try again.');
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = body?.fieldErrors ?? {};
    this.blockingDeals = body?.blockingDeals ?? [];
  }
}

/** Explains any failure in plain words, including the backend not running. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof TypeError)
    return 'Accountable could not reach its server. Check that it is running, then try again.';
  return 'Something went wrong. Try again.';
}

/** How the API client signs requests, given by the auth provider once it knows the session. */
export interface ApiAuth {
  accessToken: () => Promise<string | null>;
  /** Called when the backend refuses the token, so the app shows the sign-in screen. */
  signedOut: () => void;
}

// One page has one session, so the client keeps the auth provider's handle to it here.
let auth: ApiAuth | null = null;

/** Signs every request with this session. Returns a function that stops, unless another has taken over since. */
export function connectApiAuth(next: ApiAuth): () => void {
  auth = next;
  return () => {
    if (auth === next) auth = null;
  };
}

/** The browser's time zone, which the backend uses for today's date. */
export function timeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** Sends a request to the backend's API, signed with the person's token and their time zone. */
export async function apiRequest<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const current = auth;
  const token = await current?.accessToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Time-Zone': timeZone(),
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }
  if (response.status === 401) current?.signedOut();
  if (!response.ok)
    throw new ApiError(
      response.status,
      data as Partial<ApiErrorBody> | undefined,
    );
  return data as T;
}

export const api = {
  organizations: {
    list: () => apiRequest<Organization[]>('GET', '/organizations'),
    get: (id: number) =>
      apiRequest<OrganizationDetail>('GET', `/organizations/${id}`),
    create: (input: OrganizationInput) =>
      apiRequest<Organization>('POST', '/organizations', input),
    update: (id: number, input: OrganizationInput) =>
      apiRequest<Organization>('PUT', `/organizations/${id}`, input),
    remove: (id: number) =>
      apiRequest<OrganizationDeletion>('DELETE', `/organizations/${id}`),
  },
  contacts: {
    list: () => apiRequest<Contact[]>('GET', '/contacts'),
    get: (id: number) => apiRequest<ContactDetail>('GET', `/contacts/${id}`),
    create: (input: ContactInput) =>
      apiRequest<Contact>('POST', '/contacts', input),
    update: (id: number, input: ContactInput) =>
      apiRequest<Contact>('PUT', `/contacts/${id}`, input),
    remove: (id: number) =>
      apiRequest<ContactDeletion>('DELETE', `/contacts/${id}`),
  },
  deals: {
    list: () => apiRequest<Deal[]>('GET', '/deals'),
    get: (id: number) => apiRequest<DealDetail>('GET', `/deals/${id}`),
    create: (input: DealInput) => apiRequest<Deal>('POST', '/deals', input),
    update: (id: number, input: DealInput) =>
      apiRequest<Deal>('PUT', `/deals/${id}`, input),
    remove: (id: number) => apiRequest<DealDeletion>('DELETE', `/deals/${id}`),
  },
  activities: {
    create: (input: ActivityInput) =>
      apiRequest<Activity>('POST', '/activities', input),
    update: (id: number, input: ActivityInput) =>
      apiRequest<Activity>('PUT', `/activities/${id}`, input),
    setCompleted: (id: number, completed: boolean) =>
      apiRequest<Activity>('PUT', `/activities/${id}/completed`, { completed }),
    remove: (id: number) => apiRequest<void>('DELETE', `/activities/${id}`),
  },
  pipeline: {
    board: () => apiRequest<PipelineBoard>('GET', '/pipeline'),
    move: (dealId: number, stage: Stage, index: number) =>
      apiRequest<PipelineBoard>('POST', '/pipeline/moves', {
        dealId,
        stage,
        index,
      }),
  },
  dashboard: {
    get: () => apiRequest<Dashboard>('GET', '/dashboard'),
  },
};
