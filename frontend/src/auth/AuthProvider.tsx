import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { connectApiAuth } from '../api/client';
import {
  connectToSupabase,
  type AuthSession,
  type Person,
  type SignInResult,
} from './session';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

export interface Auth {
  status: AuthStatus;
  person: Person | null;
  signIn(email: string, password: string): Promise<SignInResult>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs an AuthProvider around it.');
  return auth;
}

interface AuthState {
  status: AuthStatus;
  person: Person | null;
}

const stateFor = (person: Person | null): AuthState => ({
  status: person ? 'signedIn' : 'signedOut',
  person,
});

interface AuthProviderProps {
  /** Connects to Supabase Auth. Tests pass a fake. */
  connect?: () => Promise<AuthSession>;
  /** A session already known, so the app shows at once. Tests use it to render signed in. */
  ready?: { session: AuthSession; person: Person | null };
  children: ReactNode;
}

/**
 * Knows who is signed in, and gives the API client their token. A 401 from the API, or the session ending, signs
 * the person out, and the cached records go with them.
 */
export function AuthProvider({
  connect = connectToSupabase,
  ready,
  children,
}: AuthProviderProps) {
  const queryClient = useQueryClient();
  const sessionRef = useRef<AuthSession | null>(null);
  const stopListening = useRef<() => void>(() => {});
  const [state, setState] = useState<AuthState>(() =>
    ready ? stateFor(ready.person) : { status: 'loading', person: null },
  );

  const show = useCallback(
    (person: Person | null) => {
      if (!person) queryClient.clear();
      setState(stateFor(person));
    },
    [queryClient],
  );

  // The API client must have the session before any page asks for records, so this runs as soon as it is known.
  const attach = useCallback(
    (session: AuthSession) => {
      sessionRef.current = session;
      stopListening.current();
      stopListening.current = session.onChange(show);
      return connectApiAuth({
        accessToken: () => session.accessToken(),
        signedOut: () => {
          void session.signOut();
          show(null);
        },
      });
    },
    [show],
  );

  const readySession = ready?.session;

  // Layout effects run before any page's effects, so the pages' first requests already carry the token.
  useLayoutEffect(() => {
    if (!readySession) return;
    const disconnect = attach(readySession);
    return () => {
      disconnect();
      stopListening.current();
    };
  }, [attach, readySession]);

  useEffect(() => {
    if (readySession) return;
    let active = true;
    let disconnect = () => {};
    connect()
      .then(async (session) => {
        if (!active) return;
        disconnect = attach(session);
        const person = await session.person();
        if (active) show(person);
      })
      .catch(() => {
        if (active) show(null);
      });
    return () => {
      active = false;
      disconnect();
      stopListening.current();
    };
  }, [attach, connect, readySession, show]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      let session = sessionRef.current;
      if (!session) {
        try {
          session = await connect();
        } catch {
          return { ok: false, problem: 'unreachable' };
        }
        attach(session);
      }
      const result = await session.signIn(email, password);
      if (result.ok) show(result.person);
      return result;
    },
    [attach, connect, show],
  );

  const signOut = useCallback(async () => {
    await sessionRef.current?.signOut();
    show(null);
  }, [show]);

  const auth = useMemo(
    () => ({ ...state, signIn, signOut }),
    [state, signIn, signOut],
  );
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}
