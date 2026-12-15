import { describe, expect, it } from 'vitest';
import { fakeApi } from '../test/support';
import { searchRecords } from './search';

describe('searchRecords', () => {
  it('sends the text so that every character arrives as typed', async () => {
    const results = {
      organizations: [{ id: 1, name: '100% Growth & Co' }],
      contacts: [],
      deals: [],
    };
    const api = fakeApi([
      {
        method: 'GET',
        path: '/search?q=100%25%20Growth%20%26%20Co',
        respond: () => results,
      },
    ]);

    await expect(searchRecords('100% Growth & Co')).resolves.toEqual(results);
    expect(api.calls).toHaveLength(1);
  });
});
