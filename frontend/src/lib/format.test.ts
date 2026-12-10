import { describe, expect, it } from 'vitest';
import {
  describeFollowUp,
  followUpStatus,
  formatDate,
  formatDateTime,
  formatMonth,
  formatRelative,
  formatShortDate,
  formatUsd,
  formatUsdCompact,
  nowLocalInput,
  parseLocalDate,
} from './format';

describe('money', () => {
  it('always shows whole US dollars with the currency', () => {
    expect(formatUsd(38_400)).toBe('$38,400');
    expect(formatUsd(0)).toBe('$0');
    expect(formatUsd(1_234_567)).toBe('$1,234,567');
  });

  it('shortens chart labels but keeps the currency', () => {
    expect(formatUsdCompact(70_000)).toBe('$70K');
    expect(formatUsdCompact(153_200)).toBe('$153.2K');
  });
});

describe('dates', () => {
  it('reads ISO dates as local calendar days without shifting them', () => {
    const date = parseLocalDate('2026-12-01');
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([
      2026, 11, 1,
    ]);
    expect(formatDate('2026-12-01')).toBe('Dec 1, 2026');
    expect(formatShortDate('2027-01-12')).toBe('Jan 12');
  });

  it('formats date-times and months for timelines and charts', () => {
    expect(formatDateTime('2026-12-09T15:04')).toBe('Dec 9, 2026, 3:04 PM');
    expect(formatMonth('2026-02')).toBe('Feb');
    expect(nowLocalInput(new Date(2026, 11, 9, 8, 5))).toBe('2026-12-09T08:05');
  });

  it('describes how long ago something happened', () => {
    const now = new Date(2026, 11, 9, 15, 0);
    expect(formatRelative('2026-12-09T14:30', now)).toBe('30 min ago');
    expect(formatRelative('2026-12-09T09:00', now)).toBe('6h ago');
    expect(formatRelative('2026-12-08T09:00', now)).toBe('Yesterday');
    expect(formatRelative('2026-11-20T09:00', now)).toBe('Nov 20');
  });
});

describe('follow-ups', () => {
  it('marks dates before today overdue, today due today and later upcoming', () => {
    expect(followUpStatus('2026-12-08', '2026-12-09')).toBe('OVERDUE');
    expect(followUpStatus('2026-12-09', '2026-12-09')).toBe('DUE_TODAY');
    expect(followUpStatus('2026-12-10', '2026-12-09')).toBe('UPCOMING');
  });

  it('describes follow-up dates in plain words', () => {
    expect(describeFollowUp('2026-12-07', '2026-12-09')).toBe('2 days late');
    expect(describeFollowUp('2026-12-08', '2026-12-09')).toBe('1 day late');
    expect(describeFollowUp('2026-12-09', '2026-12-09')).toBe('Due today');
    expect(describeFollowUp('2026-12-10', '2026-12-09')).toBe('Tomorrow');
    expect(describeFollowUp('2026-12-20', '2026-12-09')).toBe('Due Dec 20');
  });
});
