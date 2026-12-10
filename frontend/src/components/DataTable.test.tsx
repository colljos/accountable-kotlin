import { createColumnHelper } from '@tanstack/react-table';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DataTable } from './DataTable';

interface Row {
  id: number;
  name: string;
  industry: string;
  deals: number;
}

const column = createColumnHelper<Row>();
const columns = [
  column.accessor('name', { header: 'Name' }),
  column.accessor('industry', { header: 'Industry' }),
  column.accessor('deals', { header: 'Deals' }),
];
const rows: Row[] = [
  { id: 1, name: 'Northstar Labs', industry: 'Technology', deals: 4 },
  { id: 2, name: 'atlas Freight', industry: 'Logistics', deals: 1 },
  { id: 3, name: 'Calyx Studio', industry: 'Design', deals: 12 },
];

const renderTable = () =>
  render(
    <DataTable
      data={rows}
      columns={columns}
      searchLabel="Search organizations"
      getRowId={(row) => String(row.id)}
    />,
  );

const firstColumn = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);

describe('DataTable', () => {
  it('filters rows by any text column as you type', async () => {
    const user = userEvent.setup();
    renderTable();

    await user.type(
      screen.getByRole('searchbox', { name: 'Search organizations' }),
      'logis',
    );

    expect(firstColumn()).toEqual(['atlas Freight']);
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
  });

  it('explains when nothing matches the search', async () => {
    const user = userEvent.setup();
    renderTable();

    await user.type(screen.getByRole('searchbox'), 'zzz');

    expect(
      screen.getByText('No records match your search.'),
    ).toBeInTheDocument();
  });

  it('sorts by a column when its heading is clicked, then reverses on a second click', async () => {
    const user = userEvent.setup();
    renderTable();

    await user.click(screen.getByRole('button', { name: /Name/ }));
    expect(firstColumn()).toEqual([
      'atlas Freight',
      'Calyx Studio',
      'Northstar Labs',
    ]);
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );

    await user.click(screen.getByRole('button', { name: /Name/ }));
    expect(firstColumn()).toEqual([
      'Northstar Labs',
      'Calyx Studio',
      'atlas Freight',
    ]);
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });

  it('sorts numbers numerically', async () => {
    const user = userEvent.setup();
    renderTable();

    await user.click(screen.getByRole('button', { name: /Deals/ }));

    expect(firstColumn()).toEqual([
      'atlas Freight',
      'Northstar Labs',
      'Calyx Studio',
    ]);
  });
});
