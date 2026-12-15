import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../auth/AuthProvider';
import type { AuthSession, Person, SignInResult } from '../auth/session';

interface Reply {
  reply: true;
  status: number;
  body?: unknown;
}

/** A response with a status other than 200, for example a validation error. */
export const reply = (status: number, body?: unknown): Reply => ({
  reply: true,
  status,
  body,
});

export interface FakeRoute {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string | RegExp;
  respond: (body: unknown, match: RegExpMatchArray) => unknown;
}

export interface ApiCall {
  method: string;
  path: string;
  body: unknown;
}

/** Replaces fetch with a fake backend. Routes are matched in order against the path after /api. */
export function fakeApi(routes: FakeRoute[]) {
  const calls: ApiCall[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input).replace(/^\/api/, '');
      const method = init?.method ?? 'GET';
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ method, path, body });
      for (const route of routes) {
        if (route.method !== method) continue;
        const match =
          typeof route.path === 'string'
            ? route.path === path
              ? ([path] as RegExpMatchArray)
              : null
            : path.match(route.path);
        if (!match) continue;
        const result = route.respond(body, match);
        const { status, body: responseBody } =
          result && typeof result === 'object' && 'reply' in result
            ? (result as Reply)
            : { status: 200, body: result };
        return new Response(
          responseBody === undefined ? null : JSON.stringify(responseBody),
          {
            status,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }
      return new Response(
        JSON.stringify({ message: `No fake response for ${method} ${path}` }),
        { status: 500 },
      );
    }),
  );
  return {
    calls,
    callsTo: (method: string, path: string) =>
      calls.filter((call) => call.method === method && call.path === path),
  };
}

/** The value shown next to a label in a record's details. */
export function detailValue(label: string) {
  return screen.getByText(label, { selector: 'dt' }).nextElementSibling;
}

/** The person the tests are signed in as, unless a test says otherwise. */
export const TEST_PERSON: Person = {
  name: 'Sam Lee',
  email: 'sam.lee@example.com',
};

export const TEST_PASSWORD = 'correct-password';

/**
 * A session that needs no network. Signing in works for the test person's email with TEST_PASSWORD, unless the
 * test gives its own answer. `end` ends the session, as Supabase does when it runs out.
 */
export function fakeAuthSession({
  person = TEST_PERSON,
  signIn,
}: {
  person?: Person | null;
  signIn?: (email: string, password: string) => SignInResult;
} = {}) {
  let current = person;
  const listeners = new Set<(person: Person | null) => void>();
  const answer =
    signIn ??
    ((email: string, password: string): SignInResult =>
      email === TEST_PERSON.email && password === TEST_PASSWORD
        ? { ok: true, person: TEST_PERSON }
        : { ok: false, problem: 'wrongCredentials' });
  const session = {
    person: async () => current,
    accessToken: async () => (current ? 'test-token' : null),
    signIn: vi.fn(async (email: string, password: string) => {
      const result = answer(email, password);
      if (result.ok) current = result.person;
      return result;
    }),
    signOut: vi.fn(async () => {
      current = null;
    }),
    onChange: (listener: (person: Person | null) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  } satisfies AuthSession;
  const end = () => {
    current = null;
    listeners.forEach((listener) => listener(null));
  };
  return { session, end };
}

interface RenderOptions {
  /** Who is signed in; null renders signed out. */
  person?: Person | null;
  route?: string;
  session?: AuthSession;
}

/** Renders inside the app's providers and a router, signed in as the test person unless told otherwise. */
export function renderWithProviders(
  ui: ReactElement,
  { person = TEST_PERSON, route = '/', session }: RenderOptions = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0 },
      mutations: { retry: false },
    },
  });
  const user = userEvent.setup();
  const auth = session ?? fakeAuthSession({ person }).session;
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider ready={{ session: auth, person }}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { user, queryClient, session: auth };
}

/** Renders the whole app, with its navigation, at the given address. */
export function renderApp(
  route = '/',
  options: Omit<RenderOptions, 'route'> = {},
) {
  return renderWithProviders(<AppRoutes />, { ...options, route });
}
