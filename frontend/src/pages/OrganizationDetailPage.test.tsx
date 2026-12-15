import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { contacts, deals, organizations } from '../test/fixtures';
import { detailValue, fakeApi, renderApp } from '../test/support';

describe('Organization detail', () => {
  it('shows linked records and supports its organization-scoped dialogs', async () => {
    const api = fakeApi([
      {
        method: 'GET',
        path: '/organizations/1',
        respond: () => ({
          organization: organizations[0],
          contacts: [contacts[0]],
          deals: [deals[0]],
        }),
      },
      { method: 'GET', path: '/organizations', respond: () => organizations },
      { method: 'GET', path: '/contacts', respond: () => contacts },
    ]);
    const { user } = renderApp('/organizations/1');

    expect(
      await screen.findByRole('heading', { name: 'Northstar Labs' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'northstarlabs.com' }),
    ).toHaveAttribute('href', 'https://northstarlabs.com');
    expect(screen.getByRole('link', { name: 'Jamie Park' })).toHaveAttribute(
      'href',
      '/contacts/11',
    );
    expect(
      screen.getByRole('link', { name: 'Analytics platform expansion' }),
    ).toHaveAttribute('href', '/deals/21');
    expect(detailValue('Added by')).toHaveTextContent('Sample data');

    await user.click(screen.getByRole('button', { name: /Add contact/ }));
    const contactDialog = screen.getByRole('dialog');
    expect(within(contactDialog).getByLabelText('Organization')).toHaveValue(
      '1',
    );
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: /Add deal/ }));
    const dealDialog = screen.getByRole('dialog');
    expect(within(dealDialog).getByLabelText('Organization')).toHaveValue('1');
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const deleteDialog = screen.getByRole('dialog', {
      name: 'Delete Northstar Labs?',
    });
    expect(deleteDialog).toHaveTextContent(
      'Its 2 contacts and 2 deals will be kept',
    );
    expect(api.callsTo('GET', '/organizations/1')).toHaveLength(1);
  });

  it('shows empty relationship and optional-field states', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/organizations/3',
        respond: () => ({
          organization: organizations[2],
          contacts: [],
          deals: [],
        }),
      },
    ]);
    renderApp('/organizations/3');

    expect(
      await screen.findByRole('heading', { name: 'Cedar & Stone' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Not recorded')).toBeInTheDocument();
    expect(screen.getByText('No notes')).toBeInTheDocument();
    expect(screen.getByText('No contacts linked yet.')).toBeInTheDocument();
    expect(screen.getByText('No deals linked yet.')).toBeInTheDocument();
  });

  it('shows who added the organization', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/organizations/2',
        respond: () => ({
          organization: organizations[1],
          contacts: [],
          deals: [],
        }),
      },
    ]);
    renderApp('/organizations/2');

    await screen.findByRole('heading', { name: 'Atlas Freight' });
    expect(detailValue('Added by')).toHaveTextContent('Sam Lee');
  });
});
