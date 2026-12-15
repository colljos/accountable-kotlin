import { describe, expect, it, vi } from 'vitest';
import {
  api,
  ApiError,
  apiRequest,
  connectApiAuth,
  errorMessage,
  timeZone,
} from './client';

describe('API client', () => {
  it('uses the expected methods and paths and serializes request bodies', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
    const organization = {
      name: 'Northstar Labs',
      website: 'northstarlabs.com',
      industry: 'Technology',
      notes: '',
    };
    const contact = {
      name: 'Jamie Park',
      email: 'jamie@example.com',
      phone: '',
      jobTitle: 'Operations',
      organizationId: 1,
      status: 'CUSTOMER' as const,
    };
    const deal = {
      name: 'Platform expansion',
      organizationId: 1,
      mainContactId: 11,
      stage: 'PROPOSAL' as const,
      valueUsd: 24_000,
      probability: 50,
      closeDate: '2027-01-20',
    };
    const activity = {
      type: 'CALL' as const,
      description: 'Discussed next steps',
      occurredAt: '2026-12-10T09:00',
      followUpDate: null,
      completed: false,
      contactId: 11,
      dealId: null,
    };

    await api.organizations.list();
    await api.organizations.get(1);
    await api.organizations.create(organization);
    await api.organizations.update(1, organization);
    await api.organizations.remove(1);
    await api.contacts.list();
    await api.contacts.get(11);
    await api.contacts.create(contact);
    await api.contacts.update(11, contact);
    await api.contacts.remove(11);
    await api.deals.list();
    await api.deals.get(21);
    await api.deals.create(deal);
    await api.deals.update(21, deal);
    await api.deals.remove(21);
    await api.activities.create(activity);
    await api.activities.update(31, activity);
    await api.activities.setCompleted(31, true);
    await api.activities.remove(31);
    await api.pipeline.board();
    await api.pipeline.move(21, 'PROPOSAL', 0);
    await api.dashboard.get();

    expect(
      fetchMock.mock.calls.map(([url, init]) => [url, init?.method]),
    ).toEqual([
      ['/api/organizations', 'GET'],
      ['/api/organizations/1', 'GET'],
      ['/api/organizations', 'POST'],
      ['/api/organizations/1', 'PUT'],
      ['/api/organizations/1', 'DELETE'],
      ['/api/contacts', 'GET'],
      ['/api/contacts/11', 'GET'],
      ['/api/contacts', 'POST'],
      ['/api/contacts/11', 'PUT'],
      ['/api/contacts/11', 'DELETE'],
      ['/api/deals', 'GET'],
      ['/api/deals/21', 'GET'],
      ['/api/deals', 'POST'],
      ['/api/deals/21', 'PUT'],
      ['/api/deals/21', 'DELETE'],
      ['/api/activities', 'POST'],
      ['/api/activities/31', 'PUT'],
      ['/api/activities/31/completed', 'PUT'],
      ['/api/activities/31', 'DELETE'],
      ['/api/pipeline', 'GET'],
      ['/api/pipeline/moves', 'POST'],
      ['/api/dashboard', 'GET'],
    ]);
    expect(JSON.parse(String(fetchMock.mock.calls[2][1]?.body))).toEqual(
      organization,
    );
    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({
      Accept: 'application/json',
      'X-Time-Zone': timeZone(),
    });
    expect(fetchMock.mock.calls[2][1]?.headers).toEqual({
      Accept: 'application/json',
      'X-Time-Zone': timeZone(),
      'Content-Type': 'application/json',
    });
  });

  it('signs each request with the bearer token and the time zone', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      timeZone: 'America/New_York',
    } as Intl.ResolvedDateTimeFormatOptions);
    const disconnect = connectApiAuth({
      accessToken: async () => 'token-1',
      signedOut: vi.fn(),
    });

    await apiRequest('GET', '/dashboard');
    disconnect();
    await apiRequest('GET', '/dashboard');

    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
      Authorization: 'Bearer token-1',
      'X-Time-Zone': 'America/New_York',
    });
    expect(fetchMock.mock.calls[1][1]?.headers).not.toHaveProperty(
      'Authorization',
    );
  });

  it('signs the person out when the backend refuses their token', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ message: 'Sign in to continue.' }), {
            status: 401,
          }),
      ),
    );
    const signedOut = vi.fn();
    const disconnect = connectApiAuth({
      accessToken: async () => 'expired',
      signedOut,
    });

    await expect(api.dashboard.get()).rejects.toMatchObject({
      status: 401,
      message: 'Sign in to continue.',
    });
    expect(signedOut).toHaveBeenCalledOnce();
    disconnect();
  });

  it('keeps the newer session when an older one stops', () => {
    const older = connectApiAuth({
      accessToken: async () => 'older',
      signedOut: vi.fn(),
    });
    const newer = connectApiAuth({
      accessToken: async () => 'newer',
      signedOut: vi.fn(),
    });
    older();
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);

    return apiRequest('GET', '/dashboard').then(() => {
      expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
        Authorization: 'Bearer newer',
      });
      newer();
    });
  });

  it('preserves structured API errors and supplies fallback error messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              message: 'A deal still uses this contact.',
              fieldErrors: { name: 'Name is required.' },
              blockingDeals: [{ id: 21, name: 'Platform expansion' }],
            }),
            { status: 409 },
          ),
      ),
    );

    await expect(api.contacts.remove(11)).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      message: 'A deal still uses this contact.',
      fieldErrors: { name: 'Name is required.' },
      blockingDeals: [{ id: 21, name: 'Platform expansion' }],
    });
    expect(errorMessage(new ApiError(400, { message: 'Invalid input.' }))).toBe(
      'Invalid input.',
    );
    expect(errorMessage(new TypeError('fetch failed'))).toContain(
      'could not reach its server',
    );
    expect(errorMessage(new Error('unexpected'))).toBe(
      'Something went wrong. Try again.',
    );
  });

  it('falls back for unreadable error bodies and accepts empty success bodies', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('service unavailable', { status: 503 })),
    );
    await expect(api.dashboard.get()).rejects.toMatchObject({
      name: 'ApiError',
      status: 503,
      message: 'Something went wrong. Try again.',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 204 })),
    );
    await expect(api.activities.remove(31)).resolves.toBeUndefined();
  });
});
