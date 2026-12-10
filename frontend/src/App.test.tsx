import { QueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { dashboard } from './test/fixtures';
import { fakeApi } from './test/support';

describe('App', () => {
  it('creates a query client and renders the dashboard', async () => {
    fakeApi([
      { method: 'GET', path: '/dashboard', respond: () => dashboard() },
    ]);

    render(<App />);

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

    render(<App queryClient={queryClient} />);

    expect(
      await screen.findByRole('heading', { name: 'Sales, in focus' }),
    ).toBeInTheDocument();
  });
});
