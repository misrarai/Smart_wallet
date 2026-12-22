import { daysInclusive } from './dates';
import type { Expense, Fund, ISODate, Source } from './types';

/**
 * All totals are computed from entries every time; nothing here is stored.
 * Every function expects the entries of ONE month (salary and Extra both
 * restart from zero each month).
 */

type Amounted = { amountMilli: number; source: Source };

function sumBySource(items: readonly Amounted[], source: Source): number {
  let total = 0;
  for (const item of items) if (item.source === source) total += item.amountMilli;
  return total;
}

export const salaryTotal = (funds: readonly Fund[]) => sumBySource(funds, 'salary');
export const salaryKharcha = (expenses: readonly Expense[]) => sumBySource(expenses, 'salary');
export const extraTotal = (funds: readonly Fund[]) => sumBySource(funds, 'extra');
export const extraKharcha = (expenses: readonly Expense[]) => sumBySource(expenses, 'extra');

/** Bachat = this month's salary − this month's salary kharcha. Can go negative. */
export function bachat(funds: readonly Fund[], expenses: readonly Expense[]): number {
  return salaryTotal(funds) - salaryKharcha(expenses);
}

/** Extra baqi = this month's Extra paise − this month's Extra kharcha. Can go negative. */
export function extraBaqi(funds: readonly Fund[], expenses: readonly Expense[]): number {
  return extraTotal(funds) - extraKharcha(expenses);
}

/** Kharcha dated on the given day. Without a source, counts salary and Extra together. */
export function kharchaOnDate(expenses: readonly Expense[], date: ISODate, source?: Source): number {
  let total = 0;
  for (const e of expenses) {
    if (e.date === date && (source === undefined || e.source === source)) total += e.amountMilli;
  }
  return total;
}

export interface CategoryTotal {
  categoryId: number;
  totalMilli: number;
  count: number;
}

/** Per-category totals for one source, largest first (ties by category id). */
export function categoryTotals(expenses: readonly Expense[], source: Source): CategoryTotal[] {
  const map = new Map<number, CategoryTotal>();
  for (const e of expenses) {
    if (e.source !== source) continue;
    const row = map.get(e.categoryId) ?? { categoryId: e.categoryId, totalMilli: 0, count: 0 };
    row.totalMilli += e.amountMilli;
    row.count += 1;
    map.set(e.categoryId, row);
  }
  return [...map.values()].sort((a, b) => b.totalMilli - a.totalMilli || a.categoryId - b.categoryId);
}

export interface MonthSummary {
  salaryTotal: number;
  salaryKharcha: number;
  bachat: number;
  extraTotal: number;
  extraKharcha: number;
  extraBaqi: number;
  hasSalary: boolean;
}

export function summarizeMonth(funds: readonly Fund[], expenses: readonly Expense[]): MonthSummary {
  const s = salaryTotal(funds);
  const sk = salaryKharcha(expenses);
  const x = extraTotal(funds);
  const xk = extraKharcha(expenses);
  return {
    salaryTotal: s,
    salaryKharcha: sk,
    bachat: s - sk,
    extraTotal: x,
    extraKharcha: xk,
    extraBaqi: x - xk,
    hasSalary: funds.some((f) => f.source === 'salary'),
  };
}

export interface DayGroup {
  date: ISODate;
  /** What was spent that day from this portion. */
  spentMilli: number;
  /** That day's expenses from this portion, in the order given (newest first from the repository). */
  expenses: Expense[];
  /**
   * Money left in this portion at the end of the day: money added up to this
   * day minus kharcha up to this day. The last day equals Bachat (salary) or
   * Extra baqi (extra).
   */
  leftMilli: number;
}

/**
 * Day-by-day kharcha of ONE portion (salary or Extra), newest day first, with
 * what was left of that portion after each day. The two portions never mix.
 */
export function dailyLedger(funds: readonly Fund[], expenses: readonly Expense[], source: Source): DayGroup[] {
  const byDate = new Map<ISODate, DayGroup>();
  for (const e of expenses) {
    if (e.source !== source) continue;
    let g = byDate.get(e.date);
    if (!g) {
      g = { date: e.date, spentMilli: 0, expenses: [], leftMilli: 0 };
      byDate.set(e.date, g);
    }
    g.spentMilli += e.amountMilli;
    g.expenses.push(e);
  }
  const days = [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const portionFunds = funds.filter((f) => f.source === source);
  let spent = 0;
  for (const day of days) {
    spent += day.spentMilli;
    let added = 0;
    for (const f of portionFunds) if (f.date <= day.date) added += f.amountMilli;
    day.leftMilli = added - spent;
  }
  return days.reverse();
}

export interface RangeTotal {
  from: ISODate;
  to: ISODate;
  /** Calendar days in the range, both ends included. */
  days: number;
  totalMilli: number;
  salaryMilli: number;
  extraMilli: number;
  count: number;
  /** The range's expenses, in the order given. */
  expenses: Expense[];
}

/** "Total kharcha" for any dates: everything spent from `from` to `to` (both included). */
export function rangeTotal(expenses: readonly Expense[], from: ISODate, to: ISODate): RangeTotal {
  const [a, b] = from <= to ? [from, to] : [to, from];
  const inRange = expenses.filter((e) => e.date >= a && e.date <= b);
  const salaryMilli = salaryKharcha(inRange);
  const extraMilli = extraKharcha(inRange);
  return {
    from: a,
    to: b,
    days: daysInclusive(a, b),
    totalMilli: salaryMilli + extraMilli,
    salaryMilli,
    extraMilli,
    count: inRange.length,
    expenses: inRange,
  };
}
