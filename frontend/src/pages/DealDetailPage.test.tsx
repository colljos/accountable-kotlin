import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { contacts, dealTimeline, deals, organizations } from '../test/fixtures';
import { detailValue, fakeApi, renderApp } from '../test/support';

describe('Deal detail', () => {
  it('shows its relationships, forecast and timeline and explains deletion', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/deals/21',
        respond: () => ({
          deal: deals[0],
          organization: organizations[0],
          mainContact: contacts[0],
          timeline: dealTimeline,
        }),
      },
    ]);
    const { user } = renderApp('/deals/21');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Analytics platform expansion',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Northstar Labs · Jamie Park')).toBeInTheDocument();
    expect(screen.getByText('$28,000')).toBeInTheDocument();
    expect(screen.getByText('$14,000')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Northstar Labs' }),
    ).toHaveAttribute('href', '/organizations/1');
    expect(
      screen.getByText('Moved from Proposal to Negotiation'),
    ).toBeInTheDocument();
    expect(detailValue('Added by')).toHaveTextContent('Sample data');
    expect(
      screen.getByText('Sent route optimisation results.').closest('li'),
    ).toHaveTextContent('Added by Sam Lee');

    await user.click(
      screen.getByRole('button', {
        name: 'Delete Analytics platform expansion',
      }),
    );

    expect(
      screen.getByRole('dialog', {
        name: 'Delete Analytics platform expansion?',
      }),
    ).toHaveTextContent(
      'Its 1 activity and 1 stage change will also be deleted.',
    );
  });

  it('marks an overdue open deal and handles missing relationships', async () => {
    const overdueDeal = { ...deals[0], overdue: true, organizationId: null };
    fakeApi([
      {
        method: 'GET',
        path: '/deals/21',
        respond: () => ({
          deal: overdueDeal,
          organization: null,
          mainContact: null,
          timeline: [],
        }),
      },
    ]);
    renderApp('/deals/21');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Analytics platform expansion',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('No organization or main contact'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Past its expected close date'),
    ).toBeInTheDocument();
    expect(screen.getByText('No activity yet')).toBeInTheDocument();
  });
});
