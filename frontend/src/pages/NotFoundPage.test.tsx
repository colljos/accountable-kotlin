import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../test/support';

describe('Not found page', () => {
  it('explains the missing page and links back to the dashboard', () => {
    renderApp('/missing-page');

    expect(screen.getByText('This page does not exist')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Go to the dashboard' }),
    ).toHaveAttribute('href', '/');
  });
});
