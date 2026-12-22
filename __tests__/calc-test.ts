import {
  bachat,
  categoryTotals,
  extraBaqi,
  kharchaOnDate,
  salaryKharcha,
  summarizeMonth,
} from '../src/domain/calc';
import type { Expense, Fund, Source } from '../src/domain/types';

const K = 1000; // milli-units per whole unit
let nextId = 1;

const fund = (source: Source, amount: number, date = '2026-12-01'): Fund => ({
  id: nextId++,
  monthId: 1,
  source,
  amountMilli: amount * K,
  date,
  note: null,
});

const expense = (source: Source, amount: number, categoryId = 1, date = '2026-12-05'): Expense => ({
  ...fund(source, amount, date),
  categoryId,
});

describe('requirements example table', () => {
  it('replays every row in order', () => {
    const funds: Fund[] = [fund('salary', 80_000)];
    const expenses: Expense[] = [expense('salary', 32_000)];

    // Salary Rs 80,000, kharcha Rs 32,000 → Bachat Rs 48,000
    expect(bachat(funds, expenses)).toBe(48_000 * K);

    // Salary Rs 80,000, kharcha Rs 85,000 → Bachat −Rs 5,000
    expenses.push(expense('salary', 53_000));
    expect(salaryKharcha(expenses)).toBe(85_000 * K);
    expect(bachat(funds, expenses)).toBe(-5_000 * K);

    // Phir Rs 2,000 ka aur kharcha → Bachat −Rs 7,000
    expenses.push(expense('salary', 2_000));
    expect(bachat(funds, expenses)).toBe(-7_000 * K);

    // Phir salary mein Rs 10,000 aur add → Bachat Rs 3,000
    funds.push(fund('salary', 10_000));
    expect(bachat(funds, expenses)).toBe(3_000 * K);

    // Extra Rs 20,000, Extra se kharcha Rs 6,000 → Extra baqi Rs 14,000, bachat unaffected
    funds.push(fund('extra', 20_000));
    expenses.push(expense('extra', 6_000));
    expect(extraBaqi(funds, expenses)).toBe(14_000 * K);
    expect(bachat(funds, expenses)).toBe(3_000 * K);

    // Phir Extra se Rs 15,000 ka kharcha → Extra baqi −Rs 1,000
    expenses.push(expense('extra', 15_000));
    expect(extraBaqi(funds, expenses)).toBe(-1_000 * K);
    expect(bachat(funds, expenses)).toBe(3_000 * K);
  });
});

describe('edit and delete recalculate (nothing is stored)', () => {
  it('reflects an edited and a deleted entry', () => {
    const funds = [fund('salary', 80_000)];
    const expenses = [expense('salary', 32_000), expense('salary', 10_000)];
    expect(bachat(funds, expenses)).toBe(38_000 * K);

    const edited = [{ ...expenses[0], amountMilli: 30_000 * K }, expenses[1]];
    expect(bachat(funds, edited)).toBe(40_000 * K);

    const deleted = edited.slice(1);
    expect(bachat(funds, deleted)).toBe(70_000 * K);
  });
});

describe('kharchaOnDate', () => {
  const expenses = [
    expense('salary', 500, 1, '2026-12-22'),
    expense('extra', 300, 1, '2026-12-22'),
    expense('salary', 900, 1, '2026-12-21'),
  ];
  it('counts both sources by default', () => {
    expect(kharchaOnDate(expenses, '2026-12-22')).toBe(800 * K);
  });
  it('can filter by source', () => {
    expect(kharchaOnDate(expenses, '2026-12-22', 'salary')).toBe(500 * K);
  });
});

describe('categoryTotals', () => {
  it('groups one source by category, largest first', () => {
    const expenses = [
      expense('salary', 100, 1),
      expense('salary', 700, 2),
      expense('salary', 250, 1),
      expense('extra', 5_000, 1), // Extra is excluded from the salary breakdown
    ];
    expect(categoryTotals(expenses, 'salary')).toEqual([
      { categoryId: 2, totalMilli: 700 * K, count: 1 },
      { categoryId: 1, totalMilli: 350 * K, count: 2 },
    ]);
    expect(categoryTotals(expenses, 'extra')).toEqual([{ categoryId: 1, totalMilli: 5_000 * K, count: 1 }]);
  });
});

describe('summarizeMonth', () => {
  it('starts from zero and flags whether salary exists', () => {
    expect(summarizeMonth([], [])).toEqual({
      salaryTotal: 0,
      salaryKharcha: 0,
      bachat: 0,
      extraTotal: 0,
      extraKharcha: 0,
      extraBaqi: 0,
      hasSalary: false,
    });
    const s = summarizeMonth([fund('extra', 1_000)], []);
    expect(s.hasSalary).toBe(false);
    expect(s.extraBaqi).toBe(1_000 * K);
  });
});
