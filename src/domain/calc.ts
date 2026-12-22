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
