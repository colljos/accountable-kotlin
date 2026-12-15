import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { showTheme } from '../lib/theme';
import { fakeDeviceTheme } from '../test/fakeDevice';
import { renderWithProviders, TEST_PERSON } from '../test/support';
import { UserMenu } from './UserMenu';

const renderMenu = (person = TEST_PERSON) => {
  const rendered = renderWithProviders(
    <>
      <UserMenu />
      <p>Elsewhere on the page</p>
    </>,
    { person },
  );
  return {
    ...rendered,
    button: screen.getByRole('button', {
      name: `Account menu for ${person.name}`,
    }),
  };
};

describe('UserMenu', () => {
  beforeEach(() => {
    window.localStorage.clear();
    showTheme('light');
  });

  it("shows the person's initials, and opens to their name, email and the theme", async () => {
    const { user, button } = renderMenu();

    expect(button).toHaveTextContent('SL');
    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Sam Lee')).toBeInTheDocument();
    expect(screen.getByText('sam.lee@example.com')).toBeInTheDocument();
    const theme = screen.getByRole('group', { name: 'Theme' });
    expect(theme).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    expect(
      screen.getByRole('button', { name: 'Sign out' }),
    ).toBeInTheDocument();
  });

  it('shows the email once, with one initial, for a person with no display name', async () => {
    const { user, button } = renderMenu({
      name: 'sam@example.com',
      email: 'sam@example.com',
    });

    expect(button).toHaveTextContent(/^S$/);
    await user.click(button);

    expect(screen.getAllByText('sam@example.com')).toHaveLength(1);
  });

  it('applies and remembers the theme chosen, including System', async () => {
    const device = fakeDeviceTheme('dark');
    const { user, button } = renderMenu();
    await user.click(button);

    await user.click(screen.getByRole('radio', { name: 'Dark' }));

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(window.localStorage.getItem('accountable-theme')).toBe('dark');

    await user.click(screen.getByRole('radio', { name: 'System' }));
    device.prefer('light');

    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('signs the person out', async () => {
    const { user, session, button } = renderMenu();
    await user.click(button);

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(vi.mocked(session.signOut)).toHaveBeenCalledOnce();
  });

  it('opens from the keyboard, and Escape closes it and puts the focus back on its button', async () => {
    const { user, button } = renderMenu();

    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('radio', { name: 'Light' })).toBeInTheDocument();

    await user.tab();
    expect(screen.getByRole('radio', { name: 'Light' })).toHaveFocus();
    await user.keyboard('{Escape}');

    expect(
      screen.queryByRole('group', { name: 'Theme' }),
    ).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('closes with a click outside it', async () => {
    const { user, button } = renderMenu();
    await user.click(button);

    await user.click(screen.getByText('Elsewhere on the page'));

    expect(
      screen.queryByRole('group', { name: 'Theme' }),
    ).not.toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});
