import type { MonthSummary } from '../domain/calc';
import { monthLabel } from '../domain/dates';
import type { ISODate, Month, MonthStatus } from '../domain/types';
import type { SqlDb } from './types';

type MonthRow = { id: number; name: string; start_date: string; end_date: string | null; status: MonthStatus };

const toMonth = (r: MonthRow): Month => ({
  id: r.id,
  name: r.name,
  startDate: r.start_date,
  endDate: r.end_date,
  status: r.status,
});

const COLUMNS = 'id, name, start_date, end_date, status';

export async function getActiveMonth(db: SqlDb): Promise<Month | null> {
  const row = await db.getFirstAsync<MonthRow>(`SELECT ${COLUMNS} FROM months WHERE status = 'active'`, []);
  return row ? toMonth(row) : null;
}

export async function getMonth(db: SqlDb, id: number): Promise<Month | null> {
  const row = await db.getFirstAsync<MonthRow>(`SELECT ${COLUMNS} FROM months WHERE id = ?`, [id]);
  return row ? toMonth(row) : null;
}

/** Closed months, newest first (for History). */
export async function listClosedMonths(db: SqlDb): Promise<Month[]> {
  const rows = await db.getAllAsync<MonthRow>(
    `SELECT ${COLUMNS} FROM months WHERE status = 'closed' ORDER BY start_date DESC, id DESC`,
    [],
  );
  return rows.map(toMonth);
}

/**
 * Creates the active month. Must be called inside a transaction by the caller;
 * the unique index rejects a second active month.
 */
export async function createActiveMonth(db: SqlDb, startDate: ISODate): Promise<Month> {
  const name = monthLabel(startDate);
  const res = await db.runAsync(
    "INSERT INTO months (name, start_date, end_date, status) VALUES (?, ?, NULL, 'active')",
    [name, startDate],
  );
  return { id: res.lastInsertRowId, name, startDate, endDate: null, status: 'active' };
}

export type MonthWithSummary = Month & { summary: MonthSummary };

type SummaryRow = MonthRow & { salary: number; salary_k: number; extra: number; extra_k: number; salary_n: number };

/** Closed months, newest first, with their totals computed by SQL (for the History list). */
export async function listClosedMonthSummaries(db: SqlDb): Promise<MonthWithSummary[]> {
  const sum = (table: string, source: string) =>
    `COALESCE((SELECT SUM(amount_milli) FROM ${table} t WHERE t.month_id = m.id AND t.source = '${source}'), 0)`;
  const rows = await db.getAllAsync<SummaryRow>(
    `SELECT m.id, m.name, m.start_date, m.end_date, m.status,
            ${sum('funds', 'salary')} AS salary,
            ${sum('expenses', 'salary')} AS salary_k,
            ${sum('funds', 'extra')} AS extra,
            ${sum('expenses', 'extra')} AS extra_k,
            (SELECT COUNT(*) FROM funds t WHERE t.month_id = m.id AND t.source = 'salary') AS salary_n
       FROM months m
      WHERE m.status = 'closed'
      ORDER BY m.start_date DESC, m.id DESC`,
    [],
  );
  return rows.map((r) => ({
    ...toMonth(r),
    summary: {
      salaryTotal: r.salary,
      salaryKharcha: r.salary_k,
      bachat: r.salary - r.salary_k,
      extraTotal: r.extra,
      extraKharcha: r.extra_k,
      extraBaqi: r.extra - r.extra_k,
      hasSalary: r.salary_n > 0,
    },
  }));
}

/** Closes the active month (read-only from now on). Call inside a transaction. */
export async function closeMonth(db: SqlDb, monthId: number, endDate: ISODate): Promise<void> {
  await db.runAsync("UPDATE months SET status = 'closed', end_date = ? WHERE id = ? AND status = 'active'", [
    endDate,
    monthId,
  ]);
}
