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
