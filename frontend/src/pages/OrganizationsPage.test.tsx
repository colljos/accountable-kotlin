import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { contacts, deals, organizations } from '../test/fixtures';
import { fakeApi, renderApp, reply } from '../test/support';

describe('Organizations', () => {
  it('lists organizations with their contact and deal counts', async () => {
    fakeApi([
      { method: 'GET', path: '/organizations', respond: () => organizations },
    ]);
    renderApp('/organizations');

    const row = (
      await screen.findByRole('link', { name: 'Northstar Labs' })
    ).closest('tr')!;
    expect(
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(
      expect.arrayContaining([
        'Northstar Labs',
        'Technology',
        'northstarlabs.com',
        '2',
        '2',
      ]),
    );
  });

  it('shows validation errors from the server against the right field', async () => {
    fakeApi([
      { method: 'GET', path: '/organizations', respond: () => organizations },
      {
        method: 'POST',
        path: '/organizations',
        respond: () =>
          reply(400, {
            message: 'Check the highlighted fields.',
            fieldErrors: { name: 'Enter a name.' },
            blockingDeals: [],
          }),
      },
    ]);
    const { user } = renderApp('/organizations');
    await screen.findByRole('link', { name: 'Northstar Labs' });

    await user.click(screen.getByRole('button', { name: /New organization/ }));
    const dialog = screen.getByRole('dialog', { name: 'New organization' });
    await user.type(within(dialog).getByLabelText('Name'), '   x');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(
      await within(dialog).findByText('Enter a name.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Check the highlighted fields.',
    );
    expect(within(dialog).getByLabelText('Name')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('edits an organization and shows the saved values', async () => {
    let list = [...organizations];
    const api = fakeApi([
      { method: 'GET', path: '/organizations', respond: () => list },
      {
        method: 'PUT',
        path: '/organizations/2',
        respond: (body) => {
          list = list.map((item) =>
            item.id === 2 ? { ...item, ...(body as object) } : item,
          );
          return list[1];
        },
      },
    ]);
    const { user } = renderApp('/organizations');
    await screen.findByRole('link', { name: 'Atlas Freight' });

    await user.click(
      screen.getByRole('button', { name: 'Edit Atlas Freight' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Edit organization' });
    expect(within(dialog).getByLabelText('Name')).toHaveValue('Atlas Freight');
    await user.clear(within(dialog).getByLabelText('Industry'));
    await user.type(
      within(dialog).getByLabelText('Industry'),
      'Freight and logistics',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('Freight and logistics'),
    ).toBeInTheDocument();
    expect(api.callsTo('PUT', '/organizations/2')[0].body).toMatchObject({
      name: 'Atlas Freight',
      industry: 'Freight and logistics',
    });
  });

  it('explains that deleting keeps linked contacts and deals, then deletes after confirmation', async () => {
    let list = [...organizations];
    const api = fakeApi([
      { method: 'GET', path: '/organizations', respond: () => list },
      {
        method: 'DELETE',
        path: '/organizations/1',
        respond: () => {
          list = list.filter((item) => item.id !== 1);
          return { unlinkedContacts: 2, unlinkedDeals: 2 };
        },
      },
    ]);
    const { user } = renderApp('/organizations');
    await screen.findByRole('link', { name: 'Northstar Labs' });

    await user.click(
      screen.getByRole('button', { name: 'Delete Northstar Labs' }),
    );
    const dialog = screen.getByRole('dialog', {
      name: 'Delete Northstar Labs?',
    });
    expect(dialog).toHaveTextContent(
      'Its 2 contacts and 2 deals will be kept, but they will no longer be linked to an organization.',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await screen.findByRole('link', { name: 'Atlas Freight' });
    await waitFor(() =>
      expect(
        screen.queryByRole('link', { name: 'Northstar Labs' }),
      ).not.toBeInTheDocument(),
    );
    expect(api.callsTo('DELETE', '/organizations/1')).toHaveLength(1);
  });

  it('shows an organization with its linked contacts and deals', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/organizations/1',
        respond: () => ({
          organization: organizations[0],
          contacts: contacts.slice(0, 2),
          deals: [deals[0]],
        }),
      },
    ]);
    renderApp('/organizations/1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Northstar Labs' }),
    ).toBeInTheDocument();
    const contactList = screen.getByRole('list', { name: 'Contacts' });
    expect(
      within(contactList).getByRole('link', { name: 'Jamie Park' }),
    ).toHaveAttribute('href', '/contacts/11');
    expect(
      within(contactList).getByRole('link', { name: 'Priya Nair' }),
    ).toBeInTheDocument();
    const dealList = screen.getByRole('list', { name: 'Deals' });
    expect(
      within(dealList).getByRole('link', {
        name: 'Analytics platform expansion',
      }),
    ).toHaveAttribute('href', '/deals/21');
    expect(dealList).toHaveTextContent('$28,000');
  });

  it('says so when an organization no longer exists', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/organizations/404',
        respond: () =>
          reply(404, {
            message: 'Organization 404 was not found.',
            fieldErrors: {},
            blockingDeals: [],
          }),
      },
    ]);
    renderApp('/organizations/404');

    expect(
      await screen.findByText('This record no longer exists'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Back to organizations' }),
    ).toHaveAttribute('href', '/organizations');
  });
});
