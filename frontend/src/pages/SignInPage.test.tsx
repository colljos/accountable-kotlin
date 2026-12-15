import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { SignInResult } from '../auth/session';
import {
  fakeAuthSession,
  renderWithProviders,
  TEST_PERSON,
} from '../test/support';
import { SignInPage } from './SignInPage';

function renderSignIn(
  answer?: (email: string, password: string) => SignInResult,
) {
  const { session } = fakeAuthSession({ person: null, signIn: answer });
  return renderWithProviders(<SignInPage />, { person: null, session });
}

describe('SignInPage', () => {
  it('asks for an email and a password under the Accountable name', () => {
    renderSignIn();

    expect(screen.getByText('Accountable')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'type',
      'password',
    );
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('says only that the email or password is wrong, not which', async () => {
    const { user, session } = renderSignIn();

    await user.type(screen.getByLabelText('Email'), ` ${TEST_PERSON.email} `);
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Wrong email or password.',
    );
    expect(session.signIn).toHaveBeenCalledWith(
      TEST_PERSON.email,
      'wrong-password',
    );
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it("says when Supabase can't be reached and asks to try again", async () => {
    const { user } = renderSignIn(() => ({
      ok: false,
      problem: 'unreachable',
    }));

    await user.type(screen.getByLabelText('Email'), TEST_PERSON.email);
    await user.type(screen.getByLabelText('Password'), 'any-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Accountable can't reach Supabase to sign you in. Check your connection, then try again.",
    );
  });

  it('explains any other failure in plain words', async () => {
    const { user } = renderSignIn(() => ({ ok: false, problem: 'unknown' }));

    await user.type(screen.getByLabelText('Email'), TEST_PERSON.email);
    await user.type(screen.getByLabelText('Password'), 'any-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong while signing in. Try again.',
    );
  });
});
