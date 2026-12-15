import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TimelineEntry } from '../api/types';
import { contacts, contactTimeline, deals } from '../test/fixtures';
import { detailValue, fakeApi, renderApp, reply } from '../test/support';

describe('Contact detail', () => {
  it('shows the organization, the deals where the contact is main contact and the timeline newest first', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/contacts/11',
        respond: () => ({
          contact: contacts[0],
          deals: [deals[0]],
          timeline: contactTimeline,
        }),
      },
    ]);
    renderApp('/contacts/11');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Jamie Park' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Head of Operations at Northstar Labs'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Northstar Labs' }),
    ).toHaveAttribute('href', '/organizations/1');
    expect(
      screen.getByRole('link', { name: 'Analytics platform expansion' }),
    ).toHaveAttribute('href', '/deals/21');
    const items = within(
      screen.getByRole('list', { name: 'Timeline' }),
    ).getAllByRole('listitem');
    expect(
      items.map((item) => within(item).getByRole('paragraph').textContent),
    ).toEqual([
      'Weekly check-in. Adoption is ahead of plan.',
      'Introductory call.',
    ]);
    expect(items[0]).toHaveTextContent('Overdue');
    expect(items[0]).toHaveTextContent('Added by Sam Lee');
    expect(items[1]).toHaveTextContent('Added by Sample data');
    expect(detailValue('Added by')).toHaveTextContent('Sample data');
  });

  it('logs an activity with a follow-up and shows it in the timeline', async () => {
    let timeline: TimelineEntry[] = [...contactTimeline];
    const api = fakeApi([
      {
        method: 'GET',
        path: '/contacts/11',
        respond: () => ({ contact: contacts[0], deals: [], timeline }),
      },
      {
        method: 'POST',
        path: '/activities',
        respond: (body) => {
          const activity = {
            ...(body as object),
            id: 77,
          } as TimelineEntry['activity'] & object;
          timeline = [
            {
              kind: 'ACTIVITY',
              id: 77,
              occurredAt: activity.occurredAt,
              description: activity.description,
              activity,
              fromStage: null,
              toStage: null,
            },
            ...timeline,
          ];
          return activity;
        },
      },
    ]);
    const { user } = renderApp('/contacts/11');
    await screen.findByRole('heading', { level: 1, name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: /Log activity/ }));
    const dialog = screen.getByRole('dialog', {
      name: 'Log activity for Jamie Park',
    });
    await user.click(
      within(dialog).getByRole('button', { name: 'Log activity' }),
    );
    expect(
      within(dialog).getByText('Enter a description.'),
    ).toBeInTheDocument();

    await user.selectOptions(within(dialog).getByLabelText('Type'), 'Email');
    await user.type(
      within(dialog).getByLabelText('Description'),
      'Sent the renewal quote',
    );
    await user.type(
      within(dialog).getByLabelText('Follow-up date'),
      '2030-01-15',
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Log activity' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    const first = within(
      screen.getByRole('list', { name: 'Timeline' }),
    ).getAllByRole('listitem')[0];
    expect(first).toHaveTextContent('Sent the renewal quote');
    expect(first).toHaveTextContent('Upcoming');
    expect(api.callsTo('POST', '/activities')[0].body).toMatchObject({
      type: 'EMAIL',
      description: 'Sent the renewal quote',
      followUpDate: '2030-01-15',
      completed: false,
      contactId: 11,
      dealId: null,
    });
  });

  it('marks a follow-up done from the timeline', async () => {
    const api = fakeApi([
      {
        method: 'GET',
        path: '/contacts/11',
        respond: () => ({
          contact: contacts[0],
          deals: [],
          timeline: contactTimeline,
        }),
      },
      {
        method: 'PUT',
        path: '/activities/31/completed',
        respond: () => ({ ...contactTimeline[0].activity, completed: true }),
      },
    ]);
    const { user } = renderApp('/contacts/11');
    await screen.findByRole('heading', { level: 1, name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: 'Mark done' }));

    await waitFor(() =>
      expect(api.callsTo('PUT', '/activities/31/completed')).toHaveLength(1),
    );
    expect(api.callsTo('PUT', '/activities/31/completed')[0].body).toEqual({
      completed: true,
    });
  });

  it('explains that deleting a contact also deletes their activities', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/contacts/11',
        respond: () => ({
          contact: contacts[0],
          deals: [],
          timeline: contactTimeline,
        }),
      },
    ]);
    const { user } = renderApp('/contacts/11');
    await screen.findByRole('heading', { level: 1, name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: 'Delete Jamie Park' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'Delete Jamie Park?',
    });
    expect(dialog).toHaveTextContent(
      'Their 2 activities will also be deleted. This cannot be undone.',
    );
  });

  it('blocks deleting a contact that is still the main contact on a deal', async () => {
    fakeApi([
      {
        method: 'GET',
        path: '/contacts/11',
        respond: () => ({
          contact: contacts[0],
          deals: [deals[0]],
          timeline: [],
        }),
      },
    ]);
    const { user } = renderApp('/contacts/11');
    await screen.findByRole('heading', { level: 1, name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: 'Delete Jamie Park' }));

    const dialog = screen.getByRole('dialog', {
      name: 'Jamie Park cannot be deleted yet',
    });
    expect(dialog).toHaveTextContent(
      'Jamie Park is the main contact on 1 deal. Choose another main contact for it first:',
    );
    expect(
      within(dialog).getByRole('link', {
        name: 'Analytics platform expansion',
      }),
    ).toHaveAttribute('href', '/deals/21');
  });

  it('handles a delete conflict and allows deleting a contact with no activities', async () => {
    const api = fakeApi([
      {
        method: 'GET',
        path: '/contacts/11',
        respond: () => ({ contact: contacts[0], deals: [], timeline: [] }),
      },
      {
        method: 'DELETE',
        path: '/contacts/11',
        respond: () =>
          reply(409, {
            message: 'A deal still uses this contact.',
            fieldErrors: {},
            blockingDeals: [deals[0]],
          }),
      },
    ]);
    const { user } = renderApp('/contacts/11');
    await screen.findByRole('heading', { level: 1, name: 'Jamie Park' });
    await user.click(screen.getByRole('button', { name: 'Delete Jamie Park' }));

    const confirmDialog = screen.getByRole('dialog', {
      name: 'Delete Jamie Park?',
    });
    expect(confirmDialog).toHaveTextContent('They have no activities.');
    await user.click(
      within(confirmDialog).getByRole('button', { name: 'Delete' }),
    );

    const blockedDialog = await screen.findByRole('dialog', {
      name: 'Jamie Park cannot be deleted yet',
    });
    expect(blockedDialog).toHaveTextContent(
      'Jamie Park is the main contact on 1 deal.',
    );
    expect(api.callsTo('DELETE', '/contacts/11')).toHaveLength(1);
  });

  it('edits and deletes an activity from the timeline', async () => {
    const api = fakeApi([
      {
        method: 'GET',
        path: '/contacts/11',
        respond: () => ({
          contact: contacts[0],
          deals: [],
          timeline: contactTimeline,
        }),
      },
      { method: 'DELETE', path: '/activities/31', respond: () => undefined },
    ]);
    const { user } = renderApp('/contacts/11');
    await screen.findByRole('heading', { level: 1, name: 'Jamie Park' });

    const entry = screen
      .getByText('Weekly check-in. Adoption is ahead of plan.')
      .closest('li')!;
    await user.click(within(entry).getByRole('button', { name: 'Edit' }));
    expect(
      screen.getByRole('dialog', { name: 'Edit activity' }),
    ).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(within(entry).getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', {
      name: 'Delete this activity?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() =>
      expect(api.callsTo('DELETE', '/activities/31')).toHaveLength(1),
    );
  });
});
