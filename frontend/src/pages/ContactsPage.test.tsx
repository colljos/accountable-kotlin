import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { contacts, organizations } from '../test/fixtures';
import { fakeApi, renderApp, reply } from '../test/support';

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);

describe('Contacts', () => {
  it('shows a loading state, then the contacts sorted by name', async () => {
    fakeApi([{ method: 'GET', path: '/contacts', respond: () => contacts }]);
    renderApp('/contacts');

    expect(screen.getByRole('status')).toHaveTextContent('Loading contacts');
    expect(
      await screen.findByRole('link', { name: 'Jamie Park' }),
    ).toBeInTheDocument();
    expect(names()).toEqual([
      'Jamie Park',
      'Maya Chen',
      'Morgan Lee',
      'Priya Nair',
    ]);
  });

  it('filters by Lead, Qualified or Customer status', async () => {
    fakeApi([{ method: 'GET', path: '/contacts', respond: () => contacts }]);
    const { user } = renderApp('/contacts');
    await screen.findByRole('link', { name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: /Qualified/ }));
    expect(names()).toEqual(['Maya Chen', 'Priya Nair']);
    expect(screen.getByRole('button', { name: /Qualified/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: /Lead/ }));
    expect(names()).toEqual(['Morgan Lee']);

    await user.click(screen.getByRole('button', { name: /Customer/ }));
    expect(names()).toEqual(['Jamie Park']);

    await user.click(screen.getByRole('button', { name: /All/ }));
    expect(names()).toHaveLength(4);
  });

  it('combines the status filter with the search box', async () => {
    fakeApi([{ method: 'GET', path: '/contacts', respond: () => contacts }]);
    const { user } = renderApp('/contacts');
    await screen.findByRole('link', { name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: /Customer/ }));
    await user.type(
      screen.getByRole('searchbox', { name: 'Search contacts' }),
      'atlas',
    );

    expect(
      screen.getByText('No contacts match your search and filter.'),
    ).toBeInTheDocument();
  });

  it('sorts by status in lead, qualified, customer order', async () => {
    fakeApi([{ method: 'GET', path: '/contacts', respond: () => contacts }]);
    const { user } = renderApp('/contacts');
    await screen.findByRole('link', { name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: /^Status/ }));

    expect(names()[0]).toBe('Morgan Lee');
    expect(names()[3]).toBe('Jamie Park');
  });

  it('offers to add the first contact when there are none', async () => {
    fakeApi([{ method: 'GET', path: '/contacts', respond: () => [] }]);
    renderApp('/contacts');

    expect(await screen.findByText('No contacts yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /New contact/ })).toHaveLength(
      2,
    );
  });

  it('explains a failure and loads again when asked', async () => {
    let attempts = 0;
    fakeApi([
      {
        method: 'GET',
        path: '/contacts',
        respond: () =>
          ++attempts === 1
            ? reply(500, {
                message: 'The database is busy.',
                fieldErrors: {},
                blockingDeals: [],
              })
            : contacts,
      },
    ]);
    const { user } = renderApp('/contacts');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The database is busy.',
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('link', { name: 'Jamie Park' }),
    ).toBeInTheDocument();
  });

  it('checks the form before saving and shows the new contact once created', async () => {
    let list = [...contacts];
    const api = fakeApi([
      { method: 'GET', path: '/contacts', respond: () => list },
      { method: 'GET', path: '/organizations', respond: () => organizations },
      {
        method: 'POST',
        path: '/contacts',
        respond: (body) => {
          const created = {
            ...(body as object),
            id: 99,
            organizationName: 'Atlas Freight',
          };
          list = [...list, created as (typeof contacts)[number]];
          return created;
        },
      },
    ]);
    const { user } = renderApp('/contacts');
    await screen.findByRole('link', { name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: /New contact/ }));
    const dialog = screen.getByRole('dialog', { name: 'New contact' });
    await user.type(within(dialog).getByLabelText('Email'), 'not-an-email');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(within(dialog).getByText('Enter a name.')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Enter a valid email address.'),
    ).toBeInTheDocument();
    expect(api.callsTo('POST', '/contacts')).toHaveLength(0);

    await user.type(within(dialog).getByLabelText('Name'), 'Luis Ortega');
    await user.clear(within(dialog).getByLabelText('Email'));
    await user.type(
      within(dialog).getByLabelText('Email'),
      'luis@atlasfreight.com',
    );
    await waitFor(() =>
      expect(
        within(dialog).getByRole('option', { name: 'Atlas Freight' }),
      ).toBeInTheDocument(),
    );
    await user.selectOptions(
      within(dialog).getByLabelText('Organization'),
      'Atlas Freight',
    );
    await user.selectOptions(
      within(dialog).getByLabelText('Status'),
      'Qualified',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByRole('link', { name: 'Luis Ortega' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.callsTo('POST', '/contacts')[0].body).toEqual({
      name: 'Luis Ortega',
      email: 'luis@atlasfreight.com',
      phone: '',
      jobTitle: '',
      organizationId: 2,
      status: 'QUALIFIED',
    });
  });

  it('blocks deleting a main contact and names the deals to change first', async () => {
    const api = fakeApi([
      { method: 'GET', path: '/contacts', respond: () => contacts },
      {
        method: 'GET',
        path: '/contacts/13',
        respond: () => ({
          contact: contacts[2],
          deals: [{ id: 22, name: 'Route planning rollout' }],
          timeline: [],
        }),
      },
    ]);
    const { user } = renderApp('/contacts');
    await screen.findByRole('link', { name: 'Maya Chen' });

    await user.click(screen.getByRole('button', { name: 'Delete Maya Chen' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'Maya Chen cannot be deleted yet',
    });
    expect(dialog).toHaveTextContent(
      'Maya Chen is the main contact on 1 deal. Choose another main contact for it first',
    );
    expect(
      within(dialog).getByRole('link', { name: 'Route planning rollout' }),
    ).toHaveAttribute('href', '/deals/22');
    expect(
      within(dialog).queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument();
    expect(api.calls.some((call) => call.method === 'DELETE')).toBe(false);
  });
});
