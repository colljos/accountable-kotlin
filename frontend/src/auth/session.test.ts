import type { SupportedStorage } from '@supabase/auth-js';
import { describe, expect, it, vi } from 'vitest';
import { connectToSupabase, createAuthSession, personFrom } from './session';

const AUTH_URL = 'http://localhost/auth/v1';

function memoryStorage(): SupportedStorage {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const signedInBody = {
  access_token: 'access-1',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  refresh_token: 'refresh-1',
  user: {
    id: '00000000-0000-4000-8000-00000000a11e',
    aud: 'authenticated',
    email: 'test.user@example.com',
    user_metadata: { display_name: 'Test User' },
    app_metadata: {},
    created_at: '2026-12-01T00:00:00Z',
  },
};

/** Answers as Supabase Auth, or the local stand-in, does. */
function fakeSupabase(password = 'accountable-test') {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    if (url.startsWith(`${AUTH_URL}/token?grant_type=password`)) {
      const body = JSON.parse(String(init?.body));
      return body.password === password
        ? json(signedInBody)
        : json(
            {
              code: 400,
              error_code: 'invalid_credentials',
              msg: 'Invalid login credentials',
            },
            400,
          );
    }
    if (url.startsWith(`${AUTH_URL}/logout`))
      return new Response(null, { status: 204 });
    return json({ msg: `Unexpected ${url}` }, 500);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const connect = () =>
  createAuthSession(
    { authUrl: AUTH_URL, publishableKey: 'sb_publishable_example' },
    memoryStorage(),
  );

describe('personFrom', () => {
  it('shows a person by their display name, or by their email when it is blank', () => {
    const email = 'sam.lee@example.com';

    expect(
      personFrom({ email, user_metadata: { display_name: ' Sam Lee ' } }),
    ).toEqual({ name: 'Sam Lee', email });
    expect(personFrom({ email, user_metadata: { display_name: ' ' } })).toEqual(
      { name: email, email },
    );
    expect(personFrom({ email, user_metadata: {} })).toEqual({
      name: email,
      email,
    });
  });
});

describe('createAuthSession', () => {
  it('signs in with the publishable key and gives the person and their token', async () => {
    const fetchMock = fakeSupabase();
    const session = connect();
    const changes: unknown[] = [];
    const stop = session.onChange((person) => changes.push(person));

    const result = await session.signIn(
      'test.user@example.com',
      'accountable-test',
    );

    const person = { name: 'Test User', email: 'test.user@example.com' };
    expect(result).toEqual({ ok: true, person });
    await expect(session.person()).resolves.toEqual(person);
    await expect(session.accessToken()).resolves.toBe('access-1');
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get('apikey')).toBe(
      'sb_publishable_example',
    );
    await vi.waitFor(() => expect(changes).toContainEqual(person));
    stop();
  });

  it('reports a wrong email or password without saying which', async () => {
    fakeSupabase();

    const result = await connect().signIn(
      'test.user@example.com',
      'wrong-password',
    );

    expect(result).toEqual({ ok: false, problem: 'wrongCredentials' });
  });

  it("reports that Supabase can't be reached when the network fails", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );

    const result = await connect().signIn(
      'test.user@example.com',
      'accountable-test',
    );

    expect(result).toEqual({ ok: false, problem: 'unreachable' });
  });

  it('signs out of this browser only', async () => {
    const fetchMock = fakeSupabase();
    const session = connect();
    await session.signIn('test.user@example.com', 'accountable-test');

    await session.signOut();

    await expect(session.person()).resolves.toBeNull();
    await expect(session.accessToken()).resolves.toBeNull();
    expect(String(fetchMock.mock.calls.at(-1)?.[0])).toBe(
      `${AUTH_URL}/logout?scope=local`,
    );
  });
});

describe('connectToSupabase', () => {
  it('loads the client settings once, and again after a failure', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('Unavailable', { status: 503 }))
      .mockImplementation(async () =>
        json({ authUrl: '/auth/v1', publishableKey: 'local-test-mode' }),
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(connectToSupabase()).rejects.toThrow('status 503');
    const session = await connectToSupabase();

    expect(await connectToSupabase()).toBe(session);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
