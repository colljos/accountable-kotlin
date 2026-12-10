import { createColumnHelper } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useDeals } from '../api/queries';
import type { Deal } from '../api/types';
import { LateBadge, StageBadge } from '../components/Badges';
import { DataTable } from '../components/DataTable';
import { DeleteDealDialog } from '../components/DeleteDialogs';
import { DealForm } from '../components/forms/DealForm';
import { PageHeader } from '../components/PageHeader';
import { RowActions, type RecordDialog } from '../components/RowActions';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { STAGES, stageLabel } from '../lib/domain';
import { formatDate, formatUsd } from '../lib/format';

const column = createColumnHelper<Deal>();
const STAGE_ORDER = Object.fromEntries(
  STAGES.map((info, index) => [info.stage, index]),
);

export function DealsPage() {
  const deals = useDeals();
  const [dialog, setDialog] = useState<RecordDialog<Deal>>(null);
  const close = () => setDialog(null);

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Deal',
        cell: ({ row }) => (
          <Link className="record-link" to={`/deals/${row.original.id}`}>
            {row.original.name}
          </Link>
        ),
      }),
      column.accessor((deal) => deal.organizationName ?? '', {
        id: 'organization',
        header: 'Organization',
      }),
      column.accessor((deal) => deal.mainContactName ?? '', {
        id: 'mainContact',
        header: 'Main contact',
      }),
      column.accessor((deal) => stageLabel(deal.stage), {
        id: 'stage',
        header: 'Stage',
        sortingFn: (a, b) =>
          STAGE_ORDER[a.original.stage] - STAGE_ORDER[b.original.stage],
        cell: ({ row }) => <StageBadge stage={row.original.stage} />,
      }),
      column.accessor('valueUsd', {
        header: 'Value',
        meta: { className: 'numeric' },
        cell: ({ getValue }) => (
          <span className="mono">{formatUsd(getValue())}</span>
        ),
      }),
      column.accessor('probability', {
        header: 'Probability',
        meta: { className: 'numeric' },
        cell: ({ getValue }) => <span className="mono">{getValue()}%</span>,
      }),
      column.accessor('closeDate', {
        header: 'Close date',
        cell: ({ row }) => (
          <span
            className={row.original.overdue ? 'close-date late' : 'close-date'}
          >
            {formatDate(row.original.closeDate)}
            {row.original.overdue && <LateBadge />}
          </span>
        ),
      }),
      column.display({
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        meta: { className: 'actions-cell' },
        cell: ({ row }) => (
          <RowActions
            name={row.original.name}
            onEdit={() => setDialog({ kind: 'edit', record: row.original })}
            onDelete={() => setDialog({ kind: 'delete', record: row.original })}
          />
        ),
      }),
    ],
    [],
  );

  const newButton = (
    <button
      type="button"
      className="button"
      onClick={() => setDialog({ kind: 'new' })}
    >
      ＋ New deal
    </button>
  );

  return (
    <>
      <PageHeader
        eyebrow="Sales workspace"
        title="Deals"
        subtitle="Every potential sale, with its stage, value and close date."
        actions={newButton}
      />
      {deals.isPending ? (
        <LoadingState label="Loading deals" />
      ) : deals.error ? (
        <ErrorState error={deals.error} onRetry={() => void deals.refetch()} />
      ) : deals.data.length === 0 ? (
        <EmptyState
          title="No deals yet"
          message="Add a deal to start your pipeline."
          action={newButton}
        />
      ) : (
        <DataTable
          data={deals.data}
          columns={columns}
          searchLabel="Search deals"
          initialSorting={[{ id: 'closeDate', desc: false }]}
          getRowId={(deal) => String(deal.id)}
          noMatchesMessage="No deals match your search."
        />
      )}
      {dialog?.kind === 'new' && <DealForm onClose={close} />}
      {dialog?.kind === 'edit' && (
        <DealForm deal={dialog.record} onClose={close} />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteDealDialog record={dialog.record} onClose={close} />
      )}
    </>
  );
}
