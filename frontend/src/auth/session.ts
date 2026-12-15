import {
  AuthClient,
  isAuthApiError,
  isAuthRetryableFetchError,
  type SupportedStorage,
  type User,
} from '@supabase/auth-js';
import { loadClientConfig, type ClientConfig } from './config';

/** The signed-in person, shown by their display name, or by their email when no name is set. */
export interface Person {
  name: string;
  email: string;
}

export type SignInProblem = 'wrongCredentials' | 'unreachable' | 'unknown';

export type SignInResult =
  { ok: true; person: Person } | { ok: false; problem: SignInProblem };

/** A signed-in session with Supabase Auth, or the lack of one. The app uses only this, so tests can fake it. */
export interface AuthSession {
  person(): Promise<Person | null>;
  /** The current access token, refreshed first if it has run out, or null when signed out. */
  accessToken(): Promise<string | null>;
  signIn(email: string, password: string): Promise<SignInResult>;
  signOut(): Promise<void>;
  /** Calls back when someone signs in or out, or the session ends. Returns a function that stops it. */
  onChange(listener: (person: Person | null) => void): () => void;
}

export function personFrom(
  user: Pick<User, 'email' | 'user_metadata'>,
): Person {
  const email = user.email ?? '';
  const displayName: unknown = user.user_metadata?.display_name;
  const name = typeof displayName === 'string' ? displayName.trim() : '';
  return { name: name || email, email };
}

function problemOf(error: unknown): SignInProblem {
  if (isAuthRetryableFetchError(error)) return 'unreachable';
  if (isAuthApiError(error) && error.code === 'invalid_credentials')
    return 'wrongCredentials';
  return 'unknown';
}

const STORAGE_KEY = 'accountable-auth';

export function createAuthSession(
  config: ClientConfig,
  storage?: SupportedStorage,
): AuthSession {
  const client = new AuthClient({
    url: config.authUrl,
    headers: { apikey: config.publishableKey },
    storageKey: STORAGE_KEY,
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  });

  return {
    async person() {
      const { data } = await client.getSession();
      return data.session ? personFrom(data.session.user) : null;
    },
    async accessToken() {
      const { data } = await client.getSession();
      return data.session?.access_token ?? null;
    },
    async signIn(email, password) {
      try {
        const { data, error } = await client.signInWithPassword({
          email,
          password,
        });
        if (error) return { ok: false, problem: problemOf(error) };
        return { ok: true, person: personFrom(data.user) };
      } catch (error) {
        return { ok: false, problem: problemOf(error) };
      }
    },
    async signOut() {
      // Ends this browser's session only, not the person's sessions elsewhere.
      await client.signOut({ scope: 'local' });
    },
    onChange(listener) {
      const { data } = client.onAuthStateChange((_event, session) => {
        listener(session ? personFrom(session.user) : null);
      });
      return () => data.subscription.unsubscribe();
    },
  };
}

let connection: Promise<AuthSession> | null = null;

/** Loads the client settings once and connects to Supabase Auth, trying again next time if that failed. */
export function connectToSupabase(): Promise<AuthSession> {
  connection ??= loadClientConfig()
    .then((config) => createAuthSession(config))
    .catch((error: unknown) => {
      connection = null;
      throw error;
    });
  return connection;
}
