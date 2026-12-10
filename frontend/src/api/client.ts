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

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers:
      body === undefined
        ? { Accept: 'application/json' }
        : { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }
  if (!response.ok)
    throw new ApiError(
      response.status,
      data as Partial<ApiErrorBody> | undefined,
    );
  return data as T;
}

export const api = {
  organizations: {
    list: () => request<Organization[]>('GET', '/organizations'),
    get: (id: number) =>
      request<OrganizationDetail>('GET', `/organizations/${id}`),
    create: (input: OrganizationInput) =>
      request<Organization>('POST', '/organizations', input),
    update: (id: number, input: OrganizationInput) =>
      request<Organization>('PUT', `/organizations/${id}`, input),
    remove: (id: number) =>
      request<OrganizationDeletion>('DELETE', `/organizations/${id}`),
  },
  contacts: {
    list: () => request<Contact[]>('GET', '/contacts'),
    get: (id: number) => request<ContactDetail>('GET', `/contacts/${id}`),
    create: (input: ContactInput) =>
      request<Contact>('POST', '/contacts', input),
    update: (id: number, input: ContactInput) =>
      request<Contact>('PUT', `/contacts/${id}`, input),
    remove: (id: number) =>
      request<ContactDeletion>('DELETE', `/contacts/${id}`),
  },
  deals: {
    list: () => request<Deal[]>('GET', '/deals'),
    get: (id: number) => request<DealDetail>('GET', `/deals/${id}`),
    create: (input: DealInput) => request<Deal>('POST', '/deals', input),
    update: (id: number, input: DealInput) =>
      request<Deal>('PUT', `/deals/${id}`, input),
    remove: (id: number) => request<DealDeletion>('DELETE', `/deals/${id}`),
  },
  activities: {
    create: (input: ActivityInput) =>
      request<Activity>('POST', '/activities', input),
    update: (id: number, input: ActivityInput) =>
      request<Activity>('PUT', `/activities/${id}`, input),
    setCompleted: (id: number, completed: boolean) =>
      request<Activity>('PUT', `/activities/${id}/completed`, { completed }),
    remove: (id: number) => request<void>('DELETE', `/activities/${id}`),
  },
  pipeline: {
    board: () => request<PipelineBoard>('GET', '/pipeline'),
    move: (dealId: number, stage: Stage, index: number) =>
      request<PipelineBoard>('POST', '/pipeline/moves', {
        dealId,
        stage,
        index,
      }),
  },
  dashboard: {
    get: () => request<Dashboard>('GET', '/dashboard'),
  },
};
