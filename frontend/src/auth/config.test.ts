import { describe, expect, it, vi } from 'vitest';
import { loadClientConfig } from './config';

function serveConfig(body: unknown, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('loadClientConfig', () => {
  it('reads /config.json and keeps a full Supabase address', async () => {
    const fetchMock = serveConfig({
      authUrl: 'https://abcdefgh.supabase.co/auth/v1',
      publishableKey: 'sb_publishable_example',
    });

    await expect(loadClientConfig()).resolves.toEqual({
      authUrl: 'https://abcdefgh.supabase.co/auth/v1',
      publishableKey: 'sb_publishable_example',
    });
    expect(fetchMock.mock.calls[0][0]).toBe('/config.json');
  });

  it("resolves local test mode's path against the page's own address", async () => {
    serveConfig({ authUrl: '/auth/v1', publishableKey: 'local-test-mode' });

    const config = await loadClientConfig();

    expect(config.authUrl).toBe(`${window.location.origin}/auth/v1`);
  });

  it('fails when the settings cannot be loaded', async () => {
    serveConfig({ message: 'Not found' }, 404);

    await expect(loadClientConfig()).rejects.toThrow(
      'Accountable could not load its settings (status 404).',
    );
  });
});
