/**
 * @jest-environment node
 */
import { createTestDb } from '../test-utils/nodeSqlite';
import { addCategory, deleteCategory, listCategories, renameCategory } from '../src/db/categories';
import {
  addExpense,
  addFund,
  deleteExpense,
  deleteFund,
  listExpenses,
  listFunds,
  updateExpense,
} from '../src/db/entries';
import { initDatabase, LATEST_SCHEMA_VERSION } from '../src/db/migrations';
import { getActiveMonth } from '../src/db/months';
import { getAppSettings, setSetting } from '../src/db/settings';
import { summarizeMonth } from '../src/domain/calc';
import { isDomainError, type DomainErrorCode } from '../src/domain/types';

const K = 1000;
let db: ReturnType<typeof createTestDb>;

beforeEach(async () => {
  db = createTestDb();
  await initDatabase(db);
});
afterEach(() => db.close());

async function expectDomainError(promise: Promise<unknown>, code: DomainErrorCode) {
  await promise.then(
    () => {
      throw new Error(`expected ${code}`);
    },
    (e) => expect(isDomainError(e, code)).toBe(true),
  );
}

async function firstCategoryId() {
  return (await listCategories(db))[0].id;
}

describe('migrations', () => {
  it('creates the schema, seeds categories and settings, and is re-runnable', async () => {
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
    expect(v?.user_version).toBe(LATEST_SCHEMA_VERSION);

    await initDatabase(db); // second run is a no-op
    const cats = await listCategories(db);
    expect(cats.map((c) => c.name)).toEqual(['Khana', 'Petrol', 'Bills', 'Kiraya', 'Shopping', 'Sehat', 'Ghar', 'Other']);

    expect(await getAppSettings(db)).toEqual({ currencyCode: 'PKR', language: 'ur', onboarded: false });
    await setSetting(db, 'currency_code', 'USD');
    expect((await getAppSettings(db)).currencyCode).toBe('USD');
  });

  it('enforces a single active month', async () => {
    await db.runAsync("INSERT INTO months (name, start_date, status) VALUES ('a', '2026-12-01', 'active')", []);
    await expect(
      db.runAsync("INSERT INTO months (name, start_date, status) VALUES ('b', '2026-12-02', 'active')", []),
    ).rejects.toThrow();
  });
});

describe('salary and kharcha rules', () => {
  it('blocks salary kharcha before the first salary', async () => {
    const cat = await firstCategoryId();
    await expectDomainError(
      addExpense(db, { source: 'salary', categoryId: cat, amountMilli: 100 * K, date: '2026-12-22' }),
      'NO_ACTIVE_MONTH',
    );

    // Extra money starts the month, but salary kharcha still needs a salary.
    await addFund(db, { source: 'extra', amountMilli: 500 * K, date: '2026-12-20' });
    await expectDomainError(
      addExpense(db, { source: 'salary', categoryId: cat, amountMilli: 100 * K, date: '2026-12-22' }),
      'SALARY_REQUIRED',
    );
    // Extra kharcha is fine.
    await addExpense(db, { source: 'extra', categoryId: cat, amountMilli: 100 * K, date: '2026-12-22' });
  });

  it('blocks switching an Extra expense to Salary when there is no salary', async () => {
    const cat = await firstCategoryId();
    const date = '2026-12-22';
    await addFund(db, { source: 'extra', amountMilli: 500 * K, date });
    const e = await addExpense(db, { source: 'extra', categoryId: cat, amountMilli: 100 * K, date });
    await expectDomainError(
      updateExpense(db, e.id, { source: 'salary', categoryId: cat, amountMilli: 100 * K, date }),
      'SALARY_REQUIRED',
    );
    await addFund(db, { source: 'salary', amountMilli: 1_000 * K, date });
    await updateExpense(db, e.id, { source: 'salary', categoryId: cat, amountMilli: 100 * K, date });
    const s = summarizeMonth(await listFunds(db, e.monthId), await listExpenses(db, e.monthId));
    expect(s).toMatchObject({ bachat: 900 * K, extraBaqi: 500 * K });
  });

  it('first salary starts the month on its date', async () => {
    const f = await addFund(db, { source: 'salary', amountMilli: 80_000 * K, date: '2026-12-22', note: '  Dec  ' });
    const month = await getActiveMonth(db);
    expect(month).toMatchObject({ name: 'Dec 2026', startDate: '2026-12-22', status: 'active' });
    expect(f).toMatchObject({ monthId: month!.id, note: 'Dec' });
  });

  it('replays the example table through the database', async () => {
    const cat = await firstCategoryId();
    const date = '2026-12-22';
    await addFund(db, { source: 'salary', amountMilli: 80_000 * K, date });
    await addExpense(db, { source: 'salary', categoryId: cat, amountMilli: 85_000 * K, date });
    await addExpense(db, { source: 'salary', categoryId: cat, amountMilli: 2_000 * K, date });
    await addFund(db, { source: 'salary', amountMilli: 10_000 * K, date });
    await addFund(db, { source: 'extra', amountMilli: 20_000 * K, date });
    await addExpense(db, { source: 'extra', categoryId: cat, amountMilli: 6_000 * K, date });
    await addExpense(db, { source: 'extra', categoryId: cat, amountMilli: 15_000 * K, date });

    const month = (await getActiveMonth(db))!;
    const s = summarizeMonth(await listFunds(db, month.id), await listExpenses(db, month.id));
    expect(s.bachat).toBe(3_000 * K);
    expect(s.extraBaqi).toBe(-1_000 * K);
  });

  it('edits and deletes entries; rejects bad amounts', async () => {
    const cat = await firstCategoryId();
    const date = '2026-12-22';
    const salary = await addFund(db, { source: 'salary', amountMilli: 80_000 * K, date });
    const e = await addExpense(db, { source: 'salary', categoryId: cat, amountMilli: 32_000 * K, date });

    await updateExpense(db, e.id, { source: 'salary', categoryId: cat, amountMilli: 30_000 * K, date, note: 'x' });
    let s = summarizeMonth(await listFunds(db, e.monthId), await listExpenses(db, e.monthId));
    expect(s.bachat).toBe(50_000 * K);

    await deleteExpense(db, e.id);
    await deleteFund(db, salary.id);
    s = summarizeMonth(await listFunds(db, e.monthId), await listExpenses(db, e.monthId));
    expect(s).toMatchObject({ salaryTotal: 0, salaryKharcha: 0, bachat: 0 });

    await expectDomainError(addFund(db, { source: 'salary', amountMilli: 0, date }), 'INVALID_AMOUNT');
    await expectDomainError(addFund(db, { source: 'salary', amountMilli: 1.5, date }), 'INVALID_AMOUNT');
    await expectDomainError(deleteExpense(db, 9999), 'NOT_FOUND');
  });

  it('keeps closed months read-only', async () => {
    const cat = await firstCategoryId();
    const f = await addFund(db, { source: 'salary', amountMilli: 1_000 * K, date: '2026-12-01' });
    const e = await addExpense(db, { source: 'salary', categoryId: cat, amountMilli: 100 * K, date: '2026-12-02' });
    await db.runAsync("UPDATE months SET status = 'closed', end_date = '2026-12-31'", []);

    await expectDomainError(deleteFund(db, f.id), 'MONTH_CLOSED');
    await expectDomainError(
      updateExpense(db, e.id, { source: 'salary', categoryId: cat, amountMilli: 1 * K, date: '2026-12-02' }),
      'MONTH_CLOSED',
    );
  });
});

describe('categories', () => {
  it('adds, rejects duplicates, renames, and blocks deleting used ones', async () => {
    const custom = await addCategory(db, '  Bachay  ');
    expect(custom).toMatchObject({ name: 'Bachay', code: null });
    await expectDomainError(addCategory(db, 'khana'), 'CATEGORY_EXISTS');
    await expectDomainError(addCategory(db, '   '), 'INVALID_NAME');

    const names = (await listCategories(db)).map((c) => c.name);
    expect(names[names.length - 1]).toBe('Bachay'); // user categories after built-ins

    await renameCategory(db, custom.id, 'Kids');
    await addFund(db, { source: 'salary', amountMilli: 1_000 * K, date: '2026-12-01' });
    await addExpense(db, { source: 'salary', categoryId: custom.id, amountMilli: 10 * K, date: '2026-12-01' });
    await expectDomainError(deleteCategory(db, custom.id), 'CATEGORY_IN_USE');

    const unused = (await listCategories(db)).find((c) => c.code === 'other')!;
    await deleteCategory(db, unused.id);
    expect((await listCategories(db)).some((c) => c.id === unused.id)).toBe(false);
  });
});
