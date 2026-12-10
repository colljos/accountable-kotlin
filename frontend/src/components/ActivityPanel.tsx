import { useState } from 'react';
import { api } from '../api/client';
import { useSaveMutation } from '../api/queries';
import type { Activity, TimelineEntry } from '../api/types';
import { DeleteActivityDialog } from './DeleteDialogs';
import { ActivityForm } from './forms/ActivityForm';
import { Timeline } from './Timeline';

interface ActivityPanelProps {
  entries: TimelineEntry[];
  subject: { contactId: number } | { dealId: number };
  subjectName: string;
}

type ActivityDialog =
  | { kind: 'new' }
  | { kind: 'edit'; activity: Activity }
  | { kind: 'delete'; activity: Activity }
  | null;

/** A contact's or deal's timeline, with logging, editing, completing and deleting activities. */
export function ActivityPanel({
  entries,
  subject,
  subjectName,
}: ActivityPanelProps) {
  const [dialog, setDialog] = useState<ActivityDialog>(null);
  const toggle = useSaveMutation((activity: Activity) =>
    api.activities.setCompleted(activity.id, !activity.completed),
  );
  const close = () => setDialog(null);

  return (
    <section className="panel timeline-panel">
      <div className="panel-head">
        <div>
          <h2>Timeline</h2>
          <div className="hint">Newest first, including stage changes</div>
        </div>
        <button
          type="button"
          className="button"
          onClick={() => setDialog({ kind: 'new' })}
        >
          ＋ Log activity
        </button>
      </div>
      <Timeline
        entries={entries}
        onEdit={(activity) => setDialog({ kind: 'edit', activity })}
        onDelete={(activity) => setDialog({ kind: 'delete', activity })}
        onToggleComplete={(activity) => toggle.mutate(activity)}
      />
      {dialog?.kind === 'new' && (
        <ActivityForm
          subject={subject}
          subjectName={subjectName}
          onClose={close}
        />
      )}
      {dialog?.kind === 'edit' && (
        <ActivityForm
          activity={dialog.activity}
          subject={subject}
          subjectName={subjectName}
          onClose={close}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteActivityDialog record={dialog.activity} onClose={close} />
      )}
    </section>
  );
}
