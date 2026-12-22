import { isValidISODate } from '../domain/dates';
import { DomainError, type Expense, type Fund, type ISODate, type Month, type Source } from '../domain/types';
import { closeMonth, createActiveMonth, getActiveMonth } from './months';
import type { SqlDb } from './types';

/** Funds (Paise) and Expenses (Kharcha) of a month, with the app's rules enforced. */

export const MAX_NOTE = 200;

type FundRow = { id: number; month_id: number; source: Source; amount_milli: number; date: string; note: string | null };
type ExpenseRow = FundRow & { category_id: number };

const toFund = (r: FundRow): Fund => ({
  id: r.id,
  monthId: r.month_id,
  source: r.source,
  amountMilli: r.amount_milli,
  date: r.date,
  note: r.note,
});

const toExpense = (r: ExpenseRow): Expense => ({ ...toFund(r), categoryId: r.category_id });

export interface FundInput {
  source: Source;
  amountMilli: number;
  date: ISODate;
  note?: string | null;
}

export interface ExpenseInput extends FundInput {
  categoryId: number;
}

function validate(input: FundInput): { amountMilli: number; date: ISODate; note: string | null } {
  if (!Number.isSafeInteger(input.amountMilli) || input.amountMilli <= 0) throw new DomainError('INVALID_AMOUNT');
  if (!isValidISODate(input.date)) throw new Error(`Invalid date: ${input.date}`);
  const note = input.note?.trim().slice(0, MAX_NOTE) || null;
  return { amountMilli: input.amountMilli, date: input.date, note };
}

async function monthHasSalary(db: SqlDb, monthId: number): Promise<boolean> {
  const row = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM funds WHERE month_id = ? AND source = 'salary'",
    [monthId],
  );
  return (row?.n ?? 0) > 0;
}

/** Entries can only change while their month is active (closed months are read-only). */
async function assertEditable(db: SqlDb, table: 'funds' | 'expenses', id: number): Promise<number> {
  const row = await db.getFirstAsync<{ month_id: number; status: string }>(
    `SELECT t.month_id, m.status FROM ${table} t JOIN months m ON m.id = t.month_id WHERE t.id = ?`,
    [id],
  );
  if (!row) throw new DomainError('NOT_FOUND');
  if (row.status !== 'active') throw new DomainError('MONTH_CLOSED');
  return row.month_id;
}

// ---------- Funds (Paise) ----------

export async function listFunds(db: SqlDb, monthId: number): Promise<Fund[]> {
  const rows = await db.getAllAsync<FundRow>(
    'SELECT id, month_id, source, amount_milli, date, note FROM funds WHERE month_id = ? ORDER BY date DESC, id DESC',
    [monthId],
  );
  return rows.map(toFund);
}

export async function getFund(db: SqlDb, id: number): Promise<Fund | null> {
  const row = await db.getFirstAsync<FundRow>(
    'SELECT id, month_id, source, amount_milli, date, note FROM funds WHERE id = ?',
    [id],
  );
  return row ? toFund(row) : null;
}

/**
 * Adds salary or Extra money to the active month.
 * If no month exists yet (first use), the first entry starts the first month on its date.
 */
export async function addFund(db: SqlDb, input: FundInput): Promise<Fund> {
  const v = validate(input);
  let fund: Fund | undefined;
  await db.withTransactionAsync(async () => {
    const month = (await getActiveMonth(db)) ?? (await createActiveMonth(db, v.date));
    const res = await db.runAsync(
      'INSERT INTO funds (month_id, source, amount_milli, date, note) VALUES (?, ?, ?, ?, ?)',
      [month.id, input.source, v.amountMilli, v.date, v.note],
    );
    fund = { id: res.lastInsertRowId, monthId: month.id, source: input.source, ...v };
  });
  return fund!;
}

export async function updateFund(db: SqlDb, id: number, input: FundInput): Promise<void> {
  const v = validate(input);
  await assertEditable(db, 'funds', id);
  await db.runAsync('UPDATE funds SET source = ?, amount_milli = ?, date = ?, note = ? WHERE id = ?', [
    input.source,
    v.amountMilli,
    v.date,
    v.note,
    id,
  ]);
}

export async function deleteFund(db: SqlDb, id: number): Promise<void> {
  await assertEditable(db, 'funds', id);
  await db.runAsync('DELETE FROM funds WHERE id = ?', [id]);
}

// ---------- Expenses (Kharcha) ----------

const EXPENSE_COLUMNS = 'id, month_id, source, category_id, amount_milli, date, note';

export async function listExpenses(db: SqlDb, monthId: number): Promise<Expense[]> {
  const rows = await db.getAllAsync<ExpenseRow>(
    `SELECT ${EXPENSE_COLUMNS} FROM expenses WHERE month_id = ? ORDER BY date DESC, id DESC`,
    [monthId],
  );
  return rows.map(toExpense);
}

export async function getExpense(db: SqlDb, id: number): Promise<Expense | null> {
  const row = await db.getFirstAsync<ExpenseRow>(`SELECT ${EXPENSE_COLUMNS} FROM expenses WHERE id = ?`, [id]);
  return row ? toExpense(row) : null;
}

/**
 * Adds kharcha to the active month (whatever its date says, so late-salary
 * months keep collecting entries). Salary kharcha needs a salary first.
 */
export async function addExpense(db: SqlDb, input: ExpenseInput): Promise<Expense> {
  const v = validate(input);
  let expense: Expense | undefined;
  await db.withTransactionAsync(async () => {
    const month = await getActiveMonth(db);
    if (!month) throw new DomainError('NO_ACTIVE_MONTH');
    if (input.source === 'salary' && !(await monthHasSalary(db, month.id))) {
      throw new DomainError('SALARY_REQUIRED');
    }
    const res = await db.runAsync(
      'INSERT INTO expenses (month_id, source, category_id, amount_milli, date, note) VALUES (?, ?, ?, ?, ?, ?)',
      [month.id, input.source, input.categoryId, v.amountMilli, v.date, v.note],
    );
    expense = { id: res.lastInsertRowId, monthId: month.id, source: input.source, categoryId: input.categoryId, ...v };
  });
  return expense!;
}

export async function updateExpense(db: SqlDb, id: number, input: ExpenseInput): Promise<void> {
  const v = validate(input);
  const monthId = await assertEditable(db, 'expenses', id);
  if (input.source === 'salary' && !(await monthHasSalary(db, monthId))) {
    throw new DomainError('SALARY_REQUIRED');
  }
  await db.runAsync(
    'UPDATE expenses SET source = ?, category_id = ?, amount_milli = ?, date = ?, note = ? WHERE id = ?',
    [input.source, input.categoryId, v.amountMilli, v.date, v.note, id],
  );
}

export async function deleteExpense(db: SqlDb, id: number): Promise<void> {
  await assertEditable(db, 'expenses', id);
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
}

// ---------- Naya month ----------

export type NewMonthSalary = Omit<FundInput, 'source'>;

/**
 * "Naya month shuru karein": in ONE transaction, closes the active month and
 * starts a new one on the salary's date, with that salary as its first entry.
 * Salary kharcha and Extra both start again from zero in the new month.
 */
export async function startNewMonth(db: SqlDb, salary: NewMonthSalary): Promise<Month> {
  const v = validate({ ...salary, source: 'salary' });
  let next: Month | undefined;
  await db.withTransactionAsync(async () => {
    const current = await getActiveMonth(db);
    if (!current) throw new DomainError('NO_ACTIVE_MONTH');
    if (v.date < current.startDate) throw new DomainError('DATE_BEFORE_MONTH');
    await closeMonth(db, current.id, v.date);
    next = await createActiveMonth(db, v.date);
    await db.runAsync(
      "INSERT INTO funds (month_id, source, amount_milli, date, note) VALUES (?, 'salary', ?, ?, ?)",
      [next.id, v.amountMilli, v.date, v.note],
    );
  });
  return next!;
}
