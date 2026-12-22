import { addDays, formatDisplayDate, todayISO } from '../domain/dates';
import type { ISODate } from '../domain/types';
import type { TFunction } from '../i18n/translate';

/** "Aaj · 22 Dec 2026", "Kal · 21 Dec 2026", or just the date. */
export function dayLabel(t: TFunction, date: ISODate): string {
  const today = todayISO();
  if (date === today) return `${t('daily.today')} · ${formatDisplayDate(date)}`;
  if (date === addDays(today, -1)) return `${t('daily.yesterday')} · ${formatDisplayDate(date)}`;
  return formatDisplayDate(date);
}
