import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { useState, type ReactNode } from 'react';

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

interface DataTableProps<T> {
  data: T[];
  // Columns hold values of different types, which TanStack Table models with `any`.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  searchLabel: string;
  initialSorting?: SortingState;
  toolbar?: ReactNode;
  getRowId: (row: T) => string;
  noMatchesMessage?: string;
}

/** A searchable table whose column headings sort when clicked. */
export function DataTable<T>({
  data,
  columns,
  searchLabel,
  initialSorting = [],
  toolbar,
  getRowId,
  noMatchesMessage = 'No records match your search.',
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [globalFilter, setGlobalFilter] = useState('');

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: 'includesString',
    defaultColumn: {
      sortingFn: (rowA, rowB, columnId) => {
        const a = rowA.getValue<unknown>(columnId);
        const b = rowB.getValue<unknown>(columnId);
        if (typeof a === 'number' && typeof b === 'number') return a - b;
        return collator.compare(String(a ?? ''), String(b ?? ''));
      },
    },
    sortDescFirst: false,
    getRowId,
  });

  const rows = table.getRowModel().rows;

  return (
    <section className="table-panel">
      <div className="table-toolbar">
        <input
          type="search"
          className="search"
          placeholder={searchLabel}
          aria-label={searchLabel}
          value={globalFilter}
          onChange={(event) => setGlobalFilter(event.target.value)}
        />
        {toolbar}
        <span className="table-count">
          {rows.length} of {data.length}
        </span>
      </div>
      <table className="data-table">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                const label = flexRender(
                  header.column.columnDef.header,
                  header.getContext(),
                );
                return (
                  <th
                    key={header.id}
                    aria-sort={
                      sorted === 'asc'
                        ? 'ascending'
                        : sorted === 'desc'
                          ? 'descending'
                          : undefined
                    }
                    className={
                      (
                        header.column.columnDef.meta as
                          { className?: string } | undefined
                      )?.className
                    }
                  >
                    {header.column.getCanSort() ? (
                      <button
                        type="button"
                        className="sort-button"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {label}
                        <span className="sort-icon" aria-hidden="true">
                          {sorted === 'asc'
                            ? '▲'
                            : sorted === 'desc'
                              ? '▼'
                              : '↕'}
                        </span>
                      </button>
                    ) : (
                      label
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="table-empty" colSpan={columns.length}>
                {noMatchesMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={
                      (
                        cell.column.columnDef.meta as
                          { className?: string } | undefined
                      )?.className
                    }
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </section>
  );
}
