import type { ISODate } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as 'YYYY-MM-DD' (not UTC, so late-night entries keep the right day). */
export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(now: Date = new Date()): ISODate {
  return toISODate(now);
}

/** Parses 'YYYY-MM-DD' as a local date (midnight). */
export function fromISODate(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toISODate(fromISODate(value)) === value;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Name of a budget month from its start date, e.g. "Dec 2026". */
export function monthLabel(startDate: ISODate): string {
  const d = fromISODate(startDate);
  return `${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Display form of a date, e.g. "22 Dec 2026". */
export function formatDisplayDate(iso: ISODate): string {
  const d = fromISODate(iso);
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** The date `days` days after (or before, if negative) the given date. */
export function addDays(iso: ISODate, days: number): ISODate {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Number of calendar days from `from` to `to`, both included (0 if `to` is before `from`). */
export function daysInclusive(from: ISODate, to: ISODate): number {
  const ms = fromISODate(to).getTime() - fromISODate(from).getTime();
  return Math.max(0, Math.round(ms / 86_400_000) + 1);
}
