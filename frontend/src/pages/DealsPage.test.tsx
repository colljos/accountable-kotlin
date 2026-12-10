import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { contacts, deals, dealTimeline, organizations } from '../test/fixtures';
import { fakeApi, renderApp } from '../test/support';

const dealNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);

describe('Deals', () => {
  it('shows stage, value in US dollars, probability, close date and a late marker', async () => {
    fakeApi([{ method: 'GET', path: '/deals', respond: () => deals }]);
    renderApp('/deals');

    const row = (
      await screen.findByRole('link', { name: 'Route planning rollout' })
    ).closest('tr')!;
    expect(row).toHaveTextContent('Negotiation');
    expect(row).toHaveTextContent('$32,000');
    expect(row).toHaveTextContent('75%');
    expect(row).toHaveTextContent('Dec 2, 2026');
    expect(within(row).getByText('Late')).toBeInTheDocument();
    const onTime = screen
      .getByRole('link', { name: 'Analytics platform expansion' })
      .closest('tr')!;
    expect(within(onTime).queryByText('Late')).not.toBeInTheDocument();
  });

  it('sorts by value and by stage order', async () => {
    fakeApi([{ method: 'GET', path: '/deals', respond: () => deals }]);
    const { user } = renderApp('/deals');
    await screen.findByRole('link', { name: 'Route planning rollout' });

    await user.click(screen.getByRole('button', { name: /^Value/ }));
    expect(dealNames()[0]).toBe('Design system build');
    expect(dealNames().at(-1)).toBe('Route planning rollout');

    await user.click(screen.getByRole('button', { name: /^Stage/ }));
    expect(dealNames().slice(0, 2).sort()).toEqual([
      'Developer workspace licenses',
      'Store analytics pilot',
    ]);
    expect(dealNames().at(-1)).toBe('Spa booking integration');
  });

  it('resets the probability to the stage default when the stage is changed in the form', async () => {
    const api = fakeApi([
      { method: 'GET', path: '/deals', respond: () => deals },
      { method: 'GET', path: '/organizations', respond: () => organizations },
      { method: 'GET', path: '/contacts', respond: () => contacts },
      {
        method: 'PUT',
        path: '/deals/21',
        respond: (body) => ({ ...deals[0], ...(body as object) }),
      },
    ]);
    const { user } = renderApp('/deals');
    await screen.findByRole('link', { name: 'Analytics platform expansion' });

    await user.click(
      screen.getByRole('button', { name: 'Edit Analytics platform expansion' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Edit deal' });
    await user.clear(within(dialog).getByLabelText('Probability (%)'));
    await user.type(within(dialog).getByLabelText('Probability (%)'), '65');
    await user.selectOptions(
      within(dialog).getByLabelText('Stage'),
      'Negotiation',
    );

    expect(within(dialog).getByLabelText('Probability (%)')).toHaveValue(75);
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(api.callsTo('PUT', '/deals/21')).toHaveLength(1),
    );
    expect(api.callsTo('PUT', '/deals/21')[0].body).toMatchObject({
      stage: 'NEGOTIATION',
      probability: 75,
      valueUsd: 28_000,
    });
  });

  it('rejects a deal without a value or with a probability over 100', async () => {
    const api = fakeApi([
      { method: 'GET', path: '/deals', respond: () => deals },
      { method: 'GET', path: '/organizations', respond: () => organizations },
      { method: 'GET', path: '/contacts', respond: () => contacts },
    ]);
    const { user } = renderApp('/deals');
    await screen.findByRole('link', { name: 'Analytics platform expansion' });

    await user.click(screen.getByRole('button', { name: /New deal/ }));
    const dialog = screen.getByRole('dialog', { name: 'New deal' });
    await user.type(within(dialog).getByLabelText('Name'), 'Fleet tracking');
    await user.clear(within(dialog).getByLabelText('Probability (%)'));
    await user.type(within(dialog).getByLabelText('Probability (%)'), '140');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(within(dialog).getByText('Enter a value.')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Enter a probability from 0 to 100.'),
    ).toBeInTheDocument();
    expect(api.callsTo('POST', '/deals')).toHaveLength(0);
  });

  it('shows a deal with its organization, main contact and newest-first timeline including stage changes', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/deals/22',
        respond: () => ({
          deal: deals[1],
          organization: organizations[1],
          mainContact: contacts[2],
          timeline: dealTimeline,
        }),
      },
    ]);
    renderApp('/deals/22');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Route planning rollout',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Atlas Freight' })).toHaveAttribute(
      'href',
      '/organizations/2',
    );
    expect(screen.getByRole('link', { name: 'Maya Chen' })).toHaveAttribute(
      'href',
      '/contacts/13',
    );
    expect(
      screen.getByText('Past its expected close date'),
    ).toBeInTheDocument();
    expect(screen.getByText('$24,000')).toBeInTheDocument();
    const items = within(
      screen.getByRole('list', { name: 'Timeline' }),
    ).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Stage change');
    expect(items[0]).toHaveTextContent('Moved from Proposal to Negotiation');
    expect(items[1]).toHaveTextContent('Sent route optimisation results.');
  });

  it('explains that deleting a deal also deletes its activities and stage history', async () => {
    fakeApi([
      { method: 'GET', path: '/deals', respond: () => deals },
      {
        method: 'GET',
        path: '/deals/22',
        respond: () => ({
          deal: deals[1],
          organization: null,
          mainContact: null,
          timeline: dealTimeline,
        }),
      },
    ]);
    const { user } = renderApp('/deals');
    await screen.findByRole('link', { name: 'Route planning rollout' });

    await user.click(
      screen.getByRole('button', { name: 'Delete Route planning rollout' }),
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Delete Route planning rollout?',
    });
    expect(
      await within(dialog).findByText(
        /Its 1 activity and 1 stage change will also be deleted/,
      ),
    ).toBeInTheDocument();
  });
});
