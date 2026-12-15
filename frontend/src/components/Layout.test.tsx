import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/support';
import { Layout } from './Layout';

const THEME_STORAGE_KEY = 'accountable-theme';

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
  it('has the name, the navigation and the search box in that order, and no Saved note', () => {
    renderLayout();
    const topBar = within(screen.getByRole('banner'));

    const name = topBar.getByRole('link', { name: 'Accountable home' });
    const navigation = topBar.getByRole('navigation', { name: 'Main' });
    const search = topBar.getByRole('combobox', { name: 'Search' });

    expect(comesBefore(name, navigation)).toBe(true);
    expect(comesBefore(navigation, search)).toBe(true);
    expect(topBar.queryByText(/Saved/)).not.toBeInTheDocument();
    expect(screen.getByText('Dashboard route')).toBeInTheDocument();
  });
});

describe('Layout theme preference', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('defaults to light mode when no preference is stored', async () => {
    renderLayout();

    expect(screen.getByRole('button', { name: 'Dark mode' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute('data-theme', 'light'),
    );
  });

  it('restores a saved dark preference', async () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    renderLayout();

    expect(screen.getByRole('button', { name: 'Dark mode' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute('data-theme', 'dark'),
    );
  });

  it('toggles the theme and stores the selected preference', async () => {
    const user = userEvent.setup();
    renderLayout();
    const toggle = screen.getByRole('button', { name: 'Dark mode' });

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute('data-theme', 'dark'),
    );

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute('data-theme', 'light'),
    );
  });
});
