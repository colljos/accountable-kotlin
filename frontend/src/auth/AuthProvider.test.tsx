import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { fakeAuthSession, TEST_PASSWORD, TEST_PERSON } from '../test/support';
import { AuthProvider, useAuth } from './AuthProvider';
import type { AuthSession } from './session';

function WhoIsSignedIn() {
  const { status, person, signIn, signOut } = useAuth();
  return (
    <div>
      <p>Status: {status}</p>
      <p>Person: {person ? `${person.name} <${person.email}>` : 'none'}</p>
      <button
        type="button"
        onClick={async () => {
          const result = await signIn(TEST_PERSON.email, TEST_PASSWORD);
          if (!result.ok) document.title = result.problem;
        }}
      >
        Sign in
      </button>
      <button type="button" onClick={() => void signOut()}>
        Sign out
      </button>
    </div>
  );
}

function renderProvider(connect: () => Promise<AuthSession>) {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider connect={connect}>
        <WhoIsSignedIn />
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { queryClient, user: userEvent.setup() };
}

describe('AuthProvider', () => {
  it('shows loading until it knows who is signed in, then gives their name and email', async () => {
    const { session } = fakeAuthSession();

    renderProvider(async () => session);

    expect(screen.getByText('Status: loading')).toBeInTheDocument();
    expect(await screen.findByText('Status: signedIn')).toBeInTheDocument();
    expect(
      screen.getByText('Person: Sam Lee <sam.lee@example.com>'),
    ).toBeInTheDocument();
  });

  it('is signed out when no one is, and signs in', async () => {
    const { session } = fakeAuthSession({ person: null });
    const { user } = renderProvider(async () => session);
    await screen.findByText('Status: signedOut');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Status: signedIn')).toBeInTheDocument();
  });

  it('tries to reach Supabase again when someone signs in after it failed', async () => {
    const { session } = fakeAuthSession({ person: null });
    const connect = vi
      .fn<() => Promise<AuthSession>>()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValue(session);
    const { user } = renderProvider(connect);
    await screen.findByText('Status: signedOut');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await vi.waitFor(() => expect(document.title).toBe('unreachable'));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Status: signedIn')).toBeInTheDocument();
    expect(connect).toHaveBeenCalledTimes(3);
  });

  it('signs out, and forgets the records it had loaded', async () => {
    const { session } = fakeAuthSession();
    const { queryClient, user } = renderProvider(async () => session);
    await screen.findByText('Status: signedIn');
    queryClient.setQueryData(['dashboard'], { cached: true });

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByText('Status: signedOut')).toBeInTheDocument();
    expect(session.signOut).toHaveBeenCalledOnce();
    expect(queryClient.getQueryData(['dashboard'])).toBeUndefined();
  });

  it('needs to be placed around anything that uses it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<WhoIsSignedIn />)).toThrow(
      'useAuth needs an AuthProvider around it.',
    );
  });
});
