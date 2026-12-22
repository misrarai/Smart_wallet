import {
  rangeTotal,
  dailyLedger,
  bachat,
  categoryTotals,
  extraBaqi,
  kharchaOnDate,
  salaryKharcha,
  summarizeMonth,
} from '../src/domain/calc';
import { addDays, daysInclusive } from '../src/domain/dates';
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

describe('dailyLedger', () => {
  const fund = (id: number, amount: number, date: string, source: 'salary' | 'extra' = 'salary') => ({
    id, monthId: 1, source, amountMilli: amount * 1000, date, note: null,
  });
  const exp = (id: number, amount: number, date: string, source: 'salary' | 'extra' = 'salary') => ({
    id, monthId: 1, source, categoryId: 1, amountMilli: amount * 1000, date, note: null,
  });
  const funds = [fund(1, 80_000, '2026-12-01'), fund(2, 10_000, '2026-12-10'), fund(3, 5_000, '2026-12-02', 'extra')];
  const expenses = [
    exp(6, 300, '2026-12-11', 'extra'),
    exp(5, 500, '2026-12-11', 'extra'),
    exp(4, 2_000, '2026-12-11'),
    exp(3, 1_500, '2026-12-03'),
    exp(2, 1_000, '2026-12-01'),
    exp(1, 3_000, '2026-12-01'),
  ];

  it('salary: only salary kharcha, newest day first, salary left after each day', () => {
    const days = dailyLedger(funds, expenses, 'salary');
    expect(days.map((d) => d.date)).toEqual(['2026-12-11', '2026-12-03', '2026-12-01']);
    expect(days.map((d) => d.spentMilli / 1000)).toEqual([2_000, 1_500, 4_000]);
    expect(days[0].expenses.map((e) => e.id)).toEqual([4]);
    // 80,000 − 4,000 = 76,000 → − 1,500 = 74,500 → + 10,000 salary − 2,000 = 82,500 (= Bachat)
    expect(days.map((d) => d.leftMilli / 1000)).toEqual([82_500, 74_500, 76_000]);
    expect(days[0].leftMilli).toBe(bachat(funds, expenses));
  });

  it('extra: only Extra kharcha, deducted from Extra money', () => {
    const days = dailyLedger(funds, expenses, 'extra');
    expect(days.map((d) => d.date)).toEqual(['2026-12-11']);
    expect(days[0].expenses.map((e) => e.id)).toEqual([6, 5]);
    expect(days[0].spentMilli).toBe(800 * 1000);
    expect(days[0].leftMilli).toBe(extraBaqi(funds, expenses));
    expect(days[0].leftMilli).toBe(4_200 * 1000);
  });

  it('is empty without expenses of that portion', () => {
    expect(dailyLedger([fund(1, 100, '2026-12-01')], [exp(1, 50, '2026-12-01')], 'extra')).toEqual([]);
  });
});

describe('rangeTotal', () => {
  const exp = (id: number, amount: number, date: string, source: 'salary' | 'extra' = 'salary') => ({
    id, monthId: 1, source, categoryId: 1, amountMilli: amount * 1000, date, note: null,
  });
  const expenses = [
    exp(1, 1_000, '2026-12-01'),
    exp(2, 500, '2026-12-02', 'extra'),
    exp(3, 2_000, '2026-12-03'),
    exp(4, 300, '2026-12-05'),
    exp(5, 9_999, '2026-12-06'),
  ];

  it('adds up 5 days of kharcha, both ends included', () => {
    const r = rangeTotal(expenses, '2026-12-01', '2026-12-05');
    expect(r).toMatchObject({ days: 5, totalMilli: 3_800_000, salaryMilli: 3_300_000, extraMilli: 500_000, count: 4 });
    expect(r.expenses.map((e) => e.id)).toEqual([1, 2, 3, 4]);
  });

  it('works for a single day and for reversed dates', () => {
    expect(rangeTotal(expenses, '2026-12-03', '2026-12-03')).toMatchObject({ days: 1, totalMilli: 2_000_000, count: 1 });
    expect(rangeTotal(expenses, '2026-12-06', '2026-12-05')).toMatchObject({ from: '2026-12-05', to: '2026-12-06', days: 2, count: 2 });
  });

  it('is zero when nothing was spent', () => {
    expect(rangeTotal(expenses, '2026-12-10', '2026-12-12')).toMatchObject({ days: 3, totalMilli: 0, count: 0 });
  });
});

describe('dates helpers', () => {
  it('adds days across month ends and counts days inclusively', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysInclusive('2026-12-28', '2027-01-02')).toBe(6);
    expect(daysInclusive('2026-12-05', '2026-12-01')).toBe(0);
  });
});
