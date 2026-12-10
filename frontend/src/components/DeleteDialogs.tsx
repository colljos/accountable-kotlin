import { Link } from 'react-router';
import { ApiError, api, errorMessage } from '../api/client';
import {
  queryKeys,
  useContact,
  useDeal,
  useSaveMutation,
} from '../api/queries';
import type { Activity, Contact, Deal, Organization } from '../api/types';
import { plural } from '../lib/domain';
import { ConfirmDialog } from './Modal';
import { ErrorState, LoadingState } from './StateViews';

interface DeleteDialogProps<T> {
  record: T;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteOrganizationDialog({
  record,
  onClose,
  onDeleted,
}: DeleteDialogProps<Organization>) {
  const remove = useSaveMutation((id: number) => api.organizations.remove(id), {
    excludeQueryKey: queryKeys.organization(record.id),
  });
  const linked = [
    plural(record.contactCount, 'contact'),
    plural(record.dealCount, 'deal'),
  ].join(' and ');
  return (
    <ConfirmDialog
      title={`Delete ${record.name}?`}
      busy={remove.isPending}
      error={remove.error ? errorMessage(remove.error) : null}
      onCancel={onClose}
      onConfirm={() =>
        remove.mutate(record.id, { onSuccess: () => (onDeleted ?? onClose)() })
      }
    >
      <p>
        Its {linked} will be kept, but they will no longer be linked to an
        organization.
      </p>
      <p className="muted">This cannot be undone.</p>
    </ConfirmDialog>
  );
}

function BlockingDeals({ deals }: { deals: Deal[] }) {
  return (
    <ul className="plain-list">
      {deals.map((deal) => (
        <li key={deal.id}>
          <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
        </li>
      ))}
    </ul>
  );
}

export function DeleteContactDialog({
  record,
  onClose,
  onDeleted,
}: DeleteDialogProps<Contact>) {
  const detail = useContact(record.id);
  const remove = useSaveMutation((id: number) => api.contacts.remove(id), {
    excludeQueryKey: queryKeys.contact(record.id),
  });
  const title = `Delete ${record.name}?`;

  if (detail.isPending) {
    return (
      <ConfirmDialog
        title={title}
        onCancel={onClose}
        onConfirm={() => undefined}
        canConfirm={false}
      >
        <LoadingState label="Checking linked records" />
      </ConfirmDialog>
    );
  }
  if (detail.error) {
    return (
      <ConfirmDialog
        title={title}
        onCancel={onClose}
        onConfirm={() => undefined}
        canConfirm={false}
      >
        <ErrorState
          error={detail.error}
          onRetry={() => void detail.refetch()}
        />
      </ConfirmDialog>
    );
  }

  const blockedBy =
    remove.error instanceof ApiError && remove.error.status === 409
      ? remove.error.blockingDeals
      : detail.data.deals;
  if (blockedBy.length > 0) {
    return (
      <ConfirmDialog
        title={`${record.name} cannot be deleted yet`}
        onCancel={onClose}
        onConfirm={() => undefined}
        canConfirm={false}
      >
        <p>
          {record.name} is the main contact on{' '}
          {plural(blockedBy.length, 'deal')}. Choose another main contact for{' '}
          {blockedBy.length === 1 ? 'it' : 'them'} first:
        </p>
        <BlockingDeals deals={blockedBy} />
      </ConfirmDialog>
    );
  }

  const activities = detail.data.timeline.filter(
    (entry) => entry.kind === 'ACTIVITY',
  ).length;
  return (
    <ConfirmDialog
      title={title}
      busy={remove.isPending}
      error={remove.error ? errorMessage(remove.error) : null}
      onCancel={onClose}
      onConfirm={() =>
        remove.mutate(record.id, { onSuccess: () => (onDeleted ?? onClose)() })
      }
    >
      <p>
        {activities === 0
          ? 'They have no activities.'
          : `Their ${plural(activities, 'activity', 'activities')} will also be deleted.`}{' '}
        This cannot be undone.
      </p>
    </ConfirmDialog>
  );
}

export function DeleteDealDialog({
  record,
  onClose,
  onDeleted,
}: DeleteDialogProps<Deal>) {
  const detail = useDeal(record.id);
  const remove = useSaveMutation((id: number) => api.deals.remove(id), {
    excludeQueryKey: queryKeys.deal(record.id),
  });
  const title = `Delete ${record.name}?`;

  if (detail.isPending) {
    return (
      <ConfirmDialog
        title={title}
        onCancel={onClose}
        onConfirm={() => undefined}
        canConfirm={false}
      >
        <LoadingState label="Checking linked records" />
      </ConfirmDialog>
    );
  }

  const timeline = detail.data?.timeline ?? [];
  const activities = timeline.filter(
    (entry) => entry.kind === 'ACTIVITY',
  ).length;
  const stageChanges = timeline.length - activities;
  return (
    <ConfirmDialog
      title={title}
      busy={remove.isPending}
      error={remove.error ? errorMessage(remove.error) : null}
      onCancel={onClose}
      onConfirm={() =>
        remove.mutate(record.id, { onSuccess: () => (onDeleted ?? onClose)() })
      }
    >
      <p>
        Its {plural(activities, 'activity', 'activities')} and{' '}
        {plural(stageChanges, 'stage change')} will also be deleted. This cannot
        be undone.
      </p>
    </ConfirmDialog>
  );
}

export function DeleteActivityDialog({
  record,
  onClose,
}: DeleteDialogProps<Activity>) {
  const remove = useSaveMutation((id: number) => api.activities.remove(id));
  return (
    <ConfirmDialog
      title="Delete this activity?"
      busy={remove.isPending}
      error={remove.error ? errorMessage(remove.error) : null}
      onCancel={onClose}
      onConfirm={() => remove.mutate(record.id, { onSuccess: onClose })}
    >
      <p>
        “{record.description}” will be removed from the timeline
        {record.followUpDate ? ' and from the dashboard follow-ups' : ''}.
      </p>
    </ConfirmDialog>
  );
}
