import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/support';
import { Layout } from './Layout';

const renderLayout = () =>
  renderWithProviders(
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<p>Dashboard route</p>} />
      </Route>
    </Routes>,
  );

const comesBefore = (first: Element, second: Element) =>
  Boolean(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
  );

describe('Layout top bar', () => {
  it('has the name, the navigation, the search box and the initials button in that order', () => {
    renderLayout();
    const topBar = within(screen.getByRole('banner'));

    const name = topBar.getByRole('link', { name: 'Accountable home' });
    const navigation = topBar.getByRole('navigation', { name: 'Main' });
    const search = topBar.getByRole('combobox', { name: 'Search' });
    const menu = topBar.getByRole('button', {
      name: 'Account menu for Sam Lee',
    });

    expect(comesBefore(name, navigation)).toBe(true);
    expect(comesBefore(navigation, search)).toBe(true);
    expect(comesBefore(search, menu)).toBe(true);
    expect(menu).toHaveTextContent('SL');
    expect(screen.getByText('Dashboard route')).toBeInTheDocument();
  });

  it('has no Dark mode button and no Saved note', () => {
    renderLayout();
    const topBar = within(screen.getByRole('banner'));

    expect(
      topBar.queryByRole('button', { name: 'Dark mode' }),
    ).not.toBeInTheDocument();
    expect(topBar.queryByText(/Saved/)).not.toBeInTheDocument();
  });
});
