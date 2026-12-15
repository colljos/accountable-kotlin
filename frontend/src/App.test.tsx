import { QueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { dashboard, dealTimeline, deals, pipelineBoard } from './test/fixtures';
import {
  fakeApi,
  fakeAuthSession,
  renderApp,
  reply,
  TEST_PASSWORD,
  TEST_PERSON,
} from './test/support';

const signedIn = async () => fakeAuthSession().session;

describe('App', () => {
  it('creates a query client and renders the dashboard', async () => {
    fakeApi([
      { method: 'GET', path: '/dashboard', respond: () => dashboard() },
    ]);

    render(<App connect={signedIn} />);

    expect(
      await screen.findByRole('heading', { name: 'Sales, in focus' }),
    ).toBeInTheDocument();
  });

  it('uses a supplied query client', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    fakeApi([
      { method: 'GET', path: '/dashboard', respond: () => dashboard() },
    ]);

    render(<App queryClient={queryClient} connect={signedIn} />);

    expect(
      await screen.findByRole('heading', { name: 'Sales, in focus' }),
    ).toBeInTheDocument();
  });

  it('shows the sign-in screen when Supabase cannot be reached', async () => {
    render(<App connect={() => Promise.reject(new TypeError('offline'))} />);

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument();
  });

  it.each(['/', '/deals/1', '/pipeline'])(
    'shows the sign-in screen at %s when signed out, and asks for no records',
    (route) => {
      const api = fakeApi([]);

      renderApp(route, { person: null });

      expect(
        screen.getByRole('heading', { name: 'Sign in' }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
      expect(api.calls).toEqual([]);
    },
  );

  it('opens the page that was asked for once the person signs in', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/deals/22',
        respond: () => ({
          deal: deals[1],
          organization: null,
          mainContact: null,
          timeline: dealTimeline,
        }),
      },
      { method: 'GET', path: '/pipeline', respond: () => pipelineBoard() },
    ]);
    const { user } = renderApp('/deals/22', { person: null });

    await user.type(screen.getByLabelText('Email'), TEST_PERSON.email);
    await user.type(screen.getByLabelText('Password'), TEST_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByRole('heading', { name: 'Route planning rollout' }),
    ).toBeInTheDocument();
  });

  it('shows the sign-in screen when the backend refuses the token', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/dashboard',
        respond: () => reply(401, { message: 'Sign in to continue.' }),
      },
    ]);
    const { session } = renderApp('/');

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument();
    expect(session.signOut).toHaveBeenCalled();
  });

  it('shows the sign-in screen when the session ends', async () => {
    fakeApi([
      { method: 'GET', path: '/dashboard', respond: () => dashboard() },
    ]);
    const { session, end } = fakeAuthSession();
    renderApp('/', { session });
    await screen.findByRole('heading', { name: 'Sales, in focus' });

    end();

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument();
  });
});
