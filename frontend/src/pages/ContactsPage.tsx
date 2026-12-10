import { createColumnHelper } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useContacts } from '../api/queries';
import type { Contact, ContactStatus } from '../api/types';
import { StatusBadge } from '../components/Badges';
import { DataTable } from '../components/DataTable';
import { DeleteContactDialog } from '../components/DeleteDialogs';
import { ContactForm } from '../components/forms/ContactForm';
import { PageHeader } from '../components/PageHeader';
import { RowActions, type RecordDialog } from '../components/RowActions';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { CONTACT_STATUSES, statusLabel } from '../lib/domain';

const column = createColumnHelper<Contact>();
const STATUS_ORDER: Record<ContactStatus, number> = {
  LEAD: 0,
  QUALIFIED: 1,
  CUSTOMER: 2,
};

export function ContactsPage() {
  const contacts = useContacts();
  const [status, setStatus] = useState<ContactStatus | 'ALL'>('ALL');
  const [dialog, setDialog] = useState<RecordDialog<Contact>>(null);
  const close = () => setDialog(null);

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Name',
        cell: ({ row }) => (
          <Link className="record-link" to={`/contacts/${row.original.id}`}>
            {row.original.name}
          </Link>
        ),
      }),
      column.accessor((contact) => contact.organizationName ?? '', {
        id: 'organization',
        header: 'Organization',
      }),
      column.accessor('jobTitle', { header: 'Job title' }),
      column.accessor('email', { header: 'Email' }),
      column.accessor('phone', { header: 'Phone' }),
      column.accessor((contact) => statusLabel(contact.status), {
        id: 'status',
        header: 'Status',
        sortingFn: (a, b) =>
          STATUS_ORDER[a.original.status] - STATUS_ORDER[b.original.status],
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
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

  const all = contacts.data ?? [];
  const visible =
    status === 'ALL' ? all : all.filter((contact) => contact.status === status);
  const newButton = (
    <button
      type="button"
      className="button"
      onClick={() => setDialog({ kind: 'new' })}
    >
      ＋ New contact
    </button>
  );

  const statusFilter = (
    <div className="segmented" role="group" aria-label="Filter by status">
      {[{ status: 'ALL' as const, label: 'All' }, ...CONTACT_STATUSES].map(
        (item) => {
          const count =
            item.status === 'ALL'
              ? all.length
              : all.filter((contact) => contact.status === item.status).length;
          return (
            <button
              key={item.status}
              type="button"
              aria-pressed={status === item.status}
              onClick={() => setStatus(item.status)}
            >
              {item.label} <span className="segment-count">{count}</span>
            </button>
          );
        },
      )}
    </div>
  );

  return (
    <>
      <PageHeader
        eyebrow="Sales workspace"
        title="Contacts"
        subtitle="The people you deal with: leads, qualified contacts and customers."
        actions={newButton}
      />
      {contacts.isPending ? (
        <LoadingState label="Loading contacts" />
      ) : contacts.error ? (
        <ErrorState
          error={contacts.error}
          onRetry={() => void contacts.refetch()}
        />
      ) : all.length === 0 ? (
        <EmptyState
          title="No contacts yet"
          message="Add the people you sell to, starting with your leads."
          action={newButton}
        />
      ) : (
        <DataTable
          data={visible}
          columns={columns}
          searchLabel="Search contacts"
          toolbar={statusFilter}
          initialSorting={[{ id: 'name', desc: false }]}
          getRowId={(contact) => String(contact.id)}
          noMatchesMessage="No contacts match your search and filter."
        />
      )}
      {dialog?.kind === 'new' && <ContactForm onClose={close} />}
      {dialog?.kind === 'edit' && (
        <ContactForm contact={dialog.record} onClose={close} />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteContactDialog record={dialog.record} onClose={close} />
      )}
    </>
  );
}
