import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Deal } from '../api/types';
import {
  contacts,
  deals,
  organizations,
  pipelineBoard,
} from '../test/fixtures';
import { fakeApi, renderApp } from '../test/support';

describe('Pipeline', () => {
  it('shows the six stages in order with their cards and totals', async () => {
    fakeApi([
      { method: 'GET', path: '/pipeline', respond: () => pipelineBoard() },
    ]);
    renderApp('/pipeline');

    await screen.findByRole('region', { name: 'Pipeline board' });
    const lanes = within(
      screen.getByRole('region', { name: 'Pipeline board' }),
    ).getAllByRole('region');
    expect(lanes.map((lane) => lane.getAttribute('aria-label'))).toEqual([
      'New column',
      'Qualified column',
      'Proposal column',
      'Negotiation column',
      'Won column',
      'Lost column',
    ]);
    expect(screen.getByTestId('lane-total-NEW')).toHaveTextContent(
      '$40,000 open',
    );
    expect(screen.getByTestId('lane-total-NEW')).toHaveTextContent(
      'Expected $4,000',
    );
    expect(screen.getByTestId('lane-total-WON')).toHaveTextContent(
      '$16,400 closed',
    );
    expect(screen.getByTestId('lane-total-WON')).not.toHaveTextContent(
      'Expected',
    );
    expect(screen.getByTestId('board-open-value')).toHaveTextContent(
      '$100,000',
    );
    expect(screen.getByTestId('board-expected-revenue')).toHaveTextContent(
      '$42,000',
    );
    expect(
      within(lanes[0])
        .getAllByRole('heading')
        .map((heading) => heading.textContent),
    ).toEqual(['Store analytics pilot', 'Developer workspace licenses']);
  });

  it('says the board is saved, not saved locally', async () => {
    fakeApi([
      { method: 'GET', path: '/pipeline', respond: () => pipelineBoard() },
    ]);
    renderApp('/pipeline');

    expect(await screen.findByText(/open deals? · Saved$/)).toBeInTheDocument();
    expect(screen.queryByText(/Saved locally/)).not.toBeInTheDocument();
  });

  it('summarizes extra cards and lets the user expand a stage', async () => {
    const overflowDeals = [
      ...deals,
      ...Array.from({ length: 3 }, (_, index) => ({
        ...deals[2],
        id: 100 + index,
        name: `New opportunity ${index + 1}`,
        valueUsd: 5_000,
        position: index + 2,
      })),
    ];
    fakeApi([
      {
        method: 'GET',
        path: '/pipeline',
        respond: () => pipelineBoard(overflowDeals),
      },
    ]);
    const { user } = renderApp('/pipeline');

    const newLane = await screen.findByRole('region', { name: 'New column' });
    expect(
      within(newLane).getByRole('link', { name: 'New opportunity 1' }),
    ).toBeInTheDocument();
    expect(
      within(newLane).queryByRole('link', { name: 'New opportunity 2' }),
    ).not.toBeInTheDocument();

    await user.click(
      within(newLane).getByRole('button', { name: /2 more deals/ }),
    );

    expect(
      within(newLane).getByRole('link', { name: 'New opportunity 2' }),
    ).toBeInTheDocument();
    expect(
      within(newLane).getByRole('link', { name: 'New opportunity 3' }),
    ).toBeInTheDocument();
  });

  it('marks late open deals on their cards', async () => {
    fakeApi([
      { method: 'GET', path: '/pipeline', respond: () => pipelineBoard() },
    ]);
    renderApp('/pipeline');

    const lateCard = (
      await screen.findByRole('link', { name: 'Route planning rollout' })
    ).closest('article')!;
    expect(lateCard).toHaveTextContent('Dec 2 · late');
    const onTimeCard = screen
      .getByRole('link', { name: 'Analytics platform expansion' })
      .closest('article')!;
    expect(onTimeCard).not.toHaveTextContent('late');
  });

  it('adds a new deal straight into a column, at that stage and probability', async () => {
    let boardDeals: Deal[] = [...deals];
    const api = fakeApi([
      {
        method: 'GET',
        path: '/pipeline',
        respond: () => pipelineBoard(boardDeals),
      },
      { method: 'GET', path: '/organizations', respond: () => organizations },
      { method: 'GET', path: '/contacts', respond: () => contacts },
      {
        method: 'POST',
        path: '/deals',
        respond: (body) => {
          const created = {
            ...deals[0],
            ...(body as object),
            id: 90,
            organizationName: null,
            mainContactName: null,
            overdue: false,
            position: 9,
          } as Deal;
          boardDeals = [...boardDeals, created];
          return created;
        },
      },
    ]);
    const { user } = renderApp('/pipeline');
    await screen.findByRole('region', { name: 'Pipeline board' });

    await user.click(
      screen.getByRole('button', { name: 'Add a deal to Proposal' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'New deal' });
    expect(within(dialog).getByLabelText('Stage')).toHaveValue('PROPOSAL');
    expect(within(dialog).getByLabelText('Probability (%)')).toHaveValue(50);
    await user.type(within(dialog).getByLabelText('Name'), 'Warehouse pilot');
    await user.type(within(dialog).getByLabelText('Value (USD)'), '12000');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    const proposal = screen.getByRole('region', { name: 'Proposal column' });
    expect(
      await within(proposal).findByRole('link', { name: 'Warehouse pilot' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId('board-open-value')).toHaveTextContent(
        '$112,000',
      ),
    );
    expect(api.callsTo('POST', '/deals')[0].body).toMatchObject({
      name: 'Warehouse pilot',
      stage: 'PROPOSAL',
      probability: 50,
      valueUsd: 12_000,
    });
  });
});
