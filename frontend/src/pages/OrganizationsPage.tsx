import { createColumnHelper } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useOrganizations } from '../api/queries';
import type { Organization } from '../api/types';
import { DataTable } from '../components/DataTable';
import { DeleteOrganizationDialog } from '../components/DeleteDialogs';
import { OrganizationForm } from '../components/forms/OrganizationForm';
import { PageHeader } from '../components/PageHeader';
import { RowActions, type RecordDialog } from '../components/RowActions';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';

const column = createColumnHelper<Organization>();

export function OrganizationsPage() {
  const organizations = useOrganizations();
  const [dialog, setDialog] = useState<RecordDialog<Organization>>(null);
  const close = () => setDialog(null);

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Name',
        cell: ({ row }) => (
          <Link
            className="record-link"
            to={`/organizations/${row.original.id}`}
          >
            {row.original.name}
          </Link>
        ),
      }),
      column.accessor('industry', { header: 'Industry' }),
      column.accessor('website', { header: 'Website' }),
      column.accessor('contactCount', {
        header: 'Contacts',
        meta: { className: 'numeric' },
      }),
      column.accessor('dealCount', {
        header: 'Deals',
        meta: { className: 'numeric' },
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
      ＋ New organization
    </button>
  );

  return (
    <>
      <PageHeader
        eyebrow="Sales workspace"
        title="Organizations"
        subtitle="The companies you do business with."
        actions={newButton}
      />
      {organizations.isPending ? (
        <LoadingState label="Loading organizations" />
      ) : organizations.error ? (
        <ErrorState
          error={organizations.error}
          onRetry={() => void organizations.refetch()}
        />
      ) : organizations.data.length === 0 ? (
        <EmptyState
          title="No organizations yet"
          message="Add the companies you sell to."
          action={newButton}
        />
      ) : (
        <DataTable
          data={organizations.data}
          columns={columns}
          searchLabel="Search organizations"
          initialSorting={[{ id: 'name', desc: false }]}
          getRowId={(organization) => String(organization.id)}
          noMatchesMessage="No organizations match your search."
        />
      )}
      {dialog?.kind === 'new' && <OrganizationForm onClose={close} />}
      {dialog?.kind === 'edit' && (
        <OrganizationForm organization={dialog.record} onClose={close} />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteOrganizationDialog record={dialog.record} onClose={close} />
      )}
    </>
  );
}
