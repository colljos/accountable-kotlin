import { screen, waitFor, within } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import type { SearchResults } from '../api/search';
import { fakeApi, renderWithProviders, reply } from '../test/support';
import { SearchBox } from './SearchBox';

const FOUND: SearchResults = {
  organizations: [
    { id: 1, name: 'Acme Corp' },
    { id: 2, name: 'Northwind Acme' },
  ],
  contacts: [{ id: 7, name: 'Lena Acme', organizationName: 'Acme Corp' }],
  deals: [{ id: 9, name: 'Acme renewal', organizationName: null }],
};

const NOTHING: SearchResults = { organizations: [], contacts: [], deals: [] };

function Address() {
  return <p data-testid="address">{useLocation().pathname}</p>;
}

function renderSearchBox(respond: () => unknown = () => FOUND) {
  const api = fakeApi([{ method: 'GET', path: /^\/search\?q=/, respond }]);
  const rendered = renderWithProviders(
    <Routes>
      <Route
        path="*"
        element={
          <>
            <SearchBox />
            <Address />
          </>
        }
      />
    </Routes>,
  );
  return { ...rendered, api, box: screen.getByRole('combobox') };
}

const optionNames = () =>
  screen
    .getAllByRole('option')
    .map(
      (option) =>
        option.querySelector('.search-result-name')?.textContent ?? '',
    );

describe('SearchBox', () => {
  it('shows Searching… while it looks, then the results grouped by type', async () => {
    const { user, box, api } = renderSearchBox();

    await user.type(box, 'aCmE');

    expect(screen.getByRole('status')).toHaveTextContent('Searching…');
    const contacts = await screen.findByRole('group', { name: 'Contacts' });
    expect(api.calls.map((call) => call.path)).toEqual(['/search?q=aCmE']);
    expect(
      within(screen.getByRole('group', { name: 'Organizations' }))
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Acme Corp', 'Northwind Acme']);
    expect(within(contacts).getByRole('option')).toHaveTextContent(
      'Lena AcmeAcme Corp',
    );
    expect(
      within(screen.getByRole('group', { name: 'Deals' })).getByRole('option'),
    ).toHaveTextContent(/^Acme renewal$/);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('says when nothing matches, with the text typed', async () => {
    const { user, box } = renderSearchBox(() => NOTHING);

    await user.type(box, '  zzz ');

    expect(
      await screen.findByText(
        'No organizations, contacts, or deals match “zzz”',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });

  it('says when search is not available', async () => {
    const { user, box } = renderSearchBox(() =>
      reply(500, { message: 'Down' }),
    );

    await user.type(box, 'acme');

    expect(
      await screen.findByText("Search isn't available. Try again."),
    ).toBeInTheDocument();
  });

  it('moves through the results with the arrow keys and opens one with Enter', async () => {
    const { user, box } = renderSearchBox();
    await user.type(box, 'acme');
    await screen.findAllByRole('option');
    const selected = () =>
      screen.getByRole('option', { selected: true }).textContent;

    expect(selected()).toBe('Acme Corp');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(selected()).toBe('Lena AcmeAcme Corp');
    expect(box).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { selected: true }).id,
    );
    await user.keyboard('{ArrowUp}');
    expect(selected()).toBe('Northwind Acme');

    await user.keyboard('{Enter}');

    expect(screen.getByTestId('address')).toHaveTextContent('/organizations/2');
    expect(box).toHaveValue('');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('opens the result chosen with the mouse and clears the box', async () => {
    const { user, box } = renderSearchBox();
    await user.type(box, 'acme');

    await user.click(await screen.findByText('Acme renewal'));

    expect(screen.getByTestId('address')).toHaveTextContent('/deals/9');
    expect(box).toHaveValue('');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });

  it('closes the results with Escape or a click elsewhere, and keeps the text', async () => {
    const { user, box } = renderSearchBox();
    await user.type(box, 'acme');
    await screen.findAllByRole('option');

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(box).toHaveValue('acme');

    await user.keyboard('{ArrowDown}');
    expect(optionNames()).toContain('Acme Corp');

    await user.click(screen.getByTestId('address'));
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(box).toHaveValue('acme');
  });

  it('sends no request for blank text', async () => {
    const { user, box, api } = renderSearchBox();

    await user.type(box, '   ');
    await new Promise((resolve) => setTimeout(resolve, 200));

    await waitFor(() => expect(api.calls).toEqual([]));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
