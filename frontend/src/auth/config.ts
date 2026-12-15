/** Where Supabase Auth is and its publishable key, which the backend serves at /config.json. */
export interface ClientConfig {
  authUrl: string;
  publishableKey: string;
}

/**
 * Loads the client settings. In local test mode the auth URL is a path, which is resolved against the page's own
 * address.
 */
export async function loadClientConfig(): Promise<ClientConfig> {
  const response = await fetch('/config.json', {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok)
    throw new Error(
      `Accountable could not load its settings (status ${response.status}).`,
    );
  const config = (await response.json()) as ClientConfig;
  return {
    authUrl: new URL(config.authUrl, window.location.href).href.replace(
      /\/$/,
      '',
    ),
    publishableKey: config.publishableKey,
  };
}
