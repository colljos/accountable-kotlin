import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Activity, TimelineEntry } from '../api/types';
import { Timeline } from './Timeline';

const makeActivity = (overrides: Partial<Activity> = {}): Activity => ({
  id: 1,
  type: 'CALL',
  description: 'Talked through next steps.',
  occurredAt: '2026-12-10T09:00',
  followUpDate: null,
  completed: false,
  contactId: 11,
  dealId: null,
  addedBy: 'Sam Lee',
  ...overrides,
});

const activityEntry = (activity: Activity): TimelineEntry => ({
  kind: 'ACTIVITY',
  id: activity.id,
  occurredAt: activity.occurredAt,
  description: activity.description,
  activity,
  fromStage: null,
  toStage: null,
});

const stageEntry = (overrides: Partial<TimelineEntry> = {}): TimelineEntry => ({
  kind: 'STAGE_CHANGE',
  id: 9,
  occurredAt: '2026-12-09T10:00',
  description: 'Stage changed automatically.',
  activity: null,
  fromStage: 'NEW',
  toStage: 'PROPOSAL',
  ...overrides,
});

describe('Timeline', () => {
  it('shows an empty state when there are no entries', () => {
    render(
      <Timeline
        entries={[]}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onToggleComplete={vi.fn()}
      />,
    );

    expect(screen.getByText('No activity yet')).toBeInTheDocument();
  });

  it('shows activity actions and follow-up states alongside stage changes', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const onToggleComplete = vi.fn();
    const noFollowUp = makeActivity({ id: 1 });
    const openFollowUp = makeActivity({
      id: 2,
      description: 'Confirm the budget owner.',
      followUpDate: '2026-12-10',
    });
    const completedFollowUp = makeActivity({
      id: 3,
      type: 'EMAIL',
      description: 'Sent the updated proposal.',
      followUpDate: '2026-12-09',
      completed: true,
    });

    render(
      <Timeline
        entries={[
          activityEntry(noFollowUp),
          activityEntry(openFollowUp),
          activityEntry(completedFollowUp),
          stageEntry(),
          stageEntry({ id: 10, fromStage: null }),
        ]}
        onEdit={onEdit}
        onDelete={onDelete}
        onToggleComplete={onToggleComplete}
        today="2026-12-10"
      />,
    );

    const plainActivity = screen
      .getByText(noFollowUp.description)
      .closest('li');
    expect(plainActivity).not.toHaveTextContent('Mark done');
    await user.click(
      within(plainActivity!).getByRole('button', { name: 'Edit' }),
    );
    await user.click(
      within(plainActivity!).getByRole('button', { name: 'Delete' }),
    );
    expect(onEdit).toHaveBeenCalledWith(noFollowUp);
    expect(onDelete).toHaveBeenCalledWith(noFollowUp);

    const openItem = screen.getByText(openFollowUp.description).closest('li');
    expect(openItem).toHaveTextContent('Due today');
    await user.click(
      within(openItem!).getByRole('button', { name: 'Mark done' }),
    );
    expect(onToggleComplete).toHaveBeenCalledWith(openFollowUp);

    const completedItem = screen
      .getByText(completedFollowUp.description)
      .closest('li');
    expect(completedItem).toHaveTextContent('Follow-up done');
    await user.click(
      within(completedItem!).getByRole('button', { name: 'Reopen' }),
    );
    expect(onToggleComplete).toHaveBeenCalledWith(completedFollowUp);

    expect(screen.getByText('Moved from New to Proposal')).toBeInTheDocument();
    expect(
      screen.getByText('Stage changed automatically.'),
    ).toBeInTheDocument();
  });

  it('shows who added each activity, but not on stage changes', () => {
    render(
      <Timeline
        entries={[
          activityEntry(makeActivity({ id: 1, addedBy: 'Sam Lee' })),
          activityEntry(
            makeActivity({
              id: 2,
              description: 'Imported call.',
              addedBy: 'Sample data',
            }),
          ),
          stageEntry(),
        ]}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onToggleComplete={vi.fn()}
      />,
    );

    const items = within(
      screen.getByRole('list', { name: 'Timeline' }),
    ).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Added by Sam Lee');
    expect(items[1]).toHaveTextContent('Added by Sample data');
    expect(items[2]).not.toHaveTextContent('Added by');
  });
});
