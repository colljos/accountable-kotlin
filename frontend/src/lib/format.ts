import type { FollowUpStatus } from '../api/types';

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const usdCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** Whole US dollars, always with the currency symbol, for example $38,400. */
export const formatUsd = (value: number) => usd.format(value);

/** Short US dollar figures for charts, for example $70K. */
export const formatUsdCompact = (value: number) => usdCompact.format(value);

const pad = (value: number) => String(value).padStart(2, '0');

/** Reads an ISO date such as 2026-12-09 as a local calendar day, never shifted by time zone. */
export function parseLocalDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Reads an ISO local date-time such as 2026-12-09T10:30 in the computer's time zone. */
export function parseLocalDateTime(isoDateTime: string): Date {
  const [datePart, timePart = '00:00'] = isoDateTime.split('T');
  const [hours, minutes, seconds = 0] = timePart.split(':').map(Number);
  const date = parseLocalDate(datePart);
  date.setHours(hours, minutes, Math.floor(seconds));
  return date;
}

export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const todayIso = (now: Date = new Date()) => toIsoDate(now);

/** The current local time in the format a datetime-local input uses, for example 2026-12-09T15:04. */
export const nowLocalInput = (now: Date = new Date()) =>
  `${toIsoDate(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}`;

export const formatDate = (isoDate: string) =>
  parseLocalDate(isoDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

export const formatShortDate = (isoDate: string) =>
  parseLocalDate(isoDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

export const formatDateTime = (isoDateTime: string) =>
  parseLocalDateTime(isoDateTime).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export const formatMonth = (yearMonth: string) => {
  const [year, month] = yearMonth.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
  });
};

export const formatLongDate = (isoDate: string) =>
  parseLocalDate(isoDate).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

/** How long ago something happened, in short words: 5 min ago, 3h ago, Yesterday, or the date. */
export function formatRelative(
  isoDateTime: string,
  now: Date = new Date(),
): string {
  const then = parseLocalDateTime(isoDateTime);
  const minutes = Math.round((now.getTime() - then.getTime()) / 60_000);
  if (minutes < 0) return formatShortDate(isoDateTime.slice(0, 10));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (toIsoDate(then) === toIsoDate(now))
    return `${Math.floor(minutes / 60)}h ago`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (toIsoDate(then) === toIsoDate(yesterday)) return 'Yesterday';
  return formatShortDate(isoDateTime.slice(0, 10));
}

/** The same rule the backend uses: before today is overdue, today is due today, later is upcoming. */
export function followUpStatus(
  followUpDate: string,
  today: string,
): FollowUpStatus {
  if (followUpDate < today) return 'OVERDUE';
  if (followUpDate === today) return 'DUE_TODAY';
  return 'UPCOMING';
}

export function describeFollowUp(followUpDate: string, today: string): string {
  const status = followUpStatus(followUpDate, today);
  if (status === 'DUE_TODAY') return 'Due today';
  const days = Math.round(
    (parseLocalDate(followUpDate).getTime() - parseLocalDate(today).getTime()) /
      86_400_000,
  );
  if (status === 'OVERDUE')
    return days === -1 ? '1 day late' : `${-days} days late`;
  if (days === 1) return 'Tomorrow';
  return `Due ${formatShortDate(followUpDate)}`;
}
