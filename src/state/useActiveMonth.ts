import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { listCategories } from '../db/categories';
import { listExpenses, listFunds } from '../db/entries';
import { getActiveMonth, getMonth } from '../db/months';
import { summarizeMonth, type MonthSummary } from '../domain/calc';
import type { Category, Expense, Fund, Month } from '../domain/types';

export interface MonthData {
  loading: boolean;
  month: Month | null;
  funds: Fund[];
  expenses: Expense[];
  categories: Category[];
  summary: MonthSummary;
  reload(): Promise<void>;
}

/**
 * Loads one month (the active one, or any month by id) with its entries;
 * reloads whenever the screen gains focus.
 */
export function useMonthData(which: 'active' | number): MonthData {
  const db = useSQLiteContext();
  const [state, setState] = useState<{
    loading: boolean;
    month: Month | null;
    funds: Fund[];
    expenses: Expense[];
    categories: Category[];
  }>({ loading: true, month: null, funds: [], expenses: [], categories: [] });

  const reload = useCallback(async () => {
    const [month, categories] = await Promise.all([
      which === 'active' ? getActiveMonth(db) : getMonth(db, which),
      listCategories(db),
    ]);
    const [funds, expenses] = month
      ? await Promise.all([listFunds(db, month.id), listExpenses(db, month.id)])
      : [[], []];
    setState({ loading: false, month, funds, expenses, categories });
  }, [db, which]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const summary = useMemo(() => summarizeMonth(state.funds, state.expenses), [state.funds, state.expenses]);
  return { ...state, summary, reload };
}

export type ActiveMonthData = MonthData;

/** The active month (Home, Extra, forms). */
export function useActiveMonth(): MonthData {
  return useMonthData('active');
}
