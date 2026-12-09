import type { ContactStatus, FollowUpStatus, Stage } from '../api/types';
import { STAGE_BY_KEY, statusLabel } from '../lib/domain';

export function StageBadge({ stage }: { stage: Stage }) {
  const info = STAGE_BY_KEY[stage];
  return (
    <span className="badge" style={{ background: info.tint }}>
      <i className="dot" style={{ background: info.color }} aria-hidden="true" />
      {info.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: ContactStatus }) {
  return <span className={`badge status-${status.toLowerCase()}`}>{statusLabel(status)}</span>;
}

export function LateBadge() {
  return <span className="badge badge-late">Late</span>;
}

const FOLLOW_UP_LABELS: Record<FollowUpStatus, string> = {
  OVERDUE: 'Overdue',
  DUE_TODAY: 'Due today',
  UPCOMING: 'Upcoming',
};

export function FollowUpBadge({ status }: { status: FollowUpStatus }) {
  return <span className={`badge follow-${status.toLowerCase().replace('_', '-')}`}>{FOLLOW_UP_LABELS[status]}</span>;
}
