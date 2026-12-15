import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthProvider';
import type { SignInProblem } from '../auth/session';
import './SignInPage.css';

const MESSAGES: Record<SignInProblem, string> = {
  wrongCredentials: 'Wrong email or password.',
  unreachable:
    "Accountable can't reach Supabase to sign you in. Check your connection, then try again.",
  unknown: 'Something went wrong while signing in. Try again.',
};

/** Shows in place of every page while no one is signed in. The address stays, so that page opens after sign-in. */
export function SignInPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<SignInProblem | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    const result = await signIn(email.trim(), password);
    // Once signed in, the page replaces this screen, so there is nothing left to update.
    if (!result.ok) {
      setProblem(result.problem);
      setBusy(false);
    }
  }

  return (
    <main className="sign-in">
      <div className="sign-in-brand">
        <span className="brand-mark" aria-hidden="true">
          a
        </span>
        Accountable
      </div>
      <form
        className="sign-in-panel"
        aria-labelledby="sign-in-title"
        onSubmit={submit}
      >
        <h1 id="sign-in-title">Sign in</h1>
        {problem && (
          <p className="form-error" role="alert">
            {MESSAGES[problem]}
          </p>
        )}
        <div className="field">
          <label htmlFor="sign-in-email">Email</label>
          <input
            id="sign-in-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="sign-in-password">Password</label>
          <input
            id="sign-in-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <button type="submit" className="button sign-in-button" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
