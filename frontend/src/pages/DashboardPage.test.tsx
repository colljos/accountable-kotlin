import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { dashboard } from '../test/fixtures';
import { fakeApi, renderApp, reply } from '../test/support';

describe('Dashboard', () => {
  it('shows the headline figures, charts, funnel, follow-ups and recent activity', async () => {
    fakeApi([
      { method: 'GET', path: '/dashboard', respond: () => dashboard() },
    ]);
    renderApp('/');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sales, in focus' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Wednesday, December 9, 2026')).toBeInTheDocument();
    expect(screen.getByText('December 2026')).toBeInTheDocument();
    expect(screen.getByTestId('open-pipeline')).toHaveTextContent('$286,000');
    expect(screen.getByTestId('expected-revenue')).toHaveTextContent(
      '$106,500',
    );
    expect(screen.getByTestId('won-this-month')).toHaveTextContent('$38,400');
    expect(screen.getByTestId('open-follow-ups')).toHaveTextContent('2 open');
    expect(screen.getByText('↑ 18% from Nov')).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: /Line chart of revenue won and deals won/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Bar chart of deal value by stage' }),
    ).toBeInTheDocument();

    const funnel = within(
      screen.getByRole('list', { name: 'Sales funnel' }),
    ).getAllByRole('listitem');
    expect(funnel.map((step) => step.getAttribute('aria-label'))).toEqual([
      'New, $70,000, 10% probability, 4 open deals',
      'Qualified, $92,000, 25% probability, 4 open deals',
      'Proposal, $66,000, 50% probability, 3 open deals',
      'Negotiation, $58,000, 75% probability, 3 open deals',
    ]);
    expect(
      screen.getByText('Closed deals are not part of the open forecast.'),
    ).toBeInTheDocument();

    const followUps = within(
      screen.getByRole('list', { name: 'Follow-ups' }),
    ).getAllByRole('listitem');
    expect(followUps[0]).toHaveTextContent('Follow up on pricing');
    expect(followUps[0]).toHaveTextContent('2 days late');
    expect(followUps[0]).toHaveTextContent('Added by Sample data');
    expect(followUps[1]).toHaveTextContent('Added by Sam Lee');
    expect(followUps[1]).toHaveTextContent('Due today');
    expect(
      within(followUps[1]).getByRole('link', { name: 'Maya Chen' }),
    ).toHaveAttribute('href', '/contacts/13');

    const recent = within(
      screen.getByRole('list', { name: 'Recent activity' }),
    ).getAllByRole('listitem');
    expect(recent[0]).toHaveTextContent(
      'Route planning rollout moved to Negotiation',
    );
    expect(recent[0]).toHaveTextContent('Moved from Proposal · $32,000');
    expect(recent[0]).not.toHaveTextContent('Added by');
    expect(recent[1]).toHaveTextContent(
      'Email logged on Route planning rollout',
    );
    expect(recent[1]).toHaveTextContent(
      'Sent route optimisation results. · Added by Sam Lee',
    );
  });

  it('refreshes its figures after a follow-up is marked done', async () => {
    let completed = false;
    const api = fakeApi([
      {
        method: 'GET',
        path: '/dashboard',
        respond: () =>
          completed
            ? dashboard({
                followUpCounts: {
                  open: 1,
                  overdue: 0,
                  dueToday: 1,
                  upcoming: 0,
                },
                followUps: dashboard().followUps.slice(1),
              })
            : dashboard(),
      },
      {
        method: 'PUT',
        path: '/activities/51/completed',
        respond: () => {
          completed = true;
          return { ...dashboard().followUps[0].activity, completed: true };
        },
      },
    ]);
    const { user } = renderApp('/');
    await screen.findByTestId('open-follow-ups');

    await user.click(
      screen.getByRole('button', { name: 'Mark done: Follow up on pricing' }),
    );

    await waitFor(() =>
      expect(screen.getByTestId('open-follow-ups')).toHaveTextContent('1 open'),
    );
    expect(screen.queryByText('Follow up on pricing')).not.toBeInTheDocument();
    expect(api.callsTo('PUT', '/activities/51/completed')[0].body).toEqual({
      completed: true,
    });
  });

  it('shows a deal marked won in this month’s figures when the data changes', async () => {
    let won = false;
    fakeApi([
      {
        method: 'GET',
        path: '/dashboard',
        respond: () =>
          won
            ? dashboard({
                wonThisMonth: {
                  month: '2026-12',
                  dealsWon: 3,
                  revenueUsd: 70_400,
                },
                openPipeline: {
                  dealCount: 13,
                  valueUsd: 254_000,
                  expectedRevenueUsd: 82_500,
                },
              })
            : dashboard(),
      },
    ]);
    const { queryClient } = renderApp('/');
    await screen.findByTestId('won-this-month');

    won = true;
    await queryClient.invalidateQueries();

    await waitFor(() =>
      expect(screen.getByTestId('won-this-month')).toHaveTextContent('$70,400'),
    );
    expect(screen.getByTestId('open-pipeline')).toHaveTextContent('$254,000');
    expect(screen.getByText('3 closed deals')).toBeInTheDocument();
  });

  it('explains when the server cannot be reached', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/dashboard',
        respond: () =>
          reply(503, {
            message: 'The server is starting. Try again in a moment.',
            fieldErrors: {},
            blockingDeals: [],
          }),
      },
    ]);
    renderApp('/');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server is starting. Try again in a moment.',
    );
    expect(
      screen.getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument();
  });
});
