import type { Activity, TimelineEntry } from '../api/types';
import { activityTypeLabel, stageLabel } from '../lib/domain';
import {
  describeFollowUp,
  followUpStatus,
  formatDateTime,
  todayIso,
} from '../lib/format';
import { AddedBy } from './AddedBy';
import { FollowUpBadge } from './Badges';
import { EmptyState } from './StateViews';

const ICONS = { NOTE: '✎', CALL: '☏', EMAIL: '✉', STAGE_CHANGE: '→' } as const;

interface TimelineProps {
  entries: TimelineEntry[];
  onEdit: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
  onToggleComplete: (activity: Activity) => void;
  today?: string;
}

/** A record's history, newest first: logged activities and automatic stage changes. */
export function Timeline({
  entries,
  onEdit,
  onDelete,
  onToggleComplete,
  today = todayIso(),
}: TimelineProps) {
  if (entries.length === 0) {
    return (
      <EmptyState
        title="No activity yet"
        message="Log a note, call or email to start the timeline."
      />
    );
  }
  return (
    <ol className="timeline" aria-label="Timeline">
      {entries.map((entry) => {
        const activity = entry.activity;
        const icon = activity ? ICONS[activity.type] : ICONS.STAGE_CHANGE;
        return (
          <li
            key={`${entry.kind}-${entry.id}`}
            className={`timeline-item kind-${entry.kind.toLowerCase()}`}
          >
            <span className="timeline-icon" aria-hidden="true">
              {icon}
            </span>
            <div className="timeline-content">
              <div className="timeline-title">
                <strong>
                  {activity ? activityTypeLabel(activity.type) : 'Stage change'}
                </strong>
                <time dateTime={entry.occurredAt}>
                  {formatDateTime(entry.occurredAt)}
                </time>
                {activity && <AddedBy name={activity.addedBy} />}
              </div>
              <p>
                {activity || !entry.fromStage || !entry.toStage
                  ? entry.description
                  : `Moved from ${stageLabel(entry.fromStage)} to ${stageLabel(entry.toStage)}`}
              </p>
              {activity?.followUpDate && (
                <div className="timeline-follow-up">
                  {activity.completed ? (
                    <span className="badge follow-done">Follow-up done</span>
                  ) : (
                    <FollowUpBadge
                      status={followUpStatus(activity.followUpDate, today)}
                    />
                  )}
                  <span>
                    {describeFollowUp(activity.followUpDate, today).replace(
                      'Due ',
                      'Follow up ',
                    )}
                  </span>
                </div>
              )}
            </div>
            {activity && (
              <div className="row-actions">
                {activity.followUpDate && (
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => onToggleComplete(activity)}
                  >
                    {activity.completed ? 'Reopen' : 'Mark done'}
                  </button>
                )}
                <button
                  type="button"
                  className="link-button"
                  onClick={() => onEdit(activity)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="link-button danger-text"
                  onClick={() => onDelete(activity)}
                >
                  Delete
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
