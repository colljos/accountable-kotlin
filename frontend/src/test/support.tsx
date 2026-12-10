import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { AppRoutes } from '../App';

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

/** Renders the whole app, with its navigation, at the given address. */
export function renderApp(route = '/') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0 },
      mutations: { retry: false },
    },
  });
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { user, queryClient };
}
