import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TimelineEntry } from '../api/types';
import { contacts, contactTimeline, deals } from '../test/fixtures';
import { fakeApi, renderApp } from '../test/support';

describe('Contact detail', () => {
  it('shows the organization, the deals where the contact is main contact and the timeline newest first', async () => {
    fakeApi([{ method: 'GET', path: '/contacts/11', respond: () => ({ contact: contacts[0], deals: [deals[0]], timeline: contactTimeline }) }]);
    renderApp('/contacts/11');

    expect(await screen.findByRole('heading', { level: 1, name: 'Jamie Park' })).toBeInTheDocument();
    expect(screen.getByText('Head of Operations at Northstar Labs')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Northstar Labs' })).toHaveAttribute('href', '/organizations/1');
    expect(screen.getByRole('link', { name: 'Analytics platform expansion' })).toHaveAttribute('href', '/deals/21');
    const items = within(screen.getByRole('list', { name: 'Timeline' })).getAllByRole('listitem');
    expect(items.map((item) => within(item).getByRole('paragraph').textContent)).toEqual([
      'Weekly check-in. Adoption is ahead of plan.',
      'Introductory call.',
    ]);
    expect(items[0]).toHaveTextContent('Overdue');
  });

  it('logs an activity with a follow-up and shows it in the timeline', async () => {
    let timeline: TimelineEntry[] = [...contactTimeline];
    const api = fakeApi([
      { method: 'GET', path: '/contacts/11', respond: () => ({ contact: contacts[0], deals: [], timeline }) },
      {
        method: 'POST',
        path: '/activities',
        respond: (body) => {
          const activity = { ...(body as object), id: 77 } as TimelineEntry['activity'] & object;
          timeline = [{ kind: 'ACTIVITY', id: 77, occurredAt: activity.occurredAt, description: activity.description, activity, fromStage: null, toStage: null }, ...timeline];
          return activity;
        },
      },
    ]);
    const { user } = renderApp('/contacts/11');
    await screen.findByRole('heading', { level: 1, name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: /Log activity/ }));
    const dialog = screen.getByRole('dialog', { name: 'Log activity for Jamie Park' });
    await user.click(within(dialog).getByRole('button', { name: 'Log activity' }));
    expect(within(dialog).getByText('Enter a description.')).toBeInTheDocument();

    await user.selectOptions(within(dialog).getByLabelText('Type'), 'Email');
    await user.type(within(dialog).getByLabelText('Description'), 'Sent the renewal quote');
    await user.type(within(dialog).getByLabelText('Follow-up date'), '2030-01-15');
    await user.click(within(dialog).getByRole('button', { name: 'Log activity' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const first = within(screen.getByRole('list', { name: 'Timeline' })).getAllByRole('listitem')[0];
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
      { method: 'GET', path: '/contacts/11', respond: () => ({ contact: contacts[0], deals: [], timeline: contactTimeline }) },
      { method: 'PUT', path: '/activities/31/completed', respond: () => ({ ...contactTimeline[0].activity, completed: true }) },
    ]);
    const { user } = renderApp('/contacts/11');
    await screen.findByRole('heading', { level: 1, name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: 'Mark done' }));

    await waitFor(() => expect(api.callsTo('PUT', '/activities/31/completed')).toHaveLength(1));
    expect(api.callsTo('PUT', '/activities/31/completed')[0].body).toEqual({ completed: true });
  });

  it('explains that deleting a contact also deletes their activities', async () => {
    fakeApi([{ method: 'GET', path: '/contacts/11', respond: () => ({ contact: contacts[0], deals: [], timeline: contactTimeline }) }]);
    const { user } = renderApp('/contacts/11');
    await screen.findByRole('heading', { level: 1, name: 'Jamie Park' });

    await user.click(screen.getByRole('button', { name: 'Delete Jamie Park' }));

    const dialog = await screen.findByRole('dialog', { name: 'Delete Jamie Park?' });
    expect(dialog).toHaveTextContent('Their 2 activities will also be deleted. This cannot be undone.');
  });
});
