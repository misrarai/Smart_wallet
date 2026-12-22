/**
 * @jest-environment node
 */
import { createTestDb } from '../test-utils/nodeSqlite';
import { backupFileName, backupStats, createBackup, parseBackup, restoreBackup } from '../src/db/backup';
import { addCategory, listCategories } from '../src/db/categories';
import { addExpense, addFund, listExpenses, listFunds, startNewMonth, updateExpense } from '../src/db/entries';
import { initDatabase } from '../src/db/migrations';
import { getActiveMonth, getMonth, listClosedMonthSummaries } from '../src/db/months';
import { getAppSettings, setSetting } from '../src/db/settings';
import { categoryTotals, summarizeMonth } from '../src/domain/calc';
import { isDomainError, type DomainErrorCode } from '../src/domain/types';

const K = 1000;
let db: ReturnType<typeof createTestDb>;

beforeEach(async () => {
  db = createTestDb();
  await initDatabase(db);
});
afterEach(() => db.close());

async function expectDomainError(promise: Promise<unknown> | (() => unknown), code: DomainErrorCode) {
  const p = typeof promise === 'function' ? Promise.resolve().then(promise) : promise;
  await p.then(
    () => {
      throw new Error(`expected ${code}`);
    },
    (e) => expect(isDomainError(e, code)).toBe(true),
  );
}

/** A December month: salary 80,000, kharcha 85,000 (Khana 60k + Petrol 25k), Extra 20,000 − 6,000. */
async function seedDecember() {
  const [food, fuel] = await listCategories(db);
  await addFund(db, { source: 'salary', amountMilli: 80_000 * K, date: '2026-12-01' });
  await addFund(db, { source: 'extra', amountMilli: 20_000 * K, date: '2026-12-03' });
  await addExpense(db, { source: 'salary', categoryId: food.id, amountMilli: 60_000 * K, date: '2026-12-05' });
  await addExpense(db, { source: 'salary', categoryId: fuel.id, amountMilli: 25_000 * K, date: '2026-12-06' });
  await addExpense(db, { source: 'extra', categoryId: food.id, amountMilli: 6_000 * K, date: '2026-12-07', note: 'dawat' });
  return { food, fuel };
}

describe('naya month', () => {
  it('closes the month, keeps its figures in History, and starts the next at zero', async () => {
    await seedDecember();
    const dec = (await getActiveMonth(db))!;

    const jan = await startNewMonth(db, { amountMilli: 90_000 * K, date: '2027-01-02', note: 'Jan' });
    expect(jan.name).toBe('Jan 2027');

    // Only one active month, and it is the new one.
    const active = await getActiveMonth(db);
    expect(active?.id).toBe(jan.id);
    const closed = await getMonth(db, dec.id);
    expect(closed).toMatchObject({ status: 'closed', endDate: '2027-01-02' });
    const { n } = (await db.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM months WHERE status='active'", []))!;
    expect(n).toBe(1);

    // New month: salary only, kharcha 0, Extra 0 (Extra resets every month).
    const janSummary = summarizeMonth(await listFunds(db, jan.id), await listExpenses(db, jan.id));
    expect(janSummary).toMatchObject({ salaryTotal: 90_000 * K, salaryKharcha: 0, bachat: 90_000 * K, extraBaqi: 0 });

    // History shows December unchanged.
    const history = await listClosedMonthSummaries(db);
    expect(history).toHaveLength(1);
    expect(history[0].name).toBe('Dec 2026');
    expect(history[0].summary).toEqual({
      salaryTotal: 80_000 * K,
      salaryKharcha: 85_000 * K,
      bachat: -5_000 * K,
      extraTotal: 20_000 * K,
      extraKharcha: 6_000 * K,
      extraBaqi: 14_000 * K,
      hasSalary: true,
    });
  });

  it('makes the closed month read-only and sends new entries to the new month', async () => {
    const { food } = await seedDecember();
    const dec = (await getActiveMonth(db))!;
    const decExpense = (await listExpenses(db, dec.id))[0];
    const jan = await startNewMonth(db, { amountMilli: 50_000 * K, date: '2027-01-01' });

    await expectDomainError(
      updateExpense(db, decExpense.id, { source: 'salary', categoryId: food.id, amountMilli: 1 * K, date: decExpense.date }),
      'MONTH_CLOSED',
    );
    const e = await addExpense(db, { source: 'salary', categoryId: food.id, amountMilli: 1_000 * K, date: '2027-01-03' });
    expect(e.monthId).toBe(jan.id);
  });

  it('needs an active month and a valid date and amount', async () => {
    await expectDomainError(startNewMonth(db, { amountMilli: 1 * K, date: '2026-12-01' }), 'NO_ACTIVE_MONTH');
    await addFund(db, { source: 'salary', amountMilli: 1 * K, date: '2026-12-10' });
    await expectDomainError(startNewMonth(db, { amountMilli: 1 * K, date: '2026-12-09' }), 'DATE_BEFORE_MONTH');
    await expectDomainError(startNewMonth(db, { amountMilli: 0, date: '2026-12-11' }), 'INVALID_AMOUNT');
    // Nothing changed after the failures.
    expect((await getActiveMonth(db))?.startDate).toBe('2026-12-10');
    expect(await listClosedMonthSummaries(db)).toEqual([]);
  });
});

describe('report', () => {
  it('category totals add up to the month totals', async () => {
    const { food, fuel } = await seedDecember();
    const month = (await getActiveMonth(db))!;
    const expenses = await listExpenses(db, month.id);
    const salaryRows = categoryTotals(expenses, 'salary');
    expect(salaryRows).toEqual([
      { categoryId: food.id, totalMilli: 60_000 * K, count: 1 },
      { categoryId: fuel.id, totalMilli: 25_000 * K, count: 1 },
    ]);
    const summary = summarizeMonth(await listFunds(db, month.id), expenses);
    expect(salaryRows.reduce((s, r) => s + r.totalMilli, 0)).toBe(summary.salaryKharcha);
    expect(categoryTotals(expenses, 'extra').reduce((s, r) => s + r.totalMilli, 0)).toBe(summary.extraKharcha);
  });
});

describe('backup and restore', () => {
  async function seedEverything() {
    await seedDecember();
    await startNewMonth(db, { amountMilli: 90_000 * K, date: '2027-01-02' });
    const custom = await addCategory(db, "Bachon ki fees");
    await addExpense(db, { source: 'salary', categoryId: custom.id, amountMilli: 12_345 * K, date: '2027-01-04' });
    await setSetting(db, 'currency_code', 'AED');
    await setSetting(db, 'language', 'en');
    await setSetting(db, 'onboarded', '1');
  }

  it('round-trips every month, entry, category and setting', async () => {
    await seedEverything();
    const backup = await createBackup(db, new Date(2027, 0, 5, 10, 0));
    const text = JSON.stringify(backup);
    expect(backupStats(backup)).toEqual({ months: 2, entries: 7 });
    expect(backupFileName(new Date(2027, 0, 5))).toBe('smart-wallet-backup-2027-01-05.json');

    // "Reinstall": a brand-new database, then restore.
    const fresh = createTestDb();
    try {
      await initDatabase(fresh);
      await restoreBackup(fresh, parseBackup(text));
      const again = await createBackup(fresh, new Date(2027, 0, 5, 10, 0));
      expect(again).toEqual(backup);
      expect(await getAppSettings(fresh)).toEqual({ currencyCode: 'AED', language: 'en', onboarded: true });
      // Rules still hold after restore: one active month, new entries go into it.
      const active = (await getActiveMonth(fresh))!;
      expect(active.name).toBe('Jan 2027');
      const cats = await listCategories(fresh);
      const e = await addExpense(fresh, { source: 'salary', categoryId: cats[0].id, amountMilli: K, date: '2027-01-05' });
      expect(e.monthId).toBe(active.id);
    } finally {
      fresh.close();
    }
  });

  it('replaces existing data instead of merging', async () => {
    const empty = await createBackup(db); // fresh install: no months
    await seedEverything();
    await restoreBackup(db, parseBackup(JSON.stringify(empty)));
    expect(await getActiveMonth(db)).toBeNull();
    expect(await listClosedMonthSummaries(db)).toEqual([]);
    expect((await listCategories(db)).map((c) => c.name)).not.toContain('Bachon ki fees');
  });

  it('rejects broken files without touching the data', async () => {
    await seedEverything();
    const before = await createBackup(db, new Date(0));
    const good = JSON.parse(JSON.stringify(before));

    const bad: string[] = [
      'not json at all',
      JSON.stringify({ hello: 'world' }),
      JSON.stringify({ ...good, app: 'other' }),
      JSON.stringify({ ...good, schemaVersion: 99 }),
      JSON.stringify({ ...good, data: { ...good.data, funds: 'x' } }),
      JSON.stringify({ ...good, data: { ...good.data, funds: [{ ...good.data.funds[0], amount_milli: -5 }] } }),
      JSON.stringify({ ...good, data: { ...good.data, funds: [{ ...good.data.funds[0], month_id: 999 }] } }),
      JSON.stringify({ ...good, data: { ...good.data, expenses: [{ ...good.data.expenses[0], category_id: 999 }] } }),
      JSON.stringify({ ...good, data: { ...good.data, expenses: [{ ...good.data.expenses[0], date: '2027-02-30' }] } }),
      JSON.stringify({
        ...good,
        data: { ...good.data, months: good.data.months.map((m: { status: string }) => ({ ...m, status: 'active' })) },
      }),
    ];
    for (const text of bad) await expectDomainError(() => parseBackup(text), 'INVALID_BACKUP');

    expect(await createBackup(db, new Date(0))).toEqual(before);
  });

  it('rolls back completely if the restore fails half-way', async () => {
    await seedEverything();
    const before = await createBackup(db, new Date(0));
    const broken = parseBackup(JSON.stringify(before));
    // Passes validation but violates the database's own unique-name rule mid-restore.
    broken.data.categories.push({ ...broken.data.categories[0], id: 500 });
    await expect(restoreBackup(db, broken)).rejects.toThrow();
    expect(await createBackup(db, new Date(0))).toEqual(before);
  });
});
